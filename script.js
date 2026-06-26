// Katha India storefront logic handler

document.addEventListener('DOMContentLoaded', () => {
  // App state variables
  let cart = [];
  let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
  let orders = JSON.parse(localStorage.getItem('orders')) || [];
  let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
  let profileAddress = JSON.parse(localStorage.getItem('profileAddress')) || null;
  let checkoutRedirectPending = false; // Tracks if checkout was blocked by auth login
  let activeCouponCode = '';
  let activeDiscount = 0;

  // DOM Elements - Navigation & Core UI
  const cartIcon = document.querySelector('.cart-icon-container');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-overlay');
  const cartClose = document.getElementById('cart-close');
  const cartItemsList = document.getElementById('cart-items-list');
  const cartSubtotalValue = document.getElementById('cart-subtotal-value');
  const cartBadge = document.querySelector('.cart-badge');
  const cartTotalCountLabel = document.getElementById('cart-total-count');
  const cartCheckoutBtn = document.getElementById('cart-checkout-btn');

  // DOM Elements - Modals & Authentication
  const headerAuthSection = document.getElementById('header-auth-section');
  const authModalOverlay = document.getElementById('auth-modal-overlay');
  const authModalClose = document.getElementById('auth-modal-close');
  const authTabButtons = document.querySelectorAll('.auth-tab-btn');
  const authFormContainers = document.querySelectorAll('.auth-form-container');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  // DOM Elements - Success Invoice Modal
  const successModalOverlay = document.getElementById('success-modal-overlay');
  const successModalClose = document.getElementById('success-modal-close');
  const invoiceOrderId = document.getElementById('invoice-order-id');
  const invoiceTotalValue = document.getElementById('invoice-total-value');

  // DOM Elements - Header Search
  const headerSearchInput = document.getElementById('header-search-input');

  // DOM Elements - Wishlist Drawer Suite
  const wishlistBtn = document.getElementById('nav-wishlist-btn');
  const wishlistDrawer = document.getElementById('wishlist-drawer');
  const wishlistOverlay = document.getElementById('wishlist-overlay');
  const wishlistClose = document.getElementById('wishlist-close');
  const wishlistItemsList = document.getElementById('wishlist-items-list');
  const wishlistBadge = document.querySelector('.wishlist-badge');
  const wishlistTotalCountLabel = document.getElementById('wishlist-total-count');

  // DOM Elements - Orders History Modal
  const ordersOverlay = document.getElementById('orders-modal-overlay');
  const ordersClose = document.getElementById('orders-modal-close');
  const ordersListContainer = document.getElementById('orders-list-container');

  // DOM Elements - Profile Settings Modal
  const profileOverlay = document.getElementById('profile-modal-overlay');
  const profileClose = document.getElementById('profile-modal-close');
  const profileSettingsForm = document.getElementById('profile-settings-form');
  const profileNameInput = document.getElementById('profile-name');
  const profileEmailInput = document.getElementById('profile-email');
  const profilePhoneInput = document.getElementById('profile-phone');
  const profileAddressInput = document.getElementById('profile-address');
  const profilePincodeInput = document.getElementById('profile-pincode');
  const profileCityInput = document.getElementById('profile-city');

  // User login and header sync
  
  // Render Auth UI in Header depending on login state
  function renderHeaderAuth() {
    if (!headerAuthSection) return;

    if (currentUser) {
      // User is logged in: show name and profile dropdown menu
      headerAuthSection.innerHTML = `
        <div class="nav-profile-container">
          <div class="profile-dropdown-btn">
            <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="margin-top: -2px;">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>Hi, ${currentUser.name.split(' ')[0]}</span>
          </div>
          <div class="profile-dropdown-menu">
            <div class="dropdown-item" id="dropdown-orders-btn">My Orders</div>
            <div class="dropdown-item" id="dropdown-profile-btn">Profile Settings</div>
            <div class="dropdown-item" id="dropdown-logout-btn" style="color: var(--color-terracotta);">Logout</div>
          </div>
        </div>
      `;

      // Bind dropdown button events
      document.getElementById('dropdown-logout-btn').addEventListener('click', handleLogout);
      document.getElementById('dropdown-orders-btn').addEventListener('click', openOrdersModal);
      document.getElementById('dropdown-profile-btn').addEventListener('click', openProfileModal);

      // Mobile Touch Toggle for Profile Dropdown Menu
      const dropdownBtn = headerAuthSection.querySelector('.profile-dropdown-btn');
      const dropdownMenu = headerAuthSection.querySelector('.profile-dropdown-menu');
      if (dropdownBtn && dropdownMenu) {
        dropdownBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          dropdownMenu.classList.toggle('show');
        });
      }
    } else {
      // User is logged out: show standard account icon
      headerAuthSection.innerHTML = `
        <span class="nav-icon" title="Account" id="nav-account-btn">
          <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </span>
      `;

      // Bind click event to open auth modal
      document.getElementById('nav-account-btn').addEventListener('click', () => openAuthModal());
    }
  }

  // Global document click to close dropdown menus
  document.addEventListener('click', () => {
    const menu = document.querySelector('.profile-dropdown-menu');
    if (menu) menu.classList.remove('show');
  });

  function openAuthModal(forCheckout = false) {
    checkoutRedirectPending = forCheckout;
    authModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeAuthModal() {
    authModalOverlay.classList.remove('active');
    if (!cartDrawer.classList.contains('open') && !wishlistDrawer.classList.contains('open')) {
      document.body.style.overflow = 'auto';
    }
  }

  // Handle Logout action
  function handleLogout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    renderHeaderAuth();
    alert('Logged out successfully.');
  }

  // Tab switching inside Auth Modal (Login vs Sign Up)
  authTabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      authTabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetTab = btn.getAttribute('data-tab');
      authFormContainers.forEach(container => {
        container.classList.remove('active');
        if (container.getAttribute('id') === `${targetTab}-form-container`) {
          container.classList.add('active');
        }
      });
    });
  });

  // Login Form Submission simulation
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      
      // Auto-extract name prefix from email for demo purposes (e.g. aarav@gmail.com -> Aarav)
      let name = email.split('@')[0];
      name = name.charAt(0).toUpperCase() + name.slice(1);

      currentUser = { name: name, email: email };
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      
      renderHeaderAuth();
      closeAuthModal();
      loginForm.reset();

      // If user was redirected from checkout, trigger checkout flow directly
      if (checkoutRedirectPending) {
        checkoutRedirectPending = false;
        setTimeout(handleCheckoutFlow, 400);
      } else {
        alert(`Welcome back, ${name}!`);
      }
    });
  }

  // Sign Up Form Submission simulation
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value;
      const email = document.getElementById('signup-email').value;

      currentUser = { name: name, email: email };
      localStorage.setItem('currentUser', JSON.stringify(currentUser));

      renderHeaderAuth();
      closeAuthModal();
      signupForm.reset();

      // If user was redirected from checkout, trigger checkout flow directly
      if (checkoutRedirectPending) {
        checkoutRedirectPending = false;
        setTimeout(handleCheckoutFlow, 400);
      } else {
        alert(`Account created! Welcome to Katha, ${name}.`);
      }
    });
  }

  if (authModalClose) authModalClose.addEventListener('click', closeAuthModal);
  if (authModalOverlay) {
    authModalOverlay.addEventListener('click', (e) => {
      if (e.target === authModalOverlay) closeAuthModal();
    });
  }


  // Toggle handlers for cart/wishlist drawers
  function openCart() {
    closeWishlist();
    cartDrawer.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.remove('active');
    if (!authModalOverlay.classList.contains('active') && 
        !successModalOverlay.classList.contains('active') &&
        !ordersOverlay.classList.contains('active') &&
        !profileOverlay.classList.contains('active') &&
        !wishlistDrawer.classList.contains('open')) {
      document.body.style.overflow = 'auto';
    }
  }

  function openWishlist() {
    closeCart();
    renderWishlist();
    wishlistDrawer.classList.add('open');
    wishlistOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeWishlist() {
    wishlistDrawer.classList.remove('open');
    wishlistOverlay.classList.remove('active');
    if (!authModalOverlay.classList.contains('active') && 
        !successModalOverlay.classList.contains('active') &&
        !ordersOverlay.classList.contains('active') &&
        !profileOverlay.classList.contains('active') &&
        !cartDrawer.classList.contains('open')) {
      document.body.style.overflow = 'auto';
    }
  }

  if (cartIcon) cartIcon.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

  if (wishlistBtn) wishlistBtn.addEventListener('click', openWishlist);
  if (wishlistClose) wishlistClose.addEventListener('click', closeWishlist);
  if (wishlistOverlay) wishlistOverlay.addEventListener('click', closeWishlist);


  // Size and wishlist swatches

  // Size Buttons Clicks
  const sizeBtns = document.querySelectorAll('.size-btn');
  sizeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.parentElement;
      parent.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Toggle Wishlist handler on product cards
  const heartBtns = document.querySelectorAll('.btn-wishlist');
  heartBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.product-card');
      if (!card) return;

      const productId = card.getAttribute('data-id');
      const name = card.querySelector('.product-name').textContent;
      const priceText = card.querySelector('.product-price').textContent;
      const price = parseInt(priceText.replace(/[^\d]/g, ''), 10);
      const img = card.querySelector('.product-img').getAttribute('src');

      toggleWishlist(productId, name, price, img);
    });
  });

  function toggleWishlist(productId, name, price, img) {
    const existingIndex = wishlist.findIndex(item => item.id === productId);
    if (existingIndex > -1) {
      wishlist.splice(existingIndex, 1);
    } else {
      wishlist.push({ id: productId, name: name, price: price, img: img });
    }
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistCounters();
    syncHeartStates();
    renderWishlist();
  }

  function syncHeartStates() {
    const cards = document.querySelectorAll('.product-card');
    cards.forEach(card => {
      const id = card.getAttribute('data-id');
      const heartBtn = card.querySelector('.btn-wishlist');
      if (heartBtn) {
        const isInWishlist = wishlist.some(item => item.id === id);
        if (isInWishlist) {
          heartBtn.classList.add('active');
        } else {
          heartBtn.classList.remove('active');
        }
      }
    });
  }

  // Cart & wishlist core logic
  
  function formatCurrency(amount) {
    return '₹' + amount.toLocaleString('en-IN');
  }

  // Update Cart Badge & Total Counters
  function updateCartCounters() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartBadge) {
      cartBadge.textContent = totalItems;
      cartBadge.style.transform = 'scale(1.25)';
      setTimeout(() => {
        cartBadge.style.transform = 'scale(1)';
      }, 200);
    }
    if (cartTotalCountLabel) {
      cartTotalCountLabel.textContent = totalItems;
    }
  }

  // Update Wishlist Badge Counters
  function updateWishlistCounters() {
    const totalWish = wishlist.length;
    if (wishlistBadge) {
      wishlistBadge.textContent = totalWish;
      wishlistBadge.style.transform = 'scale(1.25)';
      setTimeout(() => {
        wishlistBadge.style.transform = 'scale(1)';
      }, 200);
    }
    if (wishlistTotalCountLabel) {
      wishlistTotalCountLabel.textContent = totalWish;
    }
  }

  // Add Item to Cart
  function addToCart(productId, name, price, img, color, size) {
    const existingIndex = cart.findIndex(item => 
      item.id === productId && 
      item.color === color && 
      item.size === size
    );

    if (existingIndex > -1) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push({
        id: productId,
        name: name,
        price: price,
        img: img,
        color: color,
        size: size,
        quantity: 1
      });
    }

    renderCart();
    updateCartCounters();
    openCart();
  }

  // Update Quantity
  window.updateCartQuantity = function(productId, color, size, change) {
    const index = cart.findIndex(item => 
      item.id === productId && 
      item.color === color && 
      item.size === size
    );

    if (index > -1) {
      cart[index].quantity += change;
      if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
      }
      renderCart();
      updateCartCounters();
    }
  };

  // Remove Item
  window.removeCartItem = function(productId, color, size) {
    cart = cart.filter(item => 
      !(item.id === productId && item.color === color && item.size === size)
    );
    renderCart();
    updateCartCounters();
  };

  // Remove Item from Wishlist
  window.removeWishlistItem = function(productId) {
    wishlist = wishlist.filter(item => item.id !== productId);
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistCounters();
    syncHeartStates();
    renderWishlist();
  };

  // Transfer Wishlist Item to Cart Drawer
  window.moveWishlistToCart = function(productId) {
    const item = wishlist.find(item => item.id === productId);
    if (!item) return;

    // Find the product card in DOM to extract active swatches
    const card = document.querySelector(`.product-card[data-id="${productId}"]`);
    let color = 'Default';
    let size = 'M';
    if (card) {
      const activeSizeBtn = card.querySelector('.size-btn.active');
      size = activeSizeBtn ? activeSizeBtn.textContent : 'M';
    } else {
      // Fallbacks
      if (productId === 'p9' || productId === 'p10' || productId === 'p11' || productId === 'p12' || productId === 'p19') {
        size = '5-6Y';
      } else if (productId === 'p13' || productId === 'p15') {
        size = '3-6M';
      } else if (productId === 'p14' || productId === 'p16' || productId === 'p20' || productId === 'p21' || productId === 'p22' || productId === 'p23' || productId === 'p24' || productId === 'p25' || productId === 'p26' || productId === 'p29' || productId === 'p30' || productId === 'p31' || productId === 'p32' || productId === 'p33' || productId === 'p34' || productId === 'p35' || productId === 'p36' || productId === 'p39' || productId === 'p40' || productId === 'p41' || productId === 'p42' || productId === 'p44' || productId === 'p46') {
        size = 'OS';
      } else if (productId === 'p27' || productId === 'p28' || productId === 'p37' || productId === 'p38' || productId === 'p43') {
        size = '8';
      } else {
        size = 'M'; // Standard adult size fallback
      }
    }

    addToCart(productId, item.name, item.price, item.img, color, size);
    
    // Remove from wishlist
    window.removeWishlistItem(productId);
  };

  // Calculate cart total amount
  function getCartTotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  // Render Cart DOM Elements
  function renderCart() {
    if (!cartItemsList) return;

    if (cart.length === 0) {
      cartItemsList.innerHTML = '<div class="empty-cart-message">Your bag is currently empty.</div>';
      if (cartSubtotalValue) cartSubtotalValue.textContent = '₹0';
      return;
    }

    let listHtml = '';
    cart.forEach(item => {
      listHtml += `
        <div class="cart-item-row">
          <img src="${item.img}" alt="${item.name}" class="cart-item-img">
          <div class="cart-item-details">
            <h4 class="cart-item-name">${item.name}</h4>
            <div class="cart-item-meta">
              <span>Size: <strong>${item.size}</strong></span>
              <span>Color: <strong>${item.color}</strong></span>
            </div>
            <div class="cart-item-price-row">
              <span class="cart-item-price">${formatCurrency(item.price)}</span>
              <div class="quantity-control">
                <button onclick="updateCartQuantity('${item.id}', '${item.color}', '${item.size}', -1)" aria-label="Decrease">&minus;</button>
                <span>${item.quantity}</span>
                <button onclick="updateCartQuantity('${item.id}', '${item.color}', '${item.size}', 1)" aria-label="Increase">&plus;</button>
              </div>
            </div>
          </div>
          <button class="cart-item-remove-btn" onclick="removeCartItem('${item.id}', '${item.color}', '${item.size}')" aria-label="Remove item">&times;</button>
        </div>
      `;
    });

    cartItemsList.innerHTML = listHtml;
    if (cartSubtotalValue) {
      cartSubtotalValue.textContent = formatCurrency(getCartTotal());
    }
  }

  // Render Wishlist DOM Drawer
  function renderWishlist() {
    if (!wishlistItemsList) return;

    if (wishlist.length === 0) {
      wishlistItemsList.innerHTML = '<div class="empty-cart-message">Your wishlist is currently empty.</div>';
      return;
    }

    let listHtml = '';
    wishlist.forEach(item => {
      listHtml += `
        <div class="cart-item-row">
          <img src="${item.img}" alt="${item.name}" class="cart-item-img">
          <div class="cart-item-details">
            <h4 class="cart-item-name">${item.name}</h4>
            <div class="cart-item-price-row" style="margin-bottom:8px;">
              <span class="cart-item-price">${formatCurrency(item.price)}</span>
            </div>
            <button class="btn btn-primary" onclick="moveWishlistToCart('${item.id}')" style="font-size:0.75rem; padding: 6px 12px; width:auto; border-radius:0;">Move to Bag</button>
          </div>
          <button class="cart-item-remove-btn" onclick="removeWishlistItem('${item.id}')" aria-label="Remove item">&times;</button>
        </div>
      `;
    });

    wishlistItemsList.innerHTML = listHtml;
  }

  // Bind Add to Cart Buttons
  const addToCartBtns = document.querySelectorAll('.btn-add-to-cart');
  addToCartBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (!card) return;

      const productId = card.getAttribute('data-id');
      const productName = card.querySelector('.product-name').textContent;
      const priceText = card.querySelector('.product-price').textContent;
      const price = parseInt(priceText.replace(/[^\d]/g, ''), 10);
      const img = card.querySelector('.product-img').getAttribute('src');
      
      const color = 'Default';
      
      const activeSizeBtn = card.querySelector('.size-btn.active');
      const size = activeSizeBtn ? activeSizeBtn.textContent : 'M';

      addToCart(productId, productName, price, img, color, size);
    });
  });


  // Checkout & payment funnel handlers
  
  // DOM Elements - Checkout Payment Modal
  const checkoutPaymentOverlay = document.getElementById('checkout-payment-overlay');
  const checkoutPaymentClose = document.getElementById('checkout-payment-close');
  const checkoutSummaryItemsList = document.getElementById('checkout-summary-items-list');
  const checkoutSummarySubtotal = document.getElementById('checkout-summary-subtotal');
  const checkoutSummaryTotal = document.getElementById('checkout-summary-total');
  const checkoutShippingAddressInput = document.getElementById('checkout-shipping-address');
  const checkoutPaymentForm = document.getElementById('checkout-payment-form');
  const btnCompletePayment = document.getElementById('btn-complete-payment');

  // Dynamic checkout totals recalculator
  function updateCheckoutTotals() {
    const subtotal = getCartTotal();
    const gst = Math.round(subtotal * 0.12);
    const platformFee = 49;
    
    // Delivery Fee: free if subtotal > 2000, otherwise 99
    let deliveryFee = subtotal > 2000 ? 0 : 99;
    
    // Calculate discounts based on coupon code
    let discount = 0;
    if (activeCouponCode === 'KATHA10') {
      discount = Math.round(subtotal * 0.10);
    } else if (activeCouponCode === 'FREESHIP') {
      discount = deliveryFee;
    } else if (activeCouponCode === 'WELCOME50') {
      discount = platformFee;
    }
    activeDiscount = discount;

    const finalTotal = Math.max(0, subtotal + gst + platformFee + deliveryFee - discount);

    // Update UI elements
    const checkoutSummarySubtotal = document.getElementById('checkout-summary-subtotal');
    const checkoutSummaryGst = document.getElementById('checkout-summary-gst');
    const checkoutSummaryPlatformFee = document.getElementById('checkout-summary-platform-fee');
    const checkoutSummaryShipping = document.getElementById('checkout-summary-shipping');
    const checkoutSummaryDiscountRow = document.getElementById('checkout-summary-discount-row');
    const checkoutSummaryDiscount = document.getElementById('checkout-summary-discount');
    const checkoutSummaryTotal = document.getElementById('checkout-summary-total');

    if (checkoutSummarySubtotal) checkoutSummarySubtotal.textContent = formatCurrency(subtotal);
    if (checkoutSummaryGst) checkoutSummaryGst.textContent = formatCurrency(gst);
    if (checkoutSummaryPlatformFee) checkoutSummaryPlatformFee.textContent = formatCurrency(platformFee);
    
    if (checkoutSummaryShipping) {
      checkoutSummaryShipping.textContent = deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee);
      if (deliveryFee === 0) {
        checkoutSummaryShipping.style.color = 'var(--color-terracotta)';
        checkoutSummaryShipping.style.fontWeight = '600';
      } else {
        checkoutSummaryShipping.style.color = '';
        checkoutSummaryShipping.style.fontWeight = '';
      }
    }

    if (checkoutSummaryDiscountRow && checkoutSummaryDiscount) {
      if (discount > 0) {
        checkoutSummaryDiscount.textContent = '-' + formatCurrency(discount);
        checkoutSummaryDiscountRow.style.display = 'flex';
      } else {
        checkoutSummaryDiscountRow.style.display = 'none';
      }
    }

    if (checkoutSummaryTotal) checkoutSummaryTotal.textContent = formatCurrency(finalTotal);
    
    const codPayableAmountVal = document.getElementById('cod-payable-amount');
    if (codPayableAmountVal) codPayableAmountVal.textContent = formatCurrency(finalTotal);
    
    return {
      subtotal,
      gst,
      platformFee,
      deliveryFee,
      discount,
      total: finalTotal
    };
  }

  // Open Checkout Modal
  function openCheckoutModal() {
    if (!checkoutPaymentOverlay) return;
    
    // Reset coupon state on open
    activeDiscount = 0;
    activeCouponCode = '';
    const promoInput = document.getElementById('promo-code-input');
    const promoMsg = document.getElementById('promo-message');
    if (promoInput) promoInput.value = '';
    if (promoMsg) {
      promoMsg.textContent = '';
      promoMsg.className = '';
    }
    const discountRow = document.getElementById('checkout-summary-discount-row');
    if (discountRow) discountRow.style.display = 'none';
    
    // Close other drawers
    closeCart();
    closeWishlist();
    
    // Populate Shipping Address with profile address details
    if (checkoutShippingAddressInput) {
      if (profileAddress && profileAddress.address) {
        checkoutShippingAddressInput.value = `${profileAddress.address}, ${profileAddress.city} - ${profileAddress.pincode}`;
      } else {
        checkoutShippingAddressInput.value = '';
      }
    }

    // Populate Order Summary Items
    if (checkoutSummaryItemsList) {
      let itemsHtml = '';
      cart.forEach(item => {
        itemsHtml += `
          <div class="order-history-item-row" style="margin-bottom:12px; border-bottom:1px solid rgba(0,0,0,0.03); padding-bottom:8px;">
            <img src="${item.img}" alt="${item.name}" class="order-history-item-img" style="width:50px; height:60px; object-fit:cover;">
            <div class="order-history-item-info">
              <h5 class="order-history-item-name" style="font-size:0.85rem; margin-bottom:2px;">${item.name}</h5>
              <div class="order-history-item-meta" style="font-size:0.75rem;">
                <span>Size: <strong>${item.size}</strong></span> &bull; 
                <span>Qty: <strong>${item.quantity}</strong></span>
              </div>
            </div>
            <div style="font-weight:600; font-size:0.85rem; color: var(--text-primary);">${formatCurrency(item.price * item.quantity)}</div>
          </div>
        `;
      });
      checkoutSummaryItemsList.innerHTML = itemsHtml;
    }

    // Populate Totals, GST, Platform Fee, Shipping and Discount
    updateCheckoutTotals();

    checkoutPaymentOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  // Close Checkout Modal
  function closeCheckoutModal() {
    if (checkoutPaymentOverlay) {
      checkoutPaymentOverlay.classList.remove('active');
      document.body.style.overflow = 'auto';
    }
  }

  if (checkoutPaymentClose) checkoutPaymentClose.addEventListener('click', closeCheckoutModal);
  if (checkoutPaymentOverlay) {
    checkoutPaymentOverlay.addEventListener('click', (e) => {
      if (e.target === checkoutPaymentOverlay) closeCheckoutModal();
    });
  }

  // Handle Checkout Action from Bag
  function handleCheckoutFlow() {
    // 1. Check if cart is empty
    if (cart.length === 0) {
      alert('Your shopping bag is empty. Please add items to buy first!');
      return;
    }

    // 2. Check if user is logged in
    if (!currentUser) {
      // User is logged out: close cart, alert warning message, open Auth modal
      closeCart();
      alert('Login and signup are required to place an order.');
      openAuthModal(true); // set redirect to true
      return;
    }

    // 3. User is logged in: Open Checkout & Payment modal
    openCheckoutModal();
  }

  // Payment Method Selection radio click listener
  const paymentRadioButtons = document.querySelectorAll('input[name="payment-method"]');
  paymentRadioButtons.forEach(radio => {
    radio.addEventListener('change', () => {
      // Toggle active class on option labels
      document.querySelectorAll('.payment-method-option').forEach(label => {
        label.classList.remove('active');
      });
      const parentLabel = radio.closest('.payment-method-option');
      if (parentLabel) parentLabel.classList.add('active');

      // Toggle active payment input group
      document.querySelectorAll('.payment-inputs-group').forEach(group => {
        group.classList.remove('active');
      });
      const selectedValue = radio.value;
      const targetGroup = document.getElementById(`payment-${selectedValue}-group`);
      if (targetGroup) targetGroup.classList.add('active');

      // Update place order button text dynamically based on selection
      const btnCompletePayment = document.getElementById('btn-complete-payment');
      if (btnCompletePayment) {
        if (selectedValue === 'cod') {
          btnCompletePayment.textContent = 'Confirm & Place Order';
        } else {
          btnCompletePayment.textContent = 'Pay & Place Order';
        }
      }

      // Dynamically toggle card validation required fields
      const cardInputs = document.querySelectorAll('#payment-card-group input');
      const upiInput = document.querySelector('#payment-upi-group input');
      if (selectedValue === 'card') {
        cardInputs.forEach(input => input.setAttribute('required', ''));
        if (upiInput) upiInput.removeAttribute('required');
      } else if (selectedValue === 'upi') {
        cardInputs.forEach(input => input.removeAttribute('required'));
        if (upiInput) upiInput.setAttribute('required', '');
      } else {
        cardInputs.forEach(input => input.removeAttribute('required'));
        if (upiInput) upiInput.removeAttribute('required');
      }
    });
  });

  // Form submission simulated handler
  if (checkoutPaymentForm) {
    checkoutPaymentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const selectedMethodRadio = document.querySelector('input[name="payment-method"]:checked');
      const selectedMethodValue = selectedMethodRadio ? selectedMethodRadio.value : 'card';
      
      let methodLabel = 'Credit/Debit Card';
      if (selectedMethodValue === 'gpay') methodLabel = 'Google Pay (GPay)';
      if (selectedMethodValue === 'upi') methodLabel = 'UPI / PhonePe';
      if (selectedMethodValue === 'cod') methodLabel = 'Cash on Delivery (COD)';

      if (btnCompletePayment) {
        btnCompletePayment.textContent = selectedMethodValue === 'cod' ? 'Placing Order...' : 'Processing Payment...';
        btnCompletePayment.disabled = true;
      }

      setTimeout(() => {
        processOrderPlacement(methodLabel);
      }, 1500);
    });
  }

  // Simulated Order placement processor
  function processOrderPlacement(paymentMethod) {
    const totals = updateCheckoutTotals();
    
    const randomOrderId = 'KATHA-' + Math.floor(1000 + Math.random() * 9000);
    const shippingAddressStr = checkoutShippingAddressInput ? checkoutShippingAddressInput.value.trim() : 'Katha Mumbai Studio (Self pickup)';

    // Calculate Estimated Delivery Date (+4 days)
    const today = new Date();
    const estDate = new Date(today);
    estDate.setDate(today.getDate() + 4);
    const estDeliveryStr = estDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const carrierPhoneStr = '+91 1800 208 9000';

    // Save order details to history list
    const newOrder = {
      id: randomOrderId,
      timestamp: Date.now(),
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      items: [...cart],
      subtotal: totals.subtotal,
      gst: totals.gst,
      platformFee: totals.platformFee,
      deliveryFee: totals.deliveryFee,
      discount: totals.discount,
      couponApplied: activeCouponCode,
      total: totals.total,
      status: 'Processing',
      carrier: 'Delivery Premium',
      carrierPhone: carrierPhoneStr,
      estimatedDelivery: estDeliveryStr,
      address: shippingAddressStr,
      userEmail: currentUser.email,
      paymentMethod: paymentMethod
    };

    orders.push(newOrder);
    localStorage.setItem('orders', JSON.stringify(orders));

    // Set invoice values inside Order Success Modal
    const invoiceGstValue = document.getElementById('invoice-gst-value');
    const invoiceShippingValue = document.getElementById('invoice-shipping-value');
    const invoiceDiscountRow = document.getElementById('invoice-discount-row');
    const invoiceDiscountValue = document.getElementById('invoice-discount-value');
    const invoiceEstDelivery = document.getElementById('invoice-est-delivery');
    const invoiceCarrierPhone = document.getElementById('invoice-carrier-phone');
    
    if (invoiceOrderId) invoiceOrderId.textContent = randomOrderId;
    if (invoiceGstValue) invoiceGstValue.textContent = formatCurrency(totals.gst);
    
    if (invoiceShippingValue) {
      invoiceShippingValue.textContent = totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee);
    }
    
    if (invoiceDiscountRow && invoiceDiscountValue) {
      if (totals.discount > 0) {
        invoiceDiscountValue.textContent = '-' + formatCurrency(totals.discount);
        invoiceDiscountRow.style.display = 'flex';
      } else {
        invoiceDiscountRow.style.display = 'none';
      }
    }
    
    if (invoiceEstDelivery) invoiceEstDelivery.textContent = estDeliveryStr;
    if (invoiceCarrierPhone) invoiceCarrierPhone.textContent = carrierPhoneStr;
    if (invoiceTotalValue) invoiceTotalValue.textContent = formatCurrency(totals.total);

    // Update Success Modal amount row label dynamically for COD
    const successModalTotalRowLabel = document.querySelector('#success-modal-overlay .invoice-row.total span');
    if (successModalTotalRowLabel) {
      if (paymentMethod === 'Cash on Delivery (COD)') {
        successModalTotalRowLabel.textContent = 'Amount Payable (COD):';
      } else {
        successModalTotalRowLabel.textContent = 'Amount Charged:';
      }
    }

    // Show Success Modal
    closeCheckoutModal();
    successModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Clear cart data
    cart = [];
    renderCart();
    updateCartCounters();

    // Reset checkout button state
    if (btnCompletePayment) {
      const selectedMethodRadio = document.querySelector('input[name="payment-method"]:checked');
      const selectedMethodValue = selectedMethodRadio ? selectedMethodRadio.value : 'card';
      btnCompletePayment.textContent = selectedMethodValue === 'cod' ? 'Confirm & Place Order' : 'Pay & Place Order';
      btnCompletePayment.disabled = false;
    }
  }

  // Promo Code Application click listener
  const btnApplyPromo = document.getElementById('btn-apply-promo');
  if (btnApplyPromo) {
    btnApplyPromo.addEventListener('click', () => {
      const promoInput = document.getElementById('promo-code-input');
      const promoMsg = document.getElementById('promo-message');
      if (!promoInput || !promoMsg) return;

      const code = promoInput.value.toUpperCase().trim();
      if (!code) {
        promoMsg.textContent = 'Please enter a coupon code.';
        promoMsg.className = 'error';
        return;
      }

      if (code === 'KATHA10' || code === 'FREESHIP' || code === 'WELCOME50') {
        activeCouponCode = code;
        updateCheckoutTotals();
        
        let successText = '';
        if (code === 'KATHA10') {
          successText = `Coupon "${code}" applied successfully! 10% discount on clothing subtotal.`;
        } else if (code === 'FREESHIP') {
          successText = `Coupon "${code}" applied successfully! Free shipping on this order.`;
        } else if (code === 'WELCOME50') {
          successText = `Coupon "${code}" applied successfully! Platform fee waived.`;
        }
        
        promoMsg.textContent = successText;
        promoMsg.className = 'success';
      } else {
        promoMsg.textContent = 'Invalid promo coupon code. Please try again.';
        promoMsg.className = 'error';
      }
    });
  }

  if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener('click', handleCheckoutFlow);
  }

  // Close Success invoice modal
  if (successModalClose) {
    successModalClose.addEventListener('click', () => {
      successModalOverlay.classList.remove('active');
      document.body.style.overflow = 'auto';
    });
  }


  // Catalog search and filter handling
  const searchIconBtn = document.querySelector('.search-icon-btn');
  if (searchIconBtn && headerSearchInput) {
    searchIconBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      headerSearchInput.focus();
    });
  }

  // Prevent form submission or reload on pressing Enter key in the search input
  if (headerSearchInput) {
    headerSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    });
  }

  if (headerSearchInput) {
    headerSearchInput.addEventListener('input', () => {
      // Auto scroll viewport smoothly to products catalog when typing begins
      const productsSection = document.getElementById('products');
      if (productsSection) {
        const rect = productsSection.getBoundingClientRect();
        if (rect.top > window.innerHeight || rect.bottom < 0) {
          productsSection.scrollIntoView({ behavior: 'smooth' });
        }
      }
      filterProducts();
    });
  }

  // Consolidated Product Filtering Logic (handles Search + Categories together)
  const filterBtns = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterProducts();
    });
  });

  function filterProducts() {
    const query = headerSearchInput ? headerSearchInput.value.toLowerCase().trim() : '';
    const activeCategoryBtn = document.querySelector('.filter-btn.active');
    const activeCategory = activeCategoryBtn ? activeCategoryBtn.getAttribute('data-filter') : 'all';
    let visibleCount = 0;

    productCards.forEach(card => {
      const category = card.getAttribute('data-category');
      const name = card.querySelector('.product-name').textContent.toLowerCase();
      
      const tagEl = card.querySelector('.product-tag');
      const tagText = tagEl ? tagEl.textContent.toLowerCase() : '';

      const matchesCategory = (activeCategory === 'all' || category === activeCategory);
      
      const matchesSearch = (!query || 
        name.includes(query) || 
        tagText.includes(query) ||
        category.includes(query)
      );

      if (matchesCategory && matchesSearch) {
        card.classList.remove('hidden');
        card.style.display = 'flex';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0) scale(1)';
        visibleCount++;
      } else {
        card.style.opacity = '0';
        card.style.transform = 'translateY(15px) scale(0.95)';
        card.classList.add('hidden');
        card.style.display = 'none';
      }
    });

    // Handle "No Results Found" State DOM injection
    let noResultsContainer = document.querySelector('.no-results-container');
    if (visibleCount === 0) {
      if (!noResultsContainer) {
        noResultsContainer = document.createElement('div');
        noResultsContainer.className = 'no-results-container';
        noResultsContainer.innerHTML = `
          <svg width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" style="color: var(--text-secondary); margin-bottom:8px;">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
          <h4 class="no-results-title">No Matching Handloom Items</h4>
          <p class="no-results-desc">We couldn't find any products matching "${query || 'your filters'}". Try adjusting your search or clearing active filters.</p>
          <button class="btn btn-secondary" id="btn-clear-filters" style="font-size:0.75rem; padding: 8px 16px;">Clear Filters & Search</button>
        `;
        const grid = document.querySelector('.products-grid');
        if (grid) grid.appendChild(noResultsContainer);

        document.getElementById('btn-clear-filters').addEventListener('click', () => {
          if (headerSearchInput) {
            headerSearchInput.value = '';
          }
          const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
          if (allBtn) {
            filterBtns.forEach(b => b.classList.remove('active'));
            allBtn.classList.add('active');
          }
          filterProducts();
        });
      }
    } else if (noResultsContainer) {
      noResultsContainer.remove();
    }
  }


  // Order history and tracking modals
  function openOrdersModal() {
    if (!currentUser) {
      alert('Please log in to view your orders.');
      openAuthModal();
      return;
    }

    renderOrders();
    ordersOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeOrdersModal() {
    ordersOverlay.classList.remove('active');
    if (!cartDrawer.classList.contains('open') && 
        !wishlistDrawer.classList.contains('open') &&
        !authModalOverlay.classList.contains('active') &&
        !successModalOverlay.classList.contains('active') &&
        !profileOverlay.classList.contains('active')) {
      document.body.style.overflow = 'auto';
    }
  }

  function renderOrders() {
    if (!ordersListContainer) return;

    const userOrders = orders.filter(o => o.userEmail === currentUser.email);

    if (userOrders.length === 0) {
      ordersListContainer.innerHTML = `
        <div class="empty-orders-message">
          <p>You have not placed any orders yet.</p>
          <a href="#products" onclick="document.getElementById('orders-modal-close').click();" class="btn btn-secondary" style="margin-top:16px; display:inline-block; font-size:0.8rem; padding: 8px 16px;">Shop Our Handlooms</a>
        </div>
      `;
      return;
    }

    let listHtml = '';
    userOrders.slice().reverse().forEach(order => {
      let itemsHtml = '';
      order.items.forEach(item => {
        itemsHtml += `
          <div class="order-history-item-row">
            <img src="${item.img}" alt="${item.name}" class="order-history-item-img">
            <div class="order-history-item-info">
              <h5 class="order-history-item-name">${item.name}</h5>
              <div class="order-history-item-meta">
                <span>Color: <strong>${item.color}</strong></span> &bull; 
                <span>Size: <strong>${item.size}</strong></span> &bull; 
                <span>Qty: <strong>${item.quantity}</strong></span>
              </div>
            </div>
            <div style="font-weight:600; color:var(--text-primary); font-size:0.85rem;">${formatCurrency(item.price * item.quantity)}</div>
          </div>
        `;
      });

      // Construct visual tracking timeline
      let timelineHtml = '';
      let badgeClass = 'processing';
      
      if (order.status === 'Return Requested') {
        badgeClass = 'returned';
        timelineHtml = `
          <div class="order-tracking-timeline">
            <div class="timeline-progress-line" style="width: 50%; background-color: var(--color-terracotta);"></div>
            <div class="tracking-step completed">
              <div class="step-node">✓</div>
              <span class="step-label">Delivered</span>
            </div>
            <div class="tracking-step active">
              <div class="step-node" style="background-color: var(--color-terracotta); border-color: var(--color-terracotta); color: #fff;">↩</div>
              <span class="step-label" style="color: var(--color-terracotta); font-weight:600;">Return Requested</span>
            </div>
          </div>
        `;
      } else if (order.status === 'Returned') {
        badgeClass = 'returned';
        timelineHtml = `
          <div class="order-tracking-timeline">
            <div class="timeline-progress-line" style="width: 100%; background-color: var(--color-terracotta);"></div>
            <div class="tracking-step completed">
              <div class="step-node">✓</div>
              <span class="step-label">Delivered</span>
            </div>
            <div class="tracking-step completed">
              <div class="step-node" style="background-color: var(--color-terracotta); border-color: var(--color-terracotta); color: #fff;">✓</div>
              <span class="step-label" style="color: var(--color-terracotta); font-weight:600;">Returned</span>
            </div>
          </div>
        `;
      } else if (order.status === 'Cancelled') {
        badgeClass = 'cancelled';
        timelineHtml = `
          <div class="order-tracking-timeline">
            <div class="timeline-progress-line" style="width: 100%; background-color: var(--text-secondary); opacity: 0.3;"></div>
            <div class="tracking-step completed" style="opacity: 0.5;">
              <div class="step-node" style="background-color: var(--text-secondary); border-color: var(--text-secondary); color: #fff;">✓</div>
              <span class="step-label">Placed</span>
            </div>
            <div class="tracking-step active">
              <div class="step-node" style="background-color: var(--color-terracotta); border-color: var(--color-terracotta); color: #fff;">&times;</div>
              <span class="step-label" style="color: var(--color-terracotta); font-weight:600;">Cancelled</span>
            </div>
          </div>
        `;
      } else {
        let p1 = 'completed', p2 = 'active', p3 = '', p4 = '';
        let progressWidth = '33.3%';
        
        if (order.status === 'Processing') {
          p1 = 'completed'; p2 = 'active'; p3 = ''; p4 = '';
          progressWidth = '33.3%';
          badgeClass = 'processing';
        } else if (order.status === 'Shipped') {
          p1 = 'completed'; p2 = 'completed'; p3 = 'active'; p4 = '';
          progressWidth = '66.6%';
          badgeClass = 'processing';
        } else if (order.status === 'Delivered') {
          p1 = 'completed'; p2 = 'completed'; p3 = 'completed'; p4 = 'completed';
          progressWidth = '100%';
          badgeClass = '';
        } else {
          p1 = 'active'; p2 = ''; p3 = ''; p4 = '';
          progressWidth = '0%';
          badgeClass = 'processing';
        }
        
        timelineHtml = `
          <div class="order-tracking-timeline">
            <div class="timeline-progress-line" style="width: ${progressWidth};"></div>
            <div class="tracking-step ${p1}">
              <div class="step-node">1</div>
              <span class="step-label">Placed</span>
            </div>
            <div class="tracking-step ${p2}">
              <div class="step-node">2</div>
              <span class="step-label">Loom Weaving</span>
            </div>
            <div class="tracking-step ${p3}">
              <div class="step-node">3</div>
              <span class="step-label">Shipped</span>
            </div>
            <div class="tracking-step ${p4}">
              <div class="step-node">4</div>
              <span class="step-label">Delivered</span>
            </div>
          </div>
        `;
      }

      // Construct action button state (Cancel vs Complete vs Return)
      let actionBtnHtml = '';
      if (order.status === 'Processing' || order.status === 'Loom Weaving') {
        actionBtnHtml = `<button class="btn btn-cancel-order" onclick="event.stopPropagation(); cancelOrder('${order.id}')">Cancel Order</button>`;
      } else if (order.status === 'Shipped') {
        actionBtnHtml = `<button class="btn btn-complete-order" onclick="event.stopPropagation(); completeOrder('${order.id}')">Complete Order</button>`;
      } else if (order.status === 'Delivered') {
        let reviewBtn = `<button class="btn btn-primary" style="font-size:0.75rem; padding: 8px 16px; margin-top: 12px; margin-left: 8px;" onclick="event.stopPropagation(); openReviewModal('${order.id}')">Review Purchase</button>`;
        if (order.reviewRating) {
          reviewBtn = `<button class="btn btn-primary" disabled style="font-size:0.75rem; padding: 8px 16px; margin-top: 12px; margin-left: 8px; background-color: var(--border-color); color: var(--text-secondary); border-color: var(--border-color);">Reviewed (${order.reviewRating} ★)</button>`;
        }
        actionBtnHtml = `
          <button class="btn btn-return-order" onclick="event.stopPropagation(); openReturnOrderModal('${order.id}')">Return Order</button>
          ${reviewBtn}
        `;
      } else if (order.status === 'Return Requested') {
        actionBtnHtml = `<button class="btn btn-return-order" disabled>Return Requested</button>`;
      } else if (order.status === 'Returned') {
        actionBtnHtml = `<button class="btn btn-return-order" disabled>Returned</button>`;
      } else if (order.status === 'Cancelled') {
        actionBtnHtml = `<button class="btn btn-cancel-order" disabled>Cancelled</button>`;
      }

      // Coupon detail row
      let couponDetailHtml = '';
      if (order.couponApplied && order.discount > 0) {
        couponDetailHtml = ` &bull; Coupon: <strong>${order.couponApplied} (-${formatCurrency(order.discount)})</strong>`;
      }

      // Setup delivery partner details
      const deliveryPartnerContact = order.carrierPhone || '+91 1800 208 9000';
      const estDeliveryDate = order.estimatedDelivery || '3-5 Business Days';
      
      let deliveryDetailLine = `Est. Delivery: <strong>${estDeliveryDate}</strong> &bull; Carrier: <strong>${order.carrier} (${deliveryPartnerContact})</strong>`;
      if (order.status === 'Cancelled') {
        deliveryDetailLine = `<span style="color: var(--color-terracotta); font-weight:600;">This order has been cancelled.</span>`;
      } else if (order.status === 'Returned') {
        deliveryDetailLine = `<span style="color: var(--color-terracotta); font-weight:600;">This order has been returned.</span>`;
      } else if (order.status === 'Return Requested') {
        deliveryDetailLine = `<span style="color: var(--color-terracotta); font-weight:600;">Return request is being processed. Pickup in 2-3 business days.</span>`;
      }

      let helpAlertHtml = '';
      if (order.status !== 'Cancelled' && order.status !== 'Returned') {
        helpAlertHtml = `
          <div class="delivery-help-alert">
            Have delivery doubts? Contact <strong>Delivery Premium</strong> at <strong>${deliveryPartnerContact}</strong> or email <strong>support@deliverypremium.com</strong>. Reference order <strong>#${order.id}</strong>.
          </div>
        `;
      }

      listHtml += `
        <div class="order-history-card" onclick="openOrderDetailModal('${order.id}')" title="Click to view full workflow details">
          <div class="order-history-header">
            <div>Order Reference: <strong>#${order.id}</strong> <span style="font-size:0.75rem; color:var(--color-marigold); font-weight:600; margin-left:10px;">(Click to view)</span></div>
            <div>Placed: <strong>${order.date}</strong></div>
            <div>Status: <span class="order-status-badge ${badgeClass}">${order.status}</span></div>
          </div>
          
          <div class="order-history-items">
            ${itemsHtml}
          </div>
          
          <!-- Shipment Tracker Timeline -->
          ${timelineHtml}
          
          <div class="order-history-footer" style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 15px; border-top: 1px solid rgba(0,0,0,0.04); padding-top: 15px; margin-top: 5px;">
            <div style="font-size: 0.8rem; color: var(--text-secondary);">
              <div>${deliveryDetailLine}${couponDetailHtml}</div>
              <div style="margin-top:4px;">Address: <strong>${order.address}</strong></div>
            </div>
            <div style="text-align: right;">
              <div class="order-history-total" style="font-size:1.1rem; font-weight:600; color:var(--text-primary);">Total: ${formatCurrency(order.total)}</div>
              ${actionBtnHtml}
            </div>
          </div>

          <!-- Shipping Support Alert Box -->
          ${helpAlertHtml}
        </div>
      `;
    });

    ordersListContainer.innerHTML = listHtml;
  }

  // Open Order Detail Modal
  window.openOrderDetailModal = function(orderId) {
    const orderDetailOverlay = document.getElementById('order-detail-overlay');
    if (!orderDetailOverlay) return;

    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Populate order header info
    document.getElementById('detail-order-id').textContent = '#' + order.id;
    document.getElementById('detail-order-date').textContent = order.date;
    
    const statusBadge = document.getElementById('detail-order-status');
    if (statusBadge) {
      statusBadge.textContent = order.status;
      statusBadge.className = 'order-status-badge';
      if (order.status === 'Processing') statusBadge.classList.add('processing');
      if (order.status === 'Shipped') statusBadge.classList.add('processing');
      if (order.status === 'Return Requested') statusBadge.classList.add('returned');
      if (order.status === 'Returned') statusBadge.classList.add('returned');
      if (order.status === 'Cancelled') statusBadge.classList.add('cancelled');
    }

    // Populate Shipping Address
    const shippingAddressText = document.getElementById('detail-shipping-address');
    if (shippingAddressText) shippingAddressText.textContent = order.address;

    // Calculate step dates based on order placed date
    // Hack: fallback to current date if order date string parsing fails
    const placedDate = order.timestamp ? new Date(order.timestamp) : (isNaN(Date.parse(order.date)) ? new Date() : new Date(order.date));
    
    const formatStepDate = (days) => {
      const stepDate = new Date(placedDate);
      stepDate.setDate(placedDate.getDate() + days);
      return stepDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const datePlaced = order.date;
    const dateWeaving = formatStepDate(1);
    const dateShipped = formatStepDate(2);
    const dateDelivered = order.estimatedDelivery || formatStepDate(4);

    // Build visual vertical timeline journey
    const verticalTimeline = document.getElementById('detail-vertical-timeline');
    let timelineHtml = '';

    if (order.status === 'Cancelled') {
      timelineHtml = `
        <div class="v-timeline-step completed">
          <div class="v-step-title">Order Placed</div>
          <div class="v-step-date">${datePlaced}</div>
          <div class="v-step-desc">Your order has been received.</div>
        </div>
        <div class="v-timeline-step active" style="color: var(--color-terracotta);">
          <div class="v-step-title">Order Cancelled</div>
          <div class="v-step-date">${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          <div class="v-step-desc">This order has been cancelled and refunded.</div>
        </div>
      `;
    } else if (order.status === 'Return Requested') {
      timelineHtml = `
        <div class="v-timeline-step completed">
          <div class="v-step-title">Order Placed</div>
          <div class="v-step-date">${datePlaced}</div>
        </div>
        <div class="v-timeline-step completed">
          <div class="v-step-title">Loom Weaving</div>
          <div class="v-step-date">${dateWeaving}</div>
        </div>
        <div class="v-timeline-step completed">
          <div class="v-step-title">Shipped</div>
          <div class="v-step-date">${dateShipped}</div>
        </div>
        <div class="v-timeline-step completed">
          <div class="v-step-title">Delivered</div>
          <div class="v-step-date">${dateDelivered}</div>
        </div>
        <div class="v-timeline-step active" style="color: var(--color-terracotta);">
          <div class="v-step-title">Return Requested</div>
          <div class="v-step-date">${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
          <div class="v-step-desc">Return requested for: "${order.returnReason || 'Fit issue'}". Pickup scheduled.</div>
        </div>
      `;
    } else if (order.status === 'Returned') {
      timelineHtml = `
        <div class="v-timeline-step completed">
          <div class="v-step-title">Order Placed</div>
          <div class="v-step-date">${datePlaced}</div>
        </div>
        <div class="v-timeline-step completed">
          <div class="v-step-title">Delivered</div>
          <div class="v-step-date">${dateDelivered}</div>
        </div>
        <div class="v-timeline-step completed" style="color: var(--color-terracotta);">
          <div class="v-step-title">Returned</div>
          <div class="v-step-date">${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
          <div class="v-step-desc">Item picked up and inspected. Refund processed.</div>
        </div>
      `;
    } else {
      let s1 = 'completed', s2 = 'active', s3 = '', s4 = '';
      if (order.status === 'Processing') {
        s1 = 'completed'; s2 = 'active'; s3 = ''; s4 = '';
      } else if (order.status === 'Shipped') {
        s1 = 'completed'; s2 = 'completed'; s3 = 'active'; s4 = '';
      } else if (order.status === 'Delivered') {
        s1 = 'completed'; s2 = 'completed'; s3 = 'completed'; s4 = 'completed';
      }

      timelineHtml = `
        <div class="v-timeline-step ${s1}">
          <div class="v-step-title">Order Placed</div>
          <div class="v-step-date">${datePlaced}</div>
          <div class="v-step-desc">Katha has confirmed your order.</div>
        </div>
        <div class="v-timeline-step ${s2}">
          <div class="v-step-title">Loom Weaving</div>
          <div class="v-step-date">${dateWeaving}</div>
          <div class="v-step-desc">Artisans are crafting your apparel fabrics.</div>
        </div>
        <div class="v-timeline-step ${s3}">
          <div class="v-step-title">Shipped</div>
          <div class="v-step-date">${dateShipped}</div>
          <div class="v-step-desc">Handed to Delivery Premium (${order.carrierPhone || '+91 1800 208 9000'}).</div>
        </div>
        <div class="v-timeline-step ${s4}">
          <div class="v-step-title">Completed & Delivered</div>
          <div class="v-step-date">${dateDelivered}</div>
          <div class="v-step-desc">Delivered to destination. Thank you for shopping slow fashion.</div>
        </div>
      `;
    }

    if (verticalTimeline) verticalTimeline.innerHTML = timelineHtml;

    // Populate Ordered Items list
    const itemsListContainer = document.getElementById('detail-items-list');
    if (itemsListContainer) {
      let itemsHtml = '';
      order.items.forEach(item => {
        itemsHtml += `
          <div class="order-history-item-row" style="margin-bottom:10px; border-bottom:1px solid rgba(0,0,0,0.03); padding-bottom:10px;">
            <img src="${item.img}" alt="${item.name}" class="order-history-item-img" style="width:50px; height:60px; object-fit:cover;">
            <div class="order-history-item-info">
              <h5 class="order-history-item-name" style="font-size:0.85rem; margin-bottom:2px;">${item.name}</h5>
              <div class="order-history-item-meta" style="font-size:0.75rem;">
                <span>Color: <strong>${item.color}</strong></span> &bull; 
                <span>Size: <strong>${item.size}</strong></span> &bull; 
                <span>Qty: <strong>${item.quantity}</strong></span>
              </div>
            </div>
            <div style="font-weight:600; font-size:0.85rem; color: var(--text-primary);">${formatCurrency(item.price * item.quantity)}</div>
          </div>
        `;
      });
      itemsListContainer.innerHTML = itemsHtml;
    }

    // Populate Invoice details
    const invoiceSummary = document.getElementById('detail-invoice-summary');
    if (invoiceSummary) {
      const discountRow = order.discount > 0 ? `
        <div class="detail-invoice-row" style="color: var(--color-terracotta);">
          <span>Discount Applied (${order.couponApplied || 'Promo'}):</span>
          <span>-${formatCurrency(order.discount)}</span>
        </div>
      ` : '';
      
      const isCod = order.paymentMethod === 'Cash on Delivery (COD)';
      const totalLabel = isCod ? 'Total Payable (COD):' : 'Total Paid:';

      invoiceSummary.innerHTML = `
        <div class="detail-invoice-row">
          <span>Subtotal:</span>
          <span>${formatCurrency(order.subtotal || Math.round(order.total * 0.85))}</span>
        </div>
        <div class="detail-invoice-row">
          <span>GST (12%):</span>
          <span>${formatCurrency(order.gst || Math.round(order.total * 0.10))}</span>
        </div>
        <div class="detail-invoice-row">
          <span>Platform Fee:</span>
          <span>${formatCurrency(order.platformFee || 49)}</span>
        </div>
        <div class="detail-invoice-row">
          <span>Delivery Fee:</span>
          <span>${order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee || 99)}</span>
        </div>
        ${discountRow}
        <div class="detail-invoice-row" style="border-top: 1px dashed var(--border-color); padding-top: 8px; margin-top: 4px;">
          <span>Payment Method:</span>
          <strong>${order.paymentMethod || 'Credit/Debit Card'}</strong>
        </div>
        <div class="detail-invoice-row total">
          <span>${totalLabel}</span>
          <span>${formatCurrency(order.total)}</span>
        </div>
      `;
    }

    // Populate action buttons in modal
    const actionBtnsContainer = document.getElementById('detail-action-buttons');
    if (actionBtnsContainer) {
      let btnsHtml = '';
      if (order.status === 'Processing' || order.status === 'Loom Weaving') {
        btnsHtml = `
          <button class="btn btn-secondary" onclick="event.stopPropagation(); closeOrderDetailModal();">Close</button>
          <button class="btn btn-primary" style="background-color: var(--text-secondary); border-color: var(--text-secondary);" onclick="event.stopPropagation(); cancelOrder('${order.id}'); closeOrderDetailModal();">Cancel Order</button>
        `;
      } else if (order.status === 'Shipped') {
        btnsHtml = `
          <button class="btn btn-secondary" onclick="event.stopPropagation(); closeOrderDetailModal();">Close</button>
          <button class="btn btn-complete-order" onclick="event.stopPropagation(); completeOrder('${order.id}'); closeOrderDetailModal();">Complete Order</button>
        `;
      } else if (order.status === 'Delivered') {
        let reviewBtn = `<button class="btn btn-primary" onclick="event.stopPropagation(); openReviewModal('${order.id}'); closeOrderDetailModal();">Write a Review</button>`;
        if (order.reviewRating) {
          reviewBtn = `<button class="btn btn-primary" disabled style="background-color: var(--border-color); color: var(--text-secondary); border-color: var(--border-color);">Reviewed (${order.reviewRating} ★)</button>`;
        }
        btnsHtml = `
          <button class="btn btn-secondary" onclick="event.stopPropagation(); closeOrderDetailModal();">Close</button>
          <button class="btn btn-return-order" onclick="event.stopPropagation(); openReturnOrderModal('${order.id}'); closeOrderDetailModal();">Return Order</button>
          ${reviewBtn}
        `;
      } else {
        btnsHtml = `<button class="btn btn-secondary" onclick="event.stopPropagation(); closeOrderDetailModal();">Close</button>`;
      }
      actionBtnsContainer.innerHTML = btnsHtml;
    }

    orderDetailOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  // Close Order Detail Modal
  window.closeOrderDetailModal = function() {
    const orderDetailOverlay = document.getElementById('order-detail-overlay');
    if (orderDetailOverlay) {
      orderDetailOverlay.classList.remove('active');
      if (!ordersOverlay.classList.contains('active')) {
        document.body.style.overflow = 'auto';
      }
    }
  };

  const orderDetailCloseBtn = document.getElementById('order-detail-close');
  const orderDetailOverlay = document.getElementById('order-detail-overlay');
  if (orderDetailCloseBtn) orderDetailCloseBtn.addEventListener('click', closeOrderDetailModal);
  if (orderDetailOverlay) {
    orderDetailOverlay.addEventListener('click', (e) => {
      if (e.target === orderDetailOverlay) closeOrderDetailModal();
    });
  }

  // Expose Complete Order Action
  window.completeOrder = function(orderId) {
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex > -1) {
      orders[orderIndex].status = 'Delivered';
      localStorage.setItem('orders', JSON.stringify(orders));
      
      alert(`Order #${orderId} marked as completed/delivered!\nThank you for confirming delivery.`);
      renderOrders();
      
      // Auto open review popup modal
      setTimeout(() => {
        window.openReviewModal(orderId);
      }, 500);
    }
  };

  // Expose Review Modal Opener
  window.openReviewModal = function(orderId) {
    const reviewModalOverlay = document.getElementById('review-modal-overlay');
    const reviewTargetId = document.getElementById('review-order-target-id');
    const ratingValue = document.getElementById('review-rating-value');
    const commentsText = document.getElementById('review-comments');
    
    if (reviewModalOverlay && reviewTargetId) {
      reviewTargetId.value = orderId;
      if (ratingValue) ratingValue.value = '';
      if (commentsText) commentsText.value = '';
      
      // Clear star rating selections
      const starNodes = document.querySelectorAll('.star-node');
      starNodes.forEach(star => {
        star.classList.remove('active');
        star.style.color = '';
      });

      reviewModalOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  const reviewModalCloseBtn = document.getElementById('review-modal-close');
  const reviewModalOverlay = document.getElementById('review-modal-overlay');
  
  window.closeReviewModal = function() {
    if (reviewModalOverlay) {
      reviewModalOverlay.classList.remove('active');
      if (!ordersOverlay.classList.contains('active')) {
        document.body.style.overflow = 'auto';
      }
    }
  };

  if (reviewModalCloseBtn) reviewModalCloseBtn.addEventListener('click', closeReviewModal);
  if (reviewModalOverlay) {
    reviewModalOverlay.addEventListener('click', (e) => {
      if (e.target === reviewModalOverlay) closeReviewModal();
    });
  }

  // Star rating selector hover/clicks
  // DOM order is 5->1 because of row-reverse flex selector to color previous siblings
  const starNodesArr = document.querySelectorAll('.star-node');
  const ratingValueInput = document.getElementById('review-rating-value');
  
  starNodesArr.forEach(star => {
    star.addEventListener('click', (e) => {
      e.stopPropagation();
      const val = parseInt(star.getAttribute('data-value'), 10);
      if (ratingValueInput) ratingValueInput.value = val;
      
      // Highlight active stars
      starNodesArr.forEach(s => {
        const sVal = parseInt(s.getAttribute('data-value'), 10);
        if (sVal <= val) {
          s.classList.add('active');
          s.style.color = 'var(--color-marigold)';
        } else {
          s.classList.remove('active');
          s.style.color = '';
        }
      });
    });
  });

  // Review Form Submit Handler
  const reviewOrderForm = document.getElementById('review-order-form');
  if (reviewOrderForm) {
    reviewOrderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderId = document.getElementById('review-order-target-id').value;
      const rating = document.getElementById('review-rating-value').value;
      const comments = document.getElementById('review-comments').value;

      if (!rating) {
        alert('Please select a star rating first.');
        return;
      }

      // Update review details inside the target order
      const orderIndex = orders.findIndex(o => o.id === orderId);
      if (orderIndex > -1) {
        orders[orderIndex].reviewRating = rating;
        orders[orderIndex].reviewComments = comments;
        localStorage.setItem('orders', JSON.stringify(orders));
        
        closeReviewModal();
        alert(`Thank you for your feedback! Your review for Order #${orderId} has been successfully submitted.`);
        renderOrders();
      }
    });
  }

  // Expose Return Order Modal Opener
  window.openReturnOrderModal = function(orderId) {
    const returnOrderOverlay = document.getElementById('return-order-overlay');
    const returnOrderTargetId = document.getElementById('return-order-target-id');
    const returnReason = document.getElementById('return-reason');
    const returnComments = document.getElementById('return-comments');
    
    if (returnOrderOverlay && returnOrderTargetId) {
      returnOrderTargetId.value = orderId;
      if (returnReason) returnReason.value = '';
      if (returnComments) returnComments.value = '';
      returnOrderOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  // Expose Cancel Order Handler
  window.cancelOrder = function(orderId) {
    if (confirm(`Are you sure you want to cancel Order #${orderId}? This action cannot be undone.`)) {
      const orderIndex = orders.findIndex(o => o.id === orderId);
      if (orderIndex > -1) {
        orders[orderIndex].status = 'Cancelled';
        localStorage.setItem('orders', JSON.stringify(orders));
        alert(`Order #${orderId} has been successfully cancelled.`);
        renderOrders();
      }
    }
  };

  const returnOrderClose = document.getElementById('return-order-close');
  const returnOrderOverlay = document.getElementById('return-order-overlay');
  const returnOrderForm = document.getElementById('return-order-form');

  function closeReturnOrderModal() {
    if (returnOrderOverlay) {
      returnOrderOverlay.classList.remove('active');
      if (!ordersOverlay.classList.contains('active')) {
        document.body.style.overflow = 'auto';
      }
    }
  }

  if (returnOrderClose) returnOrderClose.addEventListener('click', closeReturnOrderModal);
  if (returnOrderOverlay) {
    returnOrderOverlay.addEventListener('click', (e) => {
      if (e.target === returnOrderOverlay) closeReturnOrderModal();
    });
  }

  if (returnOrderForm) {
    returnOrderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderId = document.getElementById('return-order-target-id').value;
      const reasonSelect = document.getElementById('return-reason');
      const reason = reasonSelect ? reasonSelect.value : '';
      const commentsText = document.getElementById('return-comments');
      const comments = commentsText ? commentsText.value : '';

      // Update order status in orders array
      const orderIndex = orders.findIndex(o => o.id === orderId);
      if (orderIndex > -1) {
        orders[orderIndex].status = 'Return Requested';
        orders[orderIndex].returnReason = reason;
        orders[orderIndex].returnComments = comments;
        localStorage.setItem('orders', JSON.stringify(orders));
        
        closeReturnOrderModal();
        alert(`Return request for Order #${orderId} has been successfully submitted.\nOur delivery partner will verify and collect the package in 2-3 business days.`);
        renderOrders();
      }
    });
  }

  if (ordersClose) ordersClose.addEventListener('click', closeOrdersModal);
  if (ordersOverlay) {
    ordersOverlay.addEventListener('click', (e) => {
      if (e.target === ordersOverlay) closeOrdersModal();
    });
  }


  // Profile settings handler
  function openProfileModal() {
    if (!currentUser) {
      alert('Please log in to manage your profile.');
      openAuthModal();
      return;
    }

    profileNameInput.value = currentUser.name;
    profileEmailInput.value = currentUser.email;

    if (profileAddress) {
      profilePhoneInput.value = profileAddress.phone || '';
      profileAddressInput.value = profileAddress.address || '';
      profilePincodeInput.value = profileAddress.pincode || '';
      profileCityInput.value = profileAddress.city || '';
    } else {
      profilePhoneInput.value = '';
      profileAddressInput.value = '';
      profilePincodeInput.value = '';
      profileCityInput.value = '';
    }

    profileOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeProfileModal() {
    profileOverlay.classList.remove('active');
    if (!cartDrawer.classList.contains('open') && 
        !wishlistDrawer.classList.contains('open') &&
        !authModalOverlay.classList.contains('active') &&
        !successModalOverlay.classList.contains('active') &&
        !ordersOverlay.classList.contains('active')) {
      document.body.style.overflow = 'auto';
    }
  }

  if (profileSettingsForm) {
    profileSettingsForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Update name in session
      currentUser.name = profileNameInput.value;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));

      // Update address details
      profileAddress = {
        phone: profilePhoneInput.value,
        address: profileAddressInput.value,
        pincode: profilePincodeInput.value,
        city: profileCityInput.value
      };
      localStorage.setItem('profileAddress', JSON.stringify(profileAddress));

      renderHeaderAuth();
      closeProfileModal();
      alert('Profile settings saved successfully.');
    });
  }

  if (profileClose) profileClose.addEventListener('click', closeProfileModal);
  if (profileOverlay) {
    profileOverlay.addEventListener('click', (e) => {
      if (e.target === profileOverlay) closeProfileModal();
    });
  }


  // Startup init and mobile menu toggles
  
  // Mobile Navbar Toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', () => {
      navLinks.classList.toggle('mobile-open');
    });

    // Close mobile menu when clicking any navigation link
    const links = navLinks.querySelectorAll('.nav-link');
    links.forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('mobile-open');
      });
    });
  }

  // Set initial badge counters & heart active states on page load
  updateWishlistCounters();
  syncHeartStates();
  renderHeaderAuth();
});
