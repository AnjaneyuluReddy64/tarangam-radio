import Foundation
import Capacitor
import AVFoundation
import MediaPlayer
import Network

/// Native radio player for iPhone (AVPlayer). Unlike HTML audio in the web view, the system treats this as a real
/// media app: calls and Siri pause it and hand the audio back, and the lock screen and headset buttons work.
@objc(RadioServicePlugin)
public class RadioServicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RadioServicePlugin"
    public let jsName = "RadioService"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setQueue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setVolume", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rewind", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "goLive", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pinWidget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestNotifications", returnType: CAPPluginReturnPromise),
    ]

    private lazy var engine = RadioEngine { [weak self] event, data in
        DispatchQueue.main.async { self?.notifyListeners(event, data: data) }
    }

    @objc func setQueue(_ call: CAPPluginCall) {
        let raw = call.getArray("items") ?? []
        let items: [RadioEngine.Item] = raw.compactMap { v in
            guard let o = v as? [String: Any], let id = o["id"] as? String, let url = o["url"] as? String else { return nil }
            return RadioEngine.Item(id: id, url: url, title: o["title"] as? String ?? "", subtitle: o["subtitle"] as? String ?? "",
                                    backups: (o["backups"] as? [Any])?.compactMap { $0 as? String } ?? [])
        }
        DispatchQueue.main.async { self.engine.setQueue(items, autoSkip: call.getBool("autoSkip") ?? true) }
        call.resolve()
    }

    @objc func load(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let url = call.getString("url") else { call.reject("id and url required"); return }
        let title = call.getString("title") ?? "KVR"
        let subtitle = call.getString("subtitle") ?? ""
        let volume = call.getFloat("volume") ?? 1
        DispatchQueue.main.async { self.engine.load(id: id, url: url, title: title, subtitle: subtitle, volume: volume) }
        call.resolve()
    }

    @objc func play(_ call: CAPPluginCall) { DispatchQueue.main.async { self.engine.resume() }; call.resolve() }
    @objc func pause(_ call: CAPPluginCall) { DispatchQueue.main.async { self.engine.pause() }; call.resolve() }
    @objc func setVolume(_ call: CAPPluginCall) {
        let v = call.getFloat("volume") ?? 1
        DispatchQueue.main.async { self.engine.setVolume(v) }
        call.resolve()
    }
    @objc func update(_ call: CAPPluginCall) {
        let t = call.getString("title"), s = call.getString("subtitle")
        DispatchQueue.main.async { self.engine.update(title: t, subtitle: s) }
        call.resolve()
    }
    @objc func stop(_ call: CAPPluginCall) { DispatchQueue.main.async { self.engine.stop() }; call.resolve() }
    @objc func rewind(_ call: CAPPluginCall) {
        let sec = Double(call.getFloat("seconds") ?? 15)
        DispatchQueue.main.async { self.engine.rewind(seconds: sec) }
        call.resolve()
    }
    @objc func goLive(_ call: CAPPluginCall) { DispatchQueue.main.async { self.engine.goLive() }; call.resolve() }
    @objc func getState(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["active": self.engine.hasItem, "state": self.engine.state, "id": self.engine.activeId ?? NSNull()])
        }
    }
    @objc func pinWidget(_ call: CAPPluginCall) { call.resolve(["supported": false]) }
    @objc func requestNotifications(_ call: CAPPluginCall) { call.resolve(["granted": true]) }
}

final class RadioEngine: NSObject, AVPlayerItemMetadataOutputPushDelegate {
    struct Item { let id: String; let url: String; let title: String; let subtitle: String; let backups: [String] }

    private let emit: (String, [String: Any]) -> Void
    private var queue: [Item] = []
    private var index = -1
    private var urlIdx = 0
    private var failures = 0
    private var autoSkip = true
    private var player: AVPlayer?
    private var currentId: String?
    private var currentUrl: String?
    private var title = "KVR"
    private var subtitle = ""
    private var volume: Float = 1
    private var wantPlay = false
    private var waitingForNetwork = false
    private var online = true
    private var lastState = ""
    private var pausedAt: Date?
    private var tcsObs: NSKeyValueObservation?
    private var statusObs: NSKeyValueObservation?
    private var itemTokens: [NSObjectProtocol] = []
    private var stallWork: DispatchWorkItem?
    private var ticker: Timer?
    private var baselineGap: Double = -1
    private var lastBehind = -1
    private var lastCanRewind = false
    private let monitor = NWPathMonitor()

    var hasItem: Bool { player?.currentItem != nil && currentId != nil }
    var activeId: String? { currentId }
    var state: String { currentState() }

    init(emit: @escaping (String, [String: Any]) -> Void) {
        self.emit = emit
        super.init()
        setupRemoteCommands()
        NotificationCenter.default.addObserver(self, selector: #selector(interruption(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        monitor.pathUpdateHandler = { [weak self] path in
            DispatchQueue.main.async { self?.networkChanged(path.status == .satisfied) }
        }
        monitor.start(queue: DispatchQueue(label: "kvr.net"))
    }

    // MARK: control

    func setQueue(_ items: [Item], autoSkip: Bool) {
        queue = items
        self.autoSkip = autoSkip
        if let id = currentId { index = items.firstIndex { $0.id == id } ?? -1 }
    }

    func load(id: String, url: String, title: String, subtitle: String, volume: Float) {
        self.title = title
        self.subtitle = subtitle
        self.volume = volume
        currentId = id
        index = queue.firstIndex { $0.id == id } ?? -1
        urlIdx = 0
        failures = 0
        wantPlay = true
        startUrl(url)
    }

    func resume() {
        if waitingForNetwork {
            if online, let u = currentUrl { cancelWaiting(); startUrl(u) } else { publish() }
            return
        }
        wantPlay = true
        guard let p = player, p.currentItem != nil else {
            if let u = currentUrl { startUrl(u) }
            return
        }
        activateSession()
        if let at = pausedAt, Date().timeIntervalSince(at) > 20, let u = currentUrl { startUrl(u) } // a paused live stream is stale: rejoin live
        else { p.play() }
        pausedAt = nil
        publish()
    }

    func pause() {
        wantPlay = false
        cancelWaiting()
        stallWork?.cancel()
        player?.pause()
        pausedAt = Date()
        lastState = ""
        publish()
    }

    func toggle() { (wantPlay || waitingForNetwork) ? pause() : resume() }

    func setVolume(_ v: Float) { volume = v; player?.volume = v }

    func update(title: String?, subtitle: String?) {
        if let t = title { self.title = t }
        if let s = subtitle { self.subtitle = s }
        updateNowPlaying()
    }

    func stop() {
        wantPlay = false
        cancelWaiting()
        stallWork?.cancel()
        ticker?.invalidate(); ticker = nil
        player?.pause()
        player?.replaceCurrentItem(with: nil)
        removeItemObservers()
        currentId = nil
        lastState = ""
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        emit("state", ["state": "paused"])
    }

    func step(_ dir: Int, skipped: Bool = false) {
        guard !queue.isEmpty else { emit("action", ["action": dir > 0 ? "next" : "prev"]); return }
        playIndex(((index < 0 ? 0 : index) + dir + queue.count) % queue.count, skipped: skipped)
    }

    private func playIndex(_ i: Int, skipped: Bool) {
        let prevTitle = title
        index = i
        let it = queue[i]
        title = it.title
        subtitle = it.subtitle
        urlIdx = 0
        currentId = it.id
        wantPlay = true
        var data: [String: Any] = ["id": it.id]
        if skipped { data["skippedFrom"] = prevTitle }
        emit("station", data)
        startUrl(it.url)
    }

    // MARK: playback

    private func activateSession() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .default)
        try? s.setActive(true)
    }

    private func startUrl(_ s: String) {
        currentUrl = s
        guard online else { goOffline(); return }
        guard let url = URL(string: s) else { onStreamError("bad url"); return }
        waitingForNetwork = false
        activateSession()
        removeItemObservers()
        let item = AVPlayerItem(url: url)
        item.automaticallyPreservesTimeOffsetFromLive = true
        item.configuredTimeOffsetFromLive = CMTime(seconds: 12, preferredTimescale: 1)
        let out = AVPlayerItemMetadataOutput(identifiers: nil)
        out.setDelegate(self, queue: .main)
        item.add(out)
        statusObs = item.observe(\.status, options: [.new]) { [weak self] it, _ in
            if it.status == .failed { DispatchQueue.main.async { self?.onStreamError(it.error?.localizedDescription ?? "failed") } }
        }
        let nc = NotificationCenter.default
        itemTokens.append(nc.addObserver(forName: .AVPlayerItemFailedToPlayToEndTime, object: item, queue: .main) { [weak self] _ in self?.onStreamError("failed to play") })
        itemTokens.append(nc.addObserver(forName: .AVPlayerItemPlaybackStalled, object: item, queue: .main) { [weak self] _ in self?.stalled() })
        if player == nil {
            let p = AVPlayer()
            p.automaticallyWaitsToMinimizeStalling = true
            tcsObs = p.observe(\.timeControlStatus, options: [.new]) { [weak self] _, _ in DispatchQueue.main.async { self?.publish() } }
            player = p
        }
        player?.volume = volume
        player?.replaceCurrentItem(with: item)
        player?.play()
        pausedAt = nil
        lastState = ""
        baselineGap = -1
        startTicker()
        publish()
    }

    private func removeItemObservers() {
        statusObs = nil
        itemTokens.forEach { NotificationCenter.default.removeObserver($0) }
        itemTokens = []
    }

    private func currentState() -> String {
        if waitingForNetwork { return "offline" }
        guard let p = player, p.currentItem != nil else { return "paused" }
        switch p.timeControlStatus {
        case .playing: return "playing"
        case .waitingToPlayAtSpecifiedRate: return wantPlay ? "loading" : "paused"
        default: return "paused"
        }
    }

    private func publish() {
        let st = currentState()
        if st == "playing" { failures = 0; stallWork?.cancel() }
        if st != lastState {
            lastState = st
            emit("state", ["state": st])
        }
        updateNowPlaying()
    }

    private func stalled() {
        stallWork?.cancel()
        let w = DispatchWorkItem { [weak self] in
            guard let self = self, self.wantPlay, self.online, self.player?.timeControlStatus != .playing, let u = self.currentUrl else { return }
            self.startUrl(u) // still stuck after a while: reconnect
        }
        stallWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: w)
    }

    private func onStreamError(_ code: String) {
        guard online else { goOffline(); return }
        if index >= 0, index < queue.count, urlIdx < queue[index].backups.count {
            let next = queue[index].backups[urlIdx]
            urlIdx += 1
            startUrl(next)
            return
        }
        failures += 1
        if index >= 0, autoSkip, failures < min(queue.count, 6) {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in self?.step(1, skipped: true) }
            return
        }
        failures = 0
        lastState = "error"
        emit("state", ["state": "error", "message": code])
        updateNowPlaying()
    }

    // MARK: network

    private func networkChanged(_ nowOnline: Bool) {
        online = nowOnline
        guard nowOnline, waitingForNetwork, wantPlay, let u = currentUrl else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            guard let self = self, self.waitingForNetwork, self.online else { return }
            self.waitingForNetwork = false
            self.startUrl(u)
        }
    }

    private func goOffline() {
        waitingForNetwork = true
        failures = 0
        player?.pause()
        lastState = ""
        publish()
    }

    private func cancelWaiting() { waitingForNetwork = false }

    // MARK: calls, Siri and other apps

    @objc private func interruption(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        DispatchQueue.main.async {
            if type == .began {
                if self.wantPlay { self.pausedAt = Date() }
                self.publish()
            } else {
                let opts = AVAudioSession.InterruptionOptions(rawValue: (note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt) ?? 0)
                if self.wantPlay && opts.contains(.shouldResume) { self.resumeAfterInterruption(tries: 0) }
            }
        }
    }

    private func resumeAfterInterruption(tries: Int) {
        guard wantPlay, tries < 10 else { return }
        do {
            try AVAudioSession.sharedInstance().setActive(true)
        } catch { // the call may still be winding down: try again shortly
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.resumeAfterInterruption(tries: tries + 1) }
            return
        }
        resume()
    }

    // MARK: lock screen and headset buttons

    private func setupRemoteCommands() {
        let c = MPRemoteCommandCenter.shared()
        c.playCommand.addTarget { [weak self] _ in self?.resume(); return .success }
        c.pauseCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        c.stopCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        c.togglePlayPauseCommand.addTarget { [weak self] _ in self?.toggle(); return .success }
        c.nextTrackCommand.addTarget { [weak self] _ in self?.step(1); return .success }
        c.previousTrackCommand.addTarget { [weak self] _ in self?.step(-1); return .success }
        // seek commands stay off so the lock screen keeps the previous/next channel buttons
        c.skipBackwardCommand.isEnabled = false
        c.skipForwardCommand.isEnabled = false
        c.changePlaybackPositionCommand.isEnabled = false
    }

    private func updateNowPlaying() {
        guard currentId != nil else { return }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: waitingForNetwork ? "No internet — waiting for connection" : subtitle,
            MPMediaItemPropertyAlbumTitle: "KVR Radio",
            MPNowPlayingInfoPropertyIsLiveStream: true,
            MPNowPlayingInfoPropertyPlaybackRate: (player?.timeControlStatus == .playing) ? 1.0 : 0.0,
        ]
    }

    // MARK: song titles

    func metadataOutput(_ output: AVPlayerItemMetadataOutput, didOutputTimedMetadataGroups groups: [AVTimedMetadataGroup], from track: AVPlayerItemTrack?) {
        for g in groups {
            for it in g.items {
                let id = it.identifier?.rawValue ?? ""
                guard it.commonKey == .commonKeyTitle || id.contains("StreamTitle") || id.contains("TIT2"),
                      let t = it.stringValue else { continue }
                let letters = t.replacingOccurrences(of: "[\\s\\-–—|_.]+", with: "", options: .regularExpression)
                if letters.count > 1 { emit("title", ["title": t]) }
            }
        }
    }

    // MARK: rewind / back to live

    private func startTicker() {
        ticker?.invalidate()
        ticker = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in self?.publishLive() }
    }

    private func seekableRange() -> (start: Double, end: Double, cur: Double)? {
        guard let item = player?.currentItem, let r = item.seekableTimeRanges.last?.timeRangeValue else { return nil }
        let start = r.start.seconds, end = r.end.seconds, cur = item.currentTime().seconds
        guard start.isFinite, end.isFinite, cur.isFinite, end - start >= 5 else { return nil }
        return (start, end, cur)
    }

    private func publishLive() {
        var can = false
        var behind = 0
        if let r = seekableRange() {
            let gap = max(0, r.end - r.cur)
            if baselineGap < 0 || gap < baselineGap { baselineGap = gap } // the closest we get to the end is the normal listening position
            behind = Int(max(0, gap - baselineGap))
            can = r.cur - r.start > 4
        }
        if behind < 12 { behind = 0 } // streams add audio in ~8-10 s chunks, so smaller gaps are jitter
        if behind != lastBehind || can != lastCanRewind {
            lastBehind = behind
            lastCanRewind = can
            emit("live", ["canRewind": can, "behind": behind])
        }
    }

    func rewind(seconds: Double) {
        guard let r = seekableRange() else { return }
        player?.seek(to: CMTime(seconds: max(r.start + 1, r.cur - seconds), preferredTimescale: 600))
    }

    func goLive() {
        guard let r = seekableRange() else { return }
        player?.seek(to: CMTime(seconds: r.end, preferredTimescale: 600))
        baselineGap = -1
    }
}

/// Registers the player with Capacitor (it lives in the app, not in an npm plugin).
class KVRViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RadioServicePlugin())
    }
}
