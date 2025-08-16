import { HeaderClient } from './Component.client'
import React from 'react'

import type { Header } from '@/payload-types'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

export async function Header() {
  const payload = await getPayload({ config: configPromise })

  const headerData = await payload.find({
    collection: 'headers',
    depth: 1,
  })

  return <HeaderClient data={headerData?.docs?.[0]} />
}
