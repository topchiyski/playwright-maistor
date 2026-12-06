// Shared script of the local self-test shop: the navigation bar and a cart kept in localStorage.

const cartStorageKey = 'self-test-cart';
const tokenStorageKey = 'auth-token';
const nameStorageKey = 'self-test-customer-name';

function readCart() {
  return JSON.parse(localStorage.getItem(cartStorageKey) ?? '[]');
}

function writeCart(lines) {
  localStorage.setItem(cartStorageKey, JSON.stringify(lines));
}

function cartCount() {
  return readCart().reduce((total, line) => total + line.quantity, 0);
}

function renderNavigation() {
  const navigation = document.querySelector('#navigation');
  if (navigation === null) {
    return;
  }
  const parts = ['<a data-test="nav-home" href="/">Home</a>'];
  if (localStorage.getItem(tokenStorageKey) === null) {
    parts.push('<a data-test="nav-sign-in" href="/auth/login">Sign in</a>');
  } else {
    const name = localStorage.getItem(nameStorageKey) ?? '';
    parts.push(`<button data-test="nav-menu" type="button">${name}</button>`);
    parts.push('<a data-test="nav-sign-out" href="/auth/login" id="sign-out">Sign out</a>');
  }
  const count = cartCount();
  if (count > 0) {
    parts.push(`<a data-test="nav-cart" href="/checkout"><span data-test="cart-quantity">${String(count)}</span></a>`);
  }
  navigation.innerHTML = parts.join(' ');
  document.querySelector('#sign-out')?.addEventListener('click', () => {
    localStorage.removeItem(tokenStorageKey);
    localStorage.removeItem(nameStorageKey);
  });
}

function addToCart(product, quantity) {
  const lines = readCart();
  const existing = lines.find((line) => line.id === product.id);
  if (existing === undefined) {
    lines.push({ id: product.id, name: product.name, price: product.price, quantity });
  } else {
    existing.quantity += quantity;
  }
  writeCart(lines);
  renderNavigation();
}

function formatPrice(price) {
  return `$${price.toFixed(2)}`;
}

globalThis.shop = { addToCart, formatPrice, readCart, renderNavigation, tokenStorageKey, nameStorageKey };
document.addEventListener('DOMContentLoaded', renderNavigation);
