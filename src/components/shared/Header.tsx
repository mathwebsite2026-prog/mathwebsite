'use client'

import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface HeaderProps extends HTMLAttributes<HTMLElement> {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  breadcrumbs?: { label: string; href?: string }[]
}

export function Header({
  title,
  subtitle,
  actions,
  breadcrumbs,
  className,
  ...props
}: HeaderProps) {
  return (
    <header
      className={cn(
        'relative z-10 lg:sticky lg:top-0 lg:z-20 bg-background/95 backdrop-blur-sm border-b border-border',
        className
      )}
      {...props}
    >
      <div className="px-4 py-3 sm:px-6 sm:py-4">
        {/* Breadcrumbs */}
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex flex-wrap items-center gap-1 text-xs text-text-secondary mb-2">
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
                {crumb.href ? (
                  <a href={crumb.href} className="hover:text-primary transition-colors">
                    {crumb.label}
                  </a>
                ) : (
                  <span className="text-text-primary font-medium">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-text-primary truncate">{title}</h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-text-secondary mt-0.5 line-clamp-2 sm:truncate">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap sm:flex-shrink-0">{actions}</div>
          )}
        </div>
      </div>
    </header>
  )
}
