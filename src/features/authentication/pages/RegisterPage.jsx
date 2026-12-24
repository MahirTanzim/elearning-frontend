import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../app/providers/useAuth'
import { Alert, Button, Field, Input } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(fullName, email, password)
      navigate('/')
    } catch (err) {
      const status = err.response?.status
      if (status === 409) setError('This email is already registered.')
      else if (status === 400) setError('Please check your input. The password needs 8-72 characters.')
      else setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start discovering courses and keep every lesson organized."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      {error && <Alert tone="error">{error}</Alert>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field label="Full name" htmlFor="register-name">
          <Input
            id="register-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </Field>
        <Field label="Email" htmlFor="register-email">
          <Input
            id="register-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <Field label="Password" htmlFor="register-password" hint="Use 8–72 characters.">
          <Input
            id="register-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
        </Field>
        <div className="auth-form__actions">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}