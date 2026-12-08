import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="type-sign text-6xl font-extrabold text-sign">404</p>
      <h1 className="type-sign mt-3 text-2xl font-bold">This road doesn&apos;t go anywhere</h1>
      <p className="mt-2 text-gravel">The page you opened does not exist or has moved.</p>
      <Link to="/" className="btn-primary mt-6">Back to search</Link>
    </div>
  )
}
