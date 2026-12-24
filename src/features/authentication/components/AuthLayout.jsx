import { Link } from 'react-router-dom'
import '../styles/auth.css'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-page__aside">
        <Link className="ui-brand auth-page__brand" to="/">
          <span className="ui-brand__mark" aria-hidden="true">L</span>
          <span>Learnly</span>
        </Link>
        <div className="auth-page__aside-copy">
          <p className="auth-page__eyebrow">Learn with clarity</p>
          <h2>One focused place for every step of your learning journey.</h2>
          <p>Find courses, build progress, and keep your next lesson close at hand.</p>
        </div>
        <ul className="auth-page__benefits">
          <li><span>✓</span> Continue where you left off</li>
          <li><span>✓</span> Keep progress across every course</li>
          <li><span>✓</span> Learn through video, PDF, and text</li>
        </ul>
      </aside>
      <div className="auth-page__main">
        <section className="auth-panel">
          <header className="auth-panel__header">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </header>
          {children}
          {footer && <footer className="auth-panel__footer">{footer}</footer>}
        </section>
      </div>
    </div>
  )
}
