import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// --- CONFIGURATION ---
const DB_PATH = path.join(process.cwd(), 'erp-db.json');
const API_KEY = 'erp-secret-key-123'; 
const SIMULATE_DELAY = true; 

// --- DEFAULT DATA (Used if file is missing) ---
const DEFAULT_DATA = {
  "products": {
    "DR-WH-WI-SAJ-DOMB": { "stock": 5, "price": 13.49, "name": "Domaine Blanc" },
    "DR-WH-WI-SAJ-VINN": { "stock": 0, "price": 11.00, "name": "Vintage Noir" },
    "PLATTER-MIX": { "stock": 100, "price": 45.00, "name": "Party Platter" },
    "DR-WH-RO-SAP-CHSP": { "stock": 2, "price": 15.50, "name": "Chateau Special" },
    "DR-WH-RO-COA-NOCT": { "stock": 25, "price": 12.99, "name": "Nocturne Rosé" }
  },
  "logs": []
};

// --- HELPERS ---
function getDB() {
  try {
    // Try to read the file
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    // ⚠️ IF FILE MISSING: Create it with defaults!
    console.log(`[Mock ERP] DB not found at ${DB_PATH}. Creating new one...`);
    saveDB(DEFAULT_DATA);
    return DEFAULT_DATA;
  }
}

function saveDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('[Mock ERP] Failed to save DB:', e);
  }
}

function logTransaction(db: any, action: string, details: any) {
  const entry = {
    timestamp: new Date().toISOString(),
    action,
    details
  };
  db.logs.unshift(entry);
  if (db.logs.length > 50) db.logs.pop();
}

// --- 1. GET: CHECK STOCK ---
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const skuParam = searchParams.get('sku');

  if (SIMULATE_DELAY) {
    const delay = Math.floor(Math.random() * 600) + 200;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  if (!skuParam) {
    return NextResponse.json({ error: 'SKU required' }, { status: 400 });
  }

  const skus = skuParam.split(',');
  const db = getDB(); // This now auto-creates the file if missing
  const results: Record<string, any> = {};

  skus.forEach((sku) => {
    const cleanSku = sku.trim();
    const product = db.products[cleanSku];

    if (product) {
      results[cleanSku] = {
        available: true,
        stock: product.stock,
        price: product.price,
        name: product.name,
        last_updated: new Date().toISOString()
      };
    } else {
      results[cleanSku] = {
        available: false,
        stock: 0,
        error: 'SKU_NOT_FOUND'
      };
    }
  });

  return NextResponse.json({ 
    data: results,
    meta: { 
      count: skus.length, 
      source: 'Mock ERP v2.1 (Self-Healing)',
      dbPath: DB_PATH // Useful for debugging to see where it saved
    }
  });
}

// --- 2. POST: UPDATE STOCK ---
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('x-api-key');

  if (authHeader !== API_KEY) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { sku, quantity, operation } = body; 

    if (!sku || typeof quantity !== 'number') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    const db = getDB();
    const product = db.products[sku];

    if (!product) {
      return NextResponse.json({ error: 'SKU not found in ERP' }, { status: 404 });
    }

    const oldStock = product.stock;
    let newStock = oldStock;

    if (operation === 'decrement') {
      if (oldStock < quantity) {
        return NextResponse.json({ error: 'Insufficient stock in ERP' }, { status: 409 });
      }
      newStock = oldStock - quantity;
    } else if (operation === 'increment') {
      newStock = oldStock + quantity;
    } else if (operation === 'set') {
      newStock = quantity;
    }

    db.products[sku].stock = newStock;
    logTransaction(db, `STOCK_UPDATE (${operation})`, { sku, old: oldStock, new: newStock });
    saveDB(db);

    return NextResponse.json({ 
      success: true, 
      sku, 
      previous_stock: oldStock,
      current_stock: newStock 
    });

  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}