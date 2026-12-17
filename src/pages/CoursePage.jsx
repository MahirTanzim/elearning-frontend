import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { publicApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Avatar from '../components/Avatar'
import { LEVEL_LABELS, formatClock, formatPrice, formatTotal } from '../utils/format'

function PreviewLesson({ lesson, user }) {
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
      setMessage('Could not open this preview.')
    }
  }

  const canOpen = lesson.hasFile && lesson.type !== 'TEXT'

  return (
    <li>
      [{lesson.type}] {lesson.title}{' '}
      {lesson.durationSeconds ? `(${formatClock(lesson.durationSeconds)}) ` : ''}
      {lesson.freePreview ? <b>Free preview </b> : <span title="Included after enrolling">locked </span>}
      {lesson.freePreview && canOpen && (user ? (
        <button onClick={open}>{lesson.type === 'VIDEO' ? 'Watch' : 'Open'}</button>
      ) : (
        <Link to="/login">Log in to {lesson.type === 'VIDEO' ? 'watch' : 'open'}</Link>
      ))}
      {message && <span style={{ color: 'red' }}> {message}</span>}
      {lesson.previewText && (
        <details>
          <summary>Read the preview</summary>
          <div style={{ whiteSpace: 'pre-wrap' }}>{lesson.previewText}</div>
        </details>
      )}
      {videoUrl && (
        <div>
          <video src={videoUrl} controls width="480" />
        </div>
      )}
    </li>
  )
}

export default function CoursePage() {
  const { slug } = useParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setCourse(null)
    setError('')
    publicApi
      .get(`/public/courses/${slug}`)
      .then((res) => setCourse(res.data))
      .catch((err) =>
        setError(err.response?.status === 404 ? 'This course was not found.' : 'Could not load the course.')
      )
  }, [slug])

  if (error) {
    return (
      <div>
        <p style={{ color: 'red' }}>{error}</p>
        <Link to="/courses">All courses</Link>
      </div>
    )
  }
  if (!course) return <p>Loading...</p>

  return (
    <div>
      <p>
        <Link to="/courses">All courses</Link> | <Link to={`/courses?category=${course.categorySlug}`}>{course.categoryName}</Link>
      </p>

      <h1>{course.title}</h1>
      <p>{course.subtitle}</p>
      <p>
        {LEVEL_LABELS[course.level] || course.level} | {course.language} | {course.sectionCount}{' '}
        {course.sectionCount === 1 ? 'section' : 'sections'} | {course.lessonCount}{' '}
        {course.lessonCount === 1 ? 'lesson' : 'lessons'}
        {course.totalDurationSeconds > 0 && ` | ${formatTotal(course.totalDurationSeconds)} of video`}
      </p>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ maxWidth: 600 }}>
          {course.thumbnailUrl && <img src={course.thumbnailUrl} alt="" width={480} style={{ display: 'block' }} />}

          <h2>About this course</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{course.description}</p>

          {course.whatYouLearn.length > 0 && (
            <>
              <h2>What you will learn</h2>
              <ul>
                {course.whatYouLearn.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}

          {course.requirements.length > 0 && (
            <>
              <h2>Requirements</h2>
              <ul>
                {course.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}

          <h2>Curriculum</h2>
          {course.sections.map((s, i) => (
            <div key={s.id}>
              <h3>
                Section {i + 1}: {s.title}
              </h3>
              <ul>
                {s.lessons.map((l) => (
                  <PreviewLesson key={l.id} lesson={l} user={user} />
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div style={{ border: '1px solid #ccc', padding: 16, alignSelf: 'flex-start', minWidth: 220 }}>
          <h2 style={{ marginTop: 0 }}>{formatPrice(course.price, course.currency)}</h2>
          <button disabled>Enroll (coming soon)</button>
          <p>Enrolling opens in the next phase.</p>
        </div>
      </div>

      <h2>Your instructor</h2>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Avatar name={course.instructor.fullName} url={course.instructor.avatarUrl} size={64} />
        <div>
          <Link to={`/instructors/${course.instructor.id}`}>
            <b>{course.instructor.fullName}</b>
          </Link>
          <div>{course.instructor.headline}</div>
          <div>{course.instructor.expertise}</div>
        </div>
      </div>
    </div>
  )
}