import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: 'film' | 'cv' | 'project'
}

// Native modality keeps keyboard focus inside and restores it to the opener on close.
export function AtelierDialog({ title, onClose, children, variant = 'project' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`atelier-dialog is-${variant}`}
      onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="dialog-content">
        <button type="button" aria-label="Close" className="dialog-close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
        </button>
        {children}
      </div>
    </dialog>
  )
}
