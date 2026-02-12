import React from 'react'

interface Props {
  children?: React.ReactNode
}

export const CTABlock: React.FC<Props> = (props) => {
  const { children } = props
  return <div>{children}</div>
}
