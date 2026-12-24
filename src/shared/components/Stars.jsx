export function Stars({ value }) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(value) || 0)))
  return (
    <span aria-label={`${value} out of 5 stars`} style={{ color: '#f5a623', letterSpacing: 1 }}>
      {'★'.repeat(filled)}
      {'☆'.repeat(5 - filled)}
    </span>
  )
}

// "★★★★☆ 4.3 (12)" or "No ratings yet"
export function RatingBadge({ avg, count }) {
  if (!count) return <span>No ratings yet</span>
  return (
    <span>
      <Stars value={avg} /> <b>{Number(avg).toFixed(1)}</b> ({count})
    </span>
  )
}

// A row of five clickable stars
export function StarInput({ value, onChange, disabled }) {
  return (
    <span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 28,
            color: n <= value ? '#f5a623' : '#bbb',
          }}
        >
          ★
        </button>
      ))}
    </span>
  )
}