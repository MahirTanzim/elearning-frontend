import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { publicApi } from '../../../shared/services/apiClient'
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Progress,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../../shared/components/ui'
import '../styles/course-editor.css'

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']
const LESSON_TYPES = ['VIDEO', 'PDF', 'TEXT']
const EMPTY_FORM = {
  title: '', subtitle: '', description: '', categoryId: '', level: 'BEGINNER',
  language: 'English', price: '0', whatYouLearn: '', requirements: '',
}

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

function toForm(c) {
  return {
    title: c.title, subtitle: c.subtitle || '', description: c.description || '',
    categoryId: String(c.categoryId), level: c.level, language: c.language,
    price: String(c.price), whatYouLearn: c.whatYouLearn || '', requirements: c.requirements || '',
  }
}

// returns the ids with item `index` moved by `delta` (-1 up, +1 down), or null if impossible
function movedIds(list, index, delta) {
  const target = index + delta
  if (target < 0 || target >= list.length) return null
  const ids = list.map((x) => x.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
  return ids
}
const MAX_VIDEO = 200 * 1024 * 1024
const MAX_PDF = 20 * 1024 * 1024
const MAX_THUMBNAIL = 2 * 1024 * 1024

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB'
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}

function formatDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// Reads the length of a video file inside the browser (the video is not uploaded for this)
function readVideoDuration(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const finish = (value) => {
      URL.revokeObjectURL(url)
      resolve(value)
    }
    const timer = setTimeout(() => finish(null), 5000)
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      clearTimeout(timer)
      finish(Number.isFinite(video.duration) ? Math.round(video.duration) : null)
    }
    video.onerror = () => {
      clearTimeout(timer)
      finish(null)
    }
    video.src = url
  })
}

function LessonRow({ lesson, index, count, locked, run, notify, onMove }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(lesson.title)
  const [description, setDescription] = useState(lesson.description || '')
  const [textContent, setTextContent] = useState(lesson.textContent || '')
  const [freePreview, setFreePreview] = useState(lesson.freePreview)
  const [progress, setProgress] = useState(null)
  const [videoUrl, setVideoUrl] = useState(null)
  // const [readiness, setReadiness] = useState(null)

  const save = async () => {
    const ok = await run(
      () => api.put(`/instructor/lessons/${lesson.id}`, { title, description, textContent, freePreview }),
      'Lesson saved.'
    )
    if (ok) setOpen(false)
  }

  const remove = () => {
    if (window.confirm(`Delete the lesson "${lesson.title}"?`)) {
      run(() => api.delete(`/instructor/lessons/${lesson.id}`))
    }
  }

  const upload = async (file) => {
    if (!file) return
    const limit = lesson.type === 'VIDEO' ? MAX_VIDEO : MAX_PDF
    if (file.size > limit) {
      notify({ ok: false, text: `File is too large (max ${formatSize(limit)}).` })
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    if (lesson.type === 'VIDEO') {
      const seconds = await readVideoDuration(file)
      if (seconds) formData.append('durationSeconds', String(seconds))
    }

    setProgress(0)
    await run(
      () =>
        api.post(`/instructor/lessons/${lesson.id}/file`, formData, {
          onUploadProgress: (e) => {
            if (e.total) setProgress(Math.round((e.loaded * 100) / e.total))
          },
        }),
      'File uploaded.'
    )
    setProgress(null)
    setVideoUrl(null)
  }

  const removeFile = () => {
    if (window.confirm('Remove the uploaded file from this lesson?')) {
      setVideoUrl(null)
      run(() => api.delete(`/instructor/lessons/${lesson.id}/file`), 'File removed.')
    }
  }

  // Asks the server for a temporary link, then plays or opens it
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
    <li className="course-editor-lesson">
      <div className="course-editor-lesson__head">
        <div>
          <p className="course-editor-lesson__title">{lesson.title}</p>
          <div className="course-editor-lesson__meta">
            <StatusBadge>{lesson.type}</StatusBadge>
            {lesson.freePreview && <StatusBadge tone="info">Free preview</StatusBadge>}
          </div>
        </div>
        {!locked && (
          <div className="course-editor-lesson__actions">
            <Button variant="secondary" size="sm" disabled={index === 0} onClick={() => onMove(index, -1)}>
              Move up
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={index === count - 1}
              onClick={() => onMove(index, 1)}
            >
              Move down
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>
              {open ? 'Close edit' : 'Edit'}
            </Button>
            <Button variant="ghost" size="sm" onClick={remove}>Delete</Button>
          </div>
        )}
      </div>

      {lesson.type !== 'TEXT' && (
        <div className="course-editor-lesson__file">
          {lesson.hasFile ? (
            <div className="course-editor-lesson__file-copy">
              File: {lesson.fileName} ({formatSize(lesson.fileSizeBytes)}
              {lesson.durationSeconds ? `, ${formatDuration(lesson.durationSeconds)}` : ''})
            </div>
          ) : (
            <span className="course-editor-lesson__file-copy">No file uploaded yet.</span>
          )}
          <div className="course-editor-lesson__file-actions">
            {lesson.hasFile && <Button variant="secondary" size="sm" onClick={preview}>Preview</Button>}
            {!locked && lesson.hasFile && (
              <Button variant="ghost" size="sm" onClick={removeFile}>Remove file</Button>
            )}
          </div>
          {!locked && (
            <div className="course-editor-lesson__upload">
              <span className="course-editor-lesson__file-copy">
                {lesson.hasFile ? 'Replace' : 'Upload'}{' '}
                {lesson.type === 'VIDEO' ? 'video (MP4 or WebM, max 200 MB)' : 'PDF (max 20 MB)'}
              </span>
              <Input
                type="file"
                accept={lesson.type === 'VIDEO' ? '.mp4,.webm' : '.pdf'}
                disabled={progress !== null}
                onChange={(e) => {
                  upload(e.target.files[0])
                  e.target.value = ''
                }}
              />
              {progress !== null && (
                <div>
                  <Progress value={progress} label="Upload progress" />
                  <span>{progress}%</span>
                </div>
              )}
            </div>
          )}
          {videoUrl && (
            <video className="course-editor-lesson__video" src={videoUrl} controls />
          )}
        </div>
      )}

      {open && (
        <div className="course-editor-lesson__edit">
          <Field label="Title" htmlFor={`lesson-title-${lesson.id}`}>
            <Input
              id={`lesson-title-${lesson.id}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
            />
          </Field>
          <Field label="Description" htmlFor={`lesson-description-${lesson.id}`}>
            <Textarea
              id={`lesson-description-${lesson.id}`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              maxLength={2000}
            />
          </Field>
          {lesson.type === 'TEXT' && (
            <Field label="Text content" htmlFor={`lesson-content-${lesson.id}`}>
              <Textarea
                id={`lesson-content-${lesson.id}`}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                rows={8}
                maxLength={20000}
              />
            </Field>
          )}
          <label>
            <input
              type="checkbox"
              checked={freePreview}
              onChange={(e) => setFreePreview(e.target.checked)}
            />{' '}
            Free preview
          </label>
          <div>
            <Button onClick={save}>Save lesson</Button>
          </div>
        </div>
      )}
    </li>
  )
}

function SectionBlock({ section, index, count, locked, run, notify, onMove }) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState('VIDEO')
  const [freePreview, setFreePreview] = useState(false)

  const addLesson = async (e) => {
    e.preventDefault()
    const ok = await run(
      () => api.post(`/instructor/sections/${section.id}/lessons`, { title, type, freePreview }),
      'Lesson added.'
    )
    if (ok) {
      setTitle('')
      setFreePreview(false)
    }
  }

  const rename = () => {
    const newTitle = window.prompt('Section title', section.title)
    if (newTitle && newTitle.trim()) run(() => api.put(`/instructor/sections/${section.id}`, { title: newTitle }))
  }

  const remove = () => {
    if (window.confirm(`Delete the section "${section.title}" and all its lessons?`)) {
      run(() => api.delete(`/instructor/sections/${section.id}`))
    }
  }

  const moveLesson = (i, delta) => {
    const ids = movedIds(section.lessons, i, delta)
    if (ids) run(() => api.put(`/instructor/sections/${section.id}/lessons/order`, { ids }))
  }

  return (
    <div className="course-editor-section-block">
      <header className="course-editor-section-block__header">
        <h3>Section {index + 1}: {section.title}</h3>
        {!locked && (
          <div className="course-editor-section-block__actions">
            <Button variant="secondary" size="sm" disabled={index === 0} onClick={() => onMove(index, -1)}>
              Move up
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={index === count - 1}
              onClick={() => onMove(index, 1)}
            >
              Move down
            </Button>
            <Button variant="secondary" size="sm" onClick={rename}>Rename</Button>
            <Button variant="ghost" size="sm" onClick={remove}>Delete</Button>
          </div>
        )}
      </header>

      {section.lessons.length === 0 && (
        <EmptyState title="No lessons in this section" description="Add the first lesson below." />
      )}
      <ol className="course-editor-lesson-list">
        {section.lessons.map((l, i) => (
          <LessonRow
            key={l.id}
            lesson={l}
            index={i}
            count={section.lessons.length}
            locked={locked}
            run={run}
            notify={notify}
            onMove={moveLesson}
          />
        ))}
      </ol>

      {!locked && (
        <form className="course-editor-add-form" onSubmit={addLesson}>
          <Field label="Lesson title" htmlFor={`lesson-title-${section.id}`}>
            <Input
              id={`lesson-title-${section.id}`}
              placeholder="Lesson title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
              required
            />
          </Field>
          <Field label="Lesson type" htmlFor={`lesson-type-${section.id}`}>
            <Select
              id={`lesson-type-${section.id}`}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {LESSON_TYPES.map((lessonType) => <option key={lessonType}>{lessonType}</option>)}
            </Select>
          </Field>
          <div>
            <label>
              <input
                type="checkbox"
                checked={freePreview}
                onChange={(e) => setFreePreview(e.target.checked)}
              />{' '}
              Free preview
            </label>
            <Button type="submit">Add lesson</Button>
          </div>
        </form>
      )}
    </div>
  )
}
function ThumbnailBox({ course, locked, run, notify }) {
  const upload = (file) => {
    if (!file) return
    if (file.size > MAX_THUMBNAIL) {
      notify({ ok: false, text: 'Image is too large (max 2 MB).' })
      return
    }
    const formData = new FormData()
    formData.append('file', file)
    run(() => api.post(`/instructor/courses/${course.id}/thumbnail`, formData), 'Thumbnail updated.')
  }

  const remove = () => run(() => api.delete(`/instructor/courses/${course.id}/thumbnail`), 'Thumbnail removed.')

  return (
    <div className="course-editor-thumbnail">
      <div className="course-editor-thumbnail__preview">
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt="Course thumbnail" />
        ) : (
          <span className="course-editor-thumbnail__placeholder" aria-hidden="true">L</span>
        )}
      </div>
      {!locked && (
        <div className="course-editor-thumbnail__actions">
          <Field label="Course thumbnail" htmlFor="course-thumbnail" hint="PNG or JPG, at least 320×180, up to 2 MB.">
            <Input
              id="course-thumbnail"
              type="file"
              accept=".png,.jpg,.jpeg"
              onChange={(e) => {
                upload(e.target.files[0])
                e.target.value = ''
              }}
            />
          </Field>
          {course.thumbnailUrl && (
            <Button variant="ghost" onClick={remove}>Remove thumbnail</Button>
          )}
        </div>
      )}
    </div>
  )
}
export default function CourseEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNew = !id

  const [categories, setCategories] = useState([])
  const [course, setCourse] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(!isNew)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [newSection, setNewSection] = useState('')
  const [readinessState, setReadinessState] = useState({ key: '', data: null })
  const readiness = readinessState.key === course?.id ? readinessState.data : null

  useEffect(() => {
    publicApi.get('/public/categories').then((res) => setCategories(res.data)).catch(() => { })
  }, [])

  useEffect(() => {
    if (isNew) return
    api
      .get(`/instructor/courses/${id}`)
      .then((res) => {
        setCourse(res.data)
        setForm(toForm(res.data))
      })
      .catch((err) => setMessage({ ok: false, text: errorText(err) }))
      .finally(() => setLoading(false))
  }, [id, isNew])

  useEffect(() => {
    if (!course || !['DRAFT', 'REJECTED', 'UNPUBLISHED'].includes(course.status)) {
      return
    }
    api
      .get(`/instructor/courses/${course.id}/readiness`)
      .then((res) => setReadinessState({ key: course.id, data: res.data }))
      .catch(() => { })
  }, [course])

  // runs an API call that returns the whole course; shows a message; returns true on success
  async function run(action, successText) {
    setMessage(null)
    setBusy(true)
    try {
      const res = await action()
      setCourse(res.data)
      if (successText) setMessage({ ok: true, text: successText })
      return true
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
      return false
    } finally {
      setBusy(false)
    }
  }

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  const saveDetails = async (e) => {
    e.preventDefault()
    setMessage(null)
    setBusy(true)
    const payload = { ...form, categoryId: Number(form.categoryId), price: Number(form.price) }
    try {
      if (isNew) {
        const res = await api.post('/instructor/courses', payload)
        navigate(`/instructor/courses/${res.data.id}`, { replace: true })
      } else {
        const res = await api.put(`/instructor/courses/${id}`, payload)
        setCourse(res.data)
        setMessage({ ok: true, text: 'Course details saved.' })
      }
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const deleteCourse = async () => {
    if (!window.confirm('Delete this course and everything in it? This cannot be undone.')) return
    try {
      await api.delete(`/instructor/courses/${id}`)
      navigate('/instructor/courses', { replace: true })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    }
  }

  const addSection = async (e) => {
    e.preventDefault()
    const ok = await run(() => api.post(`/instructor/courses/${id}/sections`, { title: newSection }), 'Section added.')
    if (ok) setNewSection('')
  }
  const submitCourse = () => {
    if (!window.confirm('Submit this course for review? You cannot edit it while it is being reviewed.')) return
    run(() => api.post(`/instructor/courses/${id}/submit`), 'Course submitted for review.')
  }

  const withdrawCourse = () =>
    run(() => api.post(`/instructor/courses/${id}/withdraw`), 'Course withdrawn. You can edit it again.')

  const moveSection = (index, delta) => {
    const ids = movedIds(course.sections, index, delta)
    if (ids) run(() => api.put(`/instructor/courses/${id}/sections/order`, { ids }))
  }

  if (loading) {
    return (
      <div className="course-editor-page" aria-label="Loading course">
        <Skeleton height={150} />
        <Skeleton height={420} />
        <Skeleton height={320} />
      </div>
    )
  }

  const locked = !isNew && course && !['DRAFT', 'REJECTED', 'UNPUBLISHED'].includes(course.status)

  return (
    <div className="course-editor-page">
      <header className="course-editor-page__header">
        <div>
          <h1>{isNew ? 'Create a course' : 'Edit course'}</h1>
          <p>
            <Link to="/instructor/courses">Back to my courses</Link>
          </p>
        </div>
        {!isNew && course && (
          <div className="course-editor-page__status">
            <span>Course status</span>
            <StatusBadge
              tone={
                course.status === 'PUBLISHED' ? 'success'
                  : course.status === 'REJECTED' ? 'error'
                    : course.status === 'SUBMITTED' ? 'info'
                      : 'neutral'
              }
            >
              {course.status}
            </StatusBadge>
          </div>
        )}
      </header>

      {message && <Alert tone={message.ok ? 'success' : 'error'}>{message.text}</Alert>}
      {!isNew && ['REJECTED', 'UNPUBLISHED'].includes(course?.status) && (
        <Alert tone="error">
          {course.status === 'REJECTED' ? 'Rejected' : 'Unpublished by an admin'}:{' '}
          {course.rejectionReason || 'no reason given'}. Fix the problems and submit again.
        </Alert>
      )}
      {locked && <Alert tone="info">This course cannot be edited while it is {course.status}.</Alert>}

      <section className="course-editor-section">
        <header className="course-editor-section__header">
          <div>
            <h2>Course details</h2>
            <p>Set the information learners will see before they enroll.</p>
          </div>
        </header>
        <form className="course-editor-form" onSubmit={saveDetails}>
          <fieldset disabled={locked || busy} className="course-editor-form__grid">
            <Field label="Title" htmlFor="course-title">
              <Input
                id="course-title"
                value={form.title}
                onChange={setField('title')}
                minLength={5}
                maxLength={120}
                required
              />
            </Field>
            <Field label="Subtitle" htmlFor="course-subtitle">
              <Input
                id="course-subtitle"
                value={form.subtitle}
                onChange={setField('subtitle')}
                maxLength={200}
              />
            </Field>
            <Field label="Category" htmlFor="course-category">
              <Select
                id="course-category"
                value={form.categoryId}
                onChange={setField('categoryId')}
                required
              >
                <option value="">Choose...</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Level" htmlFor="course-level">
              <Select id="course-level" value={form.level} onChange={setField('level')}>
                {LEVELS.map((level) => <option key={level}>{level}</option>)}
              </Select>
            </Field>
            <Field label="Language" htmlFor="course-language">
              <Input
                id="course-language"
                value={form.language}
                onChange={setField('language')}
                maxLength={30}
                required
              />
            </Field>
            <Field label="Price (USD, 0 = free)" htmlFor="course-price">
              <Input
                id="course-price"
                type="number"
                min="0"
                max="9999.99"
                step="0.01"
                value={form.price}
                onChange={setField('price')}
                required
              />
            </Field>
            <Field label="Description" htmlFor="course-description" className="course-editor-form__wide">
              <Textarea
                id="course-description"
                value={form.description}
                onChange={setField('description')}
                rows={5}
                maxLength={5000}
              />
            </Field>
            <Field
              label="What learners will learn (one per line)"
              htmlFor="course-outcomes"
              className="course-editor-form__wide"
            >
              <Textarea
                id="course-outcomes"
                value={form.whatYouLearn}
                onChange={setField('whatYouLearn')}
                rows={4}
                maxLength={2000}
              />
            </Field>
            <Field
              label="Requirements (one per line)"
              htmlFor="course-requirements"
              className="course-editor-form__wide"
            >
              <Textarea
                id="course-requirements"
                value={form.requirements}
                onChange={setField('requirements')}
                rows={3}
                maxLength={2000}
              />
            </Field>
            <div className="course-editor-form__wide course-editor-form__actions">
              <Button type="submit">{isNew ? 'Create course' : 'Save details'}</Button>
            </div>
          </fieldset>
        </form>
      </section>

      {!isNew && course && (
        <>
          <section className="course-editor-section">
            <header className="course-editor-section__header">
              <div>
                <h2>Thumbnail</h2>
                <p>Choose a clear image that represents the course.</p>
              </div>
            </header>
            <ThumbnailBox course={course} locked={locked} run={run} notify={setMessage} />
          </section>

          <section className="course-editor-section">
            <header className="course-editor-section__header">
              <div>
                <h2>Curriculum</h2>
                <p>Organize sections and lessons in the order learners should follow.</p>
              </div>
            </header>
            <div className="course-editor-curriculum">
              {course.sections.length === 0 && (
                <EmptyState
                  title="No sections yet"
                  description="Add the first section below to start building your curriculum."
                />
              )}
              {course.sections.map((section, index) => (
                <SectionBlock
                  key={section.id}
                  section={section}
                  index={index}
                  count={course.sections.length}
                  locked={locked}
                  run={run}
                  notify={setMessage}
                  onMove={moveSection}
                />
              ))}
              {!locked && (
                <form className="course-editor-add-form" onSubmit={addSection}>
                  <Field label="New section title" htmlFor="new-section">
                    <Input
                      id="new-section"
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value)}
                      maxLength={150}
                      required
                    />
                  </Field>
                  <div />
                  <Button type="submit" disabled={busy}>Add section</Button>
                </form>
              )}
            </div>
          </section>

          <section className="course-editor-section">
            <header className="course-editor-section__header">
              <div>
                <h2>Submit for review</h2>
                <p>Complete the readiness checklist before sending the course to an admin.</p>
              </div>
            </header>
            {course.status === 'SUBMITTED' && (
              <div className="course-editor-submit">
                <p>Your course is waiting for an admin to review it.</p>
                <Button variant="secondary" onClick={withdrawCourse} disabled={busy}>Withdraw</Button>
              </div>
            )}
            {course.status === 'PUBLISHED' && (
              <Alert tone="success">Your course is published.</Alert>
            )}
            {!locked && readiness && (
              <div className="course-editor-readiness">
                {readiness.ready ? (
                  <Alert tone="success">Everything is in place. You can submit this course.</Alert>
                ) : (
                  <>
                    <p>Before you can submit, fix these:</p>
                    <ul>
                      {readiness.problems.map((problem) => (
                        <li key={problem}>{problem}</li>
                      ))}
                    </ul>
                  </>
                )}
                <Button onClick={submitCourse} disabled={busy || !readiness.ready}>
                  Submit for review
                </Button>
              </div>
            )}
            {!locked && (
              <div className="course-editor-submit">
                <p>Deleting this course removes its sections, lessons, and files.</p>
                <Button variant="ghost" onClick={deleteCourse}>Delete this course</Button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}