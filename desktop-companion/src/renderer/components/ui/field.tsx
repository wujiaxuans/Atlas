import * as React from 'react'
import { cn } from '../../lib/cn'

type FieldProps = React.ComponentProps<'label'> & {
  label: React.ReactNode
  hint?: React.ReactNode
}

function Field({ className, label, hint, children, ...props }: FieldProps) {
  return (
    <label className={cn('ui-field', className)} {...props}>
      <span className="ui-field-label">{label}</span>
      {children}
      {hint && <span className="ui-field-hint">{hint}</span>}
    </label>
  )
}

export { Field }
