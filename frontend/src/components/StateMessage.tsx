import type { ReactNode } from 'react'

interface StateMessageProps {
  kind: 'loading' | 'error' | 'empty'
  children: ReactNode
  onRetry?: () => void
}

import { AlertIcon } from './Icons'


export default function StateMessage({ kind, children, onRetry }: StateMessageProps) {
  if (kind === 'loading') {
    return (
      <div className="state" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>{children}</p>
      </div>
    )
  }

  if (kind === 'error') {
    return (
      <div className="state state--error" role="alert">
        <AlertIcon size={28} />
        <p>{children}</p>
        {onRetry && (
          <button type="button" className="button" onClick={onRetry}>
            Tentar novamente
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="state">
      <p>{children}</p>
    </div>
  )
}
