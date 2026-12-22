const state = { mode: 'login', user: null };
const main = document.querySelector('#app-main');
const page = document.body.dataset.page;
const toast = document.querySelector('#toast');
const modal = document.querySelector('#auth-modal');
const authForm = document.querySelector('#auth-form');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
}

function restaurantCard(item, index = 0) {
  const image = item.hero_image || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80';
  return `
    <article class="restaurant-card" style="animation-delay:${index * 45}ms">
      <a href="/restaurants/${item.id}" aria-label="View ${escapeHtml(item.name)}">
        <div class="card-image" style="background-image:url('${escapeHtml(image)}')">
          <button type="button" class="favorite ${item.is_favorite ? 'saved' : ''}" data-favorite="${item.id}" aria-label="Save ${escapeHtml(item.name)}">${item.is_favorite ? '♥' : '♡'}</button>
        </div>
      </a>
      <div class="card-body">
        <div class="card-top"><a class="card-title" href="/restaurants/${item.id}">${escapeHtml(item.name)}</a><span class="rating">★ ${item.rating}</span></div>
        <div class="card-meta">${escapeHtml(item.cuisine)} · ${escapeHtml(item.neighborhood)} · ${escapeHtml(item.distance)} · ${escapeHtml(item.price)}</div>
        <div class="card-tags">${item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</div>
        ${item.promotion ? `<div class="promotion">Offer · ${escapeHtml(item.promotion)}</div>` : ''}
      </div>
    </article>`;
}

function homeTemplate() {
  main.innerHTML = `
    <section class="hero">
      <div class="hero-content">
        <p class="eyebrow">Hidden Gem · Kenyan dining guide</p>
        <h1>Welcome to <em>Hidden Gem.</em></h1>
        <p class="hero-lede">Good food. Great places. Discover something worth tasting.</p>
        <div class="hero-actions"><a class="button button-gold" href="/restaurants">Explore all restaurants</a><a class="button button-outline" href="/drinks">Discover drinks</a></div>
      </div>
    </section>
  `;
  setTimeout(openMoodModal, 420);
}

async function loadRestaurantPage() {
  const urlParams = new URLSearchParams(location.search);
  main.innerHTML = `
    <section class="discovery-section">
      <div class="section-heading"><div><p class="eyebrow">Curated Kenyan tables</p><h2>Find your next favourite.</h2></div></div>
      <div class="filters">
        <input id="search-input" type="search" placeholder="Search restaurants, cuisine or location" list="search-suggestions">
        <datalist id="search-suggestions"><option>Nyama choma</option><option>Italian</option><option>Swahili</option><option>Westlands</option><option>Ruiru</option></datalist>
        <select id="price-filter"><option>All prices</option><option>Budget-friendly</option><option>Mid-range</option><option>Premium</option></select>
        <select id="cuisine-filter"><option>All cuisines</option><option>Contemporary African</option><option>Swahili Fine Dining</option><option>Italian</option><option>Modern African</option><option>Kenyan Nyama Choma</option><option>Coastal Kenyan</option><option>Burger & Grill</option><option>Traditional Kenyan</option><option>Chapati & Stew</option><option>Street Food</option><option>Pilau & Biryani</option><option>Kenyan Local Joint</option></select>
        <select id="location-filter"><option>All locations</option><option>Westlands</option><option>Karen</option><option>Kilimani</option><option>CBD</option><option>Lavington</option><option>Ruiru</option><option>Thika</option><option>Kasarani</option><option>Ngara</option><option>Kiambu</option></select>
        <select id="delivery-filter"><option value="">Delivery: Any</option><option value="1">Delivery available</option></select>
        <select id="extras-filter"><option value="">More filters</option><option value="promotions">Offers available</option><option value="drinks">Serves drinks</option></select>
      </div>
      <div class="results-meta"><span id="result-count">Loading places...</span><span>Demo restaurants</span></div>
      <div class="restaurant-grid" id="restaurant-grid"></div>
      <div class="empty-state" id="empty-state" hidden>No restaurants match these filters.</div>
    </section>`;

  document.querySelector('#price-filter').value = urlParams.get('price') || 'All prices';
  document.querySelector('#search-input').value = urlParams.get('q') || '';
  const cuisine = urlParams.get('cuisine');
  if (cuisine) document.querySelector('#cuisine-filter').value = cuisine;

  const grid = document.querySelector('#restaurant-grid');
  async function load() {
    const params = new URLSearchParams({
      q: document.querySelector('#search-input').value,
      cuisine: document.querySelector('#cuisine-filter').value,
      price: document.querySelector('#price-filter').value,
      location: document.querySelector('#location-filter').value,
      delivery: document.querySelector('#delivery-filter').value,
      sort: 'recommended',
    });
    const extra = document.querySelector('#extras-filter').value;
    if (extra) params.set(extra, '1');
    const response = await fetch(`/api/restaurants?${params}`);
    const data = await response.json();
    document.querySelector('#result-count').textContent = `${data.count} ${data.count === 1 ? 'place' : 'places'} found`;
    grid.innerHTML = data.restaurants.map(restaurantCard).join('');
    document.querySelector('#empty-state').hidden = data.restaurants.length > 0;
  }
  document.querySelectorAll('.filters input,.filters select').forEach(control => {
    control.addEventListener(control.tagName === 'INPUT' ? 'input' : 'change', load);
  });
  grid.addEventListener('click', handleFavoriteClick);
  await load();
}

async function loadDrinksPage() {
  main.innerHTML = `
    <section class="drinks-section">
      <div class="section-heading"><div><p class="eyebrow">Drinks at Kenyan tables</p><h2>Find something refreshing.</h2></div></div>
      <div class="filters" style="grid-template-columns:1fr 1fr">
        <select id="drink-category"><option>All categories</option><option>Fresh juices</option><option>Smoothies</option><option>Milkshakes</option><option>Coffee</option><option>Tea</option><option>Mocktails</option><option>Cocktails</option><option>Soft drinks</option><option>Traditional Kenyan drinks</option></select>
        <select id="drink-price"><option value="">All prices</option><option value="300">Up to KSh 300</option><option value="500">Up to KSh 500</option><option value="1000">Up to KSh 1,000</option></select>
      </div>
      <div class="results-meta"><span id="drink-count">Loading drinks...</span><span>From participating restaurants</span></div>
      <div class="drinks-grid" id="drinks-grid"></div>
    </section>`;
  async function load() {
    const params = new URLSearchParams({ category: document.querySelector('#drink-category').value, max_price: document.querySelector('#drink-price').value });
    const response = await fetch(`/api/drinks?${params}`);
    const data = await response.json();
    document.querySelector('#drink-count').textContent = `${data.count} drinks found`;
    document.querySelector('#drinks-grid').innerHTML = data.drinks.map((drink, index) => `
      <article class="drink-card" style="animation-delay:${index * 40}ms" onclick="window.location='/restaurants/${drink.restaurant_id}'">
        <div class="card-image" style="background-image:url('${escapeHtml(drink.restaurant_image)}')"></div>
        <div class="card-body">
          <h3>${escapeHtml(drink.name)}</h3>
          <p>${escapeHtml(drink.description)}</p>
          <div class="drink-bottom"><span class="pill">${escapeHtml(drink.category)}</span><span class="price">KSh ${Number(drink.price).toLocaleString()}</span></div>
          <p style="margin-top:12px">At ${escapeHtml(drink.restaurant_name)} · ${escapeHtml(drink.neighborhood)}</p>
          ${drink.alcoholic ? '<div class="drink-age">Alcoholic beverage · 18+ only</div>' : ''}
        </div>
      </article>`).join('');
  }
  document.querySelectorAll('#drink-category,#drink-price').forEach(control => control.addEventListener('change', load));
  await load();
}

async function loadDetailPage() {
  const id = document.body.dataset.restaurantId;
  const response = await fetch(`/api/restaurants/${id}`);
  if (!response.ok) { main.innerHTML = '<section class="discovery-section"><h2>Restaurant not found.</h2></section>'; return; }
  const data = await response.json();
  const restaurant = data.restaurant;
  const gallery = restaurant.gallery.length ? restaurant.gallery : [restaurant.hero_image];
  main.innerHTML = `
    <section class="detail-hero">
      <div class="detail-hero-content"><p class="eyebrow">${escapeHtml(restaurant.price)} · Demo restaurant</p><h1>${escapeHtml(restaurant.name)}</h1><div class="detail-meta"><span>★ ${restaurant.rating}</span><span>${escapeHtml(restaurant.cuisine)}</span><span>${escapeHtml(restaurant.neighborhood)}</span><span>${restaurant.delivery ? 'Delivery available' : 'Visit & pickup'}</span></div></div>
    </section>
    <nav class="detail-tabs" aria-label="Restaurant sections"><button class="active" data-detail-tab="overview">Overview</button><button data-detail-tab="menu">Menu</button><button data-detail-tab="drinks">Drinks</button><button data-detail-tab="gallery">Gallery</button><button data-detail-tab="offers">Offers</button><button data-detail-tab="location">Location</button></nav>
    <section id="detail-overview" class="detail-section"><div class="detail-layout"><div class="detail-copy"><p class="eyebrow">Our story</p><h2>${escapeHtml(restaurant.description)}</h2><p>${escapeHtml(restaurant.story)}</p></div><div class="detail-facts"><div><strong>Location</strong><span>${escapeHtml(restaurant.neighborhood)}, Nairobi</span></div><div><strong>Opening hours</strong><span>${escapeHtml(restaurant.opening_hours)}</span></div><div><strong>Delivery</strong><span>${restaurant.delivery ? 'Available' : 'Not available'}</span></div><div><strong>Demo contact</strong><span>${escapeHtml(restaurant.contact_phone)}<br>${escapeHtml(restaurant.contact_email)}</span></div></div></div></section>
    <section id="detail-menu" class="detail-section dark"><p class="eyebrow">À la carte</p><h2>Featured menu</h2><div class="menu-list">${data.menu.map(item => `<div class="menu-row"><div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description || item.category)}</p></div><span class="price">KSh ${Number(item.price).toLocaleString()}</span></div>`).join('')}</div></section>
    <section id="detail-drinks" class="detail-section"><p class="eyebrow">From the bar</p><h2>Drinks menu</h2><div class="menu-list">${data.drinks.map(drink => `<div class="menu-row"><div><h3>${escapeHtml(drink.name)}</h3><p>${escapeHtml(drink.description)} · ${escapeHtml(drink.category)}${drink.alcoholic ? ' · 18+ only' : ''}</p></div><span class="price">KSh ${Number(drink.price).toLocaleString()}</span></div>`).join('')}</div></section>
    <section id="detail-gallery" class="detail-section dark"><p class="eyebrow">The experience</p><h2>Gallery</h2><div class="gallery-grid">${gallery.map(image => `<button aria-label="View restaurant image" style="background-image:url('${escapeHtml(image)}')"></button>`).join('')}</div></section>
    <section id="detail-offers" class="detail-section"><p class="eyebrow">Available now</p><h2>Current offer</h2><div class="offer-card"><span>Promotion</span><h3>${escapeHtml(restaurant.promotion || 'No promotion currently')}</h3><p>Terms apply. This is demonstration content.</p></div></section>
    <section id="detail-location" class="detail-section dark"><p class="eyebrow">Visit</p><h2>${escapeHtml(restaurant.neighborhood)}, Nairobi</h2><div class="detail-facts"><div><strong>Hours</strong><span>${escapeHtml(restaurant.opening_hours)}</span></div><div><strong>Phone</strong><span>${escapeHtml(restaurant.contact_phone)}</span></div><div><strong>Email</strong><span>${escapeHtml(restaurant.contact_email)}</span></div></div></section>`;

  document.querySelectorAll('[data-detail-tab]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-detail-tab]').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    document.querySelector(`#detail-${button.dataset.detailTab}`).scrollIntoView({ behavior: 'smooth' });
  }));
}

async function loadOffersPage() {
  const response = await fetch('/api/restaurants');
  const data = await response.json();
  main.innerHTML = `<section class="offers-section"><p class="eyebrow">Current invitations</p><h2>Offers at Hidden Gem</h2><div class="offer-grid">${data.restaurants.filter(item => item.promotion).map(item => `<a class="offer-card" href="/restaurants/${item.id}"><span>${escapeHtml(item.name)} · ${escapeHtml(item.neighborhood)}</span><h3>${escapeHtml(item.promotion)}</h3><p>Explore the restaurant →</p></a>`).join('')}</div></section>`;
}

function loadAboutPage() {
  main.innerHTML = `<section class="about-section"><div class="detail-layout"><div class="detail-copy"><p class="eyebrow">Our purpose</p><h2>Discover Kenya, one table at a time.</h2><p>Hidden Gem is a premium restaurant discovery experience celebrating Kenyan locations, food culture and hospitality. The restaurants and contact details shown here are demonstration data and are not presented as real business listings.</p><a class="button button-gold" href="/restaurants">Explore demo restaurants</a></div><div class="about-image"></div></div></section>`;
}

async function handleFavoriteClick(event) {
  const button = event.target.closest('[data-favorite]');
  if (!button) return;
  event.preventDefault();
  const response = await fetch(`/api/favorites/${button.dataset.favorite}`, { method: 'POST' });
  const data = await response.json();
  if (response.status === 401) { openAuth(); return; }
  if (!response.ok) { showToast(data.error); return; }
  showToast(data.saved ? 'Saved to your table list.' : 'Removed from your table list.');
  if (page === 'restaurants') await loadRestaurantPage();
}

function openMoodModal() {
  const moodModal = document.querySelector('#mood-modal');
  if (!moodModal) return;
  moodModal.hidden = false;
  document.body.style.overflow = 'hidden';
  document.querySelector('#close-mood')?.focus();
}

function closeMoodModal() {
  const moodModal = document.querySelector('#mood-modal');
  if (!moodModal) return;
  moodModal.hidden = true;
  document.body.style.overflow = '';
}

document.querySelector('#close-mood')?.addEventListener('click', closeMoodModal);
document.querySelector('#mood-modal')?.addEventListener('click', event => {
  if (event.target.id === 'mood-modal') closeMoodModal();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('#mood-modal')?.hidden) closeMoodModal();
});

function openAuth() {
  modal.hidden = false;
  document.querySelector('#form-message').textContent = '';
  updateAuthView();
}

function updateAuthView() {
  const register = state.mode === 'register';
  const verify = state.mode === 'verify';
  document.querySelector('[name="email"]').required = !verify;
  document.querySelector('[name="password"]').required = !verify;
  document.querySelector('[name="password"]').minLength = register ? 8 : 0;
  document.querySelector('[name="code"]').required = verify;
  document.querySelector('#auth-title').textContent = verify ? 'Check your inbox.' : register ? 'Make room for more.' : 'Welcome back.';
  document.querySelector('#auth-copy').textContent = verify ? 'Enter the six-digit code sent to your email.' : register ? 'Create a private list of places worth remembering.' : 'Save the spots you want to come back to.';
  document.querySelector('#name-field').hidden = !register;
  document.querySelector('#code-field').hidden = !verify;
  document.querySelector('[name="email"]').hidden = verify;
  document.querySelector('[name="password"]').hidden = verify;
  document.querySelector('#auth-submit').textContent = verify ? 'Verify email' : register ? 'Create account' : 'Sign in';
  document.querySelector('#auth-switch').hidden = verify;
  document.querySelector('#auth-switch').textContent = register ? 'Already have an account? Sign in' : 'New here? Create an account';
}

async function refreshSession() {
  const response = await fetch('/api/session');
  const data = await response.json();
  state.user = data.user;
  document.querySelector('#account-button').textContent = state.user ? 'Sign out' : 'Sign in';
}

async function loadSuperadminDashboard() {
  main.innerHTML = `
    <div class="admin-shell">
      <aside class="admin-sidebar">
        <p class="admin-side-label">OVERVIEW</p>
        <nav class="admin-side-nav" aria-label="Admin sections">
          <button class="active" data-admin-view="overview"><span>▦</span>Dashboard</button>
          <button data-admin-view="analytics"><span>▥</span>Reports &amp; Analytics</button>
          <button data-admin-view="reports"><span>▧</span>Reports</button>
          <p class="admin-side-label">SITE DATA</p>
          <button data-admin-view="users"><span>♙</span>Customer List<b data-admin-badge="customers">0</b></button>
          <button data-admin-view="restaurants"><span>⌂</span>Restaurants</button>
          <button data-admin-view="restaurant-verification"><span>✓</span>Restaurant approvals<b data-admin-badge="pending-restaurants">0</b></button>
          <button data-admin-view="menu"><span>▤</span>Food menu</button>
          <button data-admin-view="drinks"><span>◉</span>Drinks</button>
          <button data-admin-view="offers"><span>◇</span>Offers<b data-admin-badge="offers">0</b></button>
          <p class="admin-side-label">MEMBER ACTIVITY</p>
          <button data-admin-view="verification"><span>✉</span>Verification queue<b data-admin-badge="verification">0</b></button>
          <button data-admin-view="activity"><span>↗</span>Activity log</button>
          <p class="admin-side-label">ACTIVITY</p>
          <button data-admin-view="engagement"><span>♡</span>Favorites<b data-admin-badge="favorites">0</b></button>
          <p class="admin-side-label">SYSTEM</p>
          <button data-admin-view="system"><span>⚙</span>Site status</button>
          <div class="admin-demo-nav" id="admin-demo-nav" hidden>
            <p class="admin-side-label">DEMO MODULES</p>
            <button data-admin-view="products"><span>▤</span>Products</button>
            <button data-admin-view="transactions"><span>↔</span>Transactions</button>
            <button data-admin-view="messages"><span>✉</span>Messages</button>
            <button data-admin-view="team"><span>♙</span>Team Performance</button>
            <button data-admin-view="campaigns"><span>◇</span>Campaigns</button>
            <button data-admin-view="channels"><span>◉</span>Channels</button>
            <button data-admin-view="orders"><span>▣</span>Order Management</button>
            <button data-admin-view="roles"><span>⚿</span>Roles &amp; Permissions</button>
            <button data-admin-view="billing"><span>▧</span>Billing &amp; Subscription</button>
            <button data-admin-view="integrations"><span>⌘</span>Integrations</button>
            <button data-admin-view="support"><span>?</span>Customer Support</button>
          </div>
        </nav>
        <a class="admin-site-link" href="/">↗ <span>View public website</span></a>
        <div class="admin-profile">
          <span class="admin-avatar">HG</span>
          <span><strong>${escapeHtml(state.user?.name || 'Superadmin')}</strong><small>Superadmin</small></span>
        </div>
      </aside>
      <section class="admin-workspace">
        <div class="admin-heading">
          <div><p class="eyebrow">SITE MONITOR</p><h1 id="admin-view-title">Dashboard</h1><p id="admin-view-description">A data-backed overview of your Hidden Gem platform.</p></div>
          <div class="admin-actions"><span class="admin-updated" id="admin-updated"></span><button class="admin-action-button" id="admin-demo-toggle" aria-pressed="false">Preview demo data</button><button class="admin-action-button" id="admin-refresh">Refresh</button><button class="admin-action-button primary" id="admin-export">Export data</button></div>
        </div>
        <div class="admin-demo-notice" id="admin-demo-notice" hidden>SIMULATED DATA · Sample members, orders, transactions, staff, billing, and activity are temporary previews. Nothing is written to the database or sent to external services.</div>
        <div id="admin-view-content" aria-live="polite"><p class="admin-loading">Loading site activity…</p></div>
      </section>
    </div>`;

  const response = await fetch('/api/admin/stats');
  if (!response.ok) {
    main.innerHTML = '<section class="admin-error"><h1>Dashboard unavailable</h1><p>Your session may have expired or you may not have superadmin access.</p><a href="/">Return to the website</a></section>';
    return;
  }
  let data = await response.json();
  const content = document.querySelector('#admin-view-content');
  const title = document.querySelector('#admin-view-title');
  const description = document.querySelector('#admin-view-description');
  const updated = document.querySelector('#admin-updated');
  const demoNotice = document.querySelector('#admin-demo-notice');
  const demoToggle = document.querySelector('#admin-demo-toggle');
  const demoNav = document.querySelector('#admin-demo-nav');
  const globalSearch = document.querySelector('#admin-global-search');
  let activeView = 'overview';
  let simulationMode = Boolean(data.simulation);
  let databaseDemoDataPresent = Boolean(data.demo_data_present);
  const demoDataAvailable = () => simulationMode || databaseDemoDataPresent;
  const updateDemoPresentation = () => {
    demoNotice.hidden = !demoDataAvailable();
    demoNotice.textContent = databaseDemoDataPresent
      ? 'DEMO DATA IN DATABASE · Temporary sample records are visible across this dashboard. Approve pending sample listings in Restaurant approvals; remove sample data with python seed_admin_demo.py --cleanup.'
      : 'SIMULATED DATA · Sample members, orders, transactions, staff, billing, and activity are temporary previews. Nothing is written to the database or sent to external services.';
    demoNav.hidden = !demoDataAvailable();
    demoToggle.hidden = databaseDemoDataPresent;
    demoToggle.textContent = simulationMode ? 'Show live data' : 'Preview demo data';
    demoToggle.setAttribute('aria-pressed', String(simulationMode));
  };
  updated.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  updateDemoPresentation();
  document.querySelector('[data-admin-badge="customers"]').textContent = data.summary.users.toLocaleString();
  document.querySelector('[data-admin-badge="offers"]').textContent = data.summary.offers.toLocaleString();
  document.querySelector('[data-admin-badge="verification"]').textContent = data.summary.unverified_users.toLocaleString();
  document.querySelector('[data-admin-badge="pending-restaurants"]').textContent = data.summary.pending_restaurants.toLocaleString();
  document.querySelector('[data-admin-badge="favorites"]').textContent = data.summary.favorites.toLocaleString();
  let exportTitle = 'members';
  let exportRows = data.users;
  let exportColumns = [
    { label: 'Name', value: row => row.name },
    { label: 'Email', value: row => row.email },
    { label: 'Joined', value: row => row.created_at },
    { label: 'Verification', value: row => row.is_verified ? 'Verified' : 'Unverified' },
  ];

  const formatDate = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const tableMarkup = (rows, columns, emptyMessage, sortIndex = -1, sortDirection = 1) => rows.length ? `
    <table class="admin-table">
      <thead><tr>${columns.map((column, index) => `<th><button class="admin-sort" type="button" data-sort-index="${index}">${escapeHtml(column.label)} <span>${sortIndex === index ? (sortDirection > 0 ? '↑' : '↓') : '↕'}</span></button></th>`).join('')}</tr></thead>
      <tbody>${rows.map(row => `<tr>${columns.map(column => {
        const result = column.value(row);
        const text = result && typeof result === 'object' ? result.text : result;
        const value = escapeHtml(text ?? '—');
        const cell = result && typeof result === 'object' && result.action
          ? `<button class="admin-row-action" type="button" data-admin-action="${escapeHtml(result.action)}" data-record-id="${escapeHtml(result.id)}">${value}</button>`
          : result && typeof result === 'object'
            ? `<span class="admin-status ${escapeHtml(result.tone)}">${value}</span>`
            : value;
        return `<td>${cell}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
    </table>` : `<p class="admin-empty">${escapeHtml(emptyMessage)}</p>`;
  const table = (rows, columns, emptyMessage) => `<div class="admin-table-wrap">${tableMarkup(rows, columns, emptyMessage)}</div>`;
  const enableSorting = (wrapper, rows, columns, emptyMessage) => {
    let displayedRows = [...rows];
    let sortIndex = -1;
    let sortDirection = 1;
    wrapper.addEventListener('click', event => {
      const button = event.target.closest('[data-sort-index]');
      if (!button) return;
      const nextIndex = Number(button.dataset.sortIndex);
      sortDirection = sortIndex === nextIndex ? sortDirection * -1 : 1;
      sortIndex = nextIndex;
      const valueFor = row => {
        const value = columns[sortIndex].value(row);
        return value && typeof value === 'object' ? value.text : value;
      };
      displayedRows.sort((left, right) => {
        const a = valueFor(left);
        const b = valueFor(right);
        const comparison = typeof a === 'number' && typeof b === 'number'
          ? a - b
          : String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true, sensitivity: 'base' });
        return comparison * sortDirection;
      });
      wrapper.innerHTML = tableMarkup(displayedRows, columns, emptyMessage, sortIndex, sortDirection);
    });
  };
  const metricCard = (label, value, note, icon) => `
    <article class="admin-metric"><span class="admin-metric-icon">${escapeHtml(icon)}</span><p>${escapeHtml(label)}</p><strong>${typeof value === 'number' ? value.toLocaleString() : escapeHtml(value)}</strong><small>${escapeHtml(note)}</small></article>`;
  let topPlaces = [...data.restaurants].sort((a, b) => b.favorites - a.favorites || a.name.localeCompare(b.name));
  let recentUsers = data.users.slice(0, 8);
  const userColumns = [
    { label: 'Customer', value: row => row.name },
    { label: 'Email', value: row => row.email },
    { label: 'Status', value: row => ({ text: row.is_verified ? 'Verified' : 'Unverified', tone: row.is_verified ? 'verified' : 'unverified' }) },
    { label: 'Joined on', value: row => formatDate(row.created_at) },
    { label: 'Action', value: row => row.is_verified
      ? { text: 'Complete', tone: 'verified' }
      : Number.isInteger(row.id)
        ? { text: 'Verify member', action: 'verify-member', id: row.id }
        : { text: 'Preview only', tone: 'neutral' } },
  ];
  const activityColumns = [
    { label: 'Customer', value: row => row.customer },
    { label: 'Activity', value: row => row.activity },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Verified' ? 'verified' : row.status === 'Awaiting verification' ? 'unverified' : 'neutral' }) },
    { label: 'Reference ID', value: row => row.reference },
    { label: 'Created on', value: row => formatDate(row.created_at) },
  ];
  const restaurantColumns = [
    { label: 'Restaurant', value: row => row.name },
    { label: 'Location', value: row => row.neighborhood },
    { label: 'Cuisine', value: row => row.cuisine },
    { label: 'Price range', value: row => row.price },
    { label: 'Rating', value: row => `★ ${Number(row.rating).toFixed(1)}` },
    { label: 'Favorites', value: row => row.favorites },
  ];
  const restaurantReviewColumns = [
    ...restaurantColumns,
    { label: 'Verification', value: row => ({ text: row.is_verified ? 'Approved' : 'Pending', tone: row.is_verified ? 'verified' : 'unverified' }) },
    { label: 'Action', value: row => row.is_verified
      ? { text: 'Approved', tone: 'verified' }
      : { text: 'Approve listing', action: 'verify-restaurant', id: row.id } },
  ];
  const menuColumns = [
    { label: 'Menu item', value: row => row.name },
    { label: 'Restaurant', value: row => row.restaurant },
    { label: 'Category', value: row => row.category },
    { label: 'Price (KSh)', value: row => Number(row.price).toLocaleString() },
    { label: 'Listing', value: row => ({ text: row.featured ? 'Featured' : 'Standard', tone: row.featured ? 'verified' : 'unverified' }) },
  ];
  const drinkColumns = [
    { label: 'Drink', value: row => row.name },
    { label: 'Restaurant', value: row => row.restaurant },
    { label: 'Category', value: row => row.category },
    { label: 'Price (KSh)', value: row => Number(row.price).toLocaleString() },
    { label: 'Type', value: row => row.alcoholic ? 'Alcoholic · 18+' : 'Non-alcoholic' },
  ];
  const offerColumns = [
    { label: 'Restaurant', value: row => row.name },
    { label: 'Location', value: row => row.neighborhood },
    { label: 'Offer', value: row => row.promotion },
    { label: 'Price range', value: row => row.price },
  ];
  let demoMembers = data.users.filter(user => user.is_demo || String(user.id).startsWith('DEMO-'));
  const demoMemberFallback = [
    { name: 'Amina Wanjiru', email: 'demo.member01@example.test' },
    { name: 'Brian Otieno', email: 'demo.member02@example.test' },
    { name: 'Chebet Kiptoo', email: 'demo.member03@example.test' },
    { name: 'David Mwangi', email: 'demo.member04@example.test' },
  ];
  let simulatedMembers = demoMembers.length ? demoMembers : demoMemberFallback;
  const demoDate = daysAgo => new Date(Date.now() - daysAgo * 86400000).toISOString();
  const demoRestaurants = data.restaurants.length ? data.restaurants : [{ name: 'Demo Restaurant' }];
  const fallbackDemoTransactions = Array.from({ length: 18 }, (_, index) => {
    const member = simulatedMembers[index % simulatedMembers.length];
    const restaurant = demoRestaurants[(index * 3) % demoRestaurants.length];
    return {
      reference: `TXN-DEMO-${String(index + 1).padStart(4, '0')}`,
      customer: member.name,
      restaurant: restaurant.name,
      amount: [1850, 3200, 2450, 4600, 1250, 5800][index % 6],
      method: ['M-Pesa · demo', 'Card · demo', 'Cash · demo'][index % 3],
      status: ['Completed', 'Completed', 'Pending', 'Refunded'][index % 4],
      created_at: demoDate(index * 2),
    };
  });
  const fallbackDemoOrders = fallbackDemoTransactions.slice(0, 12).map((transaction, index) => ({
    order_id: `ORD-DEMO-${String(index + 1).padStart(4, '0')}`,
    customer: transaction.customer,
    restaurant: transaction.restaurant,
    items: 1 + (index % 4),
    total: transaction.amount,
    status: ['Delivered', 'Preparing', 'Pending', 'Cancelled'][index % 4],
    created_at: transaction.created_at,
  }));
  const fallbackDemoMessages = Array.from({ length: 8 }, (_, index) => ({
    reference: `MSG-DEMO-${String(index + 1).padStart(3, '0')}`,
    customer: simulatedMembers[index % simulatedMembers.length].name,
    subject: ['Restaurant listing question', 'Account verification help', 'Favorite list feedback', 'Opening hours update'][index % 4],
    channel: ['Website', 'Email', 'Website', 'In-app · demo'][index % 4],
    status: ['Open', 'Replied', 'Resolved', 'Open'][index % 4],
    created_at: demoDate(index * 3),
  }));
  const fallbackDemoTeam = [
    { name: 'Nia Kamau', role: 'Platform manager', tasks: 42, response_minutes: 8, status: 'Active' },
    { name: 'Tariq Odhiambo', role: 'Customer support', tasks: 36, response_minutes: 12, status: 'Active' },
    { name: 'Wairimu Maina', role: 'Content reviewer', tasks: 29, response_minutes: 16, status: 'Active' },
    { name: 'Musa Barasa', role: 'Listing reviewer', tasks: 24, response_minutes: 19, status: 'Away' },
  ];
  const fallbackDemoCampaigns = [
    { campaign: 'Welcome to Hidden Gem', audience: 'New members', reach: 1240, clicks: 186, status: 'Active' },
    { campaign: 'Nairobi weekend picks', audience: 'All members', reach: 2960, clicks: 423, status: 'Active' },
    { campaign: 'Coastal cuisine spotlight', audience: 'Food explorers', reach: 1780, clicks: 214, status: 'Scheduled' },
    { campaign: 'Hidden Gem favourites', audience: 'Returning members', reach: 940, clicks: 153, status: 'Ended' },
  ];
  const fallbackDemoChannels = [
    { channel: 'Website', visits: 8420, signups: 186, share: '42%' },
    { channel: 'Instagram', visits: 5630, signups: 124, share: '28%' },
    { channel: 'Direct', visits: 3710, signups: 91, share: '19%' },
    { channel: 'Partner links', visits: 2120, signups: 43, share: '11%' },
  ];
  const fallbackDemoRoles = [
    { role: 'Superadmin', members: 1, permissions: 'All platform settings', access: 'Full access' },
    { role: 'Platform manager', members: 2, permissions: 'Listings, reports, members', access: 'Managed' },
    { role: 'Content reviewer', members: 3, permissions: 'Listings and offers', access: 'Limited' },
    { role: 'Customer support', members: 4, permissions: 'Members and support tickets', access: 'Limited' },
  ];
  const fallbackDemoBilling = [
    { reference: 'INV-DEMO-1042', plan: 'Pro · demo', amount: 4900, status: 'Paid', issued: formatDate(demoDate(2)) },
    { reference: 'INV-DEMO-1041', plan: 'Pro · demo', amount: 4900, status: 'Paid', issued: formatDate(demoDate(32)) },
    { reference: 'INV-DEMO-1040', plan: 'Starter · demo', amount: 1900, status: 'Pending', issued: formatDate(demoDate(62)) },
    { reference: 'INV-DEMO-1039', plan: 'Pro · demo', amount: 4900, status: 'Paid', issued: formatDate(demoDate(92)) },
  ];
  const fallbackDemoIntegrations = [
    { service: 'Maps directory', purpose: 'Restaurant discovery', status: 'Connected', last_sync: '8 minutes ago' },
    { service: 'Email notifications', purpose: 'Member verification', status: 'Connected', last_sync: '15 minutes ago' },
    { service: 'Analytics preview', purpose: 'Demo traffic reporting', status: 'Demo mode', last_sync: 'Just now' },
    { service: 'Payment gateway', purpose: 'Not configured in Hidden Gem', status: 'Not configured', last_sync: '—' },
  ];
  const fallbackDemoSupport = Array.from({ length: 7 }, (_, index) => ({
    reference: `CASE-DEMO-${String(index + 1).padStart(3, '0')}`,
    customer: simulatedMembers[(index + 2) % simulatedMembers.length].name,
    topic: ['Account access', 'Listing correction', 'Verification question', 'Favorite list issue'][index % 4],
    priority: ['Normal', 'High', 'Normal', 'Low'][index % 4],
    status: ['Open', 'In progress', 'Resolved', 'Open'][index % 4],
    created_at: demoDate(index * 4),
  }));
  let demoTransactions = data.demo_transactions?.length ? data.demo_transactions : fallbackDemoTransactions;
  let demoOrders = data.demo_orders?.length ? data.demo_orders : fallbackDemoOrders;
  let demoMessages = data.demo_messages?.length ? data.demo_messages : fallbackDemoMessages;
  let demoTeam = data.demo_team?.length ? data.demo_team : fallbackDemoTeam;
  let demoCampaigns = data.demo_campaigns?.length ? data.demo_campaigns : fallbackDemoCampaigns;
  let demoChannels = data.demo_channels?.length ? data.demo_channels : fallbackDemoChannels;
  let demoRoles = data.demo_roles?.length ? data.demo_roles : fallbackDemoRoles;
  let demoBilling = data.demo_billing?.length ? data.demo_billing : fallbackDemoBilling;
  let demoIntegrations = data.demo_integrations?.length ? data.demo_integrations : fallbackDemoIntegrations;
  let demoSupport = data.demo_support?.length ? data.demo_support : fallbackDemoSupport;
  const transactionColumns = [
    { label: 'Reference', value: row => row.reference },
    { label: 'Customer', value: row => row.customer },
    { label: 'Restaurant', value: row => row.restaurant },
    { label: 'Method', value: row => row.method },
    { label: 'Amount (KSh)', value: row => Number(row.amount).toLocaleString() },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Completed' ? 'verified' : row.status === 'Refunded' ? 'neutral' : 'unverified' }) },
    { label: 'Date', value: row => formatDate(row.created_at) },
  ];
  const orderColumns = [
    { label: 'Order ID', value: row => row.order_id },
    { label: 'Customer', value: row => row.customer },
    { label: 'Restaurant', value: row => row.restaurant },
    { label: 'Items', value: row => row.items },
    { label: 'Total (KSh)', value: row => Number(row.total).toLocaleString() },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Delivered' ? 'verified' : row.status === 'Cancelled' ? 'neutral' : 'unverified' }) },
    { label: 'Date', value: row => formatDate(row.created_at) },
  ];
  const messageColumns = [
    { label: 'Reference', value: row => row.reference },
    { label: 'Customer', value: row => row.customer },
    { label: 'Subject', value: row => row.subject },
    { label: 'Channel', value: row => row.channel },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Resolved' ? 'verified' : row.status === 'Open' ? 'unverified' : 'neutral' }) },
    { label: 'Received', value: row => formatDate(row.created_at) },
  ];
  const teamColumns = [
    { label: 'Team member', value: row => row.name },
    { label: 'Role', value: row => row.role },
    { label: 'Tasks completed', value: row => row.tasks },
    { label: 'Avg. response (min)', value: row => row.response_minutes },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Active' ? 'verified' : 'neutral' }) },
  ];
  const campaignColumns = [
    { label: 'Campaign', value: row => row.campaign },
    { label: 'Audience', value: row => row.audience },
    { label: 'Reach', value: row => Number(row.reach).toLocaleString() },
    { label: 'Clicks', value: row => Number(row.clicks).toLocaleString() },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Active' ? 'verified' : row.status === 'Scheduled' ? 'unverified' : 'neutral' }) },
  ];
  const channelColumns = [
    { label: 'Channel', value: row => row.channel },
    { label: 'Visits', value: row => Number(row.visits).toLocaleString() },
    { label: 'Member signups', value: row => row.signups },
    { label: 'Traffic share', value: row => row.share },
  ];
  const roleColumns = [
    { label: 'Role', value: row => row.role },
    { label: 'Team members', value: row => row.members },
    { label: 'Permissions', value: row => row.permissions },
    { label: 'Access level', value: row => ({ text: row.access, tone: row.access === 'Full access' ? 'unverified' : 'neutral' }) },
  ];
  const billingColumns = [
    { label: 'Invoice', value: row => row.reference },
    { label: 'Plan', value: row => row.plan },
    { label: 'Amount (KSh)', value: row => Number(row.amount).toLocaleString() },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Paid' ? 'verified' : 'unverified' }) },
    { label: 'Issued', value: row => formatDate(row.issued) },
  ];
  const integrationColumns = [
    { label: 'Service', value: row => row.service },
    { label: 'Purpose', value: row => row.purpose },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Connected' ? 'verified' : row.status === 'Demo mode' ? 'unverified' : 'neutral' }) },
    { label: 'Last checked', value: row => row.last_sync },
  ];
  const supportColumns = [
    { label: 'Case', value: row => row.reference },
    { label: 'Customer', value: row => row.customer },
    { label: 'Topic', value: row => row.topic },
    { label: 'Priority', value: row => ({ text: row.priority, tone: row.priority === 'High' ? 'unverified' : 'neutral' }) },
    { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Resolved' ? 'verified' : row.status === 'Open' ? 'unverified' : 'neutral' }) },
    { label: 'Created', value: row => formatDate(row.created_at) },
  ];
  const favoriteColumns = [
    { label: 'Rank', value: (_, index) => `#${index + 1}` },
    ...restaurantColumns,
  ];
  const setExport = (name, rows, columns) => {
    exportTitle = name;
    exportRows = rows;
    exportColumns = columns;
  };
  const renderFilterableTable = (rows, columns, name, emptyMessage, searchLabel, filter = () => true, filters = '') => {
    content.innerHTML = `
      <section class="admin-panel">
        <div class="admin-panel-heading"><div><h2>${escapeHtml(name)}</h2><p>${rows.length.toLocaleString()} records loaded</p></div><input class="admin-search" type="search" placeholder="Search ${escapeHtml(searchLabel)}" aria-label="Search ${escapeHtml(searchLabel)}"></div>
        ${filters}<div class="admin-table-result">${table(rows, columns, emptyMessage)}</div>
      </section>`;
    const search = content.querySelector('.admin-search');
    let activeFilter = 'all';
    const renderRows = () => {
      const query = search.value.trim().toLowerCase();
      const visible = rows.filter(row => filter(row, activeFilter) && Object.values(row).some(value => String(value ?? '').toLowerCase().includes(query)));
      const result = content.querySelector('.admin-table-result');
      result.innerHTML = table(visible, columns, emptyMessage);
      const wrapper = result.querySelector('.admin-table-wrap');
      if (wrapper) enableSorting(wrapper, visible, columns, emptyMessage);
      setExport(name.toLowerCase().replace(/\s+/g, '-'), visible, columns);
    };
    search.addEventListener('input', renderRows);
    content.querySelectorAll('[data-user-filter]').forEach(button => button.addEventListener('click', () => {
      activeFilter = button.dataset.userFilter;
      content.querySelectorAll('[data-user-filter]').forEach(item => item.classList.toggle('active', item === button));
      renderRows();
    }));
    renderRows();
  };
  const barList = (rows, valueKey, emptyMessage) => {
    if (!rows.length) return `<p class="admin-empty">${escapeHtml(emptyMessage)}</p>`;
    const maximum = Math.max(...rows.map(row => Number(row[valueKey]) || 0), 1);
    return `<div class="admin-bar-list">${rows.map(row => `
      <div class="admin-bar-row"><div><span>${escapeHtml(row.label)}</span><strong>${Number(row[valueKey]).toLocaleString()}</strong></div><i><b style="width:${Math.max(3, (Number(row[valueKey]) / maximum) * 100)}%"></b></i></div>`).join('')}</div>`;
  };
  const demoTableViews = {
    transactions: [() => demoTransactions, transactionColumns, 'Transactions', 'No demo transactions found.', 'transactions'],
    messages: [() => demoMessages, messageColumns, 'Messages', 'No demo messages found.', 'messages'],
    team: [() => demoTeam, teamColumns, 'Team performance', 'No demo team records found.', 'team members'],
    campaigns: [() => demoCampaigns, campaignColumns, 'Campaigns', 'No demo campaigns found.', 'campaigns'],
    channels: [() => demoChannels, channelColumns, 'Customer channels', 'No demo channel records found.', 'channels'],
    orders: [() => demoOrders, orderColumns, 'Order management', 'No demo orders found.', 'orders'],
    roles: [() => demoRoles, roleColumns, 'Roles & permissions', 'No demo roles found.', 'roles'],
    billing: [() => demoBilling, billingColumns, 'Billing & subscription', 'No demo invoices found.', 'invoices'],
    integrations: [() => demoIntegrations, integrationColumns, 'Integrations', 'No demo integrations found.', 'integrations'],
    support: [() => demoSupport, supportColumns, 'Customer support', 'No demo support cases found.', 'support cases'],
  };
  const demoOnlyViews = new Set(['transactions', 'messages', 'team', 'campaigns', 'channels', 'orders', 'roles', 'billing', 'integrations', 'support']);
  let demoRangeDays = 30;
  let demoChartPeriod = 'weekly';
  const getDemoTransactions = () => demoTransactions.filter(transaction => Date.now() - new Date(transaction.created_at).getTime() <= demoRangeDays * 86400000);
  const getDemoChartBuckets = transactions => {
    const groups = new Map();
    transactions.forEach(transaction => {
      const date = new Date(transaction.created_at);
      const bucketDate = new Date(date);
      let key;
      if (demoChartPeriod === 'daily') {
        key = date.toISOString().slice(0, 10);
      } else if (demoChartPeriod === 'weekly') {
        bucketDate.setUTCDate(bucketDate.getUTCDate() - ((bucketDate.getUTCDay() + 6) % 7));
        key = bucketDate.toISOString().slice(0, 10);
      } else if (demoChartPeriod === 'monthly') {
        key = date.toISOString().slice(0, 7);
      } else {
        key = String(date.getUTCFullYear());
      }
      const current = groups.get(key) || { key, revenue: 0, transactions: 0 };
      if (transaction.status === 'Completed') current.revenue += transaction.amount;
      current.transactions += 1;
      groups.set(key, current);
    });
    return [...groups.values()].sort((left, right) => left.key.localeCompare(right.key)).slice(-12).map(bucket => ({
      ...bucket,
      label: demoChartPeriod === 'yearly' ? bucket.key : new Date(`${bucket.key}${bucket.key.length === 7 ? '-01' : ''}T00:00:00`).toLocaleDateString(undefined, { month: 'short', ...(demoChartPeriod === 'daily' || demoChartPeriod === 'weekly' ? { day: 'numeric' } : {}) }),
    }));
  };
  const demoChart = (buckets, valueKey, formatter) => {
    if (!buckets.length) return '<p class="admin-empty">No demo activity in this date range.</p>';
    const maximum = Math.max(...buckets.map(bucket => bucket[valueKey]), 1);
    return `<div class="admin-chart">${buckets.map(bucket => `
      <div class="admin-chart-column" title="${escapeHtml(`${bucket.label}: ${formatter(bucket[valueKey])}`)}">
        <strong>${escapeHtml(formatter(bucket[valueKey]))}</strong>
        <i style="height:${Math.max(5, bucket[valueKey] / maximum * 100)}%"></i>
        <span>${escapeHtml(bucket.label)}</span>
      </div>`).join('')}</div>`;
  };
  const renderDemoAnalytics = () => {
    const transactions = getDemoTransactions();
    const buckets = getDemoChartBuckets(transactions);
    const completedRevenue = transactions.filter(transaction => transaction.status === 'Completed').reduce((total, transaction) => total + transaction.amount, 0);
    const newMembers = demoMembers.filter(member => Date.now() - new Date(member.created_at).getTime() <= demoRangeDays * 86400000);
    const revenueByRestaurant = new Map();
    transactions.filter(transaction => transaction.status === 'Completed').forEach(transaction => {
      revenueByRestaurant.set(transaction.restaurant, (revenueByRestaurant.get(transaction.restaurant) || 0) + transaction.amount);
    });
    const revenueRows = [...revenueByRestaurant].map(([label, revenue]) => ({ label, revenue })).sort((left, right) => right.revenue - left.revenue).slice(0, 6);
    content.innerHTML = `
      <div class="admin-demo-controls">
        <label>Date range <select id="admin-demo-range"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option></select></label>
        <div class="admin-period-tabs" role="group" aria-label="Chart grouping">
          ${['daily', 'weekly', 'monthly', 'yearly'].map(period => `<button type="button" data-demo-period="${period}" class="${demoChartPeriod === period ? 'active' : ''}">${period[0].toUpperCase()}${period.slice(1)}</button>`).join('')}
        </div>
      </div>
      <div class="admin-metrics admin-metrics-four">
        ${metricCard('Demo revenue (KSh)', completedRevenue, 'Completed sample transactions', '↗')}
        ${metricCard('Demo transactions', transactions.length, 'Within selected date range', '↔')}
        ${metricCard('New customers', newMembers.length, 'Sample accounts in selected range', '♙')}
        ${metricCard('Conversion rate', '3.9%', 'Illustrative sample metric', '◉')}
      </div>
      <div class="admin-panels admin-panels-two">
        <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Sales trend</h2><p>Simulated completed transaction revenue</p></div></div><div id="admin-demo-revenue-chart">${demoChart(buckets, 'revenue', value => `KSh ${Number(value).toLocaleString()}`)}</div></section>
        <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Revenue by restaurant</h2><p>Demo-only transaction totals (KSh)</p></div></div>${barList(revenueRows, 'revenue', 'No demo transactions in this date range.')}</section>
      </div>
      <section class="admin-panel admin-demo-transactions"><div class="admin-panel-heading"><div><h2>Recent transactions</h2><p>Sample records only · not payment activity</p></div></div>${table(transactions.slice(0, 8), transactionColumns, 'No demo transactions in this date range.')}</section>`;
    const range = content.querySelector('#admin-demo-range');
    range.value = String(demoRangeDays);
    range.addEventListener('change', () => {
      demoRangeDays = Number(range.value);
      renderDemoAnalytics();
    });
    content.querySelectorAll('[data-demo-period]').forEach(button => button.addEventListener('click', () => {
      demoChartPeriod = button.dataset.demoPeriod;
      renderDemoAnalytics();
    }));
    const wrapper = content.querySelector('.admin-demo-transactions .admin-table-wrap');
    if (wrapper) enableSorting(wrapper, transactions.slice(0, 8), transactionColumns, 'No demo transactions in this date range.');
    setExport('analytics-transactions', transactions, transactionColumns);
  };
  const renderDemoOverview = () => {
    const completedRevenue = demoTransactions.filter(transaction => transaction.status === 'Completed').reduce((total, transaction) => total + transaction.amount, 0);
    const buckets = getDemoChartBuckets(demoTransactions);
    const channels = demoChannels.map(channel => ({ label: channel.channel, visits: channel.visits }));
    content.innerHTML = `
      <div class="admin-metrics admin-metrics-four">
        ${metricCard('Demo revenue (KSh)', completedRevenue, 'Sample completed transactions', '↗')}
        ${metricCard('Demo orders', demoOrders.length, 'Illustrative order flow', '▣')}
        ${metricCard('New customers', data.summary.users, 'Includes sample member accounts', '♙')}
        ${metricCard('Conversion rate', '3.9%', 'Illustrative sample metric', '◉')}
      </div>
      <div class="admin-panels admin-panels-two admin-demo-overview-charts">
        <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Sales trend</h2><p>Sample transaction activity</p></div></div>${demoChart(buckets, 'revenue', value => `KSh ${Number(value).toLocaleString()}`)}</section>
        <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Visitors by channel</h2><p>Illustrative traffic sources</p></div></div>${barList(channels, 'visits', 'No demo channel data.')}</section>
      </div>
      <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Recent transactions</h2><p>Demo-only sample records · no live payments are processed</p></div><button data-admin-view="transactions">View all</button></div>${table(demoTransactions.slice(0, 6), transactionColumns, 'No demo transactions.')}</section>`;
    const wrapper = content.querySelector('.admin-table-wrap');
    if (wrapper) enableSorting(wrapper, demoTransactions.slice(0, 6), transactionColumns, 'No demo transactions.');
    setExport('transactions', demoTransactions, transactionColumns);
  };
  function showView(view) {
    activeView = view;
    document.querySelectorAll('[data-admin-view]').forEach(button => button.classList.toggle('active', button.dataset.adminView === view));
    const viewCopy = {
      overview: ['Dashboard', demoDataAvailable() ? 'Dashboard data includes clearly marked sample records for testing.' : 'A data-backed overview of your Hidden Gem platform.'],
      analytics: ['Reports & Analytics', demoDataAvailable() ? 'Explore sample revenue and activity with interactive date controls.' : 'Registration and restaurant-listing trends from stored site data.'],
      reports: ['Reports', 'Exportable summaries of member and website content data.'],
      users: ['Customer List', 'Review customer accounts and verification status.'],
      restaurants: ['Restaurants', 'Review all restaurant listings and their approval status.'],
      'restaurant-verification': ['Restaurant approvals', 'Review pending restaurant listings and approve them for the public website.'],
      menu: ['Food menu', 'Review menu items currently listed by restaurants.'],
      products: ['Products', 'Review food products listed across the website.'],
      drinks: ['Drinks', 'Review drinks currently listed by restaurants.'],
      offers: ['Offers', 'Review promotions currently visible on restaurant listings.'],
      verification: ['Verification queue', 'Review accounts waiting for email verification.'],
      activity: ['Activity log', demoDataAvailable() ? 'Review member registrations and sample saved-place events.' : 'Review member account registrations; saves are summarized separately.'],
      engagement: ['Favorites', 'See which restaurant listings members are saving.'],
      system: ['Site status', 'A read-only view of the data services this dashboard can access.'],
      transactions: ['Transactions', 'Sample transaction records for dashboard testing only.'],
      messages: ['Messages', 'Sample member messages for dashboard testing only.'],
      team: ['Team Performance', 'Illustrative team activity metrics; no staff accounts are managed.'],
      campaigns: ['Campaigns', 'Sample campaign performance for dashboard testing only.'],
      channels: ['Channels', 'Illustrative traffic and sign-up sources.'],
      orders: ['Order Management', 'Sample order records; Hidden Gem does not process orders.'],
      roles: ['Roles & Permissions', 'Illustrative role summaries; no permissions are changed here.'],
      billing: ['Billing & Subscription', 'Sample billing records; no subscriptions or payments are processed.'],
      integrations: ['Integrations', 'Illustrative service statuses; no external connections are made.'],
      support: ['Customer Support', 'Sample support cases for dashboard testing only.'],
    }[view];
    title.textContent = viewCopy[0];
    description.textContent = viewCopy[1];

    if (demoOnlyViews.has(view)) {
      if (!demoDataAvailable()) {
        content.innerHTML = `<section class="admin-panel admin-demo-only"><div class="admin-panel-heading"><div><h2>${escapeHtml(viewCopy[0])} preview</h2><p>This module uses sample data only and is available in demo mode.</p></div></div><button class="admin-action-button primary" data-enable-demo>Preview demo data</button></section>`;
        setExport('demo-preview', [], []);
        return;
      }
      const [getRows, columns, name, emptyMessage, searchLabel] = demoTableViews[view];
      const rows = getRows();
      renderFilterableTable(rows, columns, name, emptyMessage, searchLabel);
      return;
    }

    if (view === 'overview') {
      if (demoDataAvailable()) {
        renderDemoOverview();
        return;
      }
      const recentActivity = data.activities.slice(0, 12);
      content.innerHTML = `
        <div class="admin-metrics">
          ${metricCard('Members', data.summary.users, `${data.summary.verified_users} verified`, '♙')}
          ${metricCard('Restaurants', data.summary.restaurants, `${data.summary.verified_restaurants} approved listings`, '⌂')}
          ${metricCard('Food menu items', data.summary.menu_items, 'Across all restaurants', '▤')}
          ${metricCard('Favorites', data.summary.favorites, 'Saved by members', '♡')}
        </div>
      <section class="admin-panel admin-activity-panel">
        <div class="admin-panel-heading"><div><h2>Recent website activity</h2><p>${simulationMode ? 'Simulated member registrations and saved-place events' : 'Latest registered member accounts'}</p></div><button data-admin-view="activity">View activity log</button></div>
        ${table(recentActivity, activityColumns, 'No member activity has been recorded.')}
      </section>
        <div class="admin-panels admin-panels-two">
        <section class="admin-panel admin-recent-users"><div class="admin-panel-heading"><div><h2>Recent customers</h2><p>Latest registered member accounts</p></div><button data-admin-view="users">View all</button></div>${table(recentUsers, userColumns, 'No member accounts have been registered.')}</section>
        <section class="admin-panel admin-top-places"><div class="admin-panel-heading"><div><h2>Most saved restaurants</h2><p>Member favorites by listing</p></div><button data-admin-view="engagement">View report</button></div>${table(topPlaces.slice(0, 5), restaurantColumns, 'No restaurant listings available.')}</section>
        </div>`;
      [
      ['.admin-activity-panel', recentActivity, activityColumns, 'No member activity has been recorded.'],
      ['.admin-recent-users', recentUsers, userColumns, 'No member accounts have been registered.'],
      ['.admin-top-places', topPlaces.slice(0, 5), restaurantColumns, 'No restaurant listings available.'],
      ].forEach(([selector, rows, columns, emptyMessage]) => {
      const wrapper = content.querySelector(`${selector} .admin-table-wrap`);
      if (wrapper) enableSorting(wrapper, rows, columns, emptyMessage);
      });
      setExport('recent-activity', recentActivity, activityColumns);
    } else if (view === 'analytics' && demoDataAvailable()) {
      renderDemoAnalytics();
    } else if (view === 'analytics') {
      const registrations = data.registration_stats.map(row => ({
        label: new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
        members: row.members,
      }));
      content.innerHTML = `
        <div class="admin-metrics admin-metrics-four">
          ${metricCard('Customers', data.summary.users, `${data.summary.unverified_users} awaiting verification`, '♙')}
          ${metricCard('Restaurant listings', data.summary.restaurants, `${data.summary.verified_restaurants} approved on the website`, '⌂')}
          ${metricCard('Active offers', data.summary.offers, 'Promotions on listings', '◇')}
          ${metricCard('Favorites', data.summary.favorites, 'Member saves recorded', '♡')}
        </div>
        <div class="admin-panels admin-panels-two">
          <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Customer registrations</h2><p>Monthly registrations · last six months</p></div></div>${barList(registrations, 'members', 'No customer registrations recorded in this period.')}</section>
          <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Listings by cuisine</h2><p>Restaurant inventory and average rating</p></div></div>${barList(data.cuisine_stats.map(row => ({ label: `${row.label} · ★ ${Number(row.rating).toFixed(1)}`, listings: row.listings })), 'listings', 'No restaurant listings available.')}</section>
          <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Listings by neighborhood</h2><p>Restaurant locations represented</p></div></div>${barList(data.neighborhood_stats, 'listings', 'No restaurant locations available.')}</section>
          <section class="admin-panel"><div class="admin-panel-heading"><div><h2>Site inventory</h2><p>Published discovery content</p></div></div><div class="admin-inventory"><div><span>Food menu items</span><strong>${data.summary.menu_items}</strong></div><div><span>Drinks</span><strong>${data.summary.drinks}</strong></div><div><span>Offers</span><strong>${data.summary.offers}</strong></div><div><span>New customers · 7 days</span><strong>${data.summary.new_users_7d}</strong></div></div></section>
        </div>`;
      setExport('analytics-summary', [
        { metric: 'Customers', value: data.summary.users },
        { metric: 'Restaurants', value: data.summary.restaurants },
        { metric: 'Food menu items', value: data.summary.menu_items },
        { metric: 'Drinks', value: data.summary.drinks },
        { metric: 'Offers', value: data.summary.offers },
        { metric: 'Favorites', value: data.summary.favorites },
      ], [
        { label: 'Metric', value: row => row.metric },
        { label: 'Value', value: row => row.value },
      ]);
    } else if (view === 'reports') {
      const reportRows = [
        { report: 'Member accounts', records: data.summary.users, details: `${data.summary.verified_users} verified · ${data.summary.unverified_users} awaiting verification` },
        { report: 'Restaurant listings', records: data.summary.restaurants, details: `${data.summary.verified_restaurants} approved · ${data.summary.pending_restaurants} pending` },
        { report: 'Food menu items', records: data.summary.menu_items, details: 'Menu listings across the restaurant directory' },
        { report: 'Drinks', records: data.summary.drinks, details: 'Drink listings across the restaurant directory' },
        { report: 'Offers', records: data.summary.offers, details: 'Current restaurant promotions' },
        { report: 'Favorites', records: data.summary.favorites, details: 'Restaurant saves by members' },
        ...(demoDataAvailable() ? [
          { report: 'Demo transactions', records: demoTransactions.length, details: 'Illustrative only · not payment activity' },
          { report: 'Demo orders', records: demoOrders.length, details: 'Illustrative only · no orders are processed' },
          { report: 'Demo messages', records: demoMessages.length, details: 'Sample customer communication records' },
          { report: 'Demo support cases', records: demoSupport.length, details: 'Sample customer support records' },
        ] : []),
      ];
      const reportColumns = [
        { label: 'Report', value: row => row.report },
        { label: 'Records', value: row => row.records },
        { label: 'Details', value: row => row.details },
      ];
      content.innerHTML = `<section class="admin-panel"><div class="admin-panel-heading"><div><h2>Platform reports</h2><p>Summary of records currently available to the website</p></div></div>${table(reportRows, reportColumns, 'No report data available.')}</section>`;
      const wrapper = content.querySelector('.admin-table-wrap');
      if (wrapper) enableSorting(wrapper, reportRows, reportColumns, 'No report data available.');
      setExport('platform-reports', reportRows, reportColumns);
    } else if (view === 'users') {
      const filters = `<div class="admin-table-tools"><div class="admin-filter-tabs"><button class="active" data-user-filter="all">All customers</button><button data-user-filter="verified">Verified</button><button data-user-filter="unverified">Unverified</button></div></div>`;
      renderFilterableTable(data.users, userColumns, 'Customer accounts', 'No customer accounts found.', 'customers', (row, selected) => selected === 'all' || (selected === 'verified' ? row.is_verified : !row.is_verified), filters);
    } else if (view === 'verification') {
      const pendingUsers = data.users.filter(user => !user.is_verified);
      renderFilterableTable(pendingUsers, userColumns, 'Pending email verification', 'No accounts are waiting for verification.', 'pending customers');
    } else if (view === 'restaurant-verification') {
      const pendingRestaurants = data.restaurants.filter(restaurant => !restaurant.is_verified);
      renderFilterableTable(pendingRestaurants, restaurantReviewColumns, 'Pending restaurant approvals', 'No restaurants are waiting for approval.', 'pending restaurants');
    } else if (view === 'restaurants') {
      renderFilterableTable(data.restaurants, restaurantReviewColumns, 'Restaurant listings', 'No restaurant listings found.', 'restaurants');
    } else if (view === 'menu') {
      renderFilterableTable(data.menu_items, menuColumns, 'Food menu items', 'No food menu items found.', 'menu items');
    } else if (view === 'products') {
      renderFilterableTable(data.menu_items, menuColumns, 'Product catalog', 'No products found.', 'products');
    } else if (view === 'drinks') {
      renderFilterableTable(data.drinks, drinkColumns, 'Drinks menu', 'No drinks found.', 'drinks');
    } else if (view === 'offers') {
      renderFilterableTable(data.offers, offerColumns, 'Current restaurant offers', 'No active offers found.', 'offers');
    } else if (view === 'activity') {
      renderFilterableTable(data.activities, activityColumns, 'Website activity', 'No member activity has been recorded.', 'activity');
    } else {
      if (view === 'system') {
        const systemRows = [
          { component: 'Dashboard data API', status: 'Available', detail: 'Protected data request succeeded' },
          { component: 'Authentication', status: state.user ? 'Signed in' : 'Signed out', detail: state.user?.role === 'superadmin' ? 'Superadmin session' : 'No active superadmin session' },
          { component: 'Data source', status: data.demo_data_present ? 'Demo data in database' : data.simulation ? 'Simulation' : 'Live database', detail: data.demo_data_present ? 'Marked sample records; use the documented cleanup command to remove them' : data.simulation ? 'Synthetic preview; no records were written' : 'Current records from Hidden Gem storage' },
          { component: 'Order processing', status: 'Not configured', detail: 'This platform does not record orders or payments' },
        ];
        const systemColumns = [
          { label: 'Component', value: row => row.component },
          { label: 'Status', value: row => ({ text: row.status, tone: row.status === 'Available' || row.status === 'Signed in' ? 'verified' : 'neutral' }) },
          { label: 'Details', value: row => row.detail },
        ];
        content.innerHTML = `<section class="admin-panel"><div class="admin-panel-heading"><div><h2>Read-only system status</h2><p>Connection and data source information for this dashboard</p></div></div>${table(systemRows, systemColumns, 'No status data available.')}</section>`;
        const wrapper = content.querySelector('.admin-table-wrap');
        if (wrapper) enableSorting(wrapper, systemRows, systemColumns, 'No status data available.');
        setExport('site-status', systemRows, systemColumns);
        return;
      }
      const ranked = topPlaces.map((place, index) => ({ rank: index + 1, ...place }));
      const columns = favoriteColumns.map(column => column.label === 'Rank'
        ? { label: column.label, value: row => `#${row.rank}` }
        : column);
      content.innerHTML = `<div class="admin-metrics admin-metrics-four">${metricCard('Total favorites', data.summary.favorites, 'Saved places across the site', '♡')}${metricCard('Customers', data.summary.users, 'Registered member accounts', '♙')}${metricCard('Most saved listing', topPlaces[0]?.favorites || 0, topPlaces[0]?.name || 'No favorites yet', '⌂')}${metricCard('Restaurants', data.summary.restaurants, 'Listings being followed', '▦')}</div><section class="admin-panel"><div class="admin-panel-heading"><div><h2>Restaurant favorites</h2><p>Ranked by how often members save each listing</p></div></div>${table(ranked, columns, 'No restaurant listings available.')}</section>`;
      const wrapper = content.querySelector('.admin-table-wrap');
      if (wrapper) enableSorting(wrapper, ranked, columns, 'No restaurant listings available.');
      setExport('restaurant-favorites', ranked, columns);
    }
  }

  document.querySelector('.admin-side-nav').addEventListener('click', event => {
    const button = event.target.closest('[data-admin-view]');
    if (button) showView(button.dataset.adminView);
  });
  document.querySelector('.admin-workspace').addEventListener('click', async event => {
    const actionButton = event.target.closest('[data-admin-action]');
    if (actionButton) {
      const action = actionButton.dataset.adminAction;
      const endpoint = action === 'verify-member'
        ? `/api/admin/members/${actionButton.dataset.recordId}/verify`
        : action === 'verify-restaurant'
          ? `/api/admin/restaurants/${actionButton.dataset.recordId}/verify`
          : null;
      if (!endpoint) return;
      actionButton.disabled = true;
      try {
        const actionResponse = await fetch(endpoint, { method: 'POST' });
        const result = await actionResponse.json();
        if (!actionResponse.ok) {
          showToast(result.error || 'The verification action could not be completed.');
          return;
        }
        showToast(result.message);
        await refreshSnapshot(simulationMode);
      } catch (error) {
        console.error('Admin verification action failed', error);
        showToast('Could not complete the verification action. Check your connection and try again.');
      } finally {
        if (actionButton.isConnected) actionButton.disabled = false;
      }
      return;
    }
    const button = event.target.closest('[data-admin-view]');
    if (button) showView(button.dataset.adminView);
    if (event.target.closest('[data-enable-demo]')) refreshSnapshot(true);
  });
  async function refreshSnapshot(useSimulation = simulationMode) {
    const snapshotResponse = await fetch(`/api/admin/stats${useSimulation ? '?simulation=1' : ''}`);
    if (!snapshotResponse.ok) {
      content.innerHTML = `<p class="admin-error-message">Could not refresh dashboard data (HTTP ${snapshotResponse.status}).</p>`;
      return;
    }
    data = await snapshotResponse.json();
    simulationMode = Boolean(data.simulation);
    databaseDemoDataPresent = Boolean(data.demo_data_present);
    demoMembers = data.users.filter(user => user.is_demo || String(user.id).startsWith('DEMO-'));
    simulatedMembers = demoMembers.length ? demoMembers : demoMemberFallback;
    demoTransactions = data.demo_transactions?.length ? data.demo_transactions : fallbackDemoTransactions;
    demoOrders = data.demo_orders?.length ? data.demo_orders : fallbackDemoOrders;
    demoMessages = data.demo_messages?.length ? data.demo_messages : fallbackDemoMessages;
    demoTeam = data.demo_team?.length ? data.demo_team : fallbackDemoTeam;
    demoCampaigns = data.demo_campaigns?.length ? data.demo_campaigns : fallbackDemoCampaigns;
    demoChannels = data.demo_channels?.length ? data.demo_channels : fallbackDemoChannels;
    demoRoles = data.demo_roles?.length ? data.demo_roles : fallbackDemoRoles;
    demoBilling = data.demo_billing?.length ? data.demo_billing : fallbackDemoBilling;
    demoIntegrations = data.demo_integrations?.length ? data.demo_integrations : fallbackDemoIntegrations;
    demoSupport = data.demo_support?.length ? data.demo_support : fallbackDemoSupport;
    topPlaces = [...data.restaurants].sort((a, b) => b.favorites - a.favorites || a.name.localeCompare(b.name));
    recentUsers = data.users.slice(0, 8);
    updated.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    updateDemoPresentation();
    document.querySelector('[data-admin-badge="customers"]').textContent = data.summary.users.toLocaleString();
    document.querySelector('[data-admin-badge="offers"]').textContent = data.summary.offers.toLocaleString();
    document.querySelector('[data-admin-badge="verification"]').textContent = data.summary.unverified_users.toLocaleString();
    document.querySelector('[data-admin-badge="pending-restaurants"]').textContent = data.summary.pending_restaurants.toLocaleString();
    document.querySelector('[data-admin-badge="favorites"]').textContent = data.summary.favorites.toLocaleString();
    showView(activeView);
  }
  globalSearch.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const query = globalSearch.value.trim().toLowerCase();
    if (!query) return;
    const sources = [
      { view: 'users', rows: data.users, columns: userColumns },
      { view: 'restaurants', rows: data.restaurants, columns: restaurantColumns },
      { view: 'products', rows: data.menu_items, columns: menuColumns },
      { view: 'drinks', rows: data.drinks, columns: drinkColumns },
      { view: 'offers', rows: data.offers, columns: offerColumns },
      { view: 'activity', rows: data.activities, columns: activityColumns },
      ...(demoDataAvailable() ? Object.entries(demoTableViews).map(([view, [getRows, columns]]) => ({ view, rows: getRows(), columns })) : []),
    ];
    const match = sources.find(source => source.rows.some(row => source.columns.some(column => {
      const value = column.value(row);
      return String(value && typeof value === 'object' ? value.text : value ?? '').toLowerCase().includes(query);
    })));
    if (!match) {
      showToast('No matching dashboard records.');
      return;
    }
    showView(match.view);
    const localSearch = content.querySelector('.admin-search');
    if (localSearch) {
      localSearch.value = globalSearch.value.trim();
      localSearch.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  document.querySelector('#admin-refresh').addEventListener('click', () => refreshSnapshot());
  demoToggle.addEventListener('click', () => refreshSnapshot(!simulationMode));
  document.querySelector('#admin-export').addEventListener('click', () => {
    const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [
      exportColumns.map(column => quote(column.label)).join(','),
      ...exportRows.map(row => exportColumns.map(column => {
        const value = column.value(row);
        return quote(value && typeof value === 'object' ? value.text : value);
      }).join(',')),
    ];
    const link = document.createElement('a');
    const fileUrl = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    link.href = fileUrl;
    link.download = `hidden-gem-${demoDataAvailable() ? 'demo-' : ''}${exportTitle}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
  });
  showView('overview');
}

async function handleAccountButtonClick() {
  if (!state.user) { openAuth(); return; }
  const response = await fetch('/api/logout', { method: 'POST' });
  const data = await response.json();
  if (!response.ok) { showToast(data.error || 'Could not sign out.'); return; }
  await refreshSession();
  showToast(data.message);
  if (page === 'superadmin') { window.location = '/'; return; }
  if (page === 'restaurants') await loadRestaurantPage();
}

document.querySelector('#account-button').addEventListener('click', handleAccountButtonClick);
document.querySelector('#close-modal').addEventListener('click', () => { modal.hidden = true; });
document.querySelector('#auth-switch').addEventListener('click', () => {
  state.mode = state.mode === 'register' ? 'login' : 'register';
  updateAuthView();
});
document.querySelector('#nav-toggle')?.addEventListener('click', event => {
  const nav = document.querySelector('#main-nav');
  const open = nav.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(authForm).entries());
  const endpoint = state.mode === 'verify' ? '/api/verify' : state.mode === 'register' ? '/api/register' : '/api/login';
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await response.json();
  const message = document.querySelector('#form-message');
  if (!response.ok) {
    message.textContent = data.error;
    if (data.needs_verification) { state.mode = 'verify'; updateAuthView(); }
    return;
  }
  if (state.mode === 'register') {
    message.textContent = data.message;
    state.mode = 'verify';
    updateAuthView();
    return;
  }
  state.mode = 'login';
  modal.hidden = true;
  showToast(data.message);
  await refreshSession();
  if (data.user?.role === 'superadmin' || state.user?.role === 'superadmin') {
    window.location = '/superadmin';
  }
});

async function startPage() {
  await refreshSession();
  if (page === 'home') homeTemplate();
  if (page === 'restaurants') await loadRestaurantPage();
  if (page === 'restaurant-detail') await loadDetailPage();
  if (page === 'drinks') await loadDrinksPage();
  if (page === 'offers') await loadOffersPage();
  if (page === 'about') loadAboutPage();
  if (page === 'superadmin') await loadSuperadminDashboard();
}

startPage();
