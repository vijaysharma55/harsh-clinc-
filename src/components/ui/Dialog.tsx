import { ReactNode, useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * A native <dialog> opened with showModal(): the browser traps focus, makes the page
 * behind it inert, closes on Escape and returns focus to the button that opened it.
 * `variant="drawer"` slides in from the right (editing); "modal" is centred (confirmations).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'modal',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  variant?: 'modal' | 'drawer'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const drawer = variant === 'drawer'
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className={`m-0 max-h-none max-w-none bg-transparent p-0 text-ink backdrop:bg-[#12263A]/45 ${
        drawer ? 'ml-auto h-full w-full sm:w-[440px]' : 'mx-auto my-auto w-[calc(100%-2rem)] max-w-md'
      }`}
    >
      {open && (
        <div
          className={`flex flex-col bg-white shadow-lift ${
            drawer ? 'h-full animate-slidein' : 'max-h-[90vh] rounded-2xl animate-fade'
          }`}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 id={titleId} className="text-[20px]">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 text-[15px] text-ink-muted">
                  {description}
                </p>
              )}
            </div>
            <button type="button" onClick={onClose} className="btn-quiet -mr-2 h-11 w-11 shrink-0 px-0" aria-label="Close">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {children && <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>}
          {footer && <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

/** "Are you sure?" before cancelling a booking, removing a blocked date or deactivating a service. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy = false,
  danger = true,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  busy?: boolean
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Keep it
          </button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Saving…' : confirmLabel}
          </button>
        </>
      }
    />
  )
}
