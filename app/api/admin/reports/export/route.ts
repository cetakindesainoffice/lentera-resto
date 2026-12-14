import { fail, handleApiError } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { jakartaDateKey, loadDatabase } from "@/lib/db";
import { buildReportExport, buildReportPdf, buildReportXlsx, reportFileName } from "@/lib/report-export";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);

    const url = new URL(request.url);
    const today = jakartaDateKey();
    const rawFrom = url.searchParams.get("from");
    const rawTo = url.searchParams.get("to");
    const from = rawFrom && DATE_PATTERN.test(rawFrom) ? rawFrom : today;
    const to = rawTo && DATE_PATTERN.test(rawTo) ? rawTo : today;
    const format = url.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";

    const data = buildReportExport(await loadDatabase(), from, to);
    const body = format === "pdf" ? buildReportPdf(data) : buildReportXlsx(data);

    return new Response(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type":
          format === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${reportFileName(from, to, format)}"`,
        "Content-Length": String(body.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
