import React, { Fragment } from 'react'

import type { Page } from '@/payload-types'

import { ArchiveBlock } from '@/blocks/ArchiveBlock/Component'
import { CallToActionBlock } from '@/blocks/CallToAction/Component'
import { ContentBlock } from '@/blocks/Content/Component'
import { FormBlock } from '@/blocks/Form/Component'
import { MediaBlock } from '@/blocks/MediaBlock/Component'
import { SectionBlock } from '@/blocks/SectionBlock/Component'
import { HeroBlock } from '@/blocks/HeroBlock/Component'
import { ImageBlock } from '@/blocks/ImageBlock/Component'
import { FeaturedProductsBlock } from '@/blocks/FeaturedProductsBlock/Component'
import { ProductCategoriesBlock } from '@/blocks/ProductCategoriesBlock/Component'
import { CTABlock } from '@/blocks/CTABlock/Component'
import { SpacerBlock } from '@/blocks/SpacerBlock/Component'
import { NavigationBlock } from '@/blocks/NavigationBlock/Component'
import { ProductGridBlock } from '@/blocks/ProductGridBlock/Component'
import { ProductFilterBlock } from '@/blocks/ProductFilterBlock/Component'
import { CategoryPillsBlock } from '@/blocks/CategoryPillsBlock/Component'
import { BreadCrumbBlock } from '@/blocks/BreadCrumbBlock/Component'

const blockComponents = {
  archive: ArchiveBlock,
  content: ContentBlock,
  cta: CTABlock,
  formBlock: FormBlock,
  mediaBlock: MediaBlock,
  section: SectionBlock,
  hero: HeroBlock,
  image: ImageBlock,
  featuredProducts: FeaturedProductsBlock,
  productCategories: ProductCategoriesBlock,
  ctta: CallToActionBlock,
  spacer: SpacerBlock,
  navigation: NavigationBlock,
  productGrid: ProductGridBlock,
  productFilter: ProductFilterBlock,
  categoryPills: CategoryPillsBlock,
  breadcrumb: BreadCrumbBlock,
}

export const RenderBlocks: React.FC<{
  blocks: Page['layout'][0][]
}> = (props) => {
  const { blocks } = props

  const hasBlocks = blocks && Array.isArray(blocks) && blocks.length > 0

  if (hasBlocks) {
    return (
      <Fragment>
        {blocks.map((block, index) => {
          const { blockType } = block

          if (blockType && blockType in blockComponents) {
            const Block = blockComponents[blockType as keyof typeof blockComponents]

            if (Block) {
              return (
                <div className="my-16" key={index}>
                  {/* @ts-expect-error there may be some mismatch between the expected types here */}
                  <Block {...block} disableInnerContainer />
                </div>
              )
            }
          }
          return null
        })}
      </Fragment>
    )
  }

  return null
}
