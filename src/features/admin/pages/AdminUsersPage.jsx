import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'

const PAGE_SIZE = 20

export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const role = params.get('role') || ''
  const status = params.get('status') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [search, setSearch] = useState(q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setSearch(q)
  }, [q])

  useEffect(() => {
    let ignore = false
    setError('')
    api
      .get('/admin/users', { params: { q, role, status, page, size: PAGE_SIZE } })
      .then((res) => {
        if (!ignore) setData(res.data)
      })
      .catch(() => {
        if (!ignore) setError('Could not load users.')
      })
    return () => {
      ignore = true
    }
  }, [q, role, status, page])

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
    <div>
      <h1>Users</h1>
      <p>
        <Link to="/admin">Back</Link>
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: search.trim() })
        }}
      >
        <input
          placeholder="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          size={30}
        />{' '}
        <button type="submit">Search</button>{' '}
        <select value={role} onChange={(e) => update({ role: e.target.value })}>
          <option value="">All roles</option>
          <option>LEARNER</option>
          <option>INSTRUCTOR</option>
          <option>ADMIN</option>
        </select>{' '}
        <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Active and banned</option>
          <option>ACTIVE</option>
          <option>BANNED</option>
          <option>DELETED</option>
        </select>
      </form>

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!data && !error && <p>Loading...</p>}
      {data && <p>{data.totalElements} users</p>}
      {data && data.items.length === 0 && <p>No users match.</p>}

      {data && data.items.length > 0 && (
        <table border="1" cellPadding="6">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Roles</th>
              <th>Status</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>
                  {u.email} {!u.emailVerified && <small>(unverified)</small>}
                </td>
                <td>{u.roles.join(', ')}</td>
                <td>{u.status}</td>
                <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}</td>
                <td>
                  <Link to={`/admin/users/${u.id}`}>Manage</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {data && data.totalPages > 1 && (
        <p>
          <button disabled={page <= 0} onClick={() => update({ page: page - 1 })}>Previous</button> Page{' '}
          {data.page + 1} of {data.totalPages}{' '}
          <button disabled={page >= data.totalPages - 1} onClick={() => update({ page: page + 1 })}>Next</button>
        </p>
      )}
    </div>
  )
}