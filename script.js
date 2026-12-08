const FORM_ID = "1FAIpQLSfDI42dMMnBYtdRuPzyNfomB-WFyy_ndr0G88-ny3bBxRb1Hw";
const GOOGLE_FORM_ENDPOINT = `https://google.com{FORM_ID}/formResponse`;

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
  document.getElementById('status-msg').innerHTML = "";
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
  const orderSummary = `${itemNames} ($${totalPrice})`;

  const btn = document.getElementById('submit-order-btn');
  btn.disabled = true;
  statusMsg.style.color = "#333";
  statusMsg.innerText = "Sending order...";

  // Create hidden iframe target
  let iframe = document.getElementById('hidden-form-target');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.name = 'hidden-form-target';
    iframe.id = 'hidden-form-target';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
  }

  // Build real HTML form with Google's required hidden metadata fields
  const form = document.createElement('form');
  form.action = GOOGLE_FORM_ENDPOINT;
  form.method = 'POST';
  form.target = 'hidden-form-target';

  const fields = {
    "entry.217567430": customerName,
    "entry.1629560671": pickupTime,
    "entry.285189221": totalItems,
    "entry.1387220891": orderSummary,
    "fvv": "1",
    "pageHistory": "0"
  };

  for (const [key, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);

  // Build direct test URL so you can inspect or click it if needed
  const params = new URLSearchParams({
    "entry.217567430": customerName,
    "entry.1629560671": pickupTime,
    "entry.285189221": totalItems,
    "entry.1387220891": orderSummary,
    "submit": "Submit"
  });
  const directTestLink = `${GOOGLE_FORM_ENDPOINT}?${params.toString()}`;

  setTimeout(() => {
    statusMsg.style.color = "#27ae60";
    statusMsg.innerHTML = `
      ✅ Order sent for ${customerName}!<br>
      <small><a href="${directTestLink}" target="_blank" style="color:#2980b9;">Verify built link</a></small>
    `;
    cart = [];
    document.getElementById('customer-name').value = "";
    renderCart();
    updateScreen("THANK YOU!");
    btn.disabled = false;
  }, 700);
}
