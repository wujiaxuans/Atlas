import * as React from 'react'
import { cn } from '../../lib/cn'

function Separator({ className, ...props }: React.ComponentProps<'div'>) {
  return <div role="separator" className={cn('ui-separator', className)} {...props} />
}

export { Separator }
