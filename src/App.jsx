import { useState, useEffect, useCallback } from 'react'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import TentangPage from './pages/FrontPage/TentangPage'
import ProgramPage from './pages/FrontPage/ProgramPage'
import EventPage from './pages/FrontPage/EventPage'
import BeritaPage from './pages/FrontPage/BeritaPage'
import DetailBeritaPage from './pages/FrontPage/DetailBeritaPage'
import ArtikelPage from './pages/FrontPage/ArtikelPage'
import PartnershipPage from './pages/FrontPage/PartnershipPage'
import KontakPage from './pages/FrontPage/KontakPage'

const PROTECTED_PAGES = ['dashboard']

const ALL_PAGES = [
  'login',
  'register',
  'dashboard',
  'tentang',
  'program',
  'event',
  'berita',
  'artikel',
  'partnership',
  'kontak',
]

/**
 * Hash route yang didukung:
 * #                     -> landing
 * #berita               -> daftar berita
 * #berita/contoh-slug   -> detail berita
 * #dashboard            -> dashboard default
 * #dashboard/about      -> dashboard sub-halaman about
 * #dashboard/listVideo  -> dashboard sub-halaman listVideo
 */
function getRouteFromHash() {
  const rawHash = window.location.hash.replace(/^#/, '').trim()
  const decodedHash = (() => {
    try {
      return decodeURIComponent(rawHash)
    } catch {
      return rawHash
    }
  })()

  if (!decodedHash) {
    return { page: 'landing', slug: null, subPage: null }
  }

  const [route, ...slugParts] = decodedHash.split('/')
  const slug = slugParts.join('/')

  if (route === 'berita' && slug) {
    return { page: 'detailBerita', slug, subPage: null }
  }

  if (route === 'dashboard') {
    return { page: 'dashboard', slug: null, subPage: slug || null }
  }

  if (ALL_PAGES.includes(route)) {
    return { page: route, slug: null, subPage: null }
  }

  return { page: 'landing', slug: null, subPage: null }
}

function requiresLogin(page) {
  const token = localStorage.getItem('inotal_token')
  return PROTECTED_PAGES.includes(page) && !token
}

function getInitialRoute() {
  const route = getRouteFromHash()

  if (requiresLogin(route.page)) {
    window.history.replaceState(null, '', '#login')
    return { page: 'login', slug: null, subPage: null }
  }

  return route
}

function App() {
  const [route, setRoute] = useState(getInitialRoute)

  const navigate = useCallback((target, options = {}) => {
    const { replace = false } = options
    const safeTarget = String(target || 'landing').replace(/^#/, '')
    const [targetPage, ...targetParts] = safeTarget.split('/')

    if (requiresLogin(targetPage)) {
      window.history.replaceState(null, '', '#login')
      setRoute({ page: 'login', slug: null, subPage: null })
      return
    }

    const nextRoute = (() => {
      if (targetPage === 'berita' && targetParts.length > 0) {
        return { page: 'detailBerita', slug: targetParts.join('/'), subPage: null }
      }
      if (targetPage === 'dashboard') {
        return { page: 'dashboard', slug: null, subPage: targetParts.join('/') || null }
      }
      return { page: targetPage === 'landing' ? 'landing' : targetPage, slug: null, subPage: null }
    })()

    setRoute(nextRoute)

    const hashString = safeTarget === 'landing' ? '' : `#${safeTarget}`
    if (replace) {
      window.history.replaceState(null, '', hashString || window.location.pathname)
    } else {
      if (window.location.hash !== hashString) {
        window.location.hash = hashString
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  // Pasang listener dulu: callback OAuth juga mengganti hash.
  useEffect(() => {
    const handleHashChange = () => {
      const nextRoute = getRouteFromHash()

      if (requiresLogin(nextRoute.page)) {
        window.history.replaceState(null, '', '#login')
        setRoute({ page: 'login', slug: null, subPage: null })
        return
      }

      setRoute(nextRoute)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  // Tangani callback Google OAuth.
  useEffect(() => {
    if (window.location.pathname !== '/auth/callback') return

    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')

    if (token) {
      localStorage.setItem('inotal_token', token)
      window.history.replaceState({}, '', '/#dashboard')
      setRoute({ page: 'dashboard', slug: null, subPage: null })
    } else {
      window.history.replaceState({}, '', '/#login')
      setRoute({ page: 'login', slug: null, subPage: null })
    }
  }, [])

  const { page, slug, subPage } = route

  if (page === 'login') return <LoginPage onNavigate={navigate} />
  if (page === 'register') return <RegisterPage onNavigate={navigate} />
  if (page === 'dashboard') return <DashboardPage onNavigate={navigate} initialSubPage={subPage} />
  if (page === 'tentang') return <TentangPage onNavigate={navigate} />
  if (page === 'program') return <ProgramPage onNavigate={navigate} />
  if (page === 'event') return <EventPage onNavigate={navigate} />
  if (page === 'berita') return <BeritaPage onNavigate={navigate} />
  if (page === 'detailBerita') {
    return <DetailBeritaPage onNavigate={navigate} slug={slug} />
  }
  if (page === 'artikel') return <ArtikelPage onNavigate={navigate} />
  if (page === 'partnership') return <PartnershipPage onNavigate={navigate} />
  if (page === 'kontak') return <KontakPage onNavigate={navigate} />

  return <LandingPage onNavigate={navigate} />
}

export default App
