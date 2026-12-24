import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../../shared/services/apiClient'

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
      <div>
        {error ? <p style={{ color: 'red' }}>{error}</p> : <p>Loading...</p>}
        <Link to="/courses">All courses</Link>
      </div>
    )
  }

  return (
    <div>
      <h1>Test payment</h1>
      <p style={{ background: '#fff3cd', padding: 8 }}>
        This is a fake payment page for development. No money is charged.
      </p>
      <p>
        Course: <b>{order.courseTitle}</b>
      </p>
      <p>
        Amount: <b>{order.total} {order.currency}</b>
      </p>
      <p>Status: {order.status}</p>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {order.status === 'PENDING' ? (
        <>
          <button onClick={() => complete(true)} disabled={busy}>Pay now (success)</button>{' '}
          <button onClick={() => complete(false)} disabled={busy}>Simulate a failed payment</button>
        </>
      ) : order.status === 'FAILED' ? (
        <p>The payment failed. Go back to the course and try again.</p>
      ) : order.status === 'PAID' ? (
        <p>
          Paid. <Link to="/my-learning">Go to my learning</Link>
        </p>
      ) : (
        <p>This order is {order.status}. Start a new checkout from the course page.</p>
      )}
      <p>
        <Link to="/courses">Back to courses</Link>
      </p>
    </div>
  )
}