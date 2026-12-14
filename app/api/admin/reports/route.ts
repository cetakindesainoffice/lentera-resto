import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { jakartaDateKey, loadDatabase } from "@/lib/db";
import { buildDaily, buildHourly, buildSummary, buildTopMenu } from "@/lib/reports";

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const url = new URL(request.url);
    const today = jakartaDateKey();
    const from = url.searchParams.get("from") ?? today;
    const to = url.searchParams.get("to") ?? today;

    const db = await loadDatabase();
    return ok({
      periode: { from, to },
      summary: buildSummary(db, from, to),
      top_menu: buildTopMenu(db, from, to, 10),
      hourly: buildHourly(db, from, to),
      daily: buildDaily(db, from, to),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
