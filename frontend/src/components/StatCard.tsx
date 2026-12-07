import type { ComponentType, SVGProps } from 'react'

interface StatCardProps {
  label: string
  value: string | number
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>
  tone?: 'blue' | 'teal' | 'green'
}


export default function StatCard({ label, value, icon: CardIcon, tone = 'blue' }: StatCardProps) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <span className="stat-card__icon">
        <CardIcon size={24} />
      </span>
      <div>
        <span className="stat-card__label">{label}</span>
        <strong className="stat-card__value">{value}</strong>
      </div>
    </div>
  )
}
