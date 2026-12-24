import { useState } from 'react'
import { Link } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import { Alert, Button, Field, Input } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await publicApi.post('/auth/forgot-password', { email })
      setSent(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="We have sent instructions if an account exists for that address."
        footer={<Link to="/login">Back to sign in</Link>}
      >
        <div className="auth-success">
          <Alert tone="success">
            If an account exists for that address, a password reset link is on its way.
          </Alert>
          <Link className="ui-button ui-button--secondary" to="/login">Return to sign in</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we will send a secure reset link."
      footer={<Link to="/login">Back to sign in</Link>}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field label="Email" htmlFor="forgot-email">
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <div className="auth-form__actions">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send reset link'}
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}