import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { LEVEL_LABELS } from '../../../shared/utils/format'

export default function MyLearningPage() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/me/enrollments')
      .then((res) => setItems(res.data))
      .catch(() => setError('Could not load your courses.'))
  }, [])

  return (
    <div>
      <h1>My learning</h1>
      <p>
        <Link to="/">Home</Link> | <Link to="/courses">Find more courses</Link>
      </p>

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items && items.length === 0 && <p>You have not enrolled in any course yet.</p>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {items &&
          items.map((c) => (
            <div key={c.courseId} style={{ border: '1px solid #ccc', width: 260, padding: 8 }}>
              {c.thumbnailUrl ? (
                <img src={c.thumbnailUrl} alt="" width={244} height={137} style={{ objectFit: 'cover', display: 'block' }} />
              ) : (
                <div style={{ width: 244, height: 137, background: '#ddd' }} />
              )}
              <h3 style={{ margin: '8px 0 4px' }}>{c.title}</h3>
              <div>{c.instructorName}</div>
              <div>{LEVEL_LABELS[c.level] || c.level}</div>

              <progress value={c.progressPercent} max="100" style={{ width: '100%' }} />
              <div>
                {c.progressPercent}% ({c.completedCount} of {c.totalCount} lessons)
              </div>
              {c.completedAt && <div><b>Completed</b></div>}

              <p>
                <Link to={`/learn/${c.courseId}`}>
                  {c.completedCount === 0 ? 'Start learning' : c.completedAt ? 'Review course' : 'Continue'}
                </Link>
                {c.courseStatus === 'PUBLISHED' && (
                  <>
                    {' | '}
                    <Link to={`/courses/${c.slug}`}>Course page</Link>
                  </>
                )}
              </p>
              {c.courseStatus !== 'PUBLISHED' && <i>No longer on sale. Your access stays.</i>}
            </div>
          ))}
      </div>
    </div>
  )
}