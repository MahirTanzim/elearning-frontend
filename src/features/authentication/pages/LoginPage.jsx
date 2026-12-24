import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../../app/providers/useAuth'
import { Alert, Button, Field, Input } from '../../../shared/components/ui'
import AuthLayout from '../components/AuthLayout'

const urlErrors = {
    oauth_failed: 'Google login failed. Please try again.',
    email_not_verified: 'Your Google email is not verified.',
    account_not_active: 'This account is not active.',
}

export default function LoginPage() {
    const { login } = useAuth()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState(urlErrors[searchParams.get('error')] || '')
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)
        try {
            await login(email, password)
            navigate('/')
        } catch (err) {
            const status = err.response?.status
            if (status === 401) setError('Invalid email or password.')
            else if (status === 403) setError('This account is not active.')
            else setError('Something went wrong. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Sign in to continue your courses and keep your progress."
            footer={
                <>
                    New to Learnly? <Link to="/register">Create an account</Link>
                </>
            }
        >
            {error && <Alert tone="error">{error}</Alert>}
            <form className="auth-form" onSubmit={handleSubmit}>
                <Field label="Email" htmlFor="login-email">
                    <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />
                </Field>
                <Field label="Password" htmlFor="login-password">
                    <Input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </Field>
                <div className="auth-form__row">
                    <span />
                    <Link to="/forgot-password">Forgot password?</Link>
                </div>
                <div className="auth-form__actions">
                    <Button type="submit" size="lg" disabled={submitting}>
                        {submitting ? 'Signing in...' : 'Sign in'}
                    </Button>
                </div>
            </form>

            <div className="auth-divider">or</div>
            <a className="auth-google" href="http://localhost:9090/oauth2/authorization/google">
                Continue with Google
            </a>
        </AuthLayout>
    )
}