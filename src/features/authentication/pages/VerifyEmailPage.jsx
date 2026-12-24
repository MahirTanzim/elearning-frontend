import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import { Alert, Spinner } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const { reloadUser } = useAuth()
  const token = searchParams.get('token')
  const [status, setStatus] = useState(token ? 'verifying' : 'error')
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return // React dev mode runs effects twice; the token works only once
    handled.current = true

    if (!token) {
      return
    }

    publicApi
      .post('/auth/verify-email', { token })
      .then(() => {
        setStatus('success')
        reloadUser()
      })
      .catch(() => setStatus('error'))
  }, [token, reloadUser])

  return (
    <AuthLayout
      title="Email verification"
      subtitle="We are checking the secure link from your email."
      footer={<Link to="/">Go to home</Link>}
    >
      {status === 'verifying' && (
        <div className="auth-loading">
          <Spinner label="Verifying email" />
          <span>Verifying your email...</span>
        </div>
      )}
      {status === 'success' && (
        <Alert tone="success">Your email is verified. Thank you!</Alert>
      )}
      {status === 'error' && (
        <Alert tone="error">This link is invalid, expired, or was already used.</Alert>
      )}
    </AuthLayout>
  )
}