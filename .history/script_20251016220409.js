// Mobile menu toggle and footer year. No animations included.
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      nav.setAttribute('aria-expanded', String(!expanded));
    });
  }

  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Simple client-side product search/filter on shop page
  var searchInput = document.getElementById('searchInput');
  var categoryFilter = document.getElementById('categoryFilter');
  var productCards = null;
  function getCards() {
    if (!productCards) {
      productCards = Array.prototype.slice.call(document.querySelectorAll('.product-card'));
    }
    return productCards;
  }
  function normalize(str) { return (str || '').toLowerCase().trim(); }
  function applyFilters() {
    var q = normalize(searchInput && searchInput.value);
    var cat = normalize(categoryFilter && categoryFilter.value);
    var visibleCount = 0;
    getCards().forEach(function (card) {
      var name = normalize(card.getAttribute('data-name'));
      var category = normalize(card.getAttribute('data-category'));
      var matchText = !q || name.indexOf(q) !== -1;
      var matchCat = !cat || category === normalize(cat);
      var show = matchText && matchCat;
      var col = card.parentElement;
      if (show) {
        col.classList.remove('hidden');
        visibleCount++;
      } else {
        col.classList.add('hidden');
      }
    });
    var noResults = document.getElementById('noResults');
    if (noResults) {
      if (visibleCount === 0) noResults.classList.remove('hidden');
      else noResults.classList.add('hidden');
    }
  }
  // Debounce input for smoother typing
  function debounce(fn, wait) {
    var t;
    return function () {
      clearTimeout(t);
      var args = arguments;
      var ctx = this;
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }
  if (searchInput) { searchInput.addEventListener('input', debounce(applyFilters, 150)); }
  if (categoryFilter) { categoryFilter.addEventListener('change', applyFilters); }

  // Cart state with localStorage
  var CART_KEY = 'sportymall_cart';
  function readCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; }
  }
  function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }
  function updateCartBadge() {
    var count = readCart().reduce(function (sum, item) { return sum + (item.qty || 1); }, 0);
    var badges = document.querySelectorAll('.cart-btn .badge');
    badges.forEach(function (b) { b.textContent = String(count); });
  }
  function addToCart(product) {
    var items = readCart();
    var idx = items.findIndex(function (it) { return it.id === product.id; });
    if (idx >= 0) items[idx].qty += 1; else items.push({ 
      id: product.id, 
      name: product.name, 
      price: product.price, 
      image: product.image,
      category: product.category,
      qty: 1 
    });
    writeCart(items);
    updateCartBadge();
  }
  // Attach to shop buttons
  var addButtons = document.querySelectorAll('.add-to-cart');
  addButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.product-card');
      if (!card) return;
      
      // Get product image from the img element
      var productImage = card.querySelector('.product-img');
      var imageSrc = productImage ? productImage.src : '';
      
      addToCart({ 
        id: card.getAttribute('data-id'), 
        name: card.getAttribute('data-name'), 
        price: Number(card.getAttribute('data-price')),
        image: imageSrc,
        category: card.getAttribute('data-category')
      });
      btn.textContent = 'Added';
      setTimeout(function () { btn.textContent = 'Add to Cart'; }, 1000);
    });
  });
  // Sync badge on load
  updateCartBadge();

  // Brands section functionality
  var brandsTrack = document.querySelector('.brands-track');
  if (brandsTrack) {
    // Pause animation on hover
    brandsTrack.addEventListener('mouseenter', function() {
      this.style.animationPlayState = 'paused';
    });
    
    // Resume animation when mouse leaves
    brandsTrack.addEventListener('mouseleave', function() {
      this.style.animationPlayState = 'running';
    });

    // Click to filter products by brand
    var brandItems = document.querySelectorAll('.brand-item');
    brandItems.forEach(function(item) {
      item.addEventListener('click', function() {
        var brandName = this.querySelector('img').alt.toLowerCase();
        
        // Navigate to shop page with brand filter
        window.location.href = 'shop.html?brand=' + encodeURIComponent(brandName);
      });

      // Add cursor pointer for better UX
      item.style.cursor = 'pointer';
    });

    // Add touch support for mobile devices
    var isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) {
      brandsTrack.style.animationDuration = '45s'; // Slower on touch devices
      
      // Add swipe to pause functionality
      var touchStartX = 0;
      brandsTrack.addEventListener('touchstart', function(e) {
        touchStartX = e.touches[0].clientX;
        this.style.animationPlayState = 'paused';
      });

      brandsTrack.addEventListener('touchend', function() {
        setTimeout(function() {
          brandsTrack.style.animationPlayState = 'running';
        }, 2000); // Resume after 2 seconds
      });
    }
  }
})();