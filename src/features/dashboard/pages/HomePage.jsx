import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import { CourseCard } from '../../courses'
import Avatar from '../../../shared/components/Avatar'
import { RatingBadge } from '../../../shared/components/Stars'
import {
  Alert,
  Button,
  EmptyState,
  Input,
  Skeleton,
} from '../../../shared/components/ui'
import '../styles/home.css'

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [featured, setFeatured] = useState(null)
  const [categories, setCategories] = useState([])
  const [instructors, setInstructors] = useState(null)
  const [featuredError, setFeaturedError] = useState('')
  const [categoriesError, setCategoriesError] = useState('')
  const [instructorsError, setInstructorsError] = useState('')
  const [resendMessage, setResendMessage] = useState(null)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    publicApi
      .get('/public/courses', { params: { size: 8 } })
      .then((res) => setFeatured(res.data.items))
      .catch(() => {
        setFeatured([])
        setFeaturedError('Featured courses could not be loaded.')
      })
    publicApi
      .get('/public/categories')
      .then((res) => setCategories(res.data))
      .catch(() => setCategoriesError('Categories could not be loaded.'))
    publicApi
      .get('/public/instructors')
      .then((res) => setInstructors(res.data.slice(0, 3)))
      .catch(() => {
        setInstructors([])
        setInstructorsError('Instructors could not be loaded.')
      })
  }, [])

  const submitSearch = (e) => {
    e.preventDefault()
    navigate(`/courses?q=${encodeURIComponent(search.trim())}`)
  }

  const resend = async () => {
    setResending(true)
    setResendMessage(null)
    try {
      await publicApi.post('/auth/resend-verification', { email: user.email })
      setResendMessage({
        tone: 'success',
        text: 'If a new link was needed, it has been sent. Please wait a minute between requests.',
      })
    } catch {
      setResendMessage({ tone: 'error', text: 'Could not send. Please try again later.' })
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="home-page">
      {user && !user.emailVerified && (
        <Alert tone="warning">
          <div>
            <strong>Please verify your email address.</strong>
            <div>Check your inbox so you can use every account feature.</div>
            <Button variant="ghost" size="sm" disabled={resending} onClick={resend}>
              {resending ? 'Sending...' : 'Resend verification link'}
            </Button>
            {resendMessage && (
              <Alert tone={resendMessage.tone}>{resendMessage.text}</Alert>
            )}
          </div>
        </Alert>
      )}

      <section className="home-hero">
        <div className="home-hero__copy">
          <p className="home-hero__eyebrow">
            {user ? `Welcome back, ${user.fullName}` : 'A clearer way to learn'}
          </p>
          <h1>Build practical skills at your own pace.</h1>
          <p className="home-hero__intro">
            Discover expert-led courses, learn through focused lessons, and keep your progress
            organized in one calm learning space.
          </p>
          <form className="home-search" onSubmit={submitSearch}>
            <Input
              aria-label="Search courses"
              placeholder="What do you want to learn?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={100}
            />
            <Button type="submit">Search courses</Button>
          </form>
          <div className="home-actions">
            <Link to="/courses">Browse all courses</Link>
            <Link to="/instructors">Meet the instructors</Link>
          </div>
        </div>
        <div className="home-hero__visual" aria-label="How Learnly works">
          <h2 className="home-hero__visual-title">Learning, organized</h2>
          <div className="home-focus-item">
            <span className="home-focus-item__number">1</span>
            <div>
              <strong>Choose your direction</strong>
              <span>Search by topic, category, level, or price.</span>
            </div>
          </div>
          <div className="home-focus-item">
            <span className="home-focus-item__number">2</span>
            <div>
              <strong>Learn in focused lessons</strong>
              <span>Move through video, PDF, and text content.</span>
            </div>
          </div>
          <div className="home-focus-item">
            <span className="home-focus-item__number">3</span>
            <div>
              <strong>Keep your progress</strong>
              <span>Resume where you stopped and track completion.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section__heading">
          <div>
            <h2>Explore by category</h2>
            <p>Start with a topic that matches your next goal.</p>
          </div>
        </div>
        {categoriesError && <Alert tone="error">{categoriesError}</Alert>}
        {categories.length > 0 && (
          <div className="home-category-list">
            {categories.map((category) => (
              <Link
                key={category.id}
                className="home-category"
                to={`/courses?category=${category.slug}`}
              >
                {category.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="home-section__heading">
          <div>
            <h2>Featured courses</h2>
            <p>Explore the newest courses currently available on Learnly.</p>
          </div>
          {featured && featured.length > 0 && <Link to="/courses">View all courses</Link>}
        </div>
        {featuredError && <Alert tone="error">{featuredError}</Alert>}
        {!featured && !featuredError && (
          <div className="home-course-grid" aria-label="Loading courses">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="ui-card">
                <Skeleton height={180} />
                <div className="ui-card__body">
                  <Skeleton width="72%" />
                  <Skeleton width="92%" height={24} />
                  <Skeleton width="45%" />
                </div>
              </div>
            ))}
          </div>
        )}
        {featured && featured.length === 0 && (
          <EmptyState
            title="No courses available yet"
            description="New courses will appear here when they are published."
          />
        )}
        {featured && featured.length > 0 && (
          <div className="home-course-grid">
            {featured.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="home-section__heading">
          <div>
            <h2>Learn from instructors</h2>
            <p>Meet the people sharing their knowledge on Learnly.</p>
          </div>
          <Link to="/instructors">View all instructors</Link>
        </div>
        {instructorsError && <Alert tone="error">{instructorsError}</Alert>}
        {!instructors && !instructorsError && (
          <div className="home-instructor-grid" aria-label="Loading instructors">
            {[1, 2, 3].map((item) => (
              <div key={item} className="ui-card ui-card__body">
                <Skeleton width={64} height={64} />
                <Skeleton width="65%" />
                <Skeleton width="90%" />
              </div>
            ))}
          </div>
        )}
        {instructors && instructors.length === 0 && (
          <EmptyState
            title="No instructors listed yet"
            description="Instructor profiles will appear here when they are available."
          />
        )}
        {instructors && instructors.length > 0 && (
          <div className="home-instructor-grid">
            {instructors.map((instructor) => (
              <Link
                key={instructor.id}
                className="home-instructor"
                to={`/instructors/${instructor.id}`}
              >
                <Avatar name={instructor.fullName} url={instructor.avatarUrl} size={64} />
                <div>
                  <strong>{instructor.fullName}</strong>
                  <span>{instructor.headline}</span>
                  <span>
                    <RatingBadge avg={instructor.avgRating} count={instructor.ratingCount} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="home-benefits">
        <article className="home-benefit">
          <h3>Learn at your pace</h3>
          <p>Resume lessons, keep your position, and return whenever your schedule allows.</p>
        </article>
        <article className="home-benefit">
          <h3>Focused lesson formats</h3>
          <p>Study with video, PDF, and text lessons designed for clear progression.</p>
        </article>
        <article className="home-benefit">
          <h3>Progress you can see</h3>
          <p>Understand what you have completed and what comes next in every course.</p>
        </article>
      </section>

      <section className="home-cta">
        <div>
          <h2>{user ? 'Continue your learning' : 'Ready to start learning?'}</h2>
          <p>
            {user
              ? 'Return to your learning dashboard and pick up where you left off.'
              : 'Create an account to enroll in courses and track your progress.'}
          </p>
        </div>
        <Link
          className="ui-button ui-button--primary ui-button--lg"
          to={user ? '/my-learning' : '/register'}
        >
          {user ? 'Go to my learning' : 'Create an account'}
        </Link>
      </section>
    </div>
  )
}