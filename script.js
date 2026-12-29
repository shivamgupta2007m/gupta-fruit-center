
const WHATSAPP_NUMBER = "918369381050";
const MINIMUM_ORDER = 299;

// Supabase connection
const SUPABASE_URL = "https://xyynxqdrxvgtbaltznkz.supabase.co";
const SUPABASE_KEY = "sb_publishable_uSXT7XKODVXjumYJHk9Lsg_bmEJUbwk";

// Connect to Supabase
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// Fruits will now load directly from Supabase
let fruits = [];
let cart = {};
let activeCategory = "All";
let searchTerm = "";

// HTML elements
const fruitGrid = document.getElementById("fruitGrid");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const subtotalElement = document.getElementById("subtotal");
const totalElement = document.getElementById("total");
const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");
const checkoutBtn = document.getElementById("checkoutBtn");
const toast = document.getElementById("toast");

// Format price
function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// Toast message
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

// Load fruits from Supabase
async function loadFruits() {
  fruitGrid.innerHTML = `
    <div class="empty-cart">
      <h3>Loading fresh fruits...</h3>
      <p>Please wait a moment.</p>
    </div>
  `;

  const { data, error } = await supabaseClient
    .from("fruits")
    .select("id, name, emoji, price, unit, category, in_stock")
    .order("id", { ascending: true });

  if (error) {
    console.error("Could not load fruits:", error);

    fruitGrid.innerHTML = `
      <div class="empty-cart">
        <h3>Could not load fruits</h3>
        <p>Please refresh the page. If the problem continues, contact us.</p>
      </div>
    `;

    showToast("Could not load fruit list.");
    return;
  }

  // Convert Supabase data into website format
  fruits = (data || []).map(item => ({
    id: Number(item.id),
    name: item.name,
    emoji: item.emoji || "🍎",
    price: Number(item.price),
    unit: item.unit || "kg",
    category: (item.category || "Daily").replace(" Fruits", ""),
    stock: Boolean(item.in_stock)
  }));

  // Remove unavailable items from cart
  Object.keys(cart).forEach(id => {
    const fruit = fruits.find(item => item.id === Number(id));

    if (!fruit || !fruit.stock) {
      delete cart[id];
    }
  });

  renderFruits();
  updateCart();
}

// Display fruits
function renderFruits() {
  const filtered = fruits.filter(fruit => {
    const matchesCategory =
      activeCategory === "All" ||
      fruit.category === activeCategory;

    const matchesSearch =
      fruit.name.toLowerCase().includes(searchTerm);

    return matchesCategory && matchesSearch;
  });

  document.getElementById("resultCount").textContent =
    `${filtered.length} fruits found`;

  if (!filtered.length) {
    fruitGrid.innerHTML = `
      <div class="empty-cart">
        <h3>No fruits found</h3>
        <p>Try another search.</p>
      </div>
    `;
    return;
  }

  fruitGrid.innerHTML = filtered.map(fruit => {
    return `
      <article class="fruit-card">

        <div class="fruit-image">
          ${fruit.emoji}
        </div>

        <h3>${fruit.name}</h3>

        <p class="fruit-sub">
          ${fruit.category} collection
        </p>

        <span class="stock ${fruit.stock ? "in" : "out"}">
          ${fruit.stock ? "● IN STOCK" : "● OUT OF STOCK"}
        </span>

        <div class="fruit-bottom">

          <div class="price">
            ${money(fruit.price)}
            <small>per ${fruit.unit}</small>
          </div>

          <button
            class="add-btn"
            onclick="addToCart(${fruit.id})"
            ${!fruit.stock ? "disabled" : ""}
          >
            ${fruit.stock ? "Order +" : "Unavailable"}
          </button>

        </div>
      </article>
    `;
  }).join("");
}

// Add fruit to cart
function addToCart(id) {
  const fruit = fruits.find(item => item.id === id);

  if (!fruit || !fruit.stock) return;

  cart[id] = (cart[id] || 0) + 1;

  updateCart();

  showToast(`${fruit.name} added to your basket!`);
}

// Change quantity
function changeQuantity(id, change) {
  const fruit = fruits.find(item => item.id === id);

  if (!fruit || !fruit.stock) return;

  cart[id] = (cart[id] || 0) + change;

  if (cart[id] <= 0) {
    delete cart[id];
  }

  updateCart();
}

// Calculate subtotal
function getSubtotal() {
  return Object.entries(cart).reduce((sum, [id, quantity]) => {
    const fruit = fruits.find(item => item.id === Number(id));

    return sum + (fruit ? fruit.price * quantity : 0);
  }, 0);
}

// Update cart
function updateCart() {
  const entries = Object.entries(cart);

  const count = entries.reduce(
    (sum, [, quantity]) => sum + quantity,
    0
  );

  const subtotal = getSubtotal();

  cartCount.textContent = count;
  subtotalElement.textContent = money(subtotal);
  totalElement.textContent = money(subtotal);

  if (entries.length === 0) {
    cartItems.innerHTML = `
      <div class="empty-cart">
        <span>🛒</span>

        <h3>Your basket is waiting</h3>

        <p>Add some fresh fruits to get started.</p>

        <a href="#fruits" class="secondary-btn">
          Explore Fruits
        </a>
      </div>
    `;
  } else {
    cartItems.innerHTML = entries.map(([id, quantity]) => {
      const fruit = fruits.find(
        item => item.id === Number(id)
      );

      if (!fruit) return "";

      return `
        <div class="cart-item">

          <div class="cart-emoji">
            ${fruit.emoji}
          </div>

          <div>
            <h4>${fruit.name}</h4>
            <small>
              ${money(fruit.price)} / ${fruit.unit}
            </small>
          </div>

          <div class="quantity">

            <button
              type="button"
              onclick="changeQuantity(${fruit.id}, -1)"
            >
              −
            </button>

            <span>${quantity}</span>

            <button
              type="button"
              onclick="changeQuantity(${fruit.id}, 1)"
            >
              +
            </button>

          </div>

          <div class="item-total">
            ${money(fruit.price * quantity)}
          </div>

        </div>
      `;
    }).join("");
  }

  // Minimum order progress
  const remaining = Math.max(
    0,
    MINIMUM_ORDER - subtotal
  );

  const progress = Math.min(
    100,
    (subtotal / MINIMUM_ORDER) * 100
  );

  progressBar.style.width = progress + "%";

  if (subtotal === 0) {
    progressText.textContent =
      `Add ${money(MINIMUM_ORDER)} to place your order.`;

  } else if (remaining > 0) {
    progressText.textContent =
      `Add ${money(remaining)} more to reach the minimum order.`;

  } else {
    progressText.textContent =
      "🎉 Minimum order reached! You can checkout.";
  }

  checkoutBtn.disabled = subtotal < MINIMUM_ORDER;
}

// Search fruits
document.getElementById("searchInput")
  .addEventListener("input", event => {

    searchTerm = event.target.value
      .toLowerCase()
      .trim();

    renderFruits();
  });

// Category filters
document.getElementById("filters")
  .addEventListener("click", event => {

    const button = event.target.closest(".filter");

    if (!button) return;

    document.querySelectorAll(".filter").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    activeCategory = button.dataset.category;

    renderFruits();
  });

// WhatsApp checkout
document.getElementById("checkoutForm")
  .addEventListener("submit", event => {

    event.preventDefault();

    const subtotal = getSubtotal();

    if (subtotal < MINIMUM_ORDER) {
      showToast(
        `Minimum order is ${money(MINIMUM_ORDER)}.`
      );
      return;
    }

    const name = document
      .getElementById("customerName")
      .value.trim();

    const phone = document
      .getElementById("customerPhone")
      .value.trim();

    const address = document
      .getElementById("customerAddress")
      .value.trim();

    if (
      !name ||
      !/^[0-9]{10}$/.test(phone) ||
      !address
    ) {
      showToast("Please enter valid customer details.");
      return;
    }

    const orderLines = Object.entries(cart).map(
      ([id, quantity]) => {

        const fruit = fruits.find(
          item => item.id === Number(id)
        );

        return `${fruit.name} x ${quantity} (${money(
          fruit.price * quantity
        )})`;
      }
    );

    const message = `
🍃 *NEW ORDER - GUPTA FRUIT CENTER*

👤 *Customer:* ${name}
📞 *Phone:* ${phone}
📍 *Address:* ${address}

🛒 *ORDER DETAILS*
${orderLines.join("\n")}

------------------------
*Subtotal: ${money(subtotal)}*
*Delivery: FREE (subject to address confirmation)*
*TOTAL: ${money(subtotal)}*


Please confirm availability and delivery.

Thank you! 🍎
`;

    const whatsappURL =
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");
  });

// Current year
document.getElementById("year").textContent =
  new Date().getFullYear();

// Load live fruits when website opens
loadFruits();
