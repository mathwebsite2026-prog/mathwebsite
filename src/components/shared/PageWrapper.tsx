import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface PageWrapperProps extends HTMLAttributes<HTMLDivElement> {
  /** Sidebar-lı layout üçün true (admin/student) */
  withSidebar?: boolean
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

const maxWidthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
  '2xl': 'max-w-7xl',
  full: 'max-w-full',
}

export function PageWrapper({
  children,
  withSidebar = false,
  maxWidth = 'full',
  className,
  ...props
}: PageWrapperProps) {
  if (withSidebar) {
    return (
      <div
        className={cn('lg:ml-60 min-h-screen flex flex-col', className)}
        {...props}
      >
        {children}
      </div>
    )
  }

  return (
    <div className={cn('min-h-screen bg-background', className)} {...props}>
      <div className={cn('mx-auto', maxWidthClasses[maxWidth])}>{children}</div>
    </div>
  )
}

interface PageContentProps extends HTMLAttributes<HTMLDivElement> {
  padding?: boolean
}

export function PageContent({
  children,
  padding = true,
  className,
  ...props
}: PageContentProps) {
  return (
    <main
      className={cn(
        'flex-1',
        padding && 'px-4 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-24 lg:pb-6',
        className
      )}
      {...props}
    >
      {children}
    </main>
  )
}
