'use client'
import { Header } from '@/payload-types'
import { RowLabelProps, useRowLabel } from '@payloadcms/ui'

export const RowLabel: React.FC<RowLabelProps> = () => {
  const data = useRowLabel<NonNullable<Header['navItems']>[number]>()

  let label = 'Row'
  if (data?.data?.blockType === 'link' && data?.data?.link?.label) {
    label = `Nav item ${data.rowNumber !== undefined ? data.rowNumber + 1 : ''}: ${data.data.link.label}`
  } else if (data?.data?.blockType === 'cartIcon') {
    label = `Cart Icon ${data.rowNumber !== undefined ? data.rowNumber + 1 : ''}`
  } else if (data?.data?.blockType === 'loginButton') {
    label = `Login Button ${data.rowNumber !== undefined ? data.rowNumber + 1 : ''}`
  }

  return <div>{label}</div>
}
