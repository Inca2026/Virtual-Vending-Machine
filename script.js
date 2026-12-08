// ==========================================
// GOOGLE FORM CONFIGURATION (EDIT THESE 4 LINES)
// ==========================================
const GOOGLE_FORM_URL = "https://google.com";
const ENTRY_PICKUP_TIME = "entry.111111111"; // Replace with your Pickup Time entry ID
const ENTRY_TOTAL_ITEMS = "entry.222222222"; // Replace with your Total Items entry ID
const ENTRY_ORDER_DETAILS = "entry.333333333"; // Optional: Item list & total price
// ==========================================

let stock = [];
let currentCode = "";
let cart = [];

// Load stock.json on startup
fetch('stock.json')
  .then(res => res.json())
  .then(data => {
    stock = data;
    renderMachine();
  })
  .catch(() => {
    document.getElementById('led-screen').innerText = "STOCK ERROR";
  });

function renderMachine() {
  const grid = document.getElementById('shelf-grid');
  grid.innerHTML = "";
  stock.forEach(item => {
    const slot = document.createElement('div');
    slot.className = `slot ${item.inStock ? '' : 'sold-out'}`;
    slot.innerHTML = `
      <div class="can" style="background:${item.color}">${item.name}</div>
      <div class="slot-tag">${item.code} | $${item.price.toFixed(2)}</div>
      <small>${item.inStock ? 'Available' : 'SOLD OUT'}</small>
    `;
    grid.appendChild(slot);
  });
}

function pressKey(char) {
  if (currentCode.length < 2) {
    currentCode += char;
    updateScreen(currentCode);
  }
}

function clearCode() {
  currentCode = "";
  updateScreen("ENTER CODE");
}

function updateScreen(text) {
  document.getElementById('led-screen').innerText = text;
}

function addSelection() {
  const item = stock.find(s => s.code === currentCode);
  if (!item) {
    updateScreen("INVALID CODE");
    currentCode = "";
    return;
  }
  if (!item.inStock) {
    updateScreen("SOLD OUT");
    currentCode = "";
    return;
  }

  cart.push(item);
  updateScreen(`ADDED ${item.name.toUpperCase()}`);
  currentCode = "";
  renderCart();
}

function renderCart() {
  const list = document.getElementById('cart-list');
  list.innerHTML = "";
  let total = 0;

  cart.forEach((item, index) => {
    total += item.price;
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${item.name} ($${item.price.toFixed(2)})</span>
      <span style="color:#e74c3c;cursor:pointer" onclick="removeItem(${index})">✖</span>
    `;
    list.appendChild(li);
  });

  document.getElementById('cart-count').innerText = cart.length;
  document.getElementById('cart-total').innerText = total.toFixed(2);
  document.getElementById('checkout-btn').disabled = cart.length === 0;
}

function removeItem(index) {
  cart.splice(index, 1);
  renderCart();
}

function openCheckout() {
  const summary = document.getElementById('checkout-summary');
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  
  summary.innerHTML = `<p><strong>Items (${cart.length}):</strong> ${cart.map(i => i.name).join(', ')}</p>`;
  document.getElementById('modal-total').innerText = total.toFixed(2);
  document.getElementById('status-msg').innerText = "";
  document.getElementById('checkout-modal').classList.remove('hidden');
}

function closeCheckout() {
  document.getElementById('checkout-modal').classList.add('hidden');
}

function submitOrder() {
  const pickupTime = document.getElementById('pickup-time').value;
  const totalItems = cart.length;
  const totalPrice = cart.reduce((sum, item) => sum + item.price, 0).toFixed(2);
  const itemNames = cart.map(i => i.name).join(", ");

  const btn = document.getElementById('submit-order-btn');
  btn.disabled = true;
  document.getElementById('status-msg').innerText = "Sending order...";

  const formData = new URLSearchParams();
  formData.append(ENTRY_PICKUP_TIME, pickupTime);
  formData.append(ENTRY_TOTAL_ITEMS, totalItems);
  formData.append(ENTRY_ORDER_DETAILS, `${itemNames} ($${totalPrice})`);

  fetch(GOOGLE_FORM_URL, {
    method: "POST",
    mode: "no-cors",
    body: formData
  })
  .then(() => {
    document.getElementById('status-msg').style.color = "#27ae60";
    document.getElementById('status-msg').innerText = "✅ Order sent! Pick up at " + pickupTime;
    cart = [];
    renderCart();
    updateScreen("THANK YOU!");
    setTimeout(() => {
      closeCheckout();
      btn.disabled = false;
    }, 2000);
  })
  .catch(() => {
    document.getElementById('status-msg').style.color = "#e74c3c";
    document.getElementById('status-msg').innerText = "Error sending order. Check Form URL.";
    btn.disabled = false;
  });
}
