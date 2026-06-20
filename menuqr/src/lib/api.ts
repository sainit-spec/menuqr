import type { MenuItem, Order, OrderStatus, Restaurant } from "./types";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = body.error || message;
    } catch {
      // ignore
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  createRestaurant: (payload: { name: string; slug?: string; owner_name: string; phone: string }) =>
    request<Restaurant>("/restaurants", { method: "POST", body: JSON.stringify(payload) }),

  getRestaurant: (slug: string) => request<Restaurant>(`/restaurants/${slug}`),

  getMenuItems: (slug: string) => request<MenuItem[]>(`/restaurants/${slug}/menu-items`),

  createMenuItem: (
    slug: string,
    payload: Omit<MenuItem, "id" | "restaurant_id" | "created_at">
  ) =>
    request<MenuItem>(`/restaurants/${slug}/menu-items`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateMenuItem: (itemId: string, payload: Partial<MenuItem>) =>
    request<MenuItem>(`/menu-items/${itemId}`, { method: "PUT", body: JSON.stringify(payload) }),

  deleteMenuItem: (itemId: string) => request<void>(`/menu-items/${itemId}`, { method: "DELETE" }),

  getOrders: (slug: string) => request<Order[]>(`/restaurants/${slug}/orders`),

  getOrder: (orderId: string) => request<Order>(`/orders/${orderId}`),

  createOrder: (
    slug: string,
    payload: { table_number: string; items: { menu_item_id: string; name: string; price: number; quantity: number }[] }
  ) =>
    request<Order>(`/restaurants/${slug}/orders`, { method: "POST", body: JSON.stringify(payload) }),

  updateOrderStatus: (orderId: string, status: OrderStatus) =>
    request<Order>(`/orders/${orderId}/status`, { method: "PUT", body: JSON.stringify({ status }) }),
};

export { ApiError };
