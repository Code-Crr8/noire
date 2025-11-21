import React from 'react'
import { RenderBlocks } from '@/blocks/RenderBlocks'
import { FilterProvider } from '@/providers/FilterProvider'
import type { Page } from '@/payload-types'

interface Props {
  blocks: Page['layout'][0][] // Assuming blocks prop will be passed
  children?: React.ReactNode
}

export const SectionBlock: React.FC<Props> = (props) => {
  const { blocks, children } = props
  return (
    <FilterProvider>
      <div>
        {blocks && <RenderBlocks blocks={blocks} />}
        {children}
      </div>
    </FilterProvider>
  )
}
