/**
 * Normalize unknown errors to a string message for UI display.
 */

const FALLBACK = "Something went wrong.";

export function getErrorMessage(error: unknown): string {
  if (error == null) return FALLBACK;
  if (typeof error === "string") return error || FALLBACK;
  if (error instanceof Error) return error.message || FALLBACK;
  try {
    const msg = String(error);
    return msg || FALLBACK;
  } catch {
    return FALLBACK;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
