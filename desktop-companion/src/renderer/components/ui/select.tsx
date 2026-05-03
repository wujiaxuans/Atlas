import * as React from 'react'
import { cn } from '../../lib/cn'

function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return <select className={cn('ui-select', className)} {...props} />
}

export { Select }
