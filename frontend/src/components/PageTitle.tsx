import type { ComponentType, ReactNode } from 'react'
import type { SVGProps } from 'react'

interface PageTitleProps {
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>
  title: string
  subtitle: string
  action?: ReactNode
}


export default function PageTitle({ icon: TitleIcon, title, subtitle, action }: PageTitleProps) {
  return (
    <div className="page-title">
      <span className="page-title__icon">
        <TitleIcon size={30} />
      </span>
      <div className="page-title__text">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && <div className="page-title__action">{action}</div>}
    </div>
  )
}
