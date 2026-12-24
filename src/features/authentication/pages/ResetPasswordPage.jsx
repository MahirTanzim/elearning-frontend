import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import { Alert, Button, Field, Input } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await publicApi.post('/auth/reset-password', { token, newPassword: password })
      setDone(true)
    } catch (err) {
      if (err.response?.status === 400) {
        setError('This link is invalid or expired, or the password is too short (8-72 characters).')
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout
        title="Reset link unavailable"
        subtitle="This link does not contain a reset token."
        footer={<Link to="/forgot-password">Request a new link</Link>}
      >
        <Alert tone="error">Missing reset token.</Alert>
      </AuthLayout>
    )
  }

  if (done) {
    return (
      <AuthLayout
        title="Password changed"
        subtitle="Your account is ready to use with the new password."
        footer={<Link to="/login">Go to sign in</Link>}
      >
        <div className="auth-success">
          <Alert tone="success">You can now sign in with your new password.</Alert>
          <Link className="ui-button ui-button--primary" to="/login">Go to sign in</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Use 8–72 characters and confirm it below."
      footer={<Link to="/forgot-password">Request a new link</Link>}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field label="New password" htmlFor="reset-password">
          <Input
            id="reset-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Repeat password" htmlFor="reset-confirm">
          <Input
            id="reset-confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        <div className="auth-form__actions">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? 'Saving...' : 'Change password'}
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}