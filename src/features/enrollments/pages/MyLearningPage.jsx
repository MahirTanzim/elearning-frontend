import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import { LEVEL_LABELS } from '../../../shared/utils/format'
import {
  Alert,
  Card,
  EmptyState,
  Progress,
  Skeleton,
  StatusBadge,
} from '../../../shared/components/ui'
import '../styles/my-learning.css'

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
    <div className="my-learning-page">
      <header className="my-learning-page__header">
        <div>
          <h1>My learning</h1>
          <p>Continue your courses and keep every lesson moving forward.</p>
        </div>
        <Link className="ui-button ui-button--secondary" to="/courses">Find more courses</Link>
      </header>

      {error && <Alert tone="error">{error}</Alert>}
      {!items && !error && (
        <div className="my-learning-loading" aria-label="Loading your courses">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="ui-card">
              <Skeleton height={190} />
              <div className="ui-card__body">
                <Skeleton width="72%" />
                <Skeleton width="92%" height={24} />
                <Skeleton width="45%" />
              </div>
            </div>
          ))}
        </div>
      )}
      {items && items.length === 0 && (
        <EmptyState
          title="Your learning list is empty"
          description="Enroll in a course to start tracking your progress here."
          action={<Link className="ui-button ui-button--primary" to="/courses">Explore courses</Link>}
        />
      )}

      <div className="my-learning-page__grid">
        {items &&
          items.map((c) => (
            <Card key={c.courseId} className="my-learning-card">
              <div className="my-learning-card__media">
                {c.thumbnailUrl ? (
                  <img src={c.thumbnailUrl} alt="" />
                ) : (
                  <span className="my-learning-card__placeholder" aria-hidden="true">L</span>
                )}
              </div>
              <div className="my-learning-card__body">
                <div>
                  <h2>{c.title}</h2>
                  <div className="my-learning-card__meta">
                    <span>{c.instructorName}</span>
                    <StatusBadge>{LEVEL_LABELS[c.level] || c.level}</StatusBadge>
                    {c.completedAt && <StatusBadge tone="success">Completed</StatusBadge>}
                  </div>
                </div>
                <div className="my-learning-card__progress">
                  <Progress value={c.progressPercent} label={`${c.title} progress`} />
                  <div className="my-learning-card__progress-copy">
                    <span>{c.progressPercent}% complete</span>
                    <span>{c.completedCount} of {c.totalCount} lessons</span>
                  </div>
                </div>
                <div className="my-learning-card__actions">
                  <Link className="ui-button ui-button--primary" to={`/learn/${c.courseId}`}>
                    {c.completedCount === 0 ? 'Start learning' : c.completedAt ? 'Review course' : 'Continue learning'}
                  </Link>
                  {c.courseStatus === 'PUBLISHED' && (
                    <Link className="ui-button ui-button--secondary" to={`/courses/${c.slug}`}>
                      Course page
                    </Link>
                  )}
                </div>
                {c.courseStatus === 'PUBLISHED' && (
                  <span className="my-learning-card__notice">Available to learn and review.</span>
                )}
                {c.courseStatus !== 'PUBLISHED' && (
                  <span className="my-learning-card__notice">
                    This course is no longer on sale. Your access stays available.
                  </span>
                )}
              </div>
            </Card>
          ))}
      </div>
    </div>
  )
}