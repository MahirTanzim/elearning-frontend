import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'

const STATUSES = ['SUBMITTED', 'PUBLISHED', 'REJECTED', 'UNPUBLISHED']

export default function AdminCoursesPage() {
  const [status, setStatus] = useState('SUBMITTED')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setItems(null)
    setError('')
    api
      .get('/admin/courses', { params: { status } })
      .then((res) => setItems(res.data))
      .catch(() => setError('Could not load courses.'))
  }, [status])

  return (
    <div>
      <h1>Courses</h1>
      <p>
        <Link to="/admin">Back</Link>
      </p>

      <label>Show: </label>
      <select value={status} onChange={(e) => setStatus(e.target.value)}>
        {STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items && items.length === 0 && <p>Nothing here.</p>}
      {items && items.length > 0 && (
        <table border="1" cellPadding="6">
          <thead>
            <tr>
              <th>Title</th>
              <th>Instructor</th>
              <th>Category</th>
              <th>Price</th>
              <th>Submitted</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.title}</td>
                <td>{c.instructorName}</td>
                <td>{c.categoryName}</td>
                <td>{Number(c.price) === 0 ? 'Free' : `${c.price} ${c.currency}`}</td>
                <td>{c.submittedAt ? new Date(c.submittedAt).toLocaleString() : ''}</td>
                <td>
                  <Link to={`/admin/courses/${c.id}`}>Review</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}