// Main site script: menu, search, and cart functionality
(function () {
  'use strict';

  /* ------------------------- Utilities ------------------------- */
  function q(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qAll(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }
  function safeJSONParse(s, fallback) { try { return JSON.parse(s); } catch (e) { return fallback; } }

  /* ------------------------- Header / UI ------------------------- */
  var toggle = q('.nav-toggle');
  var nav = q('#site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      nav.setAttribute('aria-expanded', String(!expanded));
    });
  }

  var yearEl = q('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Header search form (nav search) -> navigate to shop with q param
  (function navSearch() {
    var form = q('#navSearchForm');
    var input = q('#navSearchInput');
    if (!form || !input) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = (input.value || '').trim();
      if (!v) return;
      window.location.href = 'shop.html?q=' + encodeURIComponent(v);
    });
    var btn = q('#navSearchBtn');
    if (btn) btn.addEventListener('click', function () { form.dispatchEvent(new Event('submit', { cancelable: true })); });
  })();

  /* ------------------------- CART (localStorage) ------------------------- */
  var CART_KEY = 'sportymall_cart';
  function readCart() { return safeJSONParse(localStorage.getItem(CART_KEY) || '[]', []); }
  function writeCart(items) { localStorage.setItem(CART_KEY, JSON.stringify(items)); }

  function updateCartBadge() {
    var items = readCart();
    var total = items.reduce(function (s, it) { return s + (it.qty || 0); }, 0);
    qAll('.cart-btn .badge').forEach(function (b) { b.textContent = String(total); });
  }

  function addToCart(product) {
    if (!product || !product.id) return;
    console.debug('[Cart] addToCart called', product);
    var items = readCart();
    var idx = items.findIndex(function (it) { return it.id === product.id; });
    if (idx >= 0) {
      items[idx].qty = (items[idx].qty || 0) + 1;
    } else {
      items.push({ id: product.id, name: product.name, price: product.price, image: product.image || '', category: product.category || '', qty: 1 });
    }
    writeCart(items);
    updateCartBadge();
    console.debug('[Cart] saved items', readCart());
    showToast((product.name || 'Item') + ' added to cart');
  }

  function showToast(msg) {
    var t = document.createElement('div');
    t.className = 'toast-message';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 1800);
  }

  // Attach add-to-cart handlers (delegated for dynamic content)
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.add-to-cart');
    if (!btn) return;
    var card = btn.closest('.product-card');
    if (!card) return;
    var product = {
      id: card.getAttribute('data-id'),
      name: card.getAttribute('data-name'),
      price: Number(card.getAttribute('data-price')) || 0,
      category: card.getAttribute('data-category') || '',
      image: (card.querySelector('.product-img') && card.querySelector('.product-img').src) || ''
    };
    console.debug('[Cart] add button clicked for', product.id);
    addToCart(product);
    // small feedback on the button
    var original = btn.textContent;
    btn.textContent = 'Added';
    btn.disabled = true;
    setTimeout(function () { btn.textContent = original; btn.disabled = false; }, 900);
  });

  // Ensure badge is updated on load
  updateCartBadge();

  /* ------------------------- SEARCH / FILTER ------------------------- */
  var searchInput = q('#searchInput');
  var searchBtn = q('#searchBtn');
  var categoryFilter = q('#categoryFilter');
  var productGrid = q('#productGrid');
  var noResults = q('#noResults');

  function normalize(s) { return (s || '').toLowerCase().trim(); }

  function highlightText(text, query) {
    if (!query) return text;
    var words = query.trim().split(/\s+/).filter(Boolean);
    var out = text;
    words.forEach(function (w) {
      var rx = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      out = out.replace(rx, '<span class="search-highlight">$1</span>');
    });
    return out;
  }

  function getCards() { return qAll('.product-card'); }

  function applyFilters(updateUrl) {
    var q = normalize(searchInput && searchInput.value);
    var cat = normalize(categoryFilter && categoryFilter.value);
    var cards = getCards();
    var visible = 0;

    cards.forEach(function (card) {
      var name = card.getAttribute('data-name') || '';
      var descEl = card.querySelector('.card-text');
      var desc = descEl ? descEl.textContent : '';
      var category = normalize(card.getAttribute('data-category'));
      var matchText = !q || normalize(name).indexOf(q) !== -1 || normalize(desc).indexOf(q) !== -1;
      var matchCat = !cat || category === cat;
      var show = matchText && matchCat;

      if (show) {
        card.parentElement.classList.remove('hidden');
        visible++;
        if (q && card.querySelector('.card-title')) card.querySelector('.card-title').innerHTML = highlightText(name, q);
        if (q && descEl) descEl.innerHTML = highlightText(desc, q);
      } else {
        card.parentElement.classList.add('hidden');
        if (card.querySelector('.card-title')) card.querySelector('.card-title').textContent = name;
      }
    });

    if (noResults) {
      if (visible === 0) { noResults.classList.remove('hidden'); } else { noResults.classList.add('hidden'); }
    }

    if (updateUrl) {
      var params = new URLSearchParams(window.location.search);
      if (q) params.set('q', q); else params.delete('q');
      if (cat) params.set('category', cat); else params.delete('category');
      var u = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
      window.history.replaceState({}, '', u);
    }
  }

  function debounce(fn, wait) { var t; return function () { clearTimeout(t); var args = arguments; var ctx = this; t = setTimeout(function () { fn.apply(ctx, args); }, wait); }; }

  if (searchInput) searchInput.addEventListener('input', debounce(function () { applyFilters(true); }, 200));
  if (searchBtn) searchBtn.addEventListener('click', function () { applyFilters(true); searchInput && searchInput.focus(); });
  if (categoryFilter) categoryFilter.addEventListener('change', function () { applyFilters(true); });

  // Initialize search from URL
  (function initSearch() {
    var params = new URLSearchParams(window.location.search);
    var q = params.get('q');
    var cat = params.get('category');
    if (q && searchInput) searchInput.value = q;
    if (cat && categoryFilter) categoryFilter.value = cat;
    applyFilters(false);
  })();

  /* ------------------------- Brands track UX (kept from file) ------------------------- */
  var brandsTrack = q('.brands-track');
  if (brandsTrack) {
    brandsTrack.addEventListener('mouseenter', function () { this.style.animationPlayState = 'paused'; });
    brandsTrack.addEventListener('mouseleave', function () { this.style.animationPlayState = 'running'; });
  }

  // Footer newsletter (demo-only)
  (function footerNewsletter() {
    var form = q('#footerNewsletter');
    var email = q('#newsletterEmail');
    if (!form || !email) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = (email.value || '').trim();
      if (!v || v.indexOf('@') === -1) { showToast('Please enter a valid email'); return; }
      // Fake subscribe: show toast and clear
      showToast('Thanks — we will keep you updated!');
      email.value = '';
    });
  })();

})();