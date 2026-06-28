const express = require('express');
const session = require('express-session');
const path    = require('path');

const app  = express();
const PORT = 3000;

// ── Product catalogue (prices in rupees, variant IDs from Shopify embeds) ────
const PRODUCTS = {
  '46024284897514': {
    id:    '46024284897514',
    title: 'Air Switch Pro',
    price: 2499,
    image: 'https://www.livinh.com/cdn/shop/files/Air-Switch-Pro9_700x.png?v=1774943846',
    url:   '/pages/air-switch-pro_aplus.html',
  },
  '46024333164778': {
    id:    '46024333164778',
    title: 'Foldable Ironing Board',
    price: 3999,
    image: 'https://www.livinh.com/cdn/shop/files/Foldable_Ironing_Board_700x.webp?v=1774945519',
    url:   '/pages/foldable-ironing-board_aplus.html',
  },
  '46006912942314': {
    id:    '46006912942314',
    title: 'Mini Air Cooler',
    price: 1499,
    image: 'https://www.livinh.com/cdn/shop/files/Mini_Air_Cooler_700x.webp?v=1774945636',
    url:   '/pages/mini-air-cooler-aplus.html',
  },
  '46024501690602': {
    id:    '46024501690602',
    title: 'Portable Shoe Dryer',
    price: 1499,
    image: 'https://www.livinh.com/cdn/shop/files/Portable_Shoe_Dryer_700x.webp?v=1774945636',
    url:   '/pages/portable-shoe-dryer_aplus.html',
  },
};

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'livinh-shop-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000 },
}));

// ── Cart helpers ──────────────────────────────────────────────────────────────
function getCart(req) {
  if (!req.session.cart) req.session.cart = [];
  return req.session.cart;
}

function cartSummary(cart) {
  const item_count = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal   = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  return { items: cart, item_count, subtotal };
}

// ── Cart API ──────────────────────────────────────────────────────────────────

// POST /cart/add.js
app.post('/cart/add.js', (req, res) => {
  const cart   = getCart(req);
  const { items } = req.body;
  if (!items) return res.status(400).json({ error: 'items required' });

  items.forEach(({ id, quantity = 1 }) => {
    const product  = PRODUCTS[String(id)] || {};
    const existing = cart.find(i => i.id === String(id));
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({
        id:       String(id),
        quantity,
        title:    product.title || 'Product',
        price:    product.price || 0,
        image:    product.image || '',
        url:      product.url   || '/',
      });
    }
  });

  res.json(cartSummary(cart));
});

// GET /cart.js
app.get('/cart.js', (req, res) => {
  res.json(cartSummary(getCart(req)));
});

// POST /cart/change.js  { id, quantity }
app.post('/cart/change.js', (req, res) => {
  const { id, quantity } = req.body;
  if (quantity <= 0) {
    req.session.cart = getCart(req).filter(i => i.id !== String(id));
  } else {
    const item = getCart(req).find(i => i.id === String(id));
    if (item) item.quantity = quantity;
  }
  res.json(cartSummary(getCart(req)));
});

// POST /cart/update.js  { updates: { id: qty } }
app.post('/cart/update.js', (req, res) => {
  const { updates } = req.body;
  const cart = getCart(req);
  if (updates) {
    Object.entries(updates).forEach(([id, qty]) => {
      if (qty <= 0) {
        req.session.cart = cart.filter(i => i.id !== String(id));
      } else {
        const item = cart.find(i => i.id === String(id));
        if (item) item.quantity = qty;
      }
    });
  }
  res.json(cartSummary(getCart(req)));
});

// POST /cart/clear.js
app.post('/cart/clear.js', (req, res) => {
  req.session.cart = [];
  res.json({ items: [], item_count: 0, subtotal: 0 });
});

// ── Page routes ───────────────────────────────────────────────────────────────
app.get('/',     (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));
app.get('/cart', (req, res) => res.sendFile(path.join(__dirname, 'views', 'cart.html')));

app.get('/pages/:page', (req, res) => {
  const file = path.join(__dirname, 'views', req.params.page);
  res.sendFile(file, err => {
    if (err) res.status(404).send('Page not found');
  });
});

app.listen(PORT, () => {
  console.log(`\n✅  LivinH shop → http://localhost:${PORT}\n`);
  console.log('   Products:');
  Object.values(PRODUCTS).forEach(p =>
    console.log(`   • ${p.title.padEnd(25)} ₹${p.price}  →  ${p.url}`)
  );
  console.log('');
});
