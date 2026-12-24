import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import Avatar from '../../../shared/components/Avatar'
import { CourseCard } from '../../courses'
import { ReviewsSection } from '../../reviews'
import { RatingBadge } from '../../../shared/components/Stars'
import {
  Alert,
  EmptyState,
  Skeleton,
} from '../../../shared/components/ui'
import '../styles/public-instructor.css'

// Links are validated on the server too, but we never trust one blindly in an href
const safeHref = (url) => (/^https?:\/\//i.test(url) ? url : '#')

export default function PublicInstructorPage() {
  const { id } = useParams()
  const [instructorState, setInstructorState] = useState({ key: '', instructor: null, error: '' })
  const [courses, setCourses] = useState([])
  const instructor = instructorState.key === id ? instructorState.instructor : null
  const error = instructorState.key === id ? instructorState.error : ''

  useEffect(() => {
    publicApi
      .get(`/public/instructors/${id}`)
      .then((res) => setInstructorState({ key: id, instructor: res.data, error: '' }))
      .catch((err) =>
        setInstructorState({
          key: id,
          instructor: null,
          error: err.response?.status === 404
            ? 'This instructor was not found.'
            : 'Could not load the profile.',
        })
      )
  }, [id])

  // NEW: loads this instructor's published courses
  useEffect(() => {
    publicApi
      .get('/public/courses', { params: { instructorId: id, size: 24 } })
      .then((res) => setCourses(res.data.items))
      .catch(() => setCourses([]))
  }, [id])

  if (error) {
    return (
      <div className="public-instructor-page">
        <Alert tone="error">{error}</Alert>
        <Link to="/instructors">All instructors</Link>
      </div>
    )
  }
  if (!instructor) {
    return (
      <div className="public-instructor-page" aria-label="Loading instructor">
        <Skeleton height={250} />
        <Skeleton height={220} />
      </div>
    )
  }

  return (
    <div className="public-instructor-page">
      <nav className="public-instructor-page__breadcrumb" aria-label="Breadcrumb">
        <Link to="/instructors">All instructors</Link>
      </nav>

      <section className="public-instructor__hero">
        <Avatar name={instructor.fullName} url={instructor.avatarUrl} size={120} />
        <div>
          <h1>{instructor.fullName}</h1>
          <p className="public-instructor__headline">{instructor.headline}</p>
          <p className="public-instructor__expertise">{instructor.expertise}</p>
          <div className="public-instructor__rating">
            <RatingBadge avg={instructor.avgRating} count={instructor.ratingCount} />
          </div>
        </div>
      </section>

      <section className="public-instructor__section">
        <h2>About</h2>
        <p className="public-instructor__bio">{instructor.bio}</p>
      </section>

      <section className="public-instructor__section">
        <h2>Qualifications</h2>
        {instructor.qualifications.length === 0 && (
          <EmptyState
            title="No qualifications listed"
            description="This instructor has not added qualifications yet."
          />
        )}
        <ul className="public-instructor__qualifications">
          {instructor.qualifications.map((qualification, index) => (
            <li className="public-instructor__qualification" key={index}>
              <strong>{qualification.title}</strong>
              <p>
                {qualification.institution}
                {qualification.fieldOfStudy ? ` · ${qualification.fieldOfStudy}` : ''}
                {qualification.startYear || qualification.endYear
                  ? ` · ${qualification.startYear ?? ''}-${qualification.endYear ?? ''}`
                  : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {instructor.socialLinks.length > 0 && (
        <section className="public-instructor__section">
          <h2>Find them online</h2>
          <ul className="public-instructor__links">
            {instructor.socialLinks.map((link) => (
              <li className="public-instructor__link" key={link.platform}>
                <strong>{link.platform}</strong>
                <p>
                  <a href={safeHref(link.url)} target="_blank" rel="noopener noreferrer nofollow">
                    {link.url}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="public-instructor__section">
        <h2>Courses by {instructor.fullName}</h2>
        {courses.length === 0 && (
          <EmptyState
            title="No published courses yet"
            description="Published courses from this instructor will appear here."
          />
        )}
        <div className="public-instructor__courses">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>
      <ReviewsSection kind="instructors" targetId={instructor.id} />
    </div>
  )
}