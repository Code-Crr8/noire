import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

interface SectionProps {
  padding?: { top?: "small" | "none" | "medium" | "large" | null; bottom?: "small" | "none" | "medium" | "large" | null };
  gridColumns?: number;
  gap?: string;
  backgroundColor?: string;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const host = req.headers.get('host')
  const payload = await getPayload({ config: configPromise })

  try {
    // 1. Find the company by domain
    const companies = await payload.find({
      collection: 'companies',
      where: {
        domain: {
          equals: host,
        },
      },
      limit: 1,
    })

    if (companies.docs.length === 0) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }
    const company = companies.docs[0]

    // 2. Find the page by slug and company
    const pages = await payload.find({
      collection: 'pages',
      where: {
        slug: {
          equals: slug,
        },
        company: {
          equals: company.id,
        },
        _status: {
          equals: 'published',
        },
      },
      limit: 1,
      depth: 2, // Add depth to populate relationships
    })

    if (pages.docs.length === 0) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 })
    }
    const page = pages.docs[0]

    // 3. Get all sections except the first one (Hero, Product Carousel, Category Grid)
    // This assumes the initial mobile payload only sends the Hero.
    // So, remaining sections are from index 1 onwards.
    const remainingSections = page.layout.slice(1)

    // 4. Normalize the data
    const normalizedSections = remainingSections.map(section => {
      const children = []
      const sectionProps: SectionProps = {}

      if (section.blockType === 'section') {
        if (section.gridConfig) sectionProps.gridColumns = section.gridConfig === '1-col' ? 1 : (section.gridConfig === '2-col' ? 2 : undefined);
        if (section.gap) sectionProps.gap = section.gap;
        if (section.backgroundColor) sectionProps.backgroundColor = section.backgroundColor;
        if (section.padding) sectionProps.padding = section.padding;
      }

      if (section.blockType === 'featuredProducts') {
        children.push({
          component: "ProductCarousel",
          props: {
            headline: section.headline,
            displayStyle: section.displayStyle,
            showPagination: section.showPagination,
            itemsPerRow: section.itemsPerRow,
            productIds: section.products?.map(p => (typeof p === 'object' ? p.id : p)) || [],
          }
        })
      } else if (section.blockType === 'productCategories') {
        children.push({
          component: "CategoryGrid",
          props: {
            headline: section.headline,
            displayStyle: section.displayStyle,
            gridColumns: section.gridColumns,
            categoryIds: section.categories?.map(c => (typeof c === 'object' ? c.id : c)) || [],
          }
        })
      } else {
        children.push({
          component: section.blockType,
          props: section,
        })
      }

      return {
        component: "Section",
        props: sectionProps,
        children: children,
      }
    })

    return NextResponse.json(normalizedSections)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}