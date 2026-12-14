import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  onClose: () => void
  // 保存中は閉じない
  busy?: boolean
  children: ReactNode
}

// showModal で背面の操作を止める。長いフォームでも見出しと閉じるボタンは残す。
export function Sheet({ title, onClose, busy = false, children }: Props) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-busy={busy}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-end justify-center bg-transparent p-0 text-ink open:flex backdrop:bg-ink/40 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90dvh] min-w-0 w-full max-w-lg flex-col rounded-t-3xl bg-surface shadow-lg sm:rounded-3xl">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-5 sm:pl-6">
          <h2 id={titleId} className="min-w-0 text-lg font-bold break-all">
            {title}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label="閉じる"
            onClick={onClose}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sage-100 disabled:opacity-50"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </dialog>
  )
}
