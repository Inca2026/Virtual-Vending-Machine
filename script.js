// Split URL pieces so Chromebook extensions cannot rewrite the domain
const FORM_PROTOCOL = "https://";
const FORM_SUBDOMAIN = "docs.";
const FORM_DOMAIN = "google" + ".com";
const FORM_PATH = "/forms/d/e/";
const FORM_ID = "1FAIpQLSfDI42dMMnBYtdRuPzyNfomB-WFyy_ndr0G88-ny3bBxRb1Hw";
const FORM_ACTION_URL = FORM_PROTOCOL + FORM_SUBDOMAIN + FORM_DOMAIN + FORM_PATH + FORM_ID + "/formResponse";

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
    updateScreen("STOCK ERROR");
  });

function renderMachine() {
  const grid = document.getElementById('shelf-grid');
  grid.innerHTML = "";
  stock.forEach(item => {
    const slot = document.createElement('div');
    slot.className = "slot " + (item.inStock ? "" : "sold-out");
    slot.innerHTML =
      '<div class="can" style="background:' + item.color + '">' + item.name + '</div>' +
      '<div class="price-plate">' + item.code + ' | $' + item.price.toFixed(2) + '</div>' +
      '<div class="stock-status">' + (item.inStock ? 'IN STOCK' : 'SOLD OUT') + '</div>';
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
  updateScreen("ADDED: " + item.code);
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
    li.innerHTML =
      '<span>' + item.code + ' - ' + item.name + ' ($' + item.price.toFixed(2) + ')</span>' +
      '<button type="button" class="remove-btn" onclick="removeItem(' + index + ')">REMOVE</button>';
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

/* ==================== SCREEN SWITCHING ==================== */
function goToCheckout() {
  const itemsContainer = document.getElementById('checkout-items-list');
  itemsContainer.innerHTML = "";
  let total = 0;

  cart.forEach(item => {
    total += item.price;
    const row = document.createElement('div');
    row.className = "receipt-row";
    row.innerHTML =
      '<span>' + item.name + ' (' + item.code + ')</span>' +
      '<span>$' + item.price.toFixed(2) + '</span>';
    itemsContainer.appendChild(row);
  });

  document.getElementById('checkout-total').innerText = total.toFixed(2);
  document.getElementById('status-msg').innerText = "";
  document.getElementById('submit-order-btn').disabled = false;

  document.getElementById('machine-screen').classList.add('hidden');
  document.getElementById('checkout-screen').classList.remove('hidden');
}

function goToMachine() {
  document.getElementById('checkout-screen').classList.add('hidden');
  document.getElementById('machine-screen').classList.remove('hidden');
}

/* ==================== AUTO-SUBMIT ORDER ==================== */
function submitOrder() {
  const customerName = document.getElementById('customer-name').value.trim();
  const statusMsg = document.getElementById('status-msg');

  if (!customerName) {
    statusMsg.style.color = "#e74c3c";
    statusMsg.innerText = "Please enter your name before submitting.";
    return;
  }

  const pickupTime = document.getElementById('pickup-time').value;
  const totalItems = cart.length;
  const totalPrice = cart.reduce((sum, item) => sum + item.price, 0).toFixed(2);
  const itemNames = cart.map(i => i.name).join(", ");
  const orderSummary = itemNames + " ($" + totalPrice + ")";

  const btn = document.getElementById('submit-order-btn');
  btn.disabled = true;
  statusMsg.style.color = "#f1c40f";
  statusMsg.innerText = "Processing order...";

  // Hidden iframe receives Google's response silently without leaving the page
  let iframe = document.getElementById('hidden-submit-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.name = 'hidden-submit-frame';
    iframe.id = 'hidden-submit-frame';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
  }

  const form = document.createElement('form');
  form.action = FORM_ACTION_URL;
  form.method = 'POST';
  form.target = 'hidden-submit-frame';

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

  setTimeout(() => {
    statusMsg.style.color = "#2ecc71";
    statusMsg.innerText = "ORDER CONFIRMED FOR " + customerName.toUpperCase() + " - PICKUP: " + pickupTime.toUpperCase();

    cart = [];
    document.getElementById('customer-name').value = "";
    renderCart();
    updateScreen("ORDER COMPLETE");

    setTimeout(() => {
      goToMachine();
      updateScreen("ENTER CODE");
    }, 2400);
  }, 700);
}
