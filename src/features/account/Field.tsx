import type { ComponentProps, ReactNode } from 'react'

interface Props extends Omit<ComponentProps<'input'>, 'onChange'> {
  label: string
  update: (value: string) => void
  children?: ReactNode
}

export function Field({ label, update, children, ...input }: Props) {
  return (
    <label className="account-field">
      <span>{label}</span>
      <input {...input} onChange={(event) => update(event.target.value)} required />
      {children}
    </label>
  )
}
