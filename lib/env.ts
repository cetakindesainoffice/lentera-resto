import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Read a server-side variable from `process.env` first (Next dev / Node),
 * then from the Cloudflare Worker bindings (OpenNext preview and production).
 */
export function getServerEnv(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;

  try {
    const { env } = getCloudflareContext();
    const value = (env as Record<string, unknown>)[name];
    if (typeof value === "string" && value.length > 0) return value;
  } catch {
    // Not running inside a Cloudflare Worker context.
  }

  return undefined;
}
