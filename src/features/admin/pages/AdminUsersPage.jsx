import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Table,
} from '../../../shared/components/ui'
import '../styles/admin.css'

const PAGE_SIZE = 20

export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const role = params.get('role') || ''
  const status = params.get('status') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)
  const requestKey = [q, role, status, page].join('|')

  const [searchState, setSearchState] = useState({ q, value: q })
  const [dataState, setDataState] = useState({ key: '', data: null, error: '' })
  const search = searchState.q === q ? searchState.value : q
  const data = dataState.key === requestKey ? dataState.data : null
  const error = dataState.key === requestKey ? dataState.error : ''

  useEffect(() => {
    let ignore = false
    api
      .get('/admin/users', { params: { q, role, status, page, size: PAGE_SIZE } })
      .then((res) => {
        if (!ignore) setDataState({ key: requestKey, data: res.data, error: '' })
      })
      .catch(() => {
        if (!ignore) setDataState({
          key: requestKey,
          data: null,
          error: 'Could not load users.',
        })
      })
    return () => {
      ignore = true
    }
  }, [q, role, status, page, requestKey])

  // every filter change goes back to the first page
  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value == null || (key === 'page' && value === 0)) next.delete(key)
      else next.set(key, String(value))
    })
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  return (
    <div className="admin-page admin-list-page">
      <header className="admin-list-page__header">
        <div>
          <h1>User management</h1>
          <p>Search accounts and review access, roles, and account status.</p>
        </div>
        <Link className="ui-button ui-button--secondary" to="/admin">Back to admin</Link>
      </header>

      <form
        className="admin-filter-bar"
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: search.trim() })
        }}
      >
        <div className="admin-filter-bar__search">
          <Field label="Search users" htmlFor="user-search">
            <Input
              id="user-search"
              placeholder="Search name or email"
              value={search}
              onChange={(e) => setSearchState({ q, value: e.target.value })}
              maxLength={100}
            />
          </Field>
        </div>
        <Field label="Role" htmlFor="user-role">
          <Select
            id="user-role"
            value={role}
            onChange={(e) => update({ role: e.target.value })}
          >
            <option value="">All roles</option>
            <option>LEARNER</option>
            <option>INSTRUCTOR</option>
            <option>ADMIN</option>
          </Select>
        </Field>
        <Field label="Status" htmlFor="user-status">
          <Select
            id="user-status"
            value={status}
            onChange={(e) => update({ status: e.target.value })}
          >
            <option value="">Active and banned</option>
            <option>ACTIVE</option>
            <option>BANNED</option>
            <option>DELETED</option>
          </Select>
        </Field>
        <Button type="submit">Search users</Button>
      </form>

      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && (
        <div className="ui-card ui-card__body" aria-label="Loading users">
          <Skeleton width="42%" />
          <Skeleton width="90%" height={32} />
          <Skeleton width="70%" />
        </div>
      )}
      {data && data.items.length === 0 && (
        <EmptyState
          title="No users match"
          description="Try another search or clear a role or status filter."
        />
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="admin-list-page__header">
            <p><strong>{data.totalElements}</strong> users found</p>
          </div>
          <Table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td className="admin-table__primary">{u.fullName}</td>
                  <td className="admin-table__secondary">
                    {u.email} {!u.emailVerified && <span> · unverified</span>}
                  </td>
                  <td>{u.roles.join(', ')}</td>
                  <td>
                    <StatusBadge
                      tone={
                        u.status === 'ACTIVE' ? 'success'
                          : u.status === 'BANNED' ? 'error'
                            : 'neutral'
                      }
                    >
                      {u.status}
                    </StatusBadge>
                  </td>
                  <td className="admin-table__date">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    <Link
                      className="ui-button ui-button--secondary ui-button--sm"
                      to={`/admin/users/${u.id}`}
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}

      {data && data.totalPages > 1 && (
        <div className="admin-pagination">
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onPrevious={() => update({ page: page - 1 })}
            onNext={() => update({ page: page + 1 })}
          />
        </div>
      )}
    </div>
  )
}