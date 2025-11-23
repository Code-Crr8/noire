import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { Page } from '@/payload-types'

interface SectionProps {
  padding?: { top?: "small" | "none" | "medium" | "large" | null; bottom?: "small" | "none" | "medium" | "large" | null } | null;
  gridColumns?: number | null;
  gap?: string | null;
  backgroundColor?: string | null;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const host = req.headers.get('host')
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
    const page = pages.docs[0]

    // This is the array of sections that will be processed.
    // If you intend to process ALL sections from `page.layout`,
    // you should remove `.slice(1)`.
    // For this example, I'll keep `.slice(1)` as per your previous code,
    // assuming you want to lazy load all *after* the first.
    const sectionsToNormalize = page.layout.slice(1);


    const normalizedSections = sectionsToNormalize.map((section: Page['layout'][number]) => {
      const sectionProps: SectionProps = {};
      let children: { component: string; props: Record<string, unknown> }[] = [];

      // Ensure it's a 'section' block type before trying to extract section-specific props
      if (section.blockType === 'section') {
        // Always assign these properties, letting `null` or `undefined` pass through.
        // The display logic in your frontend components can then decide how to handle nulls.

        // gridColumns
        if (section.gridConfig) {
            sectionProps.gridColumns = section.gridConfig === '1-col' ? 1 : (section.gridConfig === '2-col' ? 2 : null);
        } else {
            sectionProps.gridColumns = null; // Explicitly null if no gridConfig
        }

        // gap
        sectionProps.gap = section.gap ?? null;

        // backgroundColor
        sectionProps.backgroundColor = section.backgroundColor ?? null;

        // padding
        sectionProps.padding = section.padding ?? null;


        // Process inner blocks
        if ((section as any).blocks && Array.isArray((section as any).blocks)) {
          children = (section as any).blocks.map((block: any) => {
            const componentName = block.blockType
              .split(/[-_]/)
              .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join('');

            const blockProps: Record<string, unknown> = { ...block };

            // Pass down section-level styling props, even if null
            blockProps.parentGridColumns = sectionProps.gridColumns;
            blockProps.parentGap = sectionProps.gap;
            blockProps.parentBackgroundColor = sectionProps.backgroundColor;
            blockProps.parentPadding = sectionProps.padding;

            // Generic handling for relationship arrays - convert objects to IDs
            Object.keys(blockProps).forEach(key => {
              const value = blockProps[key];
              if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && 'id' in value[0]) {
                const idsKey = key.endsWith('s') ? key.slice(0, -1) + 'Ids' : key + 'Ids';
                blockProps[idsKey] = value.map((item: { id: string }) => item.id);
              }
            });

            // Remove internal PayloadCMS properties
            delete blockProps.id;
            delete blockProps.blockName;
            delete blockProps.blockType;

            return {
              component: componentName,
              props: blockProps,
            };
          });
        }
      }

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