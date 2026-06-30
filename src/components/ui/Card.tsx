import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
  icon?: ReactNode
}

export function Card({ title, children, className = '', icon }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] p-4 transition-colors duration-200 hover:border-[var(--color-border-hover)] ${className}`}
    >
      {title && (
        <div className="mb-4 flex items-center gap-2">
          {icon && <span className="text-zinc-500">{icon}</span>}
          <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500">
            {title}
          </h3>
        </div>
      )}
      {children}
    </div>
  )
}
