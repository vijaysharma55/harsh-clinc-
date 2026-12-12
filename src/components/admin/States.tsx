import { ReactNode } from 'react'
import { AlertCircle, RotateCw } from 'lucide-react'

export function LoadingRows({ rows = 5, label = 'Loading…' }: { rows?: number; label?: string }) {
  return (
    <div className="panel divide-y divide-line" aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="panel flex flex-col items-start gap-3 border-danger/30 bg-danger-soft p-5 text-danger sm:flex-row sm:items-center">
      <AlertCircle size={20} aria-hidden="true" className="shrink-0" />
      <p className="flex-1 font-bold">{message}</p>
      <button type="button" onClick={onRetry} className="btn-secondary">
        <RotateCw size={16} aria-hidden="true" /> Try again
      </button>
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <p className="font-display text-[18px] font-medium text-ink">{title}</p>
      {body && <p className="mx-auto mt-1.5 max-w-md text-[15px] text-ink-muted">{body}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
