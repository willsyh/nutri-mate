import type { ApiErrorBody, ProductErrorCode } from "@/types/product";

/** User-facing copy for every error code. Raw upstream errors never reach the UI. */
export const ERROR_MESSAGES: Record<ProductErrorCode, string> = {
  INVALID_BARCODE: "That barcode doesn't look valid. Check the digits and try again.",
  NOT_FOUND: "Unable to find this product. Try searching by name.",
  INVALID_QUERY: "Type at least 2 characters to search.",
  API_UNAVAILABLE: "The food database isn't responding right now. Try again in a moment.",
  NETWORK: "You seem to be offline. Check your connection and try again.",
  UNKNOWN: "Something went wrong. Try again.",
};

export function errorResponse(code: ProductErrorCode, status: number) {
  const body: ApiErrorBody = { error: { code, message: ERROR_MESSAGES[code] } };
  return Response.json(body, { status });
}
