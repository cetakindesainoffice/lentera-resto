import { fail, handleApiError, ok } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("UNAUTHORIZED", "Belum login", 401);
    return ok({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
