const join = (...values) => values.filter(Boolean).join(' ')

export function Card({ children, interactive = false, className, ...props }) {
  return (
    <article
      className={join('ui-card', interactive && 'ui-card--interactive', className)}
      {...props}
    >
      {children}
    </article>
  )
}

export function Table({ children, className, ...props }) {
  return (
    <div className="ui-table-wrap">
      <table className={join('ui-table', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function Pagination({ page, totalPages, onPrevious, onNext, className }) {
  return (
    <nav className={join('ui-pagination', className)} aria-label="Pagination">
      <button
        type="button"
        className="ui-button ui-button--secondary ui-button--sm"
        disabled={page <= 0}
        onClick={onPrevious}
      >
        Previous
      </button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        className="ui-button ui-button--secondary ui-button--sm"
        disabled={page >= totalPages - 1}
        onClick={onNext}
      >
        Next
      </button>
    </nav>
  )
}

export function Breadcrumb({ items, className }) {
  return (
    <nav className={join('ui-breadcrumb', className)} aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={item.label}>
          {index > 0 && <span aria-hidden="true"> / </span>}
          {item.href ? <a href={item.href}>{item.label}</a> : <span>{item.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function Tabs({ items, value, onChange, className }) {
  return (
    <div className={join('ui-tabs', className)} role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          className="ui-tab"
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export function Tooltip({ children, content, className }) {
  return (
    <span className={join('ui-tooltip', className)}>
      {children}
      <span className="ui-tooltip__content" role="tooltip">
        {content}
      </span>
    </span>
  )
}

export function Progress({ value, label, className }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className={join('ui-progress', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={safeValue}
    >
      <div className="ui-progress__bar" style={{ width: `${safeValue}%` }} />
    </div>
  )
}
