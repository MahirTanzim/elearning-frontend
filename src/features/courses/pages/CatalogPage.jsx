import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { publicApi } from '../../../shared/services/apiClient'
import CourseCard from '../components/CourseCard'
import { LEVEL_LABELS } from '../../../shared/utils/format'
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Pagination,
  Select,
  Skeleton,
} from '../../../shared/components/ui'
import '../styles/catalog.css'

const PAGE_SIZE = 12

export default function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const category = params.get('category') || ''
  const level = params.get('level') || ''
  const price = params.get('price') || ''
  const sort = params.get('sort') || 'newest'
  const page = Math.max(0, Number(params.get('page')) || 0)
  const requestKey = [q, category, level, price, sort, page].join('|')

  const [categories, setCategories] = useState([])
  const [searchState, setSearchState] = useState({ q, value: q })
  const [dataState, setDataState] = useState({ key: '', data: null })
  const [errorState, setErrorState] = useState({ key: '', message: '' })
  const search = searchState.q === q ? searchState.value : q
  const data = dataState.key === requestKey ? dataState.data : null
  const error = errorState.key === requestKey ? errorState.message : ''

  useEffect(() => {
    publicApi.get('/public/categories').then((res) => setCategories(res.data)).catch(() => { })
  }, [])

  useEffect(() => {
    let ignore = false
    publicApi
      .get('/public/courses', {
        params: { q, category, level, price, sort, page, size: PAGE_SIZE },
      })
      .then((res) => {
        if (!ignore) setDataState({ key: requestKey, data: res.data })
      })
      .catch(() => {
        if (!ignore) setErrorState({ key: requestKey, message: 'Could not load courses.' })
      })
    return () => {
      ignore = true // a slower, older request must never overwrite a newer one
    }
  }, [q, category, level, price, sort, page, requestKey])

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
  const categoryName = categories.find((item) => item.slug === category)?.name
  const activeFilters = [
    q && `Search: ${q}`,
    categoryName && `Category: ${categoryName}`,
    level && `Level: ${LEVEL_LABELS[level] || level}`,
    price && `Price: ${price === 'free' ? 'Free' : 'Paid'}`,
    sort !== 'newest' && `Sort: ${sort}`,
  ].filter(Boolean)

  return (
    <div className="catalog-page">
      <header className="catalog-page__header">
        <nav className="ui-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Courses</span>
        </nav>
        <h1>Explore courses</h1>
        <p>Search for a topic, narrow by level or price, and find your next course.</p>
      </header>

      <form className="catalog-search" onSubmit={submitSearch}>
        <Input
          aria-label="Search courses"
          placeholder="Search courses or instructors"
          value={search}
          onChange={(e) => setSearchState({ q, value: e.target.value })}
          maxLength={100}
        />
        <Button type="submit">Search courses</Button>
      </form>

      <section className="catalog-filter-panel" aria-label="Course filters">
        <Field label="Category" htmlFor="catalog-category">
          <Select
            id="catalog-category"
            value={category}
            onChange={(e) => update({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>{item.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Level" htmlFor="catalog-level">
          <Select
            id="catalog-level"
            value={level}
            onChange={(e) => update({ level: e.target.value })}
          >
            <option value="">All levels</option>
            {Object.entries(LEVEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Price" htmlFor="catalog-price">
          <Select
            id="catalog-price"
            value={price}
            onChange={(e) => update({ price: e.target.value })}
          >
            <option value="">Any price</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </Select>
        </Field>
        <Field label="Sort" htmlFor="catalog-sort">
          <Select
            id="catalog-sort"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="title">Title A-Z</option>
            <option value="rating">Highest rated</option>
          </Select>
        </Field>
        {hasFilters && (
          <Button variant="ghost" onClick={clearAll}>Clear all</Button>
        )}
      </section>

      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && (
        <div className="catalog-loading" aria-label="Loading courses">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="ui-card">
              <Skeleton height={180} />
              <div className="ui-card__body">
                <Skeleton width="70%" />
                <Skeleton width="92%" height={24} />
                <Skeleton width="48%" />
              </div>
            </div>
          ))}
        </div>
      )}

      {data && (
        <>
          <div className="catalog-summary">
            <span>
              <strong>{data.totalElements}</strong>{' '}
              {data.totalElements === 1 ? 'course' : 'courses'} found
            </span>
            {activeFilters.length > 0 && (
              <div className="catalog-active-filters">
                {activeFilters.map((filter) => (
                  <span key={filter} className="catalog-active-filter">{filter}</span>
                ))}
              </div>
            )}
          </div>

          {data.items.length === 0 && (
            <EmptyState
              title="No courses match"
              description="Try a broader search or clear one of your filters."
              action={hasFilters ? <Button variant="secondary" onClick={clearAll}>Clear filters</Button> : null}
            />
          )}

          <div className="catalog-grid">
            {data.items.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="catalog-pagination">
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                onPrevious={() => update({ page: page - 1 })}
                onNext={() => update({ page: page + 1 })}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}