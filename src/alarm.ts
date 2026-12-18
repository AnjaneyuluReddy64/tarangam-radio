import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { Station } from './stations'
import type { Radio } from './useRadio'
import { load, save } from './useRadio'
import { isNative } from './native'
import { LocalNotifications } from '@capacitor/local-notifications'

export interface AlarmState { enabled: boolean; time: string; stationId: string | null }
const KEY = 'tarangam:alarm'
const ALARM_ID = 4201

export function useAlarm(radio: Radio, stations: Station[]) {
  const [alarm, setAlarmState] = useState<AlarmState>(() => load<AlarmState>(KEY, { enabled: false, time: '06:30', stationId: null }))
  const firedOn = useRef('')
  const radioRef = useRef(radio)
  radioRef.current = radio

  const setAlarm = (a: AlarmState) => {
    setAlarmState(a)
    save(KEY, a)
    if (a.enabled && !isNative && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
  }

  useEffect(() => {
    if (!alarm.enabled) return
    const check = () => {
      const d = new Date()
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      const day = d.toDateString()
      if (hm !== alarm.time || firedOn.current === day) return
      firedOn.current = day
      const s = stations.find((x) => x.id === alarm.stationId) ?? radioRef.current.current ?? stations[0]
      if (!s) return
      toast(`⏰ Good morning — ${s.name}`, { duration: 15000 })
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('KVR alarm', { body: `Tuning to ${s.name}`, icon: '/icon-192.png' })
      }
      void radioRef.current.tune(s)
    }
    check()
    const t = setInterval(check, 10000)
    return () => clearInterval(t)
  }, [alarm, stations])

  // Native: schedule a daily notification so the alarm still rings when the app is closed.
  useEffect(() => {
    if (!isNative) return
    const cancel = () => LocalNotifications.cancel({ notifications: [{ id: ALARM_ID }] }).catch(() => {})
    if (!alarm.enabled) { void cancel(); return }
    const [hour, minute] = alarm.time.split(':').map(Number)
    const s = stations.find((x) => x.id === alarm.stationId) ?? radioRef.current.current ?? stations[0]
    void (async () => {
      try {
        const perm = await LocalNotifications.requestPermissions()
        if (perm.display !== 'granted') {
          toast.error('Allow notifications to use the alarm')
          return
        }
        const exact = await LocalNotifications.checkExactNotificationSetting().catch(() => null)
        if (exact && exact.exact_alarm !== 'granted') {
          toast('Allow "Alarms & reminders" so the alarm rings on time')
          await LocalNotifications.changeExactNotificationSetting().catch(() => {})
        }
        await LocalNotifications.createChannel({ id: 'alarm', name: 'Alarm', importance: 5, visibility: 1, vibration: true }).catch(() => {})
        await cancel()
        await LocalNotifications.schedule({
          notifications: [{
            id: ALARM_ID,
            title: 'KVR alarm',
            body: s ? `Tap to listen to ${s.name}` : 'Tap to start your radio',
            channelId: 'alarm',
            schedule: { on: { hour, minute }, allowWhileIdle: true },
            extra: { stationId: s?.id ?? null },
          }],
        })
      } catch { /* ignore */ }
    })()
  }, [alarm, stations])

  // Tapping the alarm notification opens the app and tunes the station.
  useEffect(() => {
    if (!isNative) return
    const sub = LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
      if (e.notification.id !== ALARM_ID) return
      const id = (e.notification.extra as { stationId?: string } | undefined)?.stationId
      const st = stations.find((x) => x.id === id) ?? stations[0]
      if (st) void radioRef.current.tune(st)
    })
    return () => { void sub.then((h) => h.remove()) }
  }, [stations])

  return { alarm, setAlarm }
}
