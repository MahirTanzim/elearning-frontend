import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../app/providers/useAuth'
import { Spinner } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

export default function OAuthSuccessPage() {
  const { completeOAuthLogin } = useAuth()
  const navigate = useNavigate()
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return // React dev mode runs effects twice
    handled.current = true

    const params = new URLSearchParams(window.location.hash.slice(1))
    const accessToken = params.get('accessToken')
    const refreshToken = params.get('refreshToken')

    // Remove the tokens from the address bar right away
    window.history.replaceState(null, '', window.location.pathname)

    if (accessToken && refreshToken) {
      completeOAuthLogin(accessToken, refreshToken).then(() => navigate('/', { replace: true }))
    } else {
      navigate('/login?error=oauth_failed', { replace: true })
    }
  }, [completeOAuthLogin, navigate])

  return (
    <AuthLayout title="Signing you in" subtitle="Completing your secure Google sign-in.">
      <div className="auth-loading">
        <Spinner label="Signing in" />
        <span>Signing you in...</span>
      </div>
    </AuthLayout>
  )
}