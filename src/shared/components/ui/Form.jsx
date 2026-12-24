const join = (...values) => values.filter(Boolean).join(' ')

export function Field({ label, htmlFor, hint, error, children, className }) {
  return (
    <div className={join('ui-field', className)}>
      {label && (
        <label className="ui-label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && <p className="ui-hint">{hint}</p>}
      {error && <p className="ui-error">{error}</p>}
    </div>
  )
}

export function Input({ className, ...props }) {
  return <input className={join('ui-input', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={join('ui-select', className)} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }) {
  return <textarea className={join('ui-textarea', className)} {...props} />
}
