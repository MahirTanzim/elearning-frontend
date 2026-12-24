const join = (...values) => values.filter(Boolean).join(' ')

export function Alert({ children, tone = 'info', className, ...props }) {
  return (
    <div
      className={join('ui-alert', `ui-alert--${tone}`, className)}
      role={tone === 'error' ? 'alert' : 'status'}
      {...props}
    >
      {children}
    </div>
  )
}

export function StatusBadge({ children, tone = 'neutral', className }) {
  return (
    <span className={join('ui-status', tone !== 'neutral' && `ui-status--${tone}`, className)}>
      {children}
    </span>
  )
}

export function Spinner({ label = 'Loading', className }) {
  return (
    <span className={join('ui-spinner', className)} role="status" aria-label={label}>
      <span className="ui-visually-hidden">{label}</span>
    </span>
  )
}

export function Skeleton({ width = '100%', height = 16, className }) {
  return (
    <span
      aria-hidden="true"
      className={join('ui-skeleton', className)}
      style={{ display: 'block', width, height }}
    />
  )
}

export function EmptyState({ title, description, action, className }) {
  return (
    <div className={join('ui-empty', className)}>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}
