// ==========================================
// GOOGLE FORM CONFIGURATION (READY TO USE)
// ==========================================
const GOOGLE_FORM_URL = "https://google.com";
const ENTRY_CUSTOMER_NAME = "entry.217567430";
const ENTRY_PICKUP_TIME   = "entry.1629560671";
const ENTRY_TOTAL_ITEMS   = "entry.285189221";
const ENTRY_ORDER_DETAILS = "entry.1387220891";
// ==========================================

let stock = [];
let currentCode = "";
let cart = [];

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
  const customerName = document.getElementById('customer-name').value.trim();
  const statusMsg = document.getElementById('status-msg');

  if (!customerName) {
    statusMsg.style.color = "#e74c3c";
    statusMsg.innerText = "⚠️ Please enter your name first.";
    return;
  }

  const pickupTime = document.getElementById('pickup-time').value;
  const totalItems = cart.length;
  const totalPrice = cart.reduce((sum, item) => sum + item.price, 0).toFixed(2);
  const itemNames = cart.map(i => i.name).join(", ");

  const btn = document.getElementById('submit-order-btn');
  btn.disabled = true;
  statusMsg.style.color = "#333";
  statusMsg.innerText = "Sending order...";

  const formData = new URLSearchParams();
  formData.append(ENTRY_CUSTOMER_NAME, customerName);
  formData.append(ENTRY_PICKUP_TIME, pickupTime);
  formData.append(ENTRY_TOTAL_ITEMS, totalItems);
  formData.append(ENTRY_ORDER_DETAILS, `${itemNames} ($${totalPrice})`);

  fetch(GOOGLE_FORM_URL, {
    method: "POST",
    mode: "no-cors",
    body: formData
  })
  .then(() => {
    statusMsg.style.color = "#27ae60";
    statusMsg.innerText = `✅ Order sent for ${customerName}! Pick up at ${pickupTime}`;
    cart = [];
    document.getElementById('customer-name').value = "";
    renderCart();
    updateScreen("THANK YOU!");
    setTimeout(() => {
      closeCheckout();
      btn.disabled = false;
    }, 2000);
  })
  .catch(() => {
    statusMsg.style.color = "#e74c3c";
    statusMsg.innerText = "Error sending order. Check Form URL.";
    btn.disabled = false;
  });
}
