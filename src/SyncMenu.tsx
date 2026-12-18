import { useEffect, useRef, useState } from 'react'
import { Cloud, Copy, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { useI18n } from './i18n'
import { formatCode, useSync } from './sync'
import { cn } from './lib'

export function SyncMenu({ sync }: { sync: ReturnType<typeof useSync> }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const copy = async () => {
    if (!sync.code) return
    try { await navigator.clipboard.writeText(formatCode(sync.code)); toast.success(t('syncCopied')) } catch { /* ignore */ }
  }

  return (
    <div ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t('sync')}
        aria-expanded={open}
        className={cn('bg-foreground/10 hover:bg-foreground/15 grid size-11 place-items-center rounded-full transition', sync.code && 'text-primary')}
      >
        <Cloud className="size-5" />
      </button>
      {open && (
        <div className="bg-popover text-popover-foreground border-border absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border p-3 shadow-md">
          <p className="text-sm font-medium">{t('sync')}</p>
          <p className="text-muted-foreground mt-1 text-xs">{t('syncHelp')}</p>
          {sync.code ? (
            <>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-black/20 px-3 py-2">
                <span className="font-lcd text-sm tracking-wider">{formatCode(sync.code)}</span>
                <button onClick={copy} aria-label={t('syncCopyCode')} className="hover:bg-accent grid size-8 place-items-center rounded-full"><Copy className="size-4" /></button>
              </div>
              <p className="text-muted-foreground mt-2 text-xs">
                {sync.lastSync ? `${t('syncLast')} ${new Date(sync.lastSync).toLocaleString()}` : ''}
              </p>
              <div className="mt-3 flex gap-2">
                <button onClick={sync.syncNow} disabled={sync.busy} className="bg-primary text-primary-foreground inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold disabled:opacity-60">
                  <RefreshCw className={cn('size-4', sync.busy && 'animate-spin')} />{t('syncNow')}
                </button>
                <button onClick={sync.disconnect} className="hover:bg-accent h-9 rounded-full border border-white/10 px-3 text-sm">{t('syncOff')}</button>
              </div>
            </>
          ) : (
            <>
              <button onClick={() => void sync.create()} disabled={sync.busy} className="bg-primary text-primary-foreground mt-3 h-9 w-full rounded-full text-sm font-semibold disabled:opacity-60">
                {t('syncCreate')}
              </button>
              <div className="mt-3 flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX"
                  aria-label={t('syncEnter')}
                  className="border-input font-lcd min-w-0 flex-1 rounded-md border bg-black/20 px-2 py-1.5 text-sm uppercase"
                />
                <button onClick={() => void sync.join(input)} disabled={sync.busy || !input} className="hover:bg-accent h-9 rounded-full border border-white/10 px-3 text-sm disabled:opacity-50">
                  {t('syncLink')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
