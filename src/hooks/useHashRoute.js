import { useEffect, useState } from 'react'

const ROUTES = ['dashboard', 'study', 'leetcode', 'revise', 'analytics', 'settings']

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return ROUTES.includes(raw) ? raw : 'dashboard'
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash())

  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [route])

  const navigate = (next) => {
    if (!ROUTES.includes(next)) return
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`
    } else {
      setRoute(next)
    }
  }

  return [route, navigate]
}

export { ROUTES }
