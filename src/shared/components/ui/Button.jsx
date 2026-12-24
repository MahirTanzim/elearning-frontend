const join = (...values) => values.filter(Boolean).join(' ')

export function Button({
  children,
  variant = 'primary',
  size,
  icon = false,
  className,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={join(
        'ui-button',
        `ui-button--${variant}`,
        size && `ui-button--${size}`,
        icon && 'ui-button--icon',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function LinkButton({ children, variant = 'primary', size, className, ...props }) {
  return (
    <a
      className={join(
        'ui-button',
        `ui-button--${variant}`,
        size && `ui-button--${size}`,
        className
      )}
      {...props}
    >
      {children}
    </a>
  )
}
