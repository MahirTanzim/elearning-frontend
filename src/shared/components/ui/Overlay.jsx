const join = (...values) => values.filter(Boolean).join(' ')

export function Modal({ open, title, children, footer, onClose, className }) {
  if (!open) return null

  return (
    <div className="ui-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className={join('ui-modal', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ui-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="ui-modal__header">
          <h2 id="ui-modal-title">{title}</h2>
          <button type="button" className="ui-button ui-button--ghost ui-button--icon" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="ui-modal__body">{children}</div>
        {footer && <footer className="ui-modal__footer">{footer}</footer>}
      </section>
    </div>
  )
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', onConfirm, onClose, destructive = false }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ui-button ui-button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`ui-button ${destructive ? 'ui-button--danger' : 'ui-button--primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p>{description}</p>
    </Modal>
  )
}

export function Toast({ children, tone = 'info', open = true, className }) {
  if (!open) return null
  return (
    <div
      className={join('ui-toast', `ui-alert--${tone}`, className)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  )
}
