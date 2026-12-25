(function () {
  'use strict';

  const API_URL = 'https://fakestoreapi.com/products';
  const CART_KEY = 'store_cart';
  const THEME_KEY = 'store_theme';
  const USD_TO_INR = 93;
  const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

  let products = [];
  let cart = [];
  let activeCategory = 'all';
  let searchQuery = '';
  let lastFocusedElement = null;
  let toastTimer = null;
  const buttonTimers = new WeakMap();

  /* --- Theme Toggle --- */
  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  applyTheme(getTheme());

  themeToggle.addEventListener('click', () => {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  /* --- Money Helpers (integer paise) --- */
  function toPaise(usdDollars) {
    return Math.round(Number(usdDollars) * USD_TO_INR * 100);
  }

  function formatPaise(paise) {
    return inrFormatter.format(paise / 100);
  }

  /* --- Cart Persistence --- */
  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.id === 'number' &&
            typeof item.title === 'string' &&
            typeof item.pricePaise === 'number' &&
            typeof item.quantity === 'number' &&
            item.quantity >= 1
        )
        .map((item) => ({
          id: item.id,
          title: item.title,
          pricePaise: item.pricePaise,
          quantity: Math.min(99, Math.max(1, Math.floor(item.quantity)))
        }));
    } catch {
      return [];
    }
  }

  /* --- Cart Operations --- */
  function addToCart(product) {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= 99) {
        return false;
      }
      existing.quantity += 1;
    } else {
      cart.push({
        id: product.id,
        title: product.title,
        pricePaise: toPaise(product.price),
        quantity: 1
      });
    }
    saveCart();
    renderCart();
    return true;
  }

  function removeFromCart(productId) {
    cart = cart.filter((item) => item.id !== productId);
    saveCart();
    renderCart();
  }

  function updateQuantity(productId, delta) {
    const item = cart.find((entry) => entry.id === productId);
    if (!item) return;
    const next = Math.min(99, Math.max(1, item.quantity + delta));
    item.quantity = next;
    saveCart();
    renderCart();
  }

  function calculateTotal() {
    const subtotalPaise = cart.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0);
    if (subtotalPaise === 0) {
      return { subtotalPaise: 0, taxPaise: 0, shippingPaise: 0, totalPaise: 0 };
    }
    const taxPaise = Math.round(subtotalPaise * 0.18);
    const shippingPaise = subtotalPaise >= 99900 ? 0 : 9900;
    const totalPaise = subtotalPaise + taxPaise + shippingPaise;
    return { subtotalPaise, taxPaise, shippingPaise, totalPaise };
  }

  /* --- DOM Elements --- */
  const searchInput = document.getElementById('search-input');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const loadingState = document.getElementById('loading-state');
  const errorState = document.getElementById('error-state');
  const errorMessage = document.getElementById('error-message');
  const retryBtn = document.getElementById('retry-btn');
  const emptyState = document.getElementById('empty-state');
  const productGrid = document.getElementById('product-grid');

  const cartToggle = document.getElementById('cart-toggle');
  const cartBadge = document.getElementById('cart-badge');
  const toastEl = document.getElementById('toast');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartClose = document.getElementById('cart-close');
  const cartEmpty = document.getElementById('cart-empty');
  const cartList = document.getElementById('cart-list');
  const cartSubtotal = document.getElementById('cart-subtotal');
  const cartTax = document.getElementById('cart-tax');
  const cartShipping = document.getElementById('cart-shipping');
  const cartTotal = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn');

  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutClose = document.getElementById('checkout-close');
  const checkoutCancel = document.getElementById('checkout-cancel');
  const checkoutForm = document.getElementById('checkout-form');
  const checkoutName = document.getElementById('checkout-name');
  const checkoutAddress = document.getElementById('checkout-address');
  const checkoutError = document.getElementById('checkout-error');
  const orderConfirmation = document.getElementById('order-confirmation');
  const confirmationMessage = document.getElementById('confirmation-message');
  const confirmationDone = document.getElementById('confirmation-done');

  function showToast(message) {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
      toastTimer = null;
    }, 2000);
  }

  function bumpCartBadge() {
    cartBadge.classList.remove('is-bumped');
    void cartBadge.offsetWidth;
    cartBadge.classList.add('is-bumped');
  }
  function getFocusableElements(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function trapFocus(event, container) {
    if (event.key !== 'Tab') return;
    const focusable = getFocusableElements(container);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* --- Render Products --- */
  function getFilteredProducts() {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (activeCategory === 'electronics' && product.category !== 'electronics') return false;
      if (activeCategory === 'jewelery' && product.category !== 'jewelery') return false;
      if (
        activeCategory === 'clothing' &&
        product.category !== "men's clothing" &&
        product.category !== "women's clothing"
      ) {
        return false;
      }
      if (query && !product.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    productGrid.textContent = '';

    if (products.length > 0 && filtered.length === 0) {
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;

    filtered.forEach((product) => {
      const card = document.createElement('article');
      card.className = 'product-card';

      const media = document.createElement('div');
      media.className = 'product-media';
      const img = document.createElement('img');
      img.src = product.image;
      img.alt = product.title;
      img.loading = 'lazy';
      media.appendChild(img);

      const body = document.createElement('div');
      body.className = 'product-body';

      const badges = document.createElement('div');
      badges.className = 'badge-row';

      const catBadge = document.createElement('span');
      catBadge.className = 'badge';
      catBadge.textContent = product.category === 'jewelery' ? 'Jewelry' : product.category;
      badges.appendChild(catBadge);

      const rate = product.rating && typeof product.rating.rate === 'number' ? product.rating.rate : 0;
      const count = product.rating && typeof product.rating.count === 'number' ? product.rating.count : 0;

      if (rate >= 4.5) {
        const topBadge = document.createElement('span');
        topBadge.className = 'badge badge-top';
        topBadge.textContent = 'Top rated';
        badges.appendChild(topBadge);
      }

      const title = document.createElement('h3');
      title.className = 'product-title';
      title.textContent = product.title;

      const ratingEl = document.createElement('p');
      ratingEl.className = 'product-rating';
      ratingEl.textContent = `Rating: ${rate} / 5 (${count} reviews)`;

      const footer = document.createElement('div');
      footer.className = 'product-footer';

      const price = document.createElement('p');
      price.className = 'product-price';
      price.textContent = formatPaise(toPaise(product.price));

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-sm add-to-cart-btn';
      addBtn.textContent = 'Add to cart';
      addBtn.addEventListener('click', () => {
        const added = addToCart(product);
        if (added) {
          bumpCartBadge();
          showToast('Added to cart');
          const prevTimer = buttonTimers.get(addBtn);
          if (prevTimer) {
            clearTimeout(prevTimer);
          }
          addBtn.textContent = 'Added ✓';
          const timer = setTimeout(() => {
            addBtn.textContent = 'Add to cart';
            buttonTimers.delete(addBtn);
          }, 1500);
          buttonTimers.set(addBtn, timer);
        } else {
          showToast('Maximum quantity reached');
        }
      });

      footer.append(price, addBtn);
      body.append(badges, title, ratingEl, footer);
      card.append(media, body);
      productGrid.appendChild(card);
    });
  }

  /* --- Render Cart --- */
  function renderCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = String(totalCount);

    cartList.textContent = '';
    if (cart.length === 0) {
      cartEmpty.hidden = false;
      checkoutBtn.disabled = true;
    } else {
      cartEmpty.hidden = true;
      checkoutBtn.disabled = false;

      cart.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'cart-item';

        const title = document.createElement('p');
        title.className = 'cart-item-title';
        title.textContent = item.title;

        const price = document.createElement('p');
        price.className = 'cart-item-price';
        price.textContent = `${formatPaise(item.pricePaise)} each`;

        const controls = document.createElement('div');
        controls.className = 'cart-item-controls';

        const qtyGroup = document.createElement('div');
        qtyGroup.className = 'qty-group';

        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.className = 'btn btn-secondary btn-sm';
        decBtn.textContent = '-';
        decBtn.disabled = item.quantity <= 1;
        decBtn.setAttribute('aria-label', `Decrease quantity of ${item.title}`);
        decBtn.addEventListener('click', () => updateQuantity(item.id, -1));

        const qtyVal = document.createElement('span');
        qtyVal.className = 'qty-value';
        qtyVal.textContent = String(item.quantity);

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.className = 'btn btn-secondary btn-sm';
        incBtn.textContent = '+';
        incBtn.disabled = item.quantity >= 99;
        incBtn.setAttribute('aria-label', `Increase quantity of ${item.title}`);
        incBtn.addEventListener('click', () => updateQuantity(item.id, 1));

        qtyGroup.append(decBtn, qtyVal, incBtn);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-secondary btn-sm';
        removeBtn.textContent = 'Remove';
        removeBtn.addEventListener('click', () => removeFromCart(item.id));

        controls.append(qtyGroup, removeBtn);
        li.append(title, price, controls);
        cartList.appendChild(li);
      });
    }

    const totals = calculateTotal();
    cartSubtotal.textContent = formatPaise(totals.subtotalPaise);
    cartTax.textContent = formatPaise(totals.taxPaise);
    cartShipping.textContent = formatPaise(totals.shippingPaise);
    cartTotal.textContent = formatPaise(totals.totalPaise);
  }

  /* --- Drawer & Modal --- */
  function openDrawer() {
    lastFocusedElement = cartToggle;
    cartBackdrop.hidden = false;
    cartToggle.setAttribute('aria-expanded', 'true');
    cartClose.focus();
  }

  function closeDrawer() {
    if (cartBackdrop.hidden) return;
    cartBackdrop.hidden = true;
    cartToggle.setAttribute('aria-expanded', 'false');
    if (lastFocusedElement) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function openCheckout() {
    closeDrawer();
    lastFocusedElement = cartToggle;
    checkoutForm.hidden = false;
    orderConfirmation.hidden = true;
    checkoutError.hidden = true;
    checkoutForm.reset();
    checkoutModal.hidden = false;
    checkoutName.focus();
  }

  function closeCheckout() {
    if (checkoutModal.hidden) return;
    checkoutModal.hidden = true;
    if (lastFocusedElement) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  cartToggle.addEventListener('click', openDrawer);
  cartClose.addEventListener('click', closeDrawer);
  cartBackdrop.addEventListener('click', (event) => {
    if (event.target === cartBackdrop) closeDrawer();
  });

  checkoutBtn.addEventListener('click', openCheckout);
  checkoutClose.addEventListener('click', closeCheckout);
  checkoutCancel.addEventListener('click', closeCheckout);
  confirmationDone.addEventListener('click', closeCheckout);
  checkoutModal.addEventListener('click', (event) => {
    if (event.target === checkoutModal) closeCheckout();
  });

  document.addEventListener('keydown', (event) => {
    if (!checkoutModal.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCheckout();
        return;
      }
      trapFocus(event, checkoutModal);
      return;
    }

    if (!cartBackdrop.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
        return;
      }
      trapFocus(event, cartDrawer);
    }
  });

  checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = checkoutName.value.trim();
    const address = checkoutAddress.value.trim();

    if (!name || !address) {
      checkoutError.textContent = 'Please enter both your name and shipping address.';
      checkoutError.hidden = false;
      return;
    }

    checkoutError.hidden = true;
    const { totalPaise } = calculateTotal();
    cart = [];
    saveCart();
    renderCart();

    checkoutForm.hidden = true;
    confirmationMessage.textContent = `Demo order confirmed for ${name} (${formatPaise(totalPaise)}). Your cart has been cleared.`;
    orderConfirmation.hidden = false;
    confirmationDone.focus();
  });

  /* --- Filters & Search --- */
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-category');
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderProducts();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderProducts();
  });

  /* --- Fetch Products --- */
  async function fetchProducts() {
    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;

    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error('Failed to load products');
      }
      const data = await response.json();
      products = Array.isArray(data) ? data : [];
      renderProducts();
    } catch {
      errorMessage.textContent = 'Unable to load products. Please check your connection and try again.';
      errorState.hidden = false;
    } finally {
      loadingState.hidden = true;
    }
  }

  retryBtn.addEventListener('click', fetchProducts);

  /* --- Init --- */
  cart = loadCart();
  renderCart();
  fetchProducts();
})();
