
const SUPABASE_URL = "https://xyynxqdrxvgtbaltznkz.supabase.co";

const SUPABASE_KEY = "sb_publishable_uSXT7XKODVXjumYJHk9Lsg_bmEJUbwk";

const client = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const loginBox = document.getElementById("loginBox");
const dashboard = document.getElementById("dashboard");
const fruitList = document.getElementById("fruitList");
const statusBox = document.getElementById("status");

let fruits = [];

function message(text) {
  statusBox.textContent = text;
}

async function checkSession() {
  const { data, error } = await client.auth.getSession();

  if (error) {
    message(error.message);
    return;
  }

  if (data.session) {
    loginBox.classList.add("hidden");
    dashboard.classList.remove("hidden");
    await loadFruits();
  }
}

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const { error } = await client.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    document.getElementById("loginMessage").textContent = error.message;
    return;
  }

  document.getElementById("loginMessage").textContent = "Login successful!";

  loginBox.classList.add("hidden");
  dashboard.classList.remove("hidden");

  await loadFruits();
});

async function loadFruits() {
  message("Loading fruits...");

  const { data, error } = await client
    .from("fruits")
    .select("*")
    .order("id");

  if (error) {
    message("Error: " + error.message);
    return;
  }

  fruits = data;
  renderFruits();
  updateStats();
  message("Fruit catalogue loaded successfully.");
}

function updateStats() {
  document.getElementById("totalCount").textContent = fruits.length;

  document.getElementById("stockCount").textContent =
    fruits.filter(f => f.in_stock).length;

  document.getElementById("outCount").textContent =
    fruits.filter(f => !f.in_stock).length;
}

function renderFruits() {
  fruitList.innerHTML = "";

  fruits.forEach(fruit => {
    const row = document.createElement("div");
    row.className = "fruit-row";

    const name = document.createElement("div");
    name.className = "fruit-name";
    name.textContent = `${fruit.emoji || "🍎"} ${fruit.name}`;

    const price = document.createElement("input");
    price.type = "number";
    price.min = "0";
    price.step = "0.01";
    price.value = fruit.price;
    price.setAttribute("aria-label", "Price for " + fruit.name);

    const save = document.createElement("button");
    save.textContent = "Save Price";
    save.addEventListener("click", () => savePrice(fruit.id, price.value));

    const stock = document.createElement("button");
    stock.className = "stock-btn" + (fruit.in_stock ? "" : " off");
    stock.textContent = fruit.in_stock ? "In Stock" : "Out of Stock";
    stock.addEventListener("click", () => toggleStock(fruit));

    const remove = document.createElement("button");
    remove.className = "delete-btn";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteFruit(fruit));

    row.append(name, price, save, stock, remove);
    fruitList.appendChild(row);
  });
}

async function savePrice(id, value) {
  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    message("Enter a valid price.");
    return;
  }

  const { error } = await client
    .from("fruits")
    .update({ price })
    .eq("id", id);

  if (error) {
    message("Price update failed: " + error.message);
    return;
  }

  message("Price updated successfully.");
  await loadFruits();
}

async function toggleStock(fruit) {
  const { error } = await client
    .from("fruits")
    .update({ in_stock: !fruit.in_stock })
    .eq("id", fruit.id);

  if (error) {
    message("Stock update failed: " + error.message);
    return;
  }

  message("Stock updated.");
  await loadFruits();
}

document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const newFruit = {
    name: document.getElementById("fruitName").value.trim(),
    emoji: document.getElementById("fruitEmoji").value.trim() || "🍎",
    price: Number(document.getElementById("fruitPrice").value),
    unit: document.getElementById("fruitUnit").value.trim(),
    category: document.getElementById("fruitCategory").value,
    in_stock: true
  };

  if (!newFruit.name || !Number.isFinite(newFruit.price) || newFruit.price < 0) {
    message("Enter a valid fruit name and price.");
    return;
  }

  const { error } = await client
    .from("fruits")
    .insert(newFruit);

  if (error) {
    message("Could not add fruit: " + error.message);
    return;
  }

  e.target.reset();
  document.getElementById("fruitEmoji").value = "🍎";
  document.getElementById("fruitUnit").value = "kg";

  message("New fruit added successfully.");
  await loadFruits();
});

async function deleteFruit(fruit) {
  if (!confirm(`Delete ${fruit.name}?`)) return;

  const { error } = await client
    .from("fruits")
    .delete()
    .eq("id", fruit.id);

  if (error) {
    message("Delete failed: " + error.message);
    return;
  }

  message("Fruit deleted.");
  await loadFruits();
}

document.getElementById("refreshBtn").addEventListener("click", loadFruits);

document.getElementById("logoutBtn").addEventListener("click", async () => {
  const { error } = await client.auth.signOut();

  if (error) {
    message(error.message);
    return;
  }

  dashboard.classList.add("hidden");
  loginBox.classList.remove("hidden");
  document.getElementById("password").value = "";
});

client.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT" || !session) {
    dashboard.classList.add("hidden");
    loginBox.classList.remove("hidden");
  }
});

checkSession();
