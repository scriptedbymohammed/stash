import {
  AIProviderConfigurationError,
  AIProviderRequestError,
  extractProjectImport,
  getAIProviderConfig
} from "@/lib/project-import-ai";
import {
  checkProjectImportRateLimit,
  ProjectImportRateLimitError
} from "@/lib/project-import-rate-limit";
import { ProjectImportValidationError } from "@/lib/project-import-contract";

export const runtime = "nodejs";
export const maxDuration = 70;

const maximumFileBytes = 200 * 1024;

function errorResponse(message: string, status: number, headers?: HeadersInit): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json({ error: message }, {
    status,
    headers: responseHeaders
  });
}

function tooManyRequests(reset: number): Response {
  const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
  return errorResponse(
    "Too many import requests. Please wait before trying again.",
    429,
    { "Retry-After": String(retryAfter) }
  );
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return errorResponse("Cross-origin project imports are not allowed.", 403);
  }
  let rateLimit: Awaited<ReturnType<typeof checkProjectImportRateLimit>>;
  try {
    rateLimit = await checkProjectImportRateLimit("import", request);
  } catch (error) {
    if (error instanceof ProjectImportRateLimitError) return errorResponse(error.message, 503);
    throw error;
  }
  if (!rateLimit.success) return tooManyRequests(rateLimit.reset);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maximumFileBytes + 64 * 1024) {
    return errorResponse("The Markdown file must be 200 KB or smaller.", 413);
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data")) {
    return errorResponse("Upload a Markdown file using the file field.", 415);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("The uploaded form could not be read.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return errorResponse("Choose a Markdown file to import.", 400);
  }
  if (!/\.(md|markdown)$/i.test(file.name)) {
    return errorResponse("Choose a .md or .markdown file.", 415);
  }
  if (file.size > maximumFileBytes) {
    return errorResponse("The Markdown file must be 200 KB or smaller.", 413);
  }

  const markdown = await file.text();
  if (!markdown.trim()) return errorResponse("The Markdown file is empty.", 400);

  try {
    const config = getAIProviderConfig();
    const draft = await extractProjectImport(markdown, config);
    return Response.json({ draft }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AIProviderConfigurationError) return errorResponse(error.message, 503);
    if (error instanceof AIProviderRequestError) return errorResponse(error.message, error.statusCode);
    if (error instanceof ProjectImportValidationError) return errorResponse(error.message, 422);
    console.error("Markdown project import failed due to an unexpected error.");
    return errorResponse("The project draft could not be generated. Please try again.", 500);
  }
}
