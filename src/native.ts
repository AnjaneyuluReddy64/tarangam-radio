import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export const isNative = Capacitor.isNativePlatform()
export const isAndroid = Capacitor.getPlatform() === 'android'
/** Android and iPhone play through a native player (so calls, lock screen and background audio work properly). */
export const isNativePlayer = isAndroid || Capacitor.getPlatform() === 'ios'

interface RadioServicePlugin {
  setQueue(o: { items: Array<{ id: string; url: string; title: string; subtitle: string; backups: string[] }>; autoSkip: boolean; favorites?: string[] }): Promise<void>
  load(o: { id: string; url: string; title: string; subtitle: string; volume: number }): Promise<void>
  play(): Promise<void>
  pause(): Promise<void>
  setVolume(o: { volume: number }): Promise<void>
  update(o: { title?: string; subtitle?: string }): Promise<void>
  stop(): Promise<void>
  rewind(o: { seconds: number }): Promise<void>
  goLive(): Promise<void>
  getState(): Promise<{ active: boolean; state: string; id: string | null }>
  pinWidget(): Promise<{ supported: boolean }>
  requestNotifications(): Promise<{ granted: boolean }>
  addListener(event: 'action', cb: (e: { action: 'prev' | 'toggle' | 'next' }) => void): Promise<PluginListenerHandle>
  addListener(event: 'state', cb: (e: { state: 'loading' | 'playing' | 'paused' | 'error' | 'offline'; message?: string }) => void): Promise<PluginListenerHandle>
  addListener(event: 'live', cb: (e: { canRewind: boolean; behind: number }) => void): Promise<PluginListenerHandle>
  addListener(event: 'station', cb: (e: { id: string; skippedFrom?: string }) => void): Promise<PluginListenerHandle>
  addListener(event: 'title', cb: (e: { title: string; artist?: string }) => void): Promise<PluginListenerHandle>
}

/** Android native player (ExoPlayer in a foreground service): keeps playing with the screen off. */
export const RadioService = registerPlugin<RadioServicePlugin>('RadioService')
