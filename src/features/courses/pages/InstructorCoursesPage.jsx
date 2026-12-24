import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { formatPrice } from '../../../shared/utils/format'
import {
  Alert,
  EmptyState,
  Skeleton,
  StatusBadge,
  Table,
} from '../../../shared/components/ui'
import '../styles/instructor-courses.css'

export default function InstructorCoursesPage() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/instructor/courses')
      .then((res) => setItems(res.data))
      .catch(() => setError('Could not load your courses.'))
  }, [])

  return (
    <div className="instructor-courses-page">
      <header className="instructor-courses-page__header">
        <div>
          <h1>My courses</h1>
          <p>Create, manage, and submit courses for review.</p>
        </div>
        <Link className="ui-button ui-button--primary" to="/instructor/courses/new">
          Create a course
        </Link>
      </header>

      {error && <Alert tone="error">{error}</Alert>}
      {!items && !error && (
        <div className="ui-card ui-card__body" aria-label="Loading courses">
          <Skeleton width="44%" />
          <Skeleton width="92%" height={32} />
          <Skeleton width="72%" />
        </div>
      )}
      {items && items.length === 0 && (
        <EmptyState
          title="You have no courses yet"
          description="Create your first course and build its curriculum one section at a time."
          action={<Link className="ui-button ui-button--primary" to="/instructor/courses/new">Create a course</Link>}
        />
      )}
      {items && items.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Category</th>
              <th>Price</th>
              <th>Status</th>
              <th>Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="instructor-course-table__course">
                    {c.thumbnailUrl ? (
                      <img className="instructor-course-table__thumbnail" src={c.thumbnailUrl} alt="" />
                    ) : (
                      <span className="instructor-course-table__thumbnail-placeholder" aria-hidden="true">L</span>
                    )}
                    <span className="instructor-course-table__title">{c.title}</span>
                  </div>
                </td>
                <td>{c.categoryName}</td>
                <td>{formatPrice(c.price, c.currency)}</td>
                <td>
                  <StatusBadge tone={
                    c.status === 'PUBLISHED' ? 'success'
                      : c.status === 'REJECTED' ? 'error'
                        : c.status === 'SUBMITTED' ? 'info'
                          : 'neutral'
                  }>
                    {c.status}
                  </StatusBadge>
                </td>
                <td className="instructor-course-table__date">
                  {c.updatedAt ? new Date(c.updatedAt).toLocaleString() : '—'}
                </td>
                <td>
                  <Link className="ui-button ui-button--secondary ui-button--sm" to={`/instructor/courses/${c.id}`}>
                    Edit course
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