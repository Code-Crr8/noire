import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

// 1. Import the generated type for your 'pages' collection
//    Adjust the path if your payload-types.ts file is elsewhere.
import { Page } from '@/payload-types' 

interface SectionProps {
  padding?: { top?: "small" | "none" | "medium" | "large" | null; bottom?: "small" | "none" | "medium" | "large" | null } | null;
  gridColumns?: number | null;
  gap?: string | null;
  backgroundColor?: string | null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const host = _req.headers.get('host')
  const payload = await getPayload({ config: configPromise })

  try {
    const companies = await payload.find({
      collection: 'companies',
      where: { domain: { equals: host } },
      limit: 1,
    })

    if (companies.docs.length === 0) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }
    const company = companies.docs[0]

    const pages = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug }, company: { equals: company.id }, _status: { equals: 'published' } },
      limit: 1,
      depth: 2,
    })

    if (pages.docs.length === 0) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 })
    }
    // 2. Assert the correct type for the page document
    const page = pages.docs[0] as Page

    // Get all sections from index 3 onwards for the footer/lazy-load
    const footerSections = page.layout.slice(3)

    // 3. Use the correct type for the 'section' parameter in the map function.
    //    `Page['layout'][number]` is a TypeScript trick to get the type of a single
    //    element from the `layout` array type.
    const normalizedSections = footerSections.map((section: Page['layout'][number]) => {
      const sectionProps: SectionProps = {};
      let children: Record<string, unknown>[] = [];

      // This `if` statement now acts as a "type guard".
      // Inside this block, TypeScript knows `section` is specifically the 'section' block type.
      if (section.blockType === 'section') {
        // Step 1: Extract props from the outer "Section" block
        // No type errors here anymore!
        sectionProps.gridColumns = section.gridConfig === '1-col' ? 1 : (section.gridConfig === '2-col' ? 2 : null);
        sectionProps.gap = section.gap ?? null;
        sectionProps.backgroundColor = section.backgroundColor ?? null;
        sectionProps.padding = section.padding ?? null;

        // Step 2: Process the inner content blocks
        if (section.blocks && Array.isArray(section.blocks)) {
          // 4. Also type the inner block correctly. `typeof section.blocks[number]` gets the
          //    type of an element within this specific section's `blocks` array.
          children = section.blocks.map((block: typeof section.blocks[number]) => {
            const componentName = (block.blockType as string)
              .split(/[-_]/)
              .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join('');

            const { id: _id, blockName: _blockName, blockType: _blockType, ...blockProps } = block;

            // Generic handling for relationship arrays
                        // Generic handling for relationship arrays
            for (const key in blockProps) {
              if (Object.prototype.hasOwnProperty.call(blockProps, key)) {
                const value = (blockProps as any)[key];

                if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null && 'id' in value[0]) {
                  const idsKey = key.endsWith('s') ? key.slice(0, -1) + 'Ids' : key + 'Ids';
                  // Use a type assertion for blockProps to add the new key
                  (blockProps as Record<string, unknown>)[idsKey] = value.map((item: { id: string }) => item.id);
                }
              }
            }

            return {
              component: componentName,
              props: blockProps,
            };
          });
        }
      }

      // Step 3: Return the final normalized structure for this section
      return {
        component: "Section",
        props: sectionProps,
        children: children,
      };
    })

    return NextResponse.json(normalizedSections)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}