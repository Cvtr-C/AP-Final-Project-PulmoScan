import { UsersIcon, StethoscopeIcon, LungsIcon } from './Icons'
import { Link } from '../router'


const NAV_ITEMS = [
  { label: 'Visão geral', to: '/dashboard', section: 'dashboard', icon: LungsIcon },
  { label: 'Pacientes', to: '/patients', section: 'patients', icon: UsersIcon },
  { label: 'Médicos', to: '/doctors', section: 'doctors', icon: StethoscopeIcon },
]

export default function Sidebar({ section }: { section: string }) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <img className="sidebar__logo" src="/pulmoscan-logo.png" alt="Logo PulmoScan — pulmões" />
        <div>
          <strong>PulmoScan</strong>
          <span>Análise de Tomografia</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Navegação principal">
        {NAV_ITEMS.map(({ label, to, section: itemSection, icon: ItemIcon }) => {
          const active = section === itemSection
          return (
            <Link
              key={label}
              to={to}
              className={`sidebar__item${active ? ' sidebar__item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <ItemIcon size={22} />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      <img className="sidebar__art" src="/pulmoscan-logo-footer.png" alt="" aria-hidden="true" />
    </aside>
  )
}
