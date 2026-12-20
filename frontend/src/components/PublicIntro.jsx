import React, { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Briefcase } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import './PublicIntro.css'

const INTRO_DURATION_MS = 8000
const EMBERS = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  size: `${2 + (index % 4)}px`,
  delay: `${(index % 6) * 0.1}s`,
  drift: `${((index * 17) % 100) - 50}px`,
}))

const publicPaths = new Set(['/', '/jobs', '/companies', '/about', '/contact', '/career-resources'])

function isPublicPath(pathname) {
  return publicPaths.has(pathname)
    || pathname.startsWith('/jobs/')
    || pathname.startsWith('/companies/')
}

export default function PublicIntro() {
  const { pathname } = useLocation()
  const { user, loading } = useAuth()
  const [phase, setPhase] = useState('hidden')
  const hasCheckedEntry = useRef(false)
  const eligible = !loading && !user && isPublicPath(pathname)
  const visible = phase !== 'hidden'

  useLayoutEffect(() => {
    if (loading || hasCheckedEntry.current) return
    hasCheckedEntry.current = true
    if (!eligible) return

    setPhase('playing')
  }, [eligible, loading])

  useLayoutEffect(() => {
    if (!eligible) {
      setPhase('hidden')
    }
  }, [eligible])

  useLayoutEffect(() => {
    if (phase === 'playing') {
      const hideTimer = window.setTimeout(() => setPhase('hidden'), INTRO_DURATION_MS)
      return () => window.clearTimeout(hideTimer)
    }
    return undefined
  }, [phase])

  useLayoutEffect(() => {
    if (!visible) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className="public-intro"
      role="status"
      aria-live="polite"
      aria-label="Liberia Job Portal introduction"
    >
      <div className="public-intro__atmosphere" aria-hidden="true" />
      <div className="public-intro__fire" aria-hidden="true">
        <svg className="public-intro__flames" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="intro-flame-gold" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff4b0" stopOpacity=".88" />
              <stop offset=".35" stopColor="#ffc247" stopOpacity=".92" />
              <stop offset="1" stopColor="#f97316" stopOpacity=".96" />
            </linearGradient>
            <linearGradient id="intro-flame-orange" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#ffdc72" stopOpacity=".86" />
              <stop offset=".46" stopColor="#ff8a24" stopOpacity=".94" />
              <stop offset="1" stopColor="#b93819" stopOpacity=".92" />
            </linearGradient>
            <linearGradient id="intro-flame-red" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#ffb02e" stopOpacity=".68" />
              <stop offset="1" stopColor="#8c241b" stopOpacity=".84" />
            </linearGradient>
          </defs>
          <path fill="url(#intro-flame-red)" d="M0 640V510c55-43 53-112 102-154 19 75 82 100 59 191 67-64 75-148 124-219 11 89 78 114 50 226 77-75 64-205 131-276 3 98 67 142 47 245 77-59 94-154 145-232 20 99 72 140 49 258 72-77 78-192 136-276 9 101 68 158 39 275 81-75 83-169 141-234 20 100 75 145 48 247 68-61 80-134 135-183 34 94 87 130 71 224l73 38v0Z" />
          <path fill="url(#intro-flame-orange)" d="M0 640V567c62-38 46-116 100-169 17 70 60 102 35 171 62-44 61-132 113-186 12 86 55 113 31 189 72-52 57-157 112-217 18 88 55 120 33 205 72-58 66-162 123-224 14 95 59 128 35 215 78-58 79-154 133-213 15 91 61 133 35 222 72-54 75-144 128-197 22 82 62 125 43 210 67-43 76-117 124-157 35 74 75 109 57 179l41 45v0Z" />
          <path fill="url(#intro-flame-gold)" d="M0 640v-29c58-41 42-101 89-148 15 66 44 89 23 149 53-48 53-114 94-158 15 74 42 100 24 164 58-43 52-125 97-177 15 73 47 103 29 167 60-47 57-132 101-184 16 79 48 106 29 176 64-47 61-126 106-173 17 76 51 108 31 174 61-44 59-119 103-164 18 70 48 97 33 163 58-37 61-91 101-127 26 62 53 89 41 137H0Z" />
        </svg>
      </div>

      <div className="public-intro__embers" aria-hidden="true">
        {EMBERS.map((ember) => (
          <span
            key={ember.id}
            className="public-intro__ember"
            style={{
              '--ember-left': ember.left,
              '--ember-size': ember.size,
              '--ember-delay': ember.delay,
              '--ember-drift': ember.drift,
            }}
          />
        ))}
      </div>

      <div className="public-intro__brand">
        <span className="public-intro__logo">
          <Briefcase aria-hidden="true" />
        </span>
        <p className="public-intro__name">Liberia Job Portal</p>
        <p className="public-intro__tagline">Discover Opportunities. Build Your Future.</p>
      </div>
    </div>
  )
}
