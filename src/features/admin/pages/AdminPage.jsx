import { Link } from 'react-router-dom'
import '../styles/admin.css'

export default function AdminPage() {
  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Administration</h1>
          <p>Review instructor applications, course submissions, and user accounts.</p>
        </div>
      </header>
      <div className="admin-page__grid">
        <Link className="admin-card" to="/admin/instructor-applications">
          <span className="admin-card__icon" aria-hidden="true">IA</span>
          <h2>Instructor applications</h2>
          <p>Review qualifications, supporting documents, and approval decisions.</p>
        </Link>
        <Link className="admin-card" to="/admin/courses">
          <span className="admin-card__icon" aria-hidden="true">CA</span>
          <h2>Course approvals</h2>
          <p>Inspect submitted courses and approve, reject, or unpublish them.</p>
        </Link>
        <Link className="admin-card" to="/admin/users">
          <span className="admin-card__icon" aria-hidden="true">US</span>
          <h2>User management</h2>
          <p>Search accounts, review status, and manage restrictions or deletion.</p>
        </Link>
      </div>
    </div>
  )
}