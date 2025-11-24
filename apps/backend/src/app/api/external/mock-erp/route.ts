import { NextRequest, NextResponse } from 'next/server';

// 1. THE "REAL" DATABASE
// These are the stock levels the ERP reports.
// Key = Product SKU
// Value = Quantity Available
const MOCK_INVENTORY: Record<string, number> = {
  'DR-WH-WI-SAJ-DOMB': 4,   // Only 5 bottles left!
  'DR-WH-WI-SAJ-VINN': 0,    // Sold out!
  'PLATTER-MIX': 100,   // Plenty of stock
  'DR-WH-RO-SAP-CHSP': 2      // Low stock
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sku = searchParams.get('sku');

  // 2. Simulate Network Delay (ERPs are usually slow)
  // This makes the "Checking stock..." spinner feel real
  await new Promise(resolve => setTimeout(resolve, 800));

  if (!sku) {
    return NextResponse.json({ error: 'SKU required' }, { status: 400 });
  }

  // 3. Lookup Stock
  // If SKU doesn't exist in our list, assume 0 stock for safety
  const stock = MOCK_INVENTORY[sku] ?? 0;

  return NextResponse.json({ 
    sku, 
    stock,
    source: 'Mock ERP System v1.0'
  });
}