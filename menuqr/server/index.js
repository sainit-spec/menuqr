import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { db, id } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function getRestaurantBySlug(data, slug) {
  return data.restaurants.find((r) => r.slug === slug);
}

// ---------- Restaurants ----------

app.post("/api/restaurants", (req, res) => {
  const { name, owner_name, phone } = req.body;
  let { slug } = req.body;

  if (!name || !owner_name || !phone) {
    return res.status(400).json({ error: "name, owner_name and phone are required" });
  }

  slug = slugify(slug || name);
  if (!slug) return res.status(400).json({ error: "Could not derive a valid slug" });

  const data = db.read();
  if (getRestaurantBySlug(data, slug)) {
    return res.status(409).json({ error: `Slug "${slug}" is already taken. Try another.` });
  }

  const restaurant = {
    id: id(),
    name,
    slug,
    owner_name,
    phone,
    created_at: new Date().toISOString(),
  };

  db.write((d) => {
    d.restaurants.push(restaurant);
  });

  res.status(201).json(restaurant);
});

app.get("/api/restaurants/:slug", (req, res) => {
  const data = db.read();
  const restaurant = getRestaurantBySlug(data, req.params.slug);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
  res.json(restaurant);
});

// ---------- Menu items ----------

app.get("/api/restaurants/:slug/menu-items", (req, res) => {
  const data = db.read();
  const restaurant = getRestaurantBySlug(data, req.params.slug);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
  const items = data.menu_items
    .filter((m) => m.restaurant_id === restaurant.id)
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  res.json(items);
});

app.post("/api/restaurants/:slug/menu-items", (req, res) => {
  const { name, description, price, category, image_url, available } = req.body;
  if (!name || price === undefined || !category) {
    return res.status(400).json({ error: "name, price and category are required" });
  }

  const data = db.read();
  const restaurant = getRestaurantBySlug(data, req.params.slug);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });

  const item = {
    id: id(),
    restaurant_id: restaurant.id,
    name,
    description: description || "",
    price: Number(price),
    category,
    image_url: image_url || "",
    available: available !== undefined ? !!available : true,
    created_at: new Date().toISOString(),
  };

  db.write((d) => {
    d.menu_items.push(item);
  });

  res.status(201).json(item);
});

app.put("/api/menu-items/:itemId", (req, res) => {
  const { itemId } = req.params;
  const updates = req.body;

  const result = db.write((d) => {
    const item = d.menu_items.find((m) => m.id === itemId);
    if (!item) return null;
    Object.assign(item, {
      ...("name" in updates ? { name: updates.name } : {}),
      ...("description" in updates ? { description: updates.description } : {}),
      ...("price" in updates ? { price: Number(updates.price) } : {}),
      ...("category" in updates ? { category: updates.category } : {}),
      ...("image_url" in updates ? { image_url: updates.image_url } : {}),
      ...("available" in updates ? { available: !!updates.available } : {}),
    });
    return item;
  });

  if (!result) return res.status(404).json({ error: "Menu item not found" });
  res.json(result);
});

app.delete("/api/menu-items/:itemId", (req, res) => {
  const { itemId } = req.params;
  const existed = db.write((d) => {
    const idx = d.menu_items.findIndex((m) => m.id === itemId);
    if (idx === -1) return false;
    d.menu_items.splice(idx, 1);
    return true;
  });
  if (!existed) return res.status(404).json({ error: "Menu item not found" });
  res.status(204).end();
});

// ---------- Orders ----------

function attachItems(data, order) {
  return {
    ...order,
    items: data.order_items.filter((oi) => oi.order_id === order.id),
  };
}

app.get("/api/restaurants/:slug/orders", (req, res) => {
  const data = db.read();
  const restaurant = getRestaurantBySlug(data, req.params.slug);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });

  const orders = data.orders
    .filter((o) => o.restaurant_id === restaurant.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((o) => attachItems(data, o));

  res.json(orders);
});

app.get("/api/orders/:orderId", (req, res) => {
  const data = db.read();
  const order = data.orders.find((o) => o.id === req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(attachItems(data, order));
});

app.post("/api/restaurants/:slug/orders", (req, res) => {
  const { table_number, items } = req.body;
  if (!table_number || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "table_number and a non-empty items array are required" });
  }

  const data = db.read();
  const restaurant = getRestaurantBySlug(data, req.params.slug);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });

  const order = {
    id: id(),
    restaurant_id: restaurant.id,
    table_number: String(table_number),
    status: "pending",
    created_at: new Date().toISOString(),
  };

  const orderItems = items.map((it) => ({
    id: id(),
    order_id: order.id,
    menu_item_id: it.menu_item_id,
    name: it.name,
    price: Number(it.price),
    quantity: Number(it.quantity) || 1,
  }));

  db.write((d) => {
    d.orders.push(order);
    d.order_items.push(...orderItems);
  });

  res.status(201).json({ ...order, items: orderItems });
});

const VALID_STATUSES = ["pending", "preparing", "ready", "completed"];

app.put("/api/orders/:orderId/status", (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${VALID_STATUSES.join(", ")}` });
  }

  const result = db.write((d) => {
    const order = d.orders.find((o) => o.id === req.params.orderId);
    if (!order) return null;
    order.status = status;
    return order;
  });

  if (!result) return res.status(404).json({ error: "Order not found" });
  res.json(result);
});

// ---------- Serve built client in production ----------

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(distPath, "index.html"), (err) => {
    if (err) next();
  });
});

app.listen(PORT, () => {
  console.log(`MenuQR API server running on http://localhost:${PORT}`);
});
