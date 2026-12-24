import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../../shared/components/ui'
import '../styles/instructor-application.css'

const QUAL_TYPES = ['DEGREE', 'CERTIFICATION', 'EXPERIENCE']
const PLATFORMS = ['LINKEDIN', 'GITHUB', 'FACEBOOK', 'INSTAGRAM', 'PINTEREST', 'X', 'YOUTUBE', 'WEBSITE', 'OTHER']
const EMPTY_QUAL = { title: '', institution: '', fieldOfStudy: '', startYear: '', endYear: '', type: 'DEGREE' }

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

export default function BecomeInstructorPage() {
  const [app, setApp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(null)
  const { user, refreshSession } = useAuth()
  const activate = async () => {
    try {
      await refreshSession()
      setMessage({ ok: true, text: 'Instructor access activated.' })
    }
    catch {
      setMessage({ ok: false, text: 'Could not refresh your session. Please log in again.' })
    }
  }

  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [expertise, setExpertise] = useState('')
  const [links, setLinks] = useState([])
  const [qual, setQual] = useState(EMPTY_QUAL)

  useEffect(() => {
    api
      .get('/instructor-application')
      .then((res) => {
        const data = res.data
        setApp(data)
        setHeadline(data.headline || '')
        setBio(data.bio || '')
        setExpertise(data.expertise || '')
        setLinks(data.socialLinks.map((l) => ({ platform: l.platform, url: l.url })))
      })
      .catch((err) => {
        if (err.response?.status !== 404) setMessage({ ok: false, text: errorText(err) })
      })
      .finally(() => setLoading(false))
  }, [])

  // runs an API call, stores the returned application, shows a message; returns true on success
  async function run(action, successText) {
    setMessage(null)
    try {
      const res = await action()
      setApp(res.data)
      if (successText) setMessage({ ok: true, text: successText })
      return true
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
      return false
    }
  }

  const saveProfile = () =>
    run(() => api.put('/instructor-application', { headline, bio, expertise }), 'Profile saved.')

  const addQualification = async (e) => {
    e.preventDefault()
    const ok = await run(
      () =>
        api.post('/instructor-application/qualifications', {
          ...qual,
          startYear: qual.startYear ? Number(qual.startYear) : null,
          endYear: qual.endYear ? Number(qual.endYear) : null,
        }),
      'Qualification added.'
    )
    if (ok) setQual(EMPTY_QUAL)
  }

  const deleteQualification = (id) => run(() => api.delete(`/instructor-application/qualifications/${id}`))
  const uploadDocument = (qualificationId, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ ok: false, text: 'File is too large (max 5 MB).' })
      return
    }
    const formData = new FormData()
    formData.append('file', file)
    return run(
      () => api.post(`/instructor-application/qualifications/${qualificationId}/documents`, formData),
      'Document uploaded.'
    )
  }

  const deleteDocument = (documentId) => run(() => api.delete(`/instructor-application/documents/${documentId}`))

  // A plain <a href> cannot send the Authorization header, so we fetch the file with
  // axios (which does) and turn the response into a temporary download link.
  const downloadDocument = async (doc) => {
    try {
      const res = await api.get(`/documents/${doc.id}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.fileName
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setMessage({ ok: false, text: 'Could not download the file.' })
    }
  }

  const saveLinks = () =>
    run(
      () => api.put('/instructor-application/social-links', { links: links.filter((l) => l.url.trim()) }),
      'Links saved.'
    )

  const submit = () =>
    run(() => api.post('/instructor-application/submit'), 'Application submitted. An admin will review it.')

  if (loading) {
    return (
      <div className="instructor-application-page" aria-label="Loading application">
        <Skeleton height={150} />
        <Skeleton height={360} />
        <Skeleton height={260} />
      </div>
    )
  }

  const status = app?.status ?? 'NOT_STARTED'
  const profileLocked = status === 'PENDING' || status === 'SUSPENDED'
  const qualsLocked = !['NOT_STARTED', 'DRAFT', 'REJECTED'].includes(status)
  const canSubmit = ['DRAFT', 'REJECTED'].includes(status)

  const statusTone =
    status === 'APPROVED' ? 'success'
      : status === 'REJECTED' || status === 'SUSPENDED' ? 'error'
        : status === 'PENDING' ? 'info'
          : 'neutral'

  return (
    <div className="instructor-application-page">
      <header className="instructor-application-page__header">
        <div>
          <h1>Become an instructor</h1>
          <p>Build your public profile, prove your qualifications, and submit for review.</p>
        </div>
        <div className="instructor-application-page__status">
          <span>Application status</span>
          <StatusBadge tone={statusTone}>{status}</StatusBadge>
        </div>
      </header>

      {message && <Alert tone={message.ok ? 'success' : 'error'}>{message.text}</Alert>}
      {status === 'PENDING' && (
        <Alert tone="info">Your application is under review. You cannot edit it until a decision is made.</Alert>
      )}
      {status === 'REJECTED' && (
        <Alert tone="error">
          Your application was rejected: {app.rejectionReason || 'no reason given'}.
          Fix the problems and submit again.
        </Alert>
      )}
      {status === 'SUSPENDED' && (
        <Alert tone="error">
          Your instructor account is suspended{app.rejectionReason ? `: ${app.rejectionReason}` : ''}.
        </Alert>
      )}
      {status === 'APPROVED' && (
        <Alert tone="success">
          You are approved.{' '}
          {user && !user.roles.includes('INSTRUCTOR') && (
            <Button size="sm" onClick={activate}>Activate instructor access</Button>
          )}
          <Link className="ui-button ui-button--secondary ui-button--sm" to={`/instructors/${app.id}`}>
            View public page
          </Link>
          {user && user.roles.includes('INSTRUCTOR') && ' Your instructor access is active.'}
        </Alert>
      )}

      <div className="instructor-application-page__steps">
        <section className="instructor-application-step">
          <header className="instructor-application-step__header">
            <div>
              <h2>1. About you</h2>
              <p>Describe your expertise and the value you bring to learners.</p>
            </div>
            <span className="instructor-application-step__number">1</span>
          </header>
          <div className="instructor-application-form">
            <Field label="Headline" htmlFor="instructor-headline" hint="A short professional summary, up to 150 characters.">
              <Input
                id="instructor-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                disabled={profileLocked}
                maxLength={150}
              />
            </Field>
            <Field label="Bio" htmlFor="instructor-bio">
              <Textarea
                id="instructor-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={profileLocked}
                maxLength={2000}
                rows={5}
              />
            </Field>
            <Field label="Expertise" htmlFor="instructor-expertise">
              <Input
                id="instructor-expertise"
                value={expertise}
                onChange={(e) => setExpertise(e.target.value)}
                disabled={profileLocked}
                maxLength={255}
              />
            </Field>
            <div className="instructor-application-form__actions">
              <Button onClick={saveProfile} disabled={profileLocked}>Save profile</Button>
            </div>
          </div>
        </section>

        <section className="instructor-application-step">
          <header className="instructor-application-step__header">
            <div>
              <h2>2. Qualifications</h2>
              <p>Add relevant qualifications and supporting documents for review.</p>
            </div>
            <span className="instructor-application-step__number">2</span>
          </header>
          {(app?.qualifications ?? []).length === 0 && (
            <EmptyState
              title="No qualifications added"
              description="Add a degree, certification, or relevant experience below."
            />
          )}
          <ul className="instructor-qualification-list">
            {(app?.qualifications ?? []).map((q) => (
              <li className="instructor-qualification" key={q.id}>
                <div className="instructor-qualification__head">
                  <div>
                    <strong>{q.type}: {q.title}</strong>
                    <p>
                      {q.institution}
                      {q.fieldOfStudy ? ` · ${q.fieldOfStudy}` : ''}
                      {q.startYear || q.endYear ? ` · ${q.startYear ?? ''}-${q.endYear ?? ''}` : ''}
                    </p>
                  </div>
                  <div>
                    {q.verified && <StatusBadge tone="success">Verified</StatusBadge>}
                    {!qualsLocked && (
                      <Button variant="ghost" size="sm" onClick={() => deleteQualification(q.id)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
                <ul className="instructor-document-list">
                  {q.documents.map((document) => (
                    <li className="instructor-document" key={document.id}>
                      <div className="instructor-document__copy">
                        <strong>{document.fileName}</strong>
                        <span>{Math.max(1, Math.round(document.sizeBytes / 1024))} KB</span>
                      </div>
                      <div>
                        <Button variant="secondary" size="sm" onClick={() => downloadDocument(document)}>
                          Download
                        </Button>
                        {!qualsLocked && (
                          <Button variant="ghost" size="sm" onClick={() => deleteDocument(document.id)}>
                            Delete
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {!qualsLocked && q.documents.length < 3 && (
                  <Field label="Proof document" htmlFor={`document-${q.id}`} hint="PDF, PNG, or JPG, up to 5 MB.">
                    <Input
                      id={`document-${q.id}`}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => {
                        uploadDocument(q.id, e.target.files[0])
                        e.target.value = ''
                      }}
                    />
                  </Field>
                )}
              </li>
            ))}
          </ul>
          {!qualsLocked && (
            <form className="instructor-application-form" onSubmit={addQualification}>
              <div className="instructor-application-form__grid">
                <Field label="Type" htmlFor="qualification-type">
                  <Select
                    id="qualification-type"
                    value={qual.type}
                    onChange={(e) => setQual({ ...qual, type: e.target.value })}
                  >
                    {QUAL_TYPES.map((type) => <option key={type}>{type}</option>)}
                  </Select>
                </Field>
                <Field label="Title" htmlFor="qualification-title">
                  <Input
                    id="qualification-title"
                    value={qual.title}
                    onChange={(e) => setQual({ ...qual, title: e.target.value })}
                    required
                  />
                </Field>
                <Field label="Institution" htmlFor="qualification-institution">
                  <Input
                    id="qualification-institution"
                    value={qual.institution}
                    onChange={(e) => setQual({ ...qual, institution: e.target.value })}
                    required
                  />
                </Field>
                <Field label="Field of study" htmlFor="qualification-field">
                  <Input
                    id="qualification-field"
                    value={qual.fieldOfStudy}
                    onChange={(e) => setQual({ ...qual, fieldOfStudy: e.target.value })}
                  />
                </Field>
                <Field label="Start year" htmlFor="qualification-start">
                  <Input
                    id="qualification-start"
                    type="number"
                    value={qual.startYear}
                    onChange={(e) => setQual({ ...qual, startYear: e.target.value })}
                  />
                </Field>
                <Field label="End year" htmlFor="qualification-end">
                  <Input
                    id="qualification-end"
                    type="number"
                    value={qual.endYear}
                    onChange={(e) => setQual({ ...qual, endYear: e.target.value })}
                  />
                </Field>
              </div>
              <div className="instructor-application-form__actions">
                <Button type="submit">Add qualification</Button>
              </div>
            </form>
          )}
          {qualsLocked && (
            <Alert tone="info">Qualifications are locked while the application is {status}.</Alert>
          )}
        </section>

        <section className="instructor-application-step">
          <header className="instructor-application-step__header">
            <div>
              <h2>3. Social and professional links</h2>
              <p>Add up to ten links that help reviewers understand your work.</p>
            </div>
            <span className="instructor-application-step__number">3</span>
          </header>
          <div className="instructor-link-list">
            {links.map((link, index) => (
              <div className="instructor-link-row" key={index}>
                <Field label="Platform" htmlFor={`link-platform-${index}`}>
                  <Select
                    id={`link-platform-${index}`}
                    value={link.platform}
                    disabled={profileLocked}
                    onChange={(e) =>
                      setLinks(links.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, platform: e.target.value } : item
                      ))
                    }
                  >
                    {PLATFORMS.map((platform) => <option key={platform}>{platform}</option>)}
                  </Select>
                </Field>
                <Field label="URL" htmlFor={`link-url-${index}`}>
                  <Input
                    id={`link-url-${index}`}
                    placeholder="https://..."
                    value={link.url}
                    disabled={profileLocked}
                    onChange={(e) =>
                      setLinks(links.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, url: e.target.value } : item
                      ))
                    }
                  />
                </Field>
                <Button
                  variant="ghost"
                  disabled={profileLocked}
                  onClick={() => setLinks(links.filter((_, itemIndex) => itemIndex !== index))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
          <div className="instructor-application-form__actions">
            <Button
              variant="secondary"
              disabled={profileLocked || links.length >= 10}
              onClick={() => setLinks([...links, { platform: 'LINKEDIN', url: '' }])}
            >
              Add link
            </Button>
            <Button disabled={profileLocked} onClick={saveLinks}>Save links</Button>
          </div>
        </section>

        <section className="instructor-application-step">
          <header className="instructor-application-step__header">
            <div>
              <h2>4. Submit</h2>
              <p>Save your profile and links before submitting for administrator review.</p>
            </div>
            <span className="instructor-application-step__number">4</span>
          </header>
          <div className="instructor-application-submit">
            <p>
              {canSubmit
                ? 'Your application is ready to submit.'
                : 'Submission is unavailable while your application is in its current state.'}
            </p>
            <Button onClick={submit} disabled={!canSubmit}>Submit application</Button>
          </div>
        </section>
      </div>
    </div>
  )
}