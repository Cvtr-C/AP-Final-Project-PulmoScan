import type { AnchorHTMLAttributes, ReactNode } from 'react'

import { useEffect, useState } from 'react'



const currentPath = () => window.location.hash.replace(/^#/, '') || '/dashboard'

export function useRoute() {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const onChange = () => setPath(currentPath())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return path
}

export function navigate(path) {
  window.location.hash = path
}

export function Link({ to, children, ...props }: { to: string; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return (
    <a href={`#${to}`} {...props}>
      {children}
    </a>
  )
}
