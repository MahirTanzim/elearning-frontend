import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import CourseCard from '../components/CourseCard'
import { LEVEL_LABELS } from '../../../shared/utils/format'

const PAGE_SIZE = 12

export default function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const category = params.get('category') || ''
  const level = params.get('level') || ''
  const price = params.get('price') || ''
  const sort = params.get('sort') || 'newest'
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState(q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    publicApi.get('/public/categories').then((res) => setCategories(res.data)).catch(() => { })
  }, [])

  // keeps the search box in step with the URL (for example when the back button is used)
  useEffect(() => {
    setSearch(q)
  }, [q])

  useEffect(() => {
    let ignore = false
    setError('')
    publicApi
      .get('/public/courses', {
        params: { q, category, level, price, sort, page, size: PAGE_SIZE },
      })
      .then((res) => {
        if (!ignore) setData(res.data)
      })
      .catch(() => {
        if (!ignore) setError('Could not load courses.')
      })
    return () => {
      ignore = true // a slower, older request must never overwrite a newer one
    }
  }, [q, category, level, price, sort, page])

  // changes one or more filters; every filter change goes back to the first page
  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value == null || (key === 'sort' && value === 'newest') || (key === 'page' && value === 0)) {
        next.delete(key)
      } else {
        next.set(key, String(value))
      }
    })
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const submitSearch = (e) => {
    e.preventDefault()
    update({ q: search.trim() })
  }

  const clearAll = () => setParams(new URLSearchParams())
  const hasFilters = q || category || level || price || sort !== 'newest'

  return (
    <div>
      <h1>Courses</h1>
      <p>
        <Link to="/">Home</Link>
      </p>

      <form onSubmit={submitSearch}>
        <input
          placeholder="Search courses or instructors"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          size={40}
        />{' '}
        <button type="submit">Search</button>
      </form>

      <p>
        <select value={category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>{' '}
        <select value={level} onChange={(e) => update({ level: e.target.value })}>
          <option value="">All levels</option>
          {Object.entries(LEVEL_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>{' '}
        <select value={price} onChange={(e) => update({ price: e.target.value })}>
          <option value="">Any price</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>{' '}
        <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="title">Title A-Z</option>
          <option value="rating">Highest rated</option>
        </select>{' '}
        {hasFilters && <button onClick={clearAll}>Clear all</button>}
      </p>


      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!data && !error && <p>Loading...</p>}

      {data && (
        <>
          <p>
            {data.totalElements} {data.totalElements === 1 ? 'course' : 'courses'} found
          </p>
          {data.items.length === 0 && <p>No courses match your search. Try fewer filters.</p>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {data.items.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <p>
              <button disabled={page <= 0} onClick={() => update({ page: page - 1 })}>Previous</button>{' '}
              Page {data.page + 1} of {data.totalPages}{' '}
              <button disabled={page >= data.totalPages - 1} onClick={() => update({ page: page + 1 })}>Next</button>
            </p>
          )}
        </>
      )}
    </div>
  )
}