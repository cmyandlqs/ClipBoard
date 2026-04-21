import type { PropsWithChildren } from 'react'

export function WindowShell({ children }: PropsWithChildren) {
  return (
    <main className="window-shell">
      <div className="window-shell__glow" />
      <div className="window-shell__panel">{children}</div>
    </main>
  )
}
