// Вся логика магазина находится в этом файле.
let cart = loadCart();

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("sole-basket") || "[]");
    if (Array.isArray(saved)) {
      return saved.filter(item => item && typeof item.name === "string" &&
        Number.isFinite(item.price) && item.price > 0 &&
        Number.isInteger(item.quantity) && item.quantity > 0 &&
        /^images\/sneakers-[1-7]\.jpg$/.test(item.image));
    }
  } catch {}
  return [];
}

function money(value) {
  return value.toLocaleString("ru-RU") + " ₽";
}

function total() {
  let sum = 0;
  for (const item of cart) sum += item.price * item.quantity;
  return sum;
}

function message(text) {
  const status = document.getElementById("cart-message");
  if (status) status.textContent = text;
}

function saveCart() {
  try {
    localStorage.setItem("sole-basket", JSON.stringify(cart));
    updatePage();
    return true;
  } catch {
    cart = loadCart();
    updatePage();
    message("Не удалось сохранить корзину. Разреши хранение данных в браузере.");
    return false;
  }
}

// Кнопки и количество на главной странице и в каталоге.
function updatePage() {
  let count = 0;
  for (const item of cart) count += item.quantity;
  for (const link of document.querySelectorAll('nav a[href="cart.html"]')) {
    link.textContent = "Корзина (" + count + ")";
  }
  for (const button of document.querySelectorAll("[data-add]")) {
    const card = button.closest("article");
    const item = cart.find(item => item.image === button.dataset.add);
    button.textContent = item ? "В корзине" : "В корзину";
    button.disabled = Boolean(item);
    button.classList.toggle("in-cart", Boolean(item));
    card.querySelector(".card-quantity").hidden = !item;
    card.querySelector("output").textContent = item ? item.quantity : 0;
  }
  if (document.getElementById("cart-items")) showCart();
}

function addProduct(button) {
  cart = loadCart();
  const card = button.closest("article");
  const image = button.dataset.add;
  const existing = cart.find(item => item.image === image);
  if (existing) existing.quantity++;
  else cart.push({
    name: card.querySelector("h3").textContent,
    image: image,
    price: Number(button.dataset.price),
    quantity: 1
  });
  if (saveCart()) message("Товар добавлен в корзину.");
}

function changeQuantity(image, amount) {
  cart = loadCart();
  const index = cart.findIndex(item => item.image === image);
  if (index === -1) return;
  cart[index].quantity += amount;
  if (cart[index].quantity <= 0) cart.splice(index, 1);
  if (saveCart()) message("Корзина обновлена.");
}

function removeProduct(image) {
  cart = loadCart().filter(item => item.image !== image);
  if (saveCart()) message("Товар удалён.");
}

// Страница корзины. Названия и цены вставляются как текст.
function showCart() {
  const list = document.getElementById("cart-items");
  list.innerHTML = "";
  for (const item of cart) {
    const row = document.createElement("article");
    row.className = "cart-row";
    row.dataset.image = item.image;
    row.innerHTML = `
      <img>
      <div>
        <h2></h2>
        <p class="item-price"></p>
        <div class="quantity">
          <button data-change="-1" aria-label="Уменьшить количество">−</button>
          <output aria-live="polite"></output>
          <button data-change="1" aria-label="Увеличить количество">+</button>
        </div>
      </div>
      <button class="remove" data-action="remove">Удалить</button>`;
    row.querySelector("img").src = item.image;
    row.querySelector("img").alt = item.name;
    row.querySelector("h2").textContent = item.name;
    row.querySelector(".item-price").textContent = money(item.price) + " за пару";
    row.querySelector("output").textContent = item.quantity;
    list.append(row);
  }
  if (!cart.length) list.textContent = "Корзина пока пустая. Выбери свою пару в каталоге.";
  document.getElementById("cart-total").textContent = "Итого: " + money(total());
  document.getElementById("pay-button").disabled = !cart.length;
}

// Демонстрация SberPay, без банковских данных и списаний.
function openPayment() {
  cart = loadCart();
  updatePage();
  if (!cart.length) return;
  document.getElementById("payment-amount").textContent = money(total());
  document.getElementById("payment-form").hidden = false;
  document.getElementById("payment-success").hidden = true;
  document.getElementById("payment-dialog").showModal();
}

function confirmPayment() {
  const amount = money(total());
  if (!cart.length) return;
  cart = [];
  if (!saveCart()) {
    document.getElementById("payment-dialog").close();
    return;
  }
  document.getElementById("paid-amount").textContent = "Демо-сумма: " + amount;
  document.getElementById("payment-form").hidden = true;
  document.getElementById("payment-success").hidden = false;
  document.querySelector(".payment-close").focus();
}

// Обработчики кнопок, без функций внутри HTML.
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-add")) addProduct(button);
  if (button.hasAttribute("data-change")) {
    const card = button.closest("article");
    const image = card.dataset.image || card.querySelector("[data-add]").dataset.add;
    changeQuantity(image, Number(button.dataset.change));
  }
  if (button.dataset.action === "remove") removeProduct(button.closest("article").dataset.image);
  if (button.dataset.action === "pay") openPayment();
  if (button.dataset.action === "confirm") confirmPayment();
});

function refreshCart() {
  cart = loadCart();
  const dialog = document.getElementById("payment-dialog");
  if (dialog && dialog.open) dialog.close();
  updatePage();
}

window.addEventListener("pageshow", refreshCart);
window.addEventListener("storage", refreshCart);
updatePage();
