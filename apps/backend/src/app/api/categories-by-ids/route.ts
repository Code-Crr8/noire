// src/app/api/categories/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'



export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ids = searchParams.get('ids')

  if (!ids) {
    return NextResponse.json({ error: 'Missing ids parameter' }, { status: 400 })
  }

  const payload = await getPayload({ config: configPromise })
  const idsArray = ids.split(',').map(Number)

  try {
    const categories = await payload.find({
      collection: 'categories',
      where: {
        id: {
          in: idsArray,
        },
      },
    })

    return NextResponse.json(categories.docs)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
