import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'
import {
  Alert,
  Button,
  Skeleton,
  StatusBadge,
} from '../../../shared/components/ui'
import '../styles/payment.css'

export default function FakePayPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/orders/${orderId}`)
      .then((res) => setOrder(res.data))
      .catch(() => setError('Order not found.'))
  }, [orderId])

  const complete = async (success) => {
    setBusy(true)
    setError('')
    try {
      const res = await api.post(`/payments/fake/${orderId}/complete`, { success })
      setOrder(res.data)
      if (success) navigate('/my-learning', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'The payment could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  if (!order) {
    return (
      <div className="payment-page">
        {error ? <Alert tone="error">{error}</Alert> : <Skeleton height={360} />}
        <Link to="/courses">All courses</Link>
      </div>
    )
  }

  return (
    <div className="payment-page">
      <header className="payment-page__header">
        <h1>Test payment</h1>
        <p>Review the order before simulating the development payment flow.</p>
      </header>

      <Alert tone="warning">
        This is a fake payment page for development. No money is charged.
      </Alert>

      <section className="payment-card">
        <div className="payment-summary">
          <div className="payment-summary__row">
            <span>Course</span>
            <strong>{order.courseTitle}</strong>
          </div>
          <div className="payment-summary__row">
            <span>Amount</span>
            <strong>{order.total} {order.currency}</strong>
          </div>
          <div className="payment-summary__row">
            <span>Status</span>
            <StatusBadge tone={
              order.status === 'PAID' ? 'success'
                : order.status === 'FAILED' ? 'error'
                  : order.status === 'PENDING' ? 'info'
                    : 'neutral'
            }>
              {order.status}
            </StatusBadge>
          </div>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        {order.status === 'PENDING' && (
          <div className="payment-actions">
            <Button disabled={busy} onClick={() => complete(true)}>Pay now (success)</Button>
            <Button variant="secondary" disabled={busy} onClick={() => complete(false)}>
              Simulate failed payment
            </Button>
          </div>
        )}
        {order.status === 'FAILED' && (
          <Alert tone="error">The payment failed. Go back to the course and try again.</Alert>
        )}
        {order.status === 'PAID' && (
          <Alert tone="success">
            Paid. <Link to="/my-learning">Go to my learning</Link>
          </Alert>
        )}
        {!['PENDING', 'FAILED', 'PAID'].includes(order.status) && (
          <Alert tone="info">
            This order is {order.status}. Start a new checkout from the course page.
          </Alert>
        )}
      </section>

      <div className="payment-page__footer">
        <Link className="ui-button ui-button--secondary" to="/courses">Back to courses</Link>
      </div>
    </div>
  )
}