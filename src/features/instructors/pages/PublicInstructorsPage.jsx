import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import Avatar from '../../../shared/components/Avatar'
import { RatingBadge } from '../../../shared/components/Stars'
import {
  Alert,
  Card,
  EmptyState,
  Skeleton,
} from '../../../shared/components/ui'
import '../styles/public-instructors.css'

export default function PublicInstructorsPage() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    publicApi
      .get('/public/instructors')
      .then((res) => setItems(res.data))
      .catch(() => setError('Could not load instructors.'))
  }, [])

  return (
    <div className="public-instructors-page">
      <header className="public-instructors-page__header">
        <h1>Meet our instructors</h1>
        <p>Learn from experienced professionals sharing practical knowledge.</p>
      </header>

      {error && <Alert tone="error">{error}</Alert>}
      {!items && !error && (
        <div className="public-instructors-grid" aria-label="Loading instructors">
          {[1, 2, 3].map((item) => (
            <div key={item} className="ui-card ui-card__body">
              <Skeleton width={64} height={64} />
              <Skeleton width="66%" />
              <Skeleton width="90%" />
            </div>
          ))}
        </div>
      )}
      {items && items.length === 0 && (
        <EmptyState
          title="No instructors listed yet"
          description="Instructor profiles will appear here when they are available."
        />
      )}

      {items && items.length > 0 && (
        <div className="public-instructors-grid">
          {items.map((i) => (
            <Card
              key={i.id}
              interactive
              className="public-instructor-card"
            >
              <Avatar name={i.fullName} url={i.avatarUrl} size={64} />
              <div>
                <Link to={`/instructors/${i.id}`}>
                  <strong>{i.fullName}</strong>
                </Link>
                <span>{i.headline}</span>
                <div className="public-instructor-card__rating">
                  <RatingBadge avg={i.avgRating} count={i.ratingCount} />
                </div>
                <span>{i.expertise}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}