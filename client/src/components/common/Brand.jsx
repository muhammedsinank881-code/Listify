import { Link } from 'react-router-dom'

function Brand({ className = 'brand', to = '/dashboard' }) {
  return (
    <Link className={className} to={to} aria-label="Listify home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M4.5 6.5h5l1.6 1.8h8.4v9.2a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 17.5v-11Z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span>Listify</span>
    </Link>
  )
}

export default Brand
