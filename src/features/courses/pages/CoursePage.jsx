import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { publicApi } from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import Avatar from '../../../shared/components/Avatar'
import { LEVEL_LABELS, formatClock, formatPrice, formatTotal } from '../../../shared/utils/format'
import { ReviewsSection } from '../../reviews'
import { RatingBadge } from '../../../shared/components/Stars'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Skeleton,
  StatusBadge,
} from '../../../shared/components/ui'
import '../styles/course-detail.css'

function PreviewLesson({ lesson, user, enrolled }) {
  const [videoUrl, setVideoUrl] = useState(null)
  const [message, setMessage] = useState('')

  const open = async () => {
    setMessage('')
    try {
      const res = await api.get(`/lessons/${lesson.id}/file-url`)
      if (lesson.type === 'PDF') {
        window.open(res.data.url, '_blank', 'noopener')
      } else {
        setVideoUrl(res.data.url)
      }
    } catch {
      setMessage('Could not open this lesson.')
    }
  }

  const hasOpenableFile = lesson.hasFile && lesson.type !== 'TEXT'
  const allowed = lesson.freePreview || enrolled

  return (
    <article className="course-curriculum__lesson">
      <div className="course-curriculum__lesson-head">
        <div>
          <p className="course-curriculum__lesson-title">{lesson.title}</p>
          <div className="course-curriculum__lesson-meta">
            <StatusBadge>{lesson.type}</StatusBadge>
            {lesson.durationSeconds && <span>{formatClock(lesson.durationSeconds)}</span>}
            <span>
              {lesson.freePreview ? 'Free preview' : enrolled ? 'Included' : 'Locked'}
            </span>
          </div>
        </div>
        <div className="course-curriculum__lesson-actions">
          {hasOpenableFile && allowed && (user ? (
            <Button size="sm" variant="secondary" onClick={open}>
              {lesson.type === 'VIDEO' ? 'Watch preview' : 'Open lesson'}
            </Button>
          ) : (
            <Link className="ui-button ui-button--secondary ui-button--sm" to="/login">
              Log in to {lesson.type === 'VIDEO' ? 'watch' : 'open'}
            </Link>
          ))}
        </div>
      </div>
      {message && <Alert tone="error">{message}</Alert>}
      {lesson.previewText && (
        <details>
          <summary>Read the preview</summary>
          <div>{lesson.previewText}</div>
        </details>
      )}
      {videoUrl && (
        <video className="course-curriculum__video" src={videoUrl} controls />
      )}
    </article>
  )
}

export default function CoursePage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [courseState, setCourseState] = useState({ slug: '', course: null, error: '' })
  const [enrollmentState, setEnrollmentState] = useState({ key: '', enrolled: false })
  const [busy, setBusy] = useState(false)
  const [buyMessage, setBuyMessage] = useState('')
  const course = courseState.slug === slug ? courseState.course : null
  const error = courseState.slug === slug ? courseState.error : ''
  const enrollmentKey = user && course ? `${user.id}:${course.id}` : ''
  const enrolled = enrollmentState.key === enrollmentKey && enrollmentState.enrolled

  useEffect(() => {
    publicApi
      .get(`/public/courses/${slug}`)
      .then((res) => setCourseState({ slug, course: res.data, error: '' }))
      .catch((err) =>
        setCourseState({
          slug,
          course: null,
          error: err.response?.status === 404 ? 'This course was not found.' : 'Could not load the course.',
        })
      )
  }, [slug])

  // does this logged-in learner already own the course?
  useEffect(() => {
    if (!user || !course) {
      return
    }
    api
      .get('/me/enrollments')
      .then((res) =>
        setEnrollmentState({
          key: enrollmentKey,
          enrolled: res.data.some((e) => e.courseId === course.id),
        })
      )
      .catch(() => setEnrollmentState({ key: enrollmentKey, enrolled: false }))
  }, [user, course, enrollmentKey])

  const enroll = async () => {
    if (!user) {
      navigate('/login')
      return
    }
    setBusy(true)
    setBuyMessage('')
    try {
      const res = await api.post('/orders', { courseId: course.id })
      if (res.data.status === 'ENROLLED') {
        navigate('/my-learning')
      } else {
        window.location.assign(res.data.paymentUrl) // fake page now, the real gateway later
      }
    } catch (err) {
      setBuyMessage(err.response?.data?.message || 'Could not start checkout. Please try again.')
      setBusy(false)
    }
  }

  if (error) {
    return (
      <div className="course-page">
        <Alert tone="error">{error}</Alert>
        <Link to="/courses">All courses</Link>
      </div>
    )
  }
  if (!course) {
    return (
      <div className="course-page" aria-label="Loading course">
        <Skeleton height={48} width="58%" />
        <Skeleton height={320} />
        <Skeleton height={220} />
      </div>
    )
  }

  const isFree = Number(course.price) === 0

  return (
    <div className="course-page">
      <nav className="course-page__breadcrumb" aria-label="Breadcrumb">
        <Link to="/courses">All courses</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/courses?category=${course.categorySlug}`}>{course.categoryName}</Link>
      </nav>

      <section className="course-page__hero">
        <div>
          <StatusBadge tone="info">{LEVEL_LABELS[course.level] || course.level}</StatusBadge>
          <h1>{course.title}</h1>
          {course.subtitle && <p className="course-page__subtitle">{course.subtitle}</p>}
          <div className="course-page__rating">
            <RatingBadge avg={course.avgRating} count={course.ratingCount} />
          </div>
          <div className="course-page__meta">
            <span>{course.language}</span>
            <span>{course.sectionCount} {course.sectionCount === 1 ? 'section' : 'sections'}</span>
            <span>{course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}</span>
            {course.totalDurationSeconds > 0 && (
              <span>{formatTotal(course.totalDurationSeconds)} of video</span>
            )}
          </div>
        </div>
        {course.thumbnailUrl && (
          <div className="course-page__hero-media">
            <img src={course.thumbnailUrl} alt={`${course.title} course thumbnail`} />
          </div>
        )}
      </section>

      <div className="course-page__layout">
        <div className="course-page__content">
          <section className="course-page__section">
            <h2>About this course</h2>
            <p className="course-page__description">{course.description}</p>
          </section>

          {course.whatYouLearn.length > 0 && (
            <section className="course-page__section">
              <h2>What you will learn</h2>
              <ul className="course-page__list">
                {course.whatYouLearn.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {course.requirements.length > 0 && (
            <section className="course-page__section">
              <h2>Requirements</h2>
              <ul className="course-page__list">
                {course.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="course-page__section">
            <h2>Curriculum</h2>
            {course.sections.length === 0 && (
              <EmptyState
                title="Curriculum coming soon"
                description="This course does not have published lessons yet."
              />
            )}
            <div className="course-page__curriculum">
              {course.sections.map((section, index) => (
                <details className="course-curriculum__section" key={section.id} open={index === 0}>
                  <summary>
                    Section {index + 1}: {section.title}
                  </summary>
                  <div className="course-curriculum__section-body">
                    {section.lessons.map((lesson) => (
                      <PreviewLesson
                        key={lesson.id}
                        lesson={lesson}
                        user={user}
                        enrolled={enrolled}
                      />
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section className="course-page__section">
            <h2>Your instructor</h2>
            <div className="course-page__instructor">
              <Avatar
                name={course.instructor.fullName}
                url={course.instructor.avatarUrl}
                size={72}
              />
              <div>
                <h3>
                  <Link to={`/instructors/${course.instructor.id}`}>
                    {course.instructor.fullName}
                  </Link>
                </h3>
                <p>{course.instructor.headline}</p>
                <p>{course.instructor.expertise}</p>
                <div className="course-page__instructor-rating">
                  <RatingBadge
                    avg={course.instructor.avgRating}
                    count={course.instructor.ratingCount}
                  />
                </div>
              </div>
            </div>
          </section>

          <ReviewsSection kind="courses" targetId={course.id} />
        </div>

        <aside className="course-page__side">
          <Card className="course-page__purchase">
            <p className="course-page__price">{formatPrice(course.price, course.currency)}</p>
            {enrolled ? (
              <>
                <p><strong>You are enrolled.</strong></p>
                <Link className="ui-button ui-button--primary" to={`/learn/${course.id}`}>
                  Continue learning
                </Link>
              </>
            ) : (
              <>
                <Button size="lg" onClick={enroll} disabled={busy}>
                  {busy ? 'Please wait...' : isFree ? 'Enroll for free' : 'Buy now'}
                </Button>
                {!user && <p>You will be asked to sign in before continuing.</p>}
                {buyMessage && <Alert tone="error">{buyMessage}</Alert>}
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  )
}