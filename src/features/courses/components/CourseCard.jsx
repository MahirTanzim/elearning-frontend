import { Link } from 'react-router-dom'
import { LEVEL_LABELS, formatPrice } from '../../../shared/utils/format'
import { RatingBadge } from '../../../shared/components/Stars'
import { Card, StatusBadge } from '../../../shared/components/ui'
import '../styles/course-card.css'

export default function CourseCard({ course }) {
  return (
    <Card interactive className="course-card">
      <Link className="course-card__link" to={`/courses/${course.slug}`}>
        {course.thumbnailUrl ? (
          <div className="course-card__media">
            <img src={course.thumbnailUrl} alt="" />
          </div>
        ) : (
          <div className="course-card__media">
            <span className="course-card__placeholder" aria-hidden="true">L</span>
          </div>
        )}
        <div className="course-card__body">
          <div className="course-card__meta">
            <StatusBadge>{course.categoryName}</StatusBadge>
            <span>{LEVEL_LABELS[course.level] || course.level}</span>
          </div>
          <h3 className="course-card__title">{course.title}</h3>
          <div className="course-card__instructor">By {course.instructorName}</div>
          <div className="course-card__rating">
            <RatingBadge avg={course.avgRating} count={course.ratingCount} />
          </div>
          <div className="course-card__footer">
            <span className="course-card__price">{formatPrice(course.price, course.currency)}</span>
          </div>
        </div>
      </Link>
    </Card>
  )
}