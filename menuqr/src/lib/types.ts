export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  owner_name: string;
  phone: string;
  created_at: string;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  available: boolean;
  created_at: string;
}

export type OrderStatus = "pending" | "preparing" | "ready" | "completed";

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_number: string;
  status: OrderStatus;
  created_at: string;
  items: OrderItem[];
}

export interface CartLine {
  menu_item_id: string;
  name: string;
  price: number;
  quantity: number;
}
