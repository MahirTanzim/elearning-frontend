import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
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

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']

export default function AdminApplicationsPage() {
  const [status, setStatus] = useState('PENDING')
  const [itemsState, setItemsState] = useState({ key: '', items: null, error: '' })
  const items = itemsState.key === status ? itemsState.items : null
  const error = itemsState.key === status ? itemsState.error : ''

  useEffect(() => {
    api
      .get('/admin/instructor-applications', { params: { status } })
      .then((res) => setItemsState({ key: status, items: res.data, error: '' }))
      .catch(() => setItemsState({
        key: status,
        items: null,
        error: 'Could not load applications.',
      }))
  }, [status])

  return (
    <div className="admin-page admin-list-page">
      <header className="admin-list-page__header">
        <div>
          <h1>Instructor applications</h1>
          <p>Review applicant profiles, qualifications, and supporting documents.</p>
        </div>
        <Link className="ui-button ui-button--secondary" to="/admin">Back to admin</Link>
      </header>

      <section className="admin-filter-bar" aria-label="Application filters">
        <Field label="Application status" htmlFor="application-status">
          <Select
            id="application-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUSES.map((item) => <option key={item}>{item}</option>)}
          </Select>
        </Field>
      </section>

      {error && <Alert tone="error">{error}</Alert>}
      {!items && !error && (
        <div className="ui-card ui-card__body" aria-label="Loading applications">
          <Skeleton width="42%" />
          <Skeleton width="90%" height={32} />
          <Skeleton width="70%" />
        </div>
      )}
      {items && items.length === 0 && (
        <EmptyState
          title="No applications in this status"
          description="Choose another status to review existing applications."
        />
      )}
      {items && items.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Email</th>
              <th>Headline</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                <td className="admin-table__primary">{a.fullName}</td>
                <td className="admin-table__secondary">{a.email}</td>
                <td>{a.headline}</td>
                <td className="admin-table__date">
                  {a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '—'}
                </td>
                <td>
                  <StatusBadge
                    tone={
                      status === 'APPROVED' ? 'success'
                        : status === 'REJECTED' || status === 'SUSPENDED' ? 'error'
                          : status === 'PENDING' ? 'info'
                            : 'neutral'
                    }
                  >
                    {status}
                  </StatusBadge>
                </td>
                <td>
                  <Link
                    className="ui-button ui-button--secondary ui-button--sm"
                    to={`/admin/instructor-applications/${a.id}`}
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