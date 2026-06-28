# Shop Project — Node.js Setup

## Folder Structure
```
shop-project/
├── server.js          ← Express server + cart API
├── package.json
├── public/
│   └── js/
│       └── cart-fix.js  ← Fixes Add to Cart buttons
└── views/
    └── index.html       ← Your page (cart-fix.js already injected)
```

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# 3. Open in browser
# http://localhost:3000
```

## How the cart works
- `POST /cart/add.js`    → adds item (session-based)
- `GET  /cart.js`        → returns current cart + item count
- `POST /cart/update.js` → updates item quantity
- `POST /cart/change.js` → change/remove item
- `POST /cart/clear.js`  → empty the cart

## Adding more HTML pages
Put them in `views/` and they'll be served at `/pages/filename.html`

## For production
- Replace the in-memory session cart with a real DB (MongoDB, PostgreSQL, etc.)
- Change the session secret in `server.js`
- Use `npm install nodemon --save-dev` for auto-restart during development
