import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

// Mock ERP (Source of Truth)
const MOCK_INVENTORY: Record<string, number> = {
  'WINE-NOCTURNE': 5,
  'CHEESE-COMTE': 0,
  'PLATTER-MIX': 100,
  'DR-WH-WI-SAJ-DOMB': 5, 
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise });
  
  try {
    const { items } = await req.json();
    const adjustments: any[] = []; // Store items that need fixing
    const errors: string[] = [];

    for (const item of items) {
      const skuToCheck = item.sku || 'UNKNOWN'; 
      const realStock = MOCK_INVENTORY[skuToCheck] ?? 0; 

      // 1. Check if Cart Quantity is too high
      if (realStock < item.quantity) {
        errors.push(`Voorraad voor "${item.name}" aangepast naar ${realStock} (was ${item.quantity}).`);
        
        // Add to adjustments list for Frontend
        adjustments.push({
          id: item.id,
          sku: skuToCheck,
          newStock: realStock
        });

        // 2. UPDATE PAYLOAD CMS (The "Cache")
        // We find the product by SKU and update its stock
        try {
          const products = await payload.find({
            collection: 'products',
            where: { 'productType.sku': { equals: skuToCheck } },
            limit: 1
          });

          if (products.docs.length > 0) {
            const p = products.docs[0];
            
            // Map over blocks to find the right one to update
            const updatedType = p.productType.map((block: any) => {
              if (block.sku === skuToCheck) {
                return { ...block, stock: realStock };
              }
              return block;
            });

            await payload.update({
              collection: 'products',
              id: p.id,
              data: { productType: updatedType }
            });
            console.log(`✅ Payload Cache Updated: ${skuToCheck} -> ${realStock}`);
          }
        } catch (dbError) {
          console.error("Failed to update Payload cache:", dbError);
        }
      }
    }

    // Failure: Return adjustments so Frontend can fix the cart
    if (adjustments.length > 0) {
      return NextResponse.json(
        { valid: false, errors, adjustments }, 
        { status: 200, headers: corsHeaders }
      );
    }

    // Success
    return NextResponse.json({ valid: true }, { status: 200, headers: corsHeaders });

  } catch (e) {
    console.error("Validation Error", e);
    return NextResponse.json({ error: "Server Error" }, { status: 500, headers: corsHeaders });
  }
}