import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise })
  const body = await req.json(); 
  const { sku, new_quantity } = body;

  if (!sku) return NextResponse.json({ error: 'SKU missing' }, { status: 400 });

  try {
    // 1. Find the product that contains this SKU. 
    // We check inside Simple, Weighted, AND Variable variants.
    const products = await payload.find({
      collection: 'products',
      where: {
        or: [
          { 'productType.sku': { equals: sku } },           // Simple & Weighted
          { 'productType.variants.sku': { equals: sku } }   // Variable
        ]
      },
      limit: 1,
    })

    if (products.docs.length === 0) {
      return NextResponse.json({ error: 'SKU not found' }, { status: 404 });
    }

    const product = products.docs[0];
    
    // 2. Modify the data in memory
    // We map over the blocks to find the right one and update it.
    const updatedProductType = product.productType.map((block: any) => {
      
      // Case A: Simple Product
      if (block.blockType === 'simple' && block.sku === sku) {
        return { ...block, stock: new_quantity };
      }

      // Case B: Weighted Product (Stock in Grams?)
      // Assuming new_quantity comes in as units, you might need conversion logic here
      if (block.blockType === 'weighted' && block.sku === sku) {
        return { ...block, stockInGrams: new_quantity }; 
      }

      // Case C: Variable Product
      if (block.blockType === 'variable') {
        const updatedVariants = block.variants.map((variant: any) => {
          if (variant.sku === sku) {
            return { ...variant, stock: new_quantity };
          }
          return variant;
        });
        return { ...block, variants: updatedVariants };
      }

      return block;
    });

    // 3. Save back to Database
    await payload.update({
      collection: 'products',
      id: product.id,
      data: {
        productType: updatedProductType
      }
    })

    console.log(`✅ Synced SKU ${sku}: New Stock ${new_quantity}`);
    return NextResponse.json({ success: true });

  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}