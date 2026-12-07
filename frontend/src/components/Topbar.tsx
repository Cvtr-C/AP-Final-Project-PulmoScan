interface BreadcrumbItem {
  label: string
  to?: string
}

interface TopbarProps {
  crumbs: BreadcrumbItem[]
  backTo?: string
}

import { useEffect, useState } from 'react'
import { ArrowLeftIcon, ChevronIcon } from './Icons'
import { Link } from '../router'



export default function Topbar({ crumbs, backTo }: TopbarProps) {
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('pulmoscan-theme') === 'dark' }
    catch { return false }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
    try { localStorage.setItem('pulmoscan-theme', darkMode ? 'dark' : 'light') } catch {}
  }, [darkMode])

  return (
    <div className="topbar">
      <nav className="breadcrumb" aria-label="Você está em">
        {backTo && (
          <Link to={backTo} className="breadcrumb__back" aria-label="Voltar">
            <ArrowLeftIcon size={18} />
          </Link>
        )}
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <span key={crumb.label} className="breadcrumb__item">
              {crumb.to && !isLast ? (
                <Link to={crumb.to}>{crumb.label}</Link>
              ) : (
                <strong aria-current={isLast ? 'page' : undefined}>{crumb.label}</strong>
              )}
              {!isLast && <ChevronIcon size={14} />}
            </span>
          )
        })}
      </nav>

      <div className="topbar__right">
        <button
          type="button"
          className="theme-toggle"
          onClick={() => setDarkMode((current) => !current)}
          aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
        >
          {darkMode ? (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
            </svg>
          )}
          <span>{darkMode ? 'Modo claro' : 'Modo escuro'}</span>
        </button>
      </div>
    </div>
  )
}
