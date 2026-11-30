export interface ComponentColor {
  accent: string
  soft: string
  border: string
}

export const componentColors: readonly ComponentColor[] = [
  { accent: 'var(--color-primary)', soft: 'var(--color-primary-soft)', border: 'var(--color-primary-border)' },
  { accent: 'var(--color-teal)', soft: 'var(--color-teal-soft)', border: 'var(--color-teal-border)' },
  { accent: 'var(--color-amber)', soft: 'var(--color-amber-soft)', border: 'var(--color-amber-border)' },
  { accent: 'var(--color-purple)', soft: 'var(--color-purple-soft)', border: 'var(--color-purple-border)' },
  { accent: 'var(--color-green)', soft: 'var(--color-green-soft)', border: 'var(--color-green-border)' },
]

export const getComponentColor = (index: number): ComponentColor =>
  componentColors[index % componentColors.length]!
