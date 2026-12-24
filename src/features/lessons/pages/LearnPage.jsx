import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { formatClock } from '../../../shared/utils/format'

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

  const fetchLink = async () => {
    const res = await api.get(`/lessons/${lesson.id}/file-url`)
    return res.data.url
  }

  const save = (seconds) => {
    api.put(`/learn/lessons/${lesson.id}/position`, { positionSeconds: Math.floor(seconds) }).catch(() => {})
  }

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
  }, [])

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

  if (error) return <p style={{ color: 'red' }}>{error}</p>
  if (!url) return <p>Loading video...</p>

  return (
    <video
      ref={videoRef}
      src={url}
      controls
      width="720"
      style={{ maxWidth: '100%' }}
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
  const [course, setCourse] = useState(null)
  const [lesson, setLesson] = useState(null)
  const [error, setError] = useState('')
  const [lessonError, setLessonError] = useState('')
  const [busy, setBusy] = useState(false)

  // 1. the curriculum
  useEffect(() => {
    setCourse(null)
    setError('')
    api
      .get(`/learn/courses/${courseId}`)
      .then((res) => setCourse(res.data))
      .catch((err) =>
        setError(err.response?.status === 404 ? 'You are not enrolled in this course.' : 'Could not load the course.')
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
      setLesson(null)
      return
    }
    let ignore = false
    setLesson(null)
    setLessonError('')
    api
      .get(`/learn/lessons/${lessonId}`)
      .then((res) => {
        if (ignore) return
        setLesson(res.data)
        api.post(`/learn/lessons/${lessonId}/open`).catch(() => {})
      })
      .catch((err) => {
        if (!ignore) setLessonError(err.response?.status === 404 ? 'Lesson not found.' : 'Could not load the lesson.')
      })
    return () => {
      ignore = true // a slow, old request must never overwrite a newer one
    }
  }, [lessonId])

  const goTo = (id) => navigate(`/learn/${courseId}/lessons/${id}`)

  // updates the sidebar and the progress bar without reloading everything
  const applyCompletion = (id, data) => {
    setLesson((l) => (l && l.id === id ? { ...l, completed: data.lessonCompleted } : l))
    setCourse((c) =>
      c && {
        ...c,
        progress: data.progress,
        sections: c.sections.map((s) => ({
          ...s,
          lessons: s.lessons.map((x) => (x.id === id ? { ...x, completed: data.lessonCompleted } : x)),
        })),
      }
    )
  }

  const setCompleted = async (completed) => {
    setBusy(true)
    try {
      const res = await api.put(`/learn/lessons/${lesson.id}/completed`, { completed })
      applyCompletion(lesson.id, res.data)
      return true
    } catch {
      setLessonError('Could not save your progress. Please try again.')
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
      setLessonError('Could not open the file.')
    }
  }

  if (error) {
    return (
      <div>
        <p style={{ color: 'red' }}>{error}</p>
        <Link to="/my-learning">My learning</Link>
      </div>
    )
  }
  if (!course) return <p>Loading...</p>

  const wrongCourse = lesson && String(lesson.courseId) !== String(courseId)

  return (
    <div>
      <p>
        <Link to="/my-learning">My learning</Link> | <Link to="/">Home</Link>
      </p>
      <h1>{course.title}</h1>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* ---------- sidebar ---------- */}
        <div style={{ width: 300, border: '1px solid #ccc', padding: 12 }}>
          <div>
            <progress value={course.progress.progressPercent} max="100" style={{ width: '100%' }} />
          </div>
          <div>
            {course.progress.progressPercent}% complete ({course.progress.completedCount} of{' '}
            {course.progress.totalCount} lessons)
          </div>
          {course.progress.courseCompleted && <p><b>Course completed. Well done!</b></p>}

          {course.sections.map((s, i) => (
            <div key={s.id}>
              <h4 style={{ marginBottom: 4 }}>
                Section {i + 1}: {s.title}
              </h4>
              <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 0 }}>
                {s.lessons.map((l) => (
                  <li key={l.id} style={{ fontWeight: String(l.id) === lessonId ? 'bold' : 'normal' }}>
                    {l.completed ? '✓' : '○'}{' '}
                    <Link to={`/learn/${courseId}/lessons/${l.id}`}>{l.title}</Link>{' '}
                    <small>
                      [{l.type}
                      {l.durationSeconds ? `, ${formatClock(l.durationSeconds)}` : ''}]
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ---------- lesson ---------- */}
        <div style={{ flex: 1, minWidth: 300 }}>
          {course.progress.totalCount === 0 && <p>This course has no lessons yet.</p>}
          {lessonError && <p style={{ color: 'red' }}>{lessonError}</p>}
          {lessonId && !lesson && !lessonError && <p>Loading lesson...</p>}
          {wrongCourse && <p style={{ color: 'red' }}>This lesson does not belong to this course.</p>}

          {lesson && !wrongCourse && (
            <>
              <h2>{lesson.title}</h2>
              {lesson.description && <p style={{ whiteSpace: 'pre-wrap' }}>{lesson.description}</p>}

              {lesson.type === 'TEXT' && <div style={{ whiteSpace: 'pre-wrap' }}>{lesson.textContent}</div>}

              {lesson.type === 'PDF' &&
                (lesson.hasFile ? (
                  <button onClick={openPdf}>Open the PDF notes</button>
                ) : (
                  <p>No file has been uploaded for this lesson.</p>
                ))}

              {lesson.type === 'VIDEO' &&
                (lesson.hasFile ? (
                  <VideoPlayer key={lesson.id} lesson={lesson} onCompleted={completeFromVideo} />
                ) : (
                  <p>No video has been uploaded for this lesson.</p>
                ))}

              <p>
                <button disabled={!lesson.previousLessonId} onClick={() => goTo(lesson.previousLessonId)}>
                  Previous
                </button>{' '}
                <button disabled={busy} onClick={() => setCompleted(!lesson.completed)}>
                  {lesson.completed ? 'Mark as not complete' : 'Mark as complete'}
                </button>{' '}
                <button disabled={busy || !lesson.nextLessonId} onClick={completeAndContinue}>
                  {lesson.completed ? 'Next' : 'Complete and continue'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}