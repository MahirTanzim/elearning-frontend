import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

function LessonView({ lesson, notify }) {
  const [videoUrl, setVideoUrl] = useState(null)

  // asks the server for a temporary link (admins are allowed), then plays or opens it
  const preview = async () => {
    try {
      const res = await api.get(`/lessons/${lesson.id}/file-url`)
      if (lesson.type === 'PDF') {
        window.open(res.data.url, '_blank', 'noopener')
      } else {
        setVideoUrl(res.data.url)
      }
    } catch {
      notify({ ok: false, text: 'Could not open the file.' })
    }
  }

  return (
    <li>
      [{lesson.type}] {lesson.title} {lesson.freePreview && <b>(free preview)</b>}
      {lesson.type !== 'TEXT' &&
        (lesson.hasFile ? (
          <>
            {' '}
            <button onClick={preview}>Preview file</button> ({lesson.fileName})
          </>
        ) : (
          <b style={{ color: 'red' }}> no file</b>
        ))}
      {lesson.type === 'TEXT' && lesson.textContent && (
        <details>
          <summary>Show text</summary>
          <div style={{ whiteSpace: 'pre-wrap' }}>{lesson.textContent}</div>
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

export default function AdminCourseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [message, setMessage] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/admin/courses/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setMessage({ ok: false, text: errorText(err) }))
  }, [id])

  async function run(action, successText) {
    setMessage(null)
    setBusy(true)
    try {
      const res = await action()
      setData(res.data)
      setReason('')
      if (successText) setMessage({ ok: true, text: successText })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const approve = () => {
    if (!window.confirm('Approve and publish this course?')) return
    run(() => api.post(`/admin/courses/${id}/approve`), 'Course published.')
  }
  const reject = () => run(() => api.post(`/admin/courses/${id}/reject`, { reason }), 'Course rejected.')
  const unpublish = () => run(() => api.post(`/admin/courses/${id}/unpublish`, { reason }), 'Course unpublished.')

  const remove = async () => {
    if (!window.confirm('Delete this course permanently? Its files are deleted too. This cannot be undone.')) return
    setBusy(true)
    try {
      await api.delete(`/admin/courses/${id}`, { params: { reason } })
      navigate('/admin/courses', { replace: true })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
      setBusy(false)
    }
  }

  if (!data) {
    return (
      <div>
        {message ? <p style={{ color: 'red' }}>{message.text}</p> : <p>Loading...</p>}
        <Link to="/admin/courses">Back to list</Link>
      </div>
    )
  }

  const c = data.course
  const reasonOk = reason.trim().length >= 10

  return (
    <div>
      <h1>Review course</h1>
      <p>
        <Link to="/admin/courses">Back to list</Link>
      </p>

      {message && <p style={{ color: message.ok ? 'green' : 'red' }}>{message.text}</p>}

      <p>
        <b>Status:</b> {c.status}
      </p>
      {c.rejectionReason && <p>Last reason: {c.rejectionReason}</p>}

      {c.thumbnailUrl && <img src={c.thumbnailUrl} alt="Thumbnail" width={240} />}
      <h2>{c.title}</h2>
      <p>{c.subtitle}</p>
      <p>
        Instructor: {data.instructorName} ({data.instructorEmail}){' '}
        <Link to={`/instructors/${data.instructorProfileId}`}>public page</Link>
      </p>
      <p>
        {c.categoryName} | {c.level} | {c.language} |{' '}
        {Number(c.price) === 0 ? 'Free' : `${c.price} ${c.currency}`}
      </p>
      <p style={{ whiteSpace: 'pre-wrap' }}>{c.description}</p>

      <h3>What learners will learn</h3>
      <p style={{ whiteSpace: 'pre-wrap' }}>{c.whatYouLearn}</p>
      <h3>Requirements</h3>
      <p style={{ whiteSpace: 'pre-wrap' }}>{c.requirements || 'None'}</p>

      <h2>Curriculum</h2>
      <p>Open the files and read the text before you decide.</p>
      {c.sections.map((s, i) => (
        <div key={s.id}>
          <h3>
            Section {i + 1}: {s.title}
          </h3>
          <ol>
            {s.lessons.map((l) => (
              <LessonView key={l.id} lesson={l} notify={setMessage} />
            ))}
          </ol>
        </div>
      ))}

      <h2>Decision</h2>
      {c.status === 'SUBMITTED' && (
        <p>
          <button onClick={approve} disabled={busy}>Approve and publish</button>
        </p>
      )}

      <p>Reason (at least 10 characters, shown to the instructor):</p>
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} cols={50} maxLength={1000} />
      <div>
        {c.status === 'SUBMITTED' && (
          <button onClick={reject} disabled={busy || !reasonOk}>Reject</button>
        )}{' '}
        {c.status === 'PUBLISHED' && (
          <button onClick={unpublish} disabled={busy || !reasonOk}>Unpublish</button>
        )}{' '}
        <button onClick={remove} disabled={busy || !reasonOk}>Delete course</button>
      </div>
    </div>
  )
}