const FORM_BASE = "https://" + "docs." + "google" + ".com" + "/forms/d/e/";
const FORM_ID = "1FAIpQLSfDI42dMMnBYtdRuPzyNfomB-WFyy_ndr0G88-ny3bBxRb1Hw";
const VIEWFORM_URL = FORM_BASE + FORM_ID + "/viewform";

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
    slot.className = "slot " + (item.inStock ? "" : "sold-out");
    slot.innerHTML =
      '<div class="can" style="background:' + item.color + '">' + item.name + '</div>' +
      '<div class="slot-tag">' + item.code + ' | $' + item.price.toFixed(2) + '</div>' +
      '<small>' + (item.inStock ? 'Available' : 'SOLD OUT') + '</small>';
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
  updateScreen("ADDED " + item.name.toUpperCase());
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
      '<span>' + item.name + ' ($' + item.price.toFixed(2) + ')</span>' +
      '<span style="color:#e74c3c;cursor:pointer" onclick="removeItem(' + index + ')">✖</span>';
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
  
  summary.innerHTML = '<p><strong>Items (' + cart.length + '):</strong> ' + cart.map(i => i.name).join(', ') + '</p>';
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
  const orderSummary = itemNames + " ($" + totalPrice + ")";

  const params = new URLSearchParams({
    "usp": "pp_url",
    "entry.217567430": customerName,
    "entry.1629560671": pickupTime,
    "entry.285189221": totalItems,
    "entry.1387220891": orderSummary
  });

  const completedFormUrl = VIEWFORM_URL + "?" + params.toString();

  // Open the pre-filled Google Form in a new tab
  window.open(completedFormUrl, "_blank");

  statusMsg.style.color = "#27ae60";
  statusMsg.innerHTML =
    '✅ Form opened in a new tab! Click <strong>Submit</strong> there to finish.<br>' +
    '<small><a href="' + completedFormUrl + '" target="_blank" style="color:#2980b9;">Click here if the tab was blocked</a></small>';

  cart = [];
  document.getElementById('customer-name').value = "";
  renderCart();
  updateScreen("THANK YOU!");
}
