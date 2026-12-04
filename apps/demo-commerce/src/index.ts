import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import type { Server } from 'node:http';

// Synthetic product catalog — static demo data, no external calls.
interface Product {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  stock: number;
  imageEmoji: string;
}

const PRODUCT_CATALOG: Product[] = [
  {
    id: '001',
    name: "The Observer's Notebook",
    description: 'A place to record every possible outcome. 192 pages. One universe at a time.',
    priceCents: 2400,
    category: 'Field Equipment',
    stock: 10,
    imageEmoji: '▤',
  },
  {
    id: '002',
    name: 'Probability Compass',
    description: 'Navigates branching timelines by tracking decision weights. Sealed unit, waterproof to 30 m.',
    priceCents: 4800,
    category: 'Navigation',
    stock: 5,
    imageEmoji: '◎',
  },
  {
    id: '003',
    name: 'Entanglement Stylus',
    description: 'Write in one timeline; the ink appears in both. Pairs with the Observer\'s Notebook.',
    priceCents: 1200,
    category: 'Field Equipment',
    stock: 20,
    imageEmoji: '✦',
  },
  {
    id: '004',
    name: 'Causal Debugger Badge',
    description: 'Enamel pin. Identifies you as a practitioner of counterfactual testing in any timeline.',
    priceCents: 800,
    category: 'Accessories',
    stock: 50,
    imageEmoji: '◈',
  },
];

// Intentionally vulnerable test fixture. Synthetic payments only. Never deploy publicly.
export async function createDemo(port: number, internalToken: string): Promise<Promise<Server>> {
  const app = express();
  const db = new DatabaseSync(':memory:');
  (await db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY, session TEXT NOT NULL, amount INTEGER NOT NULL);
    CREATE TABLE idempotency(session TEXT PRIMARY KEY, order_id INTEGER NOT NULL);`));
  let variant: 'vulnerable' | 'fixed' = 'vulnerable';
  app.use(express.json({ limit: '8kb' }));
  app.use((req, res, next) => {
    if (req.headers.host !== `127.0.0.1:${port}`) { res.status(403).end(); return; }
    if (req.method !== 'GET' && req.headers.origin && req.headers.origin !== `http://127.0.0.1:${port}`) { res.status(403).end(); return; }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.post('/__test/reset', async (req, res) => {
    if (req.headers['x-alternateos-fixture'] !== internalToken) { res.status(403).end(); return; }
    variant = req.body.variant === 'fixed' ? 'fixed' : 'vulnerable';
    (await db.exec('DELETE FROM orders; DELETE FROM idempotency;'));
    res.json({ fixture: 'quantumcart-v1', variant });
  });
  app.get('/__test/state', async (_req, res) => {
    const row = (await db.prepare('SELECT count(*) AS count, coalesce(sum(amount),0) AS total FROM orders').get());
    const count = Number(row?.count ?? 0);
    res.json({ orderCount: count, totalCharged: Number(row?.total ?? 0), stock: 10 - count, completed: count > 0 });
  });
  // Product listing — synthetic catalog, no external calls.
  app.get('/api/products', (_req, res) => {
    res.json(PRODUCT_CATALOG.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      priceCents: p.priceCents,
      category: p.category,
      stock: p.stock,
      imageEmoji: p.imageEmoji,
    })));
  });

  // Product detail — returns a single product by id.
  app.get('/api/products/:id', (req, res) => {
    const product = PRODUCT_CATALOG.find(p => p.id === req.params.id);
    if (!product) { res.status(404).json({ error: 'Product not found' }); return; }
    res.json(product);
  });

  // Order history — returns real orders from the database for a given session.
  // The session parameter must pass the same validation as /api/checkout.
  app.get('/api/orders', async (req, res) => {
    const session: unknown = req.query.session;
    if (typeof session !== 'string' || !/^[\w-]{1,80}$/.test(session)) {
      res.status(400).json({ error: 'Invalid session' }); return;
    }
    const rows = (await db.prepare('SELECT id, session, amount FROM orders WHERE session = ? ORDER BY id ASC').all(session)) as Array<{ id: number; session: string; amount: number }>;
    res.json(rows.map(r => ({ orderId: r.id, session: r.session, amount: r.amount })));
  });

  app.post('/api/checkout', async (req, res) => {
    const session: unknown = req.body.session;
    if (typeof session !== 'string' || !/^[\w-]{1,80}$/.test(session)) { res.status(400).json({ error: 'Invalid session' }); return; }
    let id: number;
    (await db.exec('BEGIN IMMEDIATE'));
    try {
      const previous = variant === 'fixed' ? (await db.prepare('SELECT order_id FROM idempotency WHERE session=?').get(session)) : undefined;
      if (previous) id = Number(previous.order_id);
      else {
        id = Number((await db.prepare('INSERT INTO orders(session,amount) VALUES(?,?)').run(session, 2400)).lastInsertRowid);
        if (variant === 'fixed') (await db.prepare('INSERT INTO idempotency VALUES(?,?)').run(session, id));
      }
      (await db.exec('COMMIT'));
    } catch (error) { (await db.exec('ROLLBACK')); throw error; }
    res.json({ orderId: id, amount: 2400, variant });
  });
  app.get('/', (_req, res) => res.type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><title>QuantumCart · Controlled fixture</title>
    <style>body{background:#0b0b12;color:#f4f4f7;font:16px system-ui;margin:60px auto;max-width:760px}header{display:flex;justify-content:space-between;border-bottom:1px solid #29293a;padding-bottom:24px}small{color:#a1a1b5}.card{background:#171724;padding:36px;margin:30px 0;border-radius:12px}h1{font-size:40px}button{background:#8b5cf6;color:white;border:0;padding:14px 22px;border-radius:6px;cursor:pointer;margin:8px 8px 8px 0}#status{color:#22d3ee;min-height:50px}.book{font-size:90px}code{color:#a78bfa}</style>
    <header><b>◈ QuantumCart</b><small>DEMO ONLY · ${variant.toUpperCase()} · SYNTHETIC PAYMENT</small></header>
    <div class="card"><div class="book">▤</div><small>FIELD EQUIPMENT / 001</small><h1>The Observer's Notebook</h1><p>A place to record every possible outcome. 192 pages. One universe at a time.</p><h2>$24.00</h2><button data-testid="add-to-cart">Add to cart</button><span data-testid="cart">Cart · 0</span></div>
    <button data-testid="checkout">Place order · $24.00</button><p id="status" data-testid="status">Add a notebook to begin.</p><small>Fixture v1 · In-flight guard expires after 400 ms in the vulnerable variant.</small>
    <script>
    let cart=0,busy=false,completed=false,pending=0; const session=crypto.randomUUID();
    document.querySelector('[data-testid="add-to-cart"]').onclick=()=>{cart=1;document.querySelector('[data-testid="cart"]').textContent='Cart · 1';};
    document.querySelector('[data-testid="checkout"]').onclick=async()=>{
      if(!cart||busy||completed)return;
      busy=true;pending++;document.querySelector('#status').textContent='Processing synthetic payment…';
      ${variant === 'vulnerable' ? 'setTimeout(()=>{busy=false;},400);' : ''}
      try{const r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session})});if(!r.ok)throw Error('Checkout failed: '+r.status);const order=await r.json();completed=true;document.querySelector('#status').textContent='Order #'+order.orderId+' confirmed.';}
      catch(e){document.querySelector('#status').textContent=e.message;}finally{pending--;busy=false;}
    };
    window.fixtureState=()=>({pending,completed,busy});
    </script></html>`));
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '127.0.0.1', () => resolve(server));
    server.on('error', reject); server.on('close', async () => (await db.close()));
  });
}
