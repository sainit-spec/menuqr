import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, "data.json");

const DEFAULT_DATA = {
  restaurants: [],
  menu_items: [],
  orders: [],
  order_items: [],
};

function load() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DATA, null, 2));
  }
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  try {
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function save(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Simple in-process write queue isn't necessary for a single-process demo
// server, but we always re-load before writing to avoid clobbering data
// if the file was edited externally.
export const db = {
  read() {
    return load();
  },
  write(mutator) {
    const data = load();
    const result = mutator(data);
    save(data);
    return result;
  },
};

export function id() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
