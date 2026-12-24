import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import Avatar from '../../../shared/components/Avatar'
import {
  Alert,
  Button,
  Field,
  Input,
  StatusBadge,
} from '../../../shared/components/ui'
import '../styles/profile.css'

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

export default function ProfilePage() {
  const { user, reloadUser } = useAuth()
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  const upload = async (file) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ ok: false, text: 'Image is too large (max 2 MB).' })
      return
    }
    const formData = new FormData()
    formData.append('file', file)

    setBusy(true)
    setMessage(null)
    try {
      await api.post('/me/avatar', formData)
      await reloadUser()
      setMessage({ ok: true, text: 'Photo updated.' })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await api.delete('/me/avatar')
      await reloadUser()
      setMessage({ ok: true, text: 'Photo removed.' })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="profile-page">
      <header className="profile-page__header">
        <h1>My profile</h1>
        <p>Manage the photo and account details associated with Learnly.</p>
      </header>

      {message && <Alert tone={message.ok ? 'success' : 'error'}>{message.text}</Alert>}

      <div className="profile-page__grid">
        <section className="profile-page__avatar-card">
          <Avatar name={user.fullName} url={user.avatarUrl} size={112} />
          <div>
            <h2>Profile photo</h2>
            <p>PNG or JPG, up to 2 MB.</p>
          </div>
          <div className="profile-page__upload">
            <Field label="Choose a photo" htmlFor="profile-photo">
              <Input
                id="profile-photo"
                type="file"
                accept=".png,.jpg,.jpeg"
                disabled={busy}
                onChange={(e) => {
                  upload(e.target.files[0])
                  e.target.value = ''
                }}
              />
            </Field>
            <Button variant="ghost" onClick={remove} disabled={busy}>Remove photo</Button>
          </div>
        </section>

        <section className="profile-page__details">
          <h2>Account details</h2>
          <div className="profile-page__detail">
            <span>Name</span>
            <strong>{user.fullName}</strong>
          </div>
          <div className="profile-page__detail">
            <span>Email</span>
            <strong>{user.email}</strong>
          </div>
          <div className="profile-page__detail">
            <span>Roles</span>
            <div className="profile-page__roles">
              {user.roles.map((role) => (
                <StatusBadge key={role} tone="info">{role}</StatusBadge>
              ))}
            </div>
          </div>
          <Link className="ui-button ui-button--secondary" to="/">Back to home</Link>
        </section>
      </div>
    </div>
  )
}