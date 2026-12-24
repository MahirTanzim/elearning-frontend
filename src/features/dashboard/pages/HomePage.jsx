import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/AuthProvider'
import { CourseCard } from '../../courses'

export default function HomePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [featured, setFeatured] = useState(null)
  const [categories, setCategories] = useState([])
  const [resendMessage, setResendMessage] = useState('')

  useEffect(() => {
    publicApi
      .get('/public/courses', { params: { size: 8 } })
      .then((res) => setFeatured(res.data.items))
      .catch(() => setFeatured([]))
    publicApi.get('/public/categories').then((res) => setCategories(res.data)).catch(() => { })
  }, [])

  const submitSearch = (e) => {
    e.preventDefault()
    navigate(`/courses?q=${encodeURIComponent(search.trim())}`)
  }

  const resend = async () => {
    try {
      await publicApi.post('/auth/resend-verification', { email: user.email })
      setResendMessage('If a new link was needed, it has been sent. Please wait a minute between requests.')
    } catch {
      setResendMessage('Could not send. Please try again later.')
    }
  }

  return (
    <div>
      <h1>E-Learning Platform</h1>

      <p>
        <Link to="/courses">All courses</Link> | <Link to="/instructors">Instructors</Link>
        {user ? (
          <>

            {' | '}
            <Link to="/my-learning">My learning</Link>
            {' | '}
            <Link to="/profile">My profile</Link>
            {!user.roles.includes('INSTRUCTOR') && (
              <>
                {' | '}
                <Link to="/become-instructor">Become an instructor</Link>
              </>
            )}
            {user.roles.includes('INSTRUCTOR') && (
              <>
                {' | '}
                <Link to="/instructor/courses">My courses</Link>
              </>
            )}
            {user.roles.includes('ADMIN') && (
              <>
                {' | '}
                <Link to="/admin">Admin</Link>
              </>
            )}
            {' | '}
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            {' | '}
            <Link to="/login">Login</Link> | <Link to="/register">Register</Link>
          </>
        )}
      </p>

      {user && !user.emailVerified && (
        <div style={{ background: '#fff3cd', padding: 8, marginBottom: 12 }}>
          Please verify your email address. Check your inbox.{' '}
          <button onClick={resend}>Resend link</button>
          {resendMessage && <div>{resendMessage}</div>}
        </div>
      )}
      {user && <p>Welcome, {user.fullName}</p>}

      <h2>Find your next course</h2>
      <form onSubmit={submitSearch}>
        <input
          placeholder="What do you want to learn?"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          size={40}
        />{' '}
        <button type="submit">Search</button>
      </form>

      {categories.length > 0 && (
        <p>
          Browse by category:{' '}
          {categories.map((c) => (
            <span key={c.id}>
              <Link to={`/courses?category=${c.slug}`}>{c.name}</Link>{' | '}
            </span>
          ))}
        </p>
      )}

      <h2>Newest courses</h2>
      {!featured && <p>Loading...</p>}
      {featured && featured.length === 0 && <p>No courses yet.</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {featured && featured.map((c) => <CourseCard key={c.id} course={c} />)}
      </div>
      {featured && featured.length > 0 && (
        <p>
          <Link to="/courses">See all courses</Link>
        </p>
      )}
    </div>
  )
}