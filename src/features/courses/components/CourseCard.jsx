import { Link } from 'react-router-dom'
import { LEVEL_LABELS, formatPrice } from '../../../shared/utils/format'
import { RatingBadge } from '../../../shared/components/Stars'

export default function CourseCard({ course }) {
  return (
    <div style={{ border: '1px solid #ccc', width: 260, padding: 8 }}>
      <Link to={`/courses/${course.slug}`}>
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt="" width={244} height={137} style={{ objectFit: 'cover', display: 'block' }} />
        ) : (
          <div style={{ width: 244, height: 137, background: '#ddd' }} />
        )}
        <h3 style={{ margin: '8px 0 4px' }}>{course.title}</h3>
      </Link>
      <div>{course.instructorName}</div>  
      <div><RatingBadge avg={course.avgRating} count={course.ratingCount} /></div>
      <div>
        {LEVEL_LABELS[course.level] || course.level} | {course.categoryName}
      </div>
      <div>
        <b>{formatPrice(course.price, course.currency)}</b>
      </div>
    </div>
  )
}