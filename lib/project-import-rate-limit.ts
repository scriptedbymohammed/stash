import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type ProjectImportLimitKind = "import";

export class ProjectImportRateLimitError extends Error {
  constructor(message = "The import protection service is unavailable.") {
    super(message);
    this.name = "ProjectImportRateLimitError";
  }
}

const limiters = new Map<ProjectImportLimitKind, Ratelimit>();

function getLimiter(kind: ProjectImportLimitKind): Ratelimit {
  const existing = limiters.get(kind);
  if (existing) return existing;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    throw new ProjectImportRateLimitError(
      "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in the server environment."
    );
  }

  const limiter = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(5, "1 m"),
    prefix: `stash:project-import:${kind}:v1`,
    ephemeralCache: new Map(),
    analytics: false,
    timeout: 2000
  });
  limiters.set(kind, limiter);
  return limiter;
}

export function getTrustedProjectImportClientAddress(
  request: Request,
  isVercelDeployment = process.env.VERCEL === "1"
): string {
  if (!isVercelDeployment) {
    throw new ProjectImportRateLimitError(
      "Markdown import rate limiting requires a Vercel deployment."
    );
  }
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!address || !isIP(address)) {
    throw new ProjectImportRateLimitError(
      "The trusted client IP is unavailable for this request."
    );
  }
  return address;
}

export async function checkProjectImportRateLimit(
  kind: ProjectImportLimitKind,
  request: Request
): Promise<{ success: boolean; reset: number }> {
  try {
    const identitySecret = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!identitySecret) throw new ProjectImportRateLimitError();
    const identifier = createHmac("sha256", identitySecret)
      .update(getTrustedProjectImportClientAddress(request))
      .digest("hex");
    const result = await getLimiter(kind).limit(identifier);
    if (result.reason === "timeout") throw new ProjectImportRateLimitError();
    return { success: result.success, reset: result.reset };
  } catch (error) {
    if (error instanceof ProjectImportRateLimitError) throw error;
    throw new ProjectImportRateLimitError();
  }
}
