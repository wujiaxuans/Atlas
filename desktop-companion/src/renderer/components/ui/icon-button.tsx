import * as React from 'react'
import { Button } from './button'
import { cn } from '../../lib/cn'

type IconButtonProps = React.ComponentProps<typeof Button> & {
  label: string
}

function IconButton({ label, className, children, ...props }: IconButtonProps) {
  return (
    <Button aria-label={label} title={label} className={cn('ui-icon-button', className)} {...props}>
      {children}
    </Button>
  )
}

export { IconButton }
