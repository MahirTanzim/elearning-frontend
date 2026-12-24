import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { formatPrice } from '../../../shared/utils/format'
import {
  Alert,
  EmptyState,
  Field,
  Select,
  Skeleton,
  StatusBadge,
  Table,
} from '../../../shared/components/ui'
import '../styles/admin.css'

const STATUSES = ['SUBMITTED', 'PUBLISHED', 'REJECTED', 'UNPUBLISHED']

export default function AdminCoursesPage() {
  const [status, setStatus] = useState('SUBMITTED')
  const [itemsState, setItemsState] = useState({ key: '', items: null, error: '' })
  const items = itemsState.key === status ? itemsState.items : null
  const error = itemsState.key === status ? itemsState.error : ''

  useEffect(() => {
    api
      .get('/admin/courses', { params: { status } })
      .then((res) => setItemsState({ key: status, items: res.data, error: '' }))
      .catch(() => setItemsState({
        key: status,
        items: null,
        error: 'Could not load courses.',
      }))
  }, [status])

  return (
    <div className="admin-page admin-list-page">
      <header className="admin-list-page__header">
        <div>
          <h1>Course approvals</h1>
          <p>Review course content and make publication decisions.</p>
        </div>
        <Link className="ui-button ui-button--secondary" to="/admin">Back to admin</Link>
      </header>

      <section className="admin-filter-bar" aria-label="Course filters">
        <Field label="Course status" htmlFor="course-status">
          <Select
            id="course-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUSES.map((item) => <option key={item}>{item}</option>)}
          </Select>
        </Field>
      </section>

      {error && <Alert tone="error">{error}</Alert>}
      {!items && !error && (
        <div className="ui-card ui-card__body" aria-label="Loading courses">
          <Skeleton width="42%" />
          <Skeleton width="90%" height={32} />
          <Skeleton width="70%" />
        </div>
      )}
      {items && items.length === 0 && (
        <EmptyState
          title="No courses in this status"
          description="Choose another status to review existing courses."
        />
      )}
      {items && items.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Instructor</th>
              <th>Category</th>
              <th>Price</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td className="admin-table__primary">{c.title}</td>
                <td className="admin-table__secondary">{c.instructorName}</td>
                <td>{c.categoryName}</td>
                <td>{formatPrice(c.price, c.currency)}</td>
                <td className="admin-table__date">
                  {c.submittedAt ? new Date(c.submittedAt).toLocaleString() : '—'}
                </td>
                <td>
                  <StatusBadge
                    tone={
                      status === 'PUBLISHED' ? 'success'
                        : status === 'REJECTED' || status === 'UNPUBLISHED' ? 'error'
                          : status === 'SUBMITTED' ? 'info'
                            : 'neutral'
                    }
                  >
                    {status}
                  </StatusBadge>
                </td>
                <td>
                  <Link
                    className="ui-button ui-button--secondary ui-button--sm"
                    to={`/admin/courses/${c.id}`}
                  >
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  )
}