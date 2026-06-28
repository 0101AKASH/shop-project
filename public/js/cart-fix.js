/**
 * cart-fix.js — Works on index.html AND all product pages
 * Prices come from the server's product catalogue, not the HTML.
 */

const fmt = n => '₹' + Number(n).toLocaleString('en-IN');

// ── Cart API ──────────────────────────────────────────────────────────────────

async function apiAdd(variantId, qty) {
  const res = await fetch('/cart/add.js', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ id: variantId, quantity: qty }] }),
  });
  if (!res.ok) throw new Error('Add failed');
  return res.json();
}

async function apiCart() {
  return (await fetch('/cart.js')).json();
}

async function apiChange(id, quantity) {
  await fetch('/cart/change.js', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, quantity }),
  });
}

// ── Render the cart drawer ────────────────────────────────────────────────────

function renderCartDrawer(cart) {
  const drawerEl    = document.querySelector('cart-drawer');
  const drawerItems = document.querySelector('cart-drawer-items');
  const itemsBox    = document.getElementById('CartDrawer-CartItems');
  const subtotalEl  = document.querySelector('.cart-drawer__totals__row__money');
  const countBadge  = document.querySelector('.cart-count-badge');

  const empty = !cart.items || cart.items.length === 0;

  if (drawerEl)    drawerEl.classList.toggle('is-empty', empty);
  if (drawerItems) drawerItems.classList.toggle('is-empty', empty);
  if (countBadge)  countBadge.textContent = cart.item_count || 0;

  // Header nav bubble
  updateNavBubble(cart.item_count || 0);

  // Subtotal
  if (subtotalEl) subtotalEl.innerHTML = `<span class="cvc-money">${fmt(cart.subtotal || 0)}</span>`;

  if (!itemsBox) return;
  if (empty) { itemsBox.innerHTML = ''; return; }

  itemsBox.innerHTML = cart.items.map((item, idx) => `
    <div class="cart-drawer-item" data-id="${item.id}" style="display:flex;gap:12px;padding:14px 0;${idx > 0 ? 'border-top:1px solid #f0f0f0;' : ''}">
      ${item.image
        ? `<img src="${item.image}" alt="${item.title}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;flex-shrink:0;">`
        : `<div style="width:80px;height:80px;background:#f0f0f0;border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:24px;">📦</div>`}
      <div style="flex:1;min-width:0;">
        <div style="font-weight:500;font-size:14px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.title}</div>
        <div style="font-size:13px;color:#666;margin-bottom:8px;">${fmt(item.price)} each</div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="cdqty" data-id="${item.id}" data-delta="-1"
            style="width:26px;height:26px;border:1px solid #ddd;background:#fff;border-radius:4px;cursor:pointer;font-size:16px;line-height:1;">−</button>
          <span style="min-width:20px;text-align:center;font-size:14px;font-weight:500;">${item.quantity}</span>
          <button type="button" class="cdqty" data-id="${item.id}" data-delta="1"
            style="width:26px;height:26px;border:1px solid #ddd;background:#fff;border-radius:4px;cursor:pointer;font-size:16px;line-height:1;">+</button>
          <span style="margin-left:auto;font-weight:600;color:#320600;">${fmt(item.price * item.quantity)}</span>
        </div>
        <button type="button" class="cdremove" data-id="${item.id}"
          style="margin-top:6px;background:none;border:none;color:#aaa;font-size:12px;text-decoration:underline;cursor:pointer;padding:0;">Remove</button>
      </div>
    </div>
  `).join('');

  // Bind qty and remove buttons
  itemsBox.querySelectorAll('.cdqty').forEach(btn => {
    btn.onclick = async (e) => {
      e.preventDefault();
      const id    = btn.dataset.id;
      const delta = parseInt(btn.dataset.delta);
      const item  = cart.items.find(i => i.id === id);
      if (!item) return;
      await apiChange(id, Math.max(0, item.quantity + delta));
      renderCartDrawer(await apiCart());
    };
  });

  itemsBox.querySelectorAll('.cdremove').forEach(btn => {
    btn.onclick = async (e) => {
      e.preventDefault();
      await apiChange(btn.dataset.id, 0);
      renderCartDrawer(await apiCart());
    };
  });
}

// ── Nav cart bubble ───────────────────────────────────────────────────────────

function updateNavBubble(count) {
  document.querySelectorAll('.cart-count-bubble').forEach(el => {
    el.style.display = count > 0 ? '' : 'none';
  });
  document.querySelectorAll('.cart-count-bubble span[aria-hidden="true"]').forEach(el => {
    el.textContent = count;
  });
  document.querySelectorAll('.cart-count-bubble span:not([aria-hidden])').forEach(el => {
    el.textContent = `${count} item${count !== 1 ? 's' : ''}`;
  });
}

// ── Open cart drawer ──────────────────────────────────────────────────────────

function openDrawer() {
  const drawer = document.querySelector('cart-drawer');
  if (drawer) {
    drawer.classList.add('active');
    drawer.setAttribute('show-overlay', '');
    try { drawer.querySelector('dialog')?.show(); } catch(e) {}
  }
}

// ── Add to Cart handler (used by both index + product pages) ──────────────────

async function handleAddToCart(btn, variantId, qty) {
  const oldHTML = btn.innerHTML;
  btn.disabled  = true;
  btn.innerHTML = '<span style="opacity:.7">Adding…</span>';

  try {
    await apiAdd(variantId, qty);
    const cart = await apiCart();
    renderCartDrawer(cart);
    openDrawer();

    btn.innerHTML         = '✓ Added!';
    btn.style.background  = '#2a7a2a';
    setTimeout(() => {
      btn.innerHTML        = oldHTML;
      btn.style.background = '';
      btn.disabled         = false;
    }, 1800);
  } catch(e) {
    console.error('[Cart]', e);
    btn.innerHTML        = '✗ Error';
    btn.style.background = '#b00';
    setTimeout(() => {
      btn.innerHTML        = oldHTML;
      btn.style.background = '';
      btn.disabled         = false;
    }, 1800);
  }
}

// ── Wire up .hfOffer-cart buttons (index page product cards) ─────────────────

function initHomepageButtons() {
  document.querySelectorAll('.hfOffer-cart').forEach(btn => {
    const fresh = btn.cloneNode(true);
    btn.parentNode.replaceChild(fresh, btn);
    fresh.addEventListener('click', () =>
      handleAddToCart(fresh, fresh.dataset.variantId, parseInt(fresh.dataset.qty) || 1)
    );
  });
}

// ── Wire up product-page Add to Cart (button[name="add"]) ────────────────────

function initProductPageButton() {
  // Find the main add-to-cart button on product pages
  const addBtn = document.querySelector("button[name='add'], .product-form__submit, button[data-add-to-cart]");
  if (!addBtn) return;

  // Get variant id from the page's embedded Shopify variant JSON
  let variantId = null;
  try {
    const scripts = [...document.querySelectorAll('script:not([src])')];
    for (const s of scripts) {
      const match = s.textContent.match(/\[\s*\{[^}]*"id"\s*:\s*(\d{11,})/);
      if (match) { variantId = match[1]; break; }
    }
  } catch(e) {}

  if (!variantId) return;

  // Get product image from og:image meta
  const ogImage = document.querySelector('meta[property="og:image"]')?.content || '';

  const fresh = addBtn.cloneNode(true);
  addBtn.parentNode.replaceChild(fresh, addBtn);

  fresh.addEventListener('click', e => {
    e.preventDefault();
    handleAddToCart(fresh, variantId, 1);
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────

function init() {
  initHomepageButtons();
  initProductPageButton();
  apiCart().then(cart => renderCartDrawer(cart));

  // Safety net: never let the cart drawer form do a real POST /cart submit
  document.addEventListener('submit', e => {
    if (e.target && e.target.id === 'CartDrawer-Form') {
      e.preventDefault();
    }
  }, true);
}

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', init)
  : init();
