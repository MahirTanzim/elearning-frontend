import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { formatClock } from '../../../shared/utils/format'
import {
  Alert,
  Button,
  EmptyState,
  Progress,
  Skeleton,
  StatusBadge,
} from '../../../shared/components/ui'
import '../styles/learn.css'

const SAVE_EVERY_MS = 15000

// Plays a video, saves the position, and recovers when the temporary link expires.
// It is created with key={lesson.id}, so every lesson gets a fresh player.
function VideoPlayer({ lesson, onCompleted }) {
  const videoRef = useRef(null)
  const lastSavedAt = useRef(0)
  const lastTime = useRef(lesson.positionSeconds)
  const resumeAt = useRef(lesson.positionSeconds)
  const retries = useRef(0)
  const [url, setUrl] = useState(null)
  const [error, setError] = useState('')

  const fetchLink = useCallback(async () => {
    const res = await api.get(`/lessons/${lesson.id}/file-url`)
    return res.data.url
  }, [lesson.id])

  const save = useCallback((seconds) => {
    api.put(`/learn/lessons/${lesson.id}/position`, { positionSeconds: Math.floor(seconds) }).catch(() => {})
  }, [lesson.id])

  useEffect(() => {
    let cancelled = false
    fetchLink()
      .then((u) => {
        if (!cancelled) setUrl(u)
      })
      .catch(() => {
        if (!cancelled) setError('Could not load the video.')
      })
    return () => {
      cancelled = true
      // the learner is leaving this lesson: remember where they stopped
      if (lastTime.current > 0) save(lastTime.current)
    }
  }, [fetchLink, save])

  const handleLoadedMetadata = () => {
    const v = videoRef.current
    retries.current = 0
    const start = resumeAt.current
    // do not resume in the last 5 seconds: start again from the beginning instead
    if (start > 0 && Number.isFinite(v.duration) && start < v.duration - 5) {
      v.currentTime = start
    }
  }

  const handleTimeUpdate = () => {
    const v = videoRef.current
    lastTime.current = v.currentTime
    const now = Date.now()
    if (now - lastSavedAt.current > SAVE_EVERY_MS) {
      lastSavedAt.current = now
      save(v.currentTime)
    }
  }

  const handlePause = () => {
    const v = videoRef.current
    if (!v.ended) save(v.currentTime)
  }

  const handleEnded = () => {
    lastTime.current = 0
    save(0)
    onCompleted()
  }

  // The link lives 10 minutes. If it dies in the middle of the video, get a new one and carry on.
  const handleError = async () => {
    if (retries.current >= 3) {
      setError('The video could not be played. Please reload the page.')
      return
    }
    retries.current += 1
    resumeAt.current = lastTime.current
    try {
      setUrl(await fetchLink())
    } catch {
      setError('Could not reload the video.')
    }
  }

  if (error) return <Alert tone="error">{error}</Alert>
  if (!url) return <Skeleton height={420} />

  return (
    <video
      ref={videoRef}
      src={url}
      controls
      className="learn-page__video"
      onLoadedMetadata={handleLoadedMetadata}
      onTimeUpdate={handleTimeUpdate}
      onPause={handlePause}
      onEnded={handleEnded}
      onError={handleError}
    />
  )
}

export default function LearnPage() {
  const { courseId, lessonId } = useParams()
  const navigate = useNavigate()
  const [courseState, setCourseState] = useState({ key: '', course: null, error: '' })
  const [lessonState, setLessonState] = useState({ key: '', lesson: null, error: '' })
  const [busy, setBusy] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const course = courseState.key === courseId ? courseState.course : null
  const error = courseState.key === courseId ? courseState.error : ''
  const lesson = lessonState.key === lessonId ? lessonState.lesson : null
  const lessonError = lessonState.key === lessonId ? lessonState.error : ''

  // 1. the curriculum
  useEffect(() => {
    api
      .get(`/learn/courses/${courseId}`)
      .then((res) => setCourseState({ key: courseId, course: res.data, error: '' }))
      .catch((err) =>
        setCourseState({
          key: courseId,
          course: null,
          error: err.response?.status === 404
            ? 'You are not enrolled in this course.'
            : 'Could not load the course.',
        })
      )
  }, [courseId])

  // 2. no lesson in the address: jump to where the learner should continue
  useEffect(() => {
    if (course && !lessonId && course.continueLessonId) {
      navigate(`/learn/${courseId}/lessons/${course.continueLessonId}`, { replace: true })
    }
  }, [course, lessonId, courseId, navigate])

  // 3. the lesson itself
  useEffect(() => {
    if (!lessonId) {
      return
    }
    let ignore = false
    api
      .get(`/learn/lessons/${lessonId}`)
      .then((res) => {
        if (ignore) return
        setLessonState({ key: lessonId, lesson: res.data, error: '' })
        api.post(`/learn/lessons/${lessonId}/open`).catch(() => {})
      })
      .catch((err) => {
        if (!ignore) {
          setLessonState({
            key: lessonId,
            lesson: null,
            error: err.response?.status === 404 ? 'Lesson not found.' : 'Could not load the lesson.',
          })
        }
      })
    return () => {
      ignore = true // a slow, old request must never overwrite a newer one
    }
  }, [lessonId])

  const goTo = (id) => navigate(`/learn/${courseId}/lessons/${id}`)

  // updates the sidebar and the progress bar without reloading everything
  const applyCompletion = (id, data) => {
    setLessonState((state) => ({
      ...state,
      lesson:
        state.lesson && state.lesson.id === id
          ? { ...state.lesson, completed: data.lessonCompleted }
          : state.lesson,
    }))
    setCourseState((state) => ({
      ...state,
      course:
        state.course && {
          ...state.course,
          progress: data.progress,
          sections: state.course.sections.map((section) => ({
            ...section,
            lessons: section.lessons.map((item) =>
              item.id === id ? { ...item, completed: data.lessonCompleted } : item
            ),
          })),
        },
    }))
  }

  const setCompleted = async (completed) => {
    setBusy(true)
    try {
      const res = await api.put(`/learn/lessons/${lesson.id}/completed`, { completed })
      applyCompletion(lesson.id, res.data)
      return true
    } catch {
      setLessonState((state) => ({
        ...state,
        error: 'Could not save your progress. Please try again.',
      }))
      return false
    } finally {
      setBusy(false)
    }
  }

  const completeAndContinue = async () => {
    const ok = lesson.completed ? true : await setCompleted(true)
    if (ok && lesson.nextLessonId) goTo(lesson.nextLessonId)
  }

  const completeFromVideo = async () => {
    if (lesson.completed) return
    try {
      const res = await api.put(`/learn/lessons/${lesson.id}/completed`, { completed: true })
      applyCompletion(lesson.id, res.data)
    } catch {
      /* the learner can still mark it by hand */
    }
  }

  const openPdf = async () => {
    try {
      const res = await api.get(`/lessons/${lesson.id}/file-url`)
      window.open(res.data.url, '_blank', 'noopener')
    } catch {
      setLessonState((state) => ({
        ...state,
        error: 'Could not open the file.',
      }))
    }
  }

  if (error) {
    return (
      <div className="learn-page">
        <Alert tone="error">{error}</Alert>
        <Link to="/my-learning">My learning</Link>
      </div>
    )
  }
  if (!course) {
    return (
      <div className="learn-page" aria-label="Loading course">
        <Skeleton height={96} />
        <Skeleton height={520} />
      </div>
    )
  }

  const wrongCourse = lesson && String(lesson.courseId) !== String(courseId)

  return (
    <div className="learn-page">
      <header className="learn-page__header">
        <div>
          <nav className="learn-page__breadcrumb" aria-label="Breadcrumb">
            <Link to="/my-learning">My learning</Link>
            <span aria-hidden="true">/</span>
            <span>{course.title}</span>
          </nav>
          <h1 className="learn-page__title">{course.title}</h1>
        </div>
        <div className="learn-page__header-progress">
          <Progress
            value={course.progress.progressPercent}
            label={`${course.title} course progress`}
          />
          <span>
            {course.progress.progressPercent}% complete · {course.progress.completedCount} of{' '}
            {course.progress.totalCount} lessons
          </span>
        </div>
      </header>

      <div className="learn-page__layout">
        <button
          type="button"
          className="ui-button ui-button--secondary learn-page__sidebar-toggle"
          onClick={() => setSidebarOpen(true)}
        >
          Course content
        </button>
        <button
          type="button"
          aria-label="Close course content"
          className={`learn-page__sidebar-backdrop${sidebarOpen ? ' learn-page__sidebar-backdrop--open' : ''}`}
          onClick={() => setSidebarOpen(false)}
        />
        <aside className={`learn-page__sidebar${sidebarOpen ? ' learn-page__sidebar--open' : ''}`}>
          <div className="learn-page__sidebar-progress">
            <Progress
              value={course.progress.progressPercent}
              label={`${course.title} course progress`}
            />
            <span>
              {course.progress.progressPercent}% complete · {course.progress.completedCount} of{' '}
              {course.progress.totalCount} lessons
            </span>
          </div>
          {course.progress.courseCompleted && (
            <div className="learn-page__completion">
              <strong>Course completed.</strong>
              <span>Well done. You can revisit any lesson.</span>
            </div>
          )}

          {course.sections.map((section, index) => (
            <section className="learn-page__section" key={section.id}>
              <h2 className="learn-page__section-title">
                Section {index + 1}: {section.title}
              </h2>
              <ul className="learn-page__lesson-list">
                {section.lessons.map((item) => (
                  <li key={item.id}>
                    <Link
                      className={`learn-page__lesson-link${String(item.id) === lessonId ? ' learn-page__lesson-link--current' : ''}`}
                      to={`/learn/${courseId}/lessons/${item.id}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="learn-page__lesson-state">{item.completed ? '✓' : '○'}</span>
                      <span>
                        {item.title}
                        <small className="learn-page__lesson-meta">
                          {item.type}
                          {item.durationSeconds ? ` · ${formatClock(item.durationSeconds)}` : ''}
                        </small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </aside>

        <section className="learn-page__lesson-panel">
          {course.progress.totalCount === 0 && (
            <EmptyState
              title="This course has no lessons yet"
              description="The instructor has not added lesson content."
            />
          )}
          {lessonError && <Alert tone="error">{lessonError}</Alert>}
          {lessonId && !lesson && !lessonError && <Skeleton height={360} />}
          {wrongCourse && <Alert tone="error">This lesson does not belong to this course.</Alert>}

          {lesson && !wrongCourse && (
            <>
              <header className="learn-page__lesson-header">
                <div>
                  <StatusBadge tone="info">{lesson.type}</StatusBadge>
                  <h2 className="learn-page__lesson-title">{lesson.title}</h2>
                  {lesson.description && (
                    <p className="learn-page__lesson-description">{lesson.description}</p>
                  )}
                </div>
              </header>

              <div className="learn-page__content">
                {lesson.type === 'TEXT' && (
                  <div className="learn-page__text">{lesson.textContent}</div>
                )}

                {lesson.type === 'PDF' &&
                  (lesson.hasFile ? (
                    <div className="learn-page__pdf">
                      <p>Open the PDF in a new tab to read the lesson notes.</p>
                      <Button variant="secondary" onClick={openPdf}>Open PDF notes</Button>
                    </div>
                  ) : (
                    <Alert tone="info">No file has been uploaded for this lesson.</Alert>
                  ))}

                {lesson.type === 'VIDEO' &&
                  (lesson.hasFile ? (
                    <VideoPlayer key={lesson.id} lesson={lesson} onCompleted={completeFromVideo} />
                  ) : (
                    <Alert tone="info">No video has been uploaded for this lesson.</Alert>
                  ))}
              </div>

              <div className="learn-page__controls">
                <Button
                  variant="secondary"
                  disabled={!lesson.previousLessonId}
                  onClick={() => goTo(lesson.previousLessonId)}
                >
                  Previous lesson
                </Button>
                <div className="learn-page__controls-group">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setCompleted(!lesson.completed)}
                  >
                    {lesson.completed ? 'Mark as not complete' : 'Mark as complete'}
                  </Button>
                  <Button
                    disabled={busy || !lesson.nextLessonId}
                    onClick={completeAndContinue}
                  >
                    {lesson.completed ? 'Next lesson' : 'Complete and continue'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}