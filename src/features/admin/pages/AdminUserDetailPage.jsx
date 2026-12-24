import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import Avatar from '../../../shared/components/Avatar'

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

export default function AdminUserDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [message, setMessage] = useState(null)
  const [reason, setReason] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/admin/users/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setMessage({ ok: false, text: errorText(err) }))
  }, [id])

  async function run(action, successText) {
    setMessage(null)
    setBusy(true)
    try {
      const res = await action()
      setData(res.data)
      setReason('')
      setConfirmEmail('')
      setMessage({ ok: true, text: successText })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  if (!data) {
    return (
      <div>
        {message ? <p style={{ color: 'red' }}>{message.text}</p> : <p>Loading...</p>}
        <Link to="/admin/users">Back to users</Link>
      </div>
    )
  }

  const u = data.user
  const isAdmin = u.roles.includes('ADMIN')
  const reasonOk = reason.trim().length >= 10

  return (
    <div>
      <h1>Manage user</h1>
      <p>
        <Link to="/admin/users">Back to users</Link>
      </p>

      {message && <p style={{ color: message.ok ? 'green' : 'red' }}>{message.text}</p>}

      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <Avatar name={u.fullName} url={u.avatarUrl} size={80} />
        <div>
          <h2 style={{ margin: 0 }}>{u.fullName}</h2>
          <div>{u.email} {u.emailVerified ? '(verified)' : '(not verified)'}</div>
          <div>Roles: {u.roles.join(', ')} | Sign-in: {u.authProvider}</div>
          <div>Joined: {u.createdAt ? new Date(u.createdAt).toLocaleString() : ''}</div>
        </div>
      </div>

      <h3>
        Status: {u.status}
        {data.instructorStatus && <> | Instructor: {data.instructorStatus}</>}
      </h3>
      {data.statusReason && (
        <p>
          Last reason: {data.statusReason}{' '}
          {data.statusChangedAt && <small>({new Date(data.statusChangedAt).toLocaleString()})</small>}
        </p>
      )}

      <ul>
        <li>Enrollments: {data.enrollmentCount}</li>
        <li>Paid orders: {data.paidOrderCount}</li>
        <li>Courses created: {data.courseCount}</li>
        <li>Reviews written: {data.reviewCount}</li>
        {data.instructorProfileId && data.instructorStatus === 'APPROVED' && (
          <li>
            <Link to={`/instructors/${data.instructorProfileId}`}>Public instructor page</Link>
          </li>
        )}
      </ul>

      {isAdmin && <p>Admin accounts cannot be changed here.</p>}
      {u.status === 'DELETED' && <p>This account is deleted and cannot be changed.</p>}

      {!isAdmin && u.status !== 'DELETED' && (
        <>
          <h3>Actions</h3>
          <p>Reason (at least 10 characters, sent to the user by email):</p>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} cols={50} maxLength={1000} />

          <p>
            {u.status === 'ACTIVE' && (
              <button
                disabled={busy || !reasonOk}
                onClick={() => run(() => api.post(`/admin/users/${id}/ban`, { reason }), 'User banned.')}
              >
                Ban user
              </button>
            )}
            {u.status === 'BANNED' && (
              <button disabled={busy} onClick={() => run(() => api.post(`/admin/users/${id}/unban`), 'User unbanned.')}>
                Unban user
              </button>
            )}{' '}
            {data.instructorStatus === 'APPROVED' && (
              <button
                disabled={busy || !reasonOk}
                onClick={() =>
                  run(() => api.post(`/admin/users/${id}/suspend-instructor`, { reason }), 'Instructor suspended.')
                }
              >
                Suspend instructor
              </button>
            )}
            {data.instructorStatus === 'SUSPENDED' && (
              <button
                disabled={busy}
                onClick={() => run(() => api.post(`/admin/users/${id}/reinstate-instructor`), 'Instructor reinstated.')}
              >
                Reinstate instructor
              </button>
            )}
          </p>

          <h3>Delete account</h3>
          <p>
            This erases the person's name, email, password, photo and any instructor documents. Orders and
            enrollments are kept. It cannot be undone.
          </p>
          <p>
            Type <b>{u.email}</b> to confirm:{' '}
            <input value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} size={30} />
          </p>
          <button
            disabled={busy || !reasonOk || confirmEmail !== u.email}
            onClick={() =>
              run(() => api.delete(`/admin/users/${id}`, { params: { reason } }), 'Account deleted.')
            }
          >
            Delete account
          </button>
        </>
      )}
    </div>
  )
}