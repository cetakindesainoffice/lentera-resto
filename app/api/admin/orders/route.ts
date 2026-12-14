import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, jakartaDateKey } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const url = new URL(request.url);
    const statuses = url.searchParams.getAll("status");
    const paymentStatus = url.searchParams.getAll("status_bayar");
    const date = url.searchParams.get("date")?.replace(/-/g, "");
    const query = url.searchParams.get("q")?.toLowerCase();
    const limit = Math.min(200, Number(url.searchParams.get("limit") ?? 100));

    const db = getDb();
    const orders = db.orders
      .filter((order) => (statuses.length ? statuses.includes(order.status) : true))
      .filter((order) =>
        paymentStatus.length ? paymentStatus.includes(order.payment.status) : true,
      )
      .filter((order) => (date ? jakartaDateKey(new Date(order.createdAt)) === date : true))
      .filter((order) =>
        query
          ? order.number.toLowerCase().includes(query) ||
            order.tableNumber.toLowerCase().includes(query)
          : true,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map(serializeOrder);

    return ok(orders, 200, { total: orders.length });
  } catch (error) {
    return handleApiError(error);
  }
}
