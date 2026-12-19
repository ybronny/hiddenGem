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

async function handleAccountButtonClick() {
  if (!state.user) { openAuth(); return; }
  const response = await fetch('/api/logout', { method: 'POST' });
  const data = await response.json();
  if (!response.ok) { showToast(data.error || 'Could not sign out.'); return; }
  await refreshSession();
  showToast(data.message);
  if (page === 'restaurants') await loadRestaurantPage();
}

document.querySelector('#account-button').addEventListener('click', handleAccountButtonClick);
document.querySelector('#close-modal').addEventListener('click', () => { modal.hidden = true; });
document.querySelector('#auth-switch').addEventListener('click', () => {
  state.mode = state.mode === 'register' ? 'login' : 'register';
  updateAuthView();
});
document.querySelector('#nav-toggle').addEventListener('click', event => {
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
});

async function startPage() {
  await refreshSession();
  if (page === 'home') homeTemplate();
  if (page === 'restaurants') await loadRestaurantPage();
  if (page === 'restaurant-detail') await loadDetailPage();
  if (page === 'drinks') await loadDrinksPage();
  if (page === 'offers') await loadOffersPage();
  if (page === 'about') loadAboutPage();
}

startPage();
