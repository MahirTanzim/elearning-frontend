import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { publicApi } from '../../../shared/services/apiClient'
import { useAuth } from '../../../app/providers/useAuth'
import { RatingBadge, StarInput, Stars } from '../../../shared/components/Stars'

const PAGE_SIZE = 5

function errorText(err) {
  const data = err.response?.data
  if (data?.fieldErrors) return Object.values(data.fieldErrors).join(' ')
  return data?.message || 'Something went wrong. Please try again.'
}

export default function ReviewsSection({ kind, targetId }) {
  const { user } = useAuth()
  const isAdmin = !!user?.roles.includes('ADMIN')

  const pageKey = `${kind}:${targetId}`
  const [pageState, setPageState] = useState({ key: pageKey, page: 0 })
  const page = pageState.key === pageKey ? pageState.page : 0
  const [reloadKey, setReloadKey] = useState(0)
  const listKey = `${kind}:${targetId}:${page}:${reloadKey}`
  const [listState, setListState] = useState({ key: '', data: null, error: '' })
  const list = listState.key === listKey ? listState.data : null
  const listError = listState.key === listKey ? listState.error : ''

  const mineKey = `${user?.id || ''}:${kind}:${targetId}`
  const [mineState, setMineState] = useState({ key: '', data: null })
  const mine = mineState.key === mineKey ? mineState.data : null
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  // the public list and the summary
  useEffect(() => {
    let ignore = false
    publicApi
      .get(`/public/${kind}/${targetId}/reviews`, { params: { page, size: PAGE_SIZE } })
      .then((res) => {
        if (!ignore) setListState({ key: listKey, data: res.data, error: '' })
      })
      .catch(() => {
        if (!ignore) setListState({
          key: listKey,
          data: null,
          error: 'Could not load the reviews.',
        })
      })
    return () => {
      ignore = true
    }
  }, [kind, targetId, page, reloadKey, listKey])

  // can this learner review, and what did they write before?
  useEffect(() => {
    if (!user) {
      return
    }
    api
      .get(`/reviews/${kind}/${targetId}/mine`)
      .then((res) => {
        setMineState({ key: mineKey, data: res.data })
        setRating(res.data.review?.rating || 0)
        setComment(res.data.review?.comment || '')
      })
      .catch(() => setMineState({ key: mineKey, data: null }))
  }, [user, kind, targetId, mineKey])

  const setPage = (value) => setPageState({ key: pageKey, page: value })

  const submit = async (e) => {
    e.preventDefault()
    if (rating < 1) {
      setMessage({ ok: false, text: 'Please choose a star rating.' })
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const res = await api.put(`/reviews/${kind}/${targetId}/mine`, { rating, comment })
      setMineState((state) => ({
        ...state,
        data: state.data && { ...state.data, review: res.data.review },
      }))
      setPage(0)
      setReloadKey((k) => k + 1)
      setMessage({ ok: true, text: 'Thank you! Your review is saved.' })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const removeMine = async () => {
    if (!window.confirm('Delete your review?')) return
    setBusy(true)
    setMessage(null)
    try {
      await api.delete(`/reviews/${kind}/${targetId}/mine`)
      setMineState((state) => ({
        ...state,
        data: state.data && { ...state.data, review: null },
      }))
      setRating(0)
      setComment('')
      setPage(0)
      setReloadKey((k) => k + 1)
      setMessage({ ok: true, text: 'Your review was deleted.' })
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const adminRemove = async (reviewId) => {
    const reason = window.prompt('Why is this review being deleted? (at least 10 characters)')
    if (!reason) return
    try {
      await api.delete(`/admin/reviews/${kind}/${reviewId}`, { params: { reason } })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) })
    }
  }

  const summary = list?.summary
  const reviews = list?.page

  return (
    <div>
      <h2>Ratings and reviews</h2>

      {listError && <p style={{ color: 'red' }}>{listError}</p>}
      {!list && !listError && <p>Loading...</p>}

      {summary && (
        <>
          <p>
            <RatingBadge avg={summary.average} count={summary.count} />
          </p>
          {summary.count > 0 && (
            <table>
              <tbody>
                {summary.distribution.map((row) => (
                  <tr key={row.stars}>
                    <td>{row.stars} ★</td>
                    <td>
                      <progress value={row.count} max={summary.count} style={{ width: 160 }} />
                    </td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {/* ---------- the learner's own review ---------- */}
      {!user && (
        <p>
          <Link to="/login">Log in</Link> to rate this.
        </p>
      )}
      {user && mine && (mine.canReview || mine.review) && (
        <form onSubmit={submit} style={{ border: '1px solid #ccc', padding: 12, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>{mine.review ? 'Your review' : 'Write a review'}</h3>
          {!mine.canReview && mine.reason && <p style={{ color: '#a60' }}>{mine.reason}</p>}
          <StarInput value={rating} onChange={setRating} disabled={busy || !mine.canReview} />
          <div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              cols={50}
              maxLength={2000}
              placeholder="Share your experience (optional)"
              disabled={busy || !mine.canReview}
            />
          </div>
          {mine.canReview && (
            <button type="submit" disabled={busy}>
              {mine.review ? 'Update review' : 'Submit review'}
            </button>
          )}{' '}
          {mine.review && (
            <button type="button" onClick={removeMine} disabled={busy}>
              Delete my review
            </button>
          )}
        </form>
      )}
      {user && mine && !mine.canReview && !mine.review && mine.reason && <p>{mine.reason}.</p>}
      {message && <p style={{ color: message.ok ? 'green' : 'red' }}>{message.text}</p>}

      {/* ---------- the public list ---------- */}
      {reviews && reviews.items.length === 0 && <p>No reviews yet.</p>}
      {reviews &&
        reviews.items.map((r) => (
          <div key={r.id} style={{ borderTop: '1px solid #eee', padding: '8px 0' }}>
            <Stars value={r.rating} /> <b>{r.reviewerName}</b>{' '}
            <small>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</small>
            {isAdmin && (
              <>
                {' '}
                <button onClick={() => adminRemove(r.id)}>Delete (admin)</button>
              </>
            )}
            {r.comment && <div style={{ whiteSpace: 'pre-wrap' }}>{r.comment}</div>}
          </div>
        ))}

      {reviews && reviews.totalPages > 1 && (
        <p>
          <button disabled={page <= 0} onClick={() => setPage(page - 1)}>Previous</button> Page {reviews.page + 1} of{' '}
          {reviews.totalPages}{' '}
          <button disabled={page >= reviews.totalPages - 1} onClick={() => setPage(page + 1)}>Next</button>
        </p>
      )}
    </div>
  )
}