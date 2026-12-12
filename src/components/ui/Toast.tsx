import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

type Kind = 'success' | 'error'
interface Toast {
  id: number
  kind: Kind
  text: string
}

const Ctx = createContext<{ notify: (kind: Kind, text: string) => void } | undefined>(undefined)

/**
 * Save feedback for the dashboard. Successes are announced politely (role="status"),
 * errors assertively (role="alert"). Errors stay until dismissed.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(1)

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback(
    (kind: Kind, text: string) => {
      const id = next.current++
      setToasts((t) => [...t.slice(-2), { id, kind, text }])
      if (kind === 'success') window.setTimeout(() => dismiss(id), 3500)
    },
    [dismiss]
  )
  const value = useMemo(() => ({ notify }), [notify])

  const success = toasts.filter((t) => t.kind === 'success')
  const errors = toasts.filter((t) => t.kind === 'error')
  const item = (t: Toast) => (
    <div
      key={t.id}
      className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-[15px] shadow-lift animate-fade ${
        t.kind === 'success' ? 'border-mint/50 bg-white text-ink' : 'border-danger/30 bg-danger-soft text-danger'
      }`}
    >
      {t.kind === 'success' ? (
        <CheckCircle2 size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-mint-ink" />
      ) : (
        <AlertCircle size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
      )}
      <p className="flex-1 font-bold">{t.text}</p>
      <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss message" className="-m-1 rounded p-1 opacity-70 hover:opacity-100">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[90] flex flex-col items-end gap-2 sm:left-auto sm:right-5 sm:w-[380px]">
        <div role="status" aria-live="polite" className="flex w-full flex-col gap-2">
          {success.map(item)}
        </div>
        <div role="alert" aria-live="assertive" className="flex w-full flex-col gap-2">
          {errors.map(item)}
        </div>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx.notify
}
