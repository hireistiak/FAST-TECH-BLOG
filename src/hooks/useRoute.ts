import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'post'; slug: string }
  | { name: 'saved' }
  | { name: 'suggestions' }
  | { name: 'admin'; page: string; id?: string }

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\//, '')
  const [page, param] = path.split('/')
  if (page === 'post' && param) return { name: 'post', slug: decodeURIComponent(param) }
  if (page === 'saved') return { name: 'saved' }
  if (page === 'suggestions') return { name: 'suggestions' }
  if (page === 'admin') {
    const adminPage = param ?? 'dashboard'
    const id = path.split('/')[2]
    return { name: 'admin', page: adminPage, id }
  }
  return { name: 'home' }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function navigate(hash: string): void {
  window.location.hash = hash
}
