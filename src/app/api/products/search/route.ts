import type { NextRequest } from "next/server";

import { errorResponse } from "@/lib/apiErrors";
import { OpenFoodFactsError, searchProducts } from "@/services/openFoodFacts";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const query = params.get("q") ?? "";
  const categoryId = params.get("category") ?? undefined;
  const page = Number(params.get("page") ?? "1") || 1;

  try {
    const result = await searchProducts({ query, categoryId, page });
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=600" },
    });
  } catch (err) {
    if (err instanceof OpenFoodFactsError) return errorResponse(err.code, err.status);
    console.error("[api/products/search] unexpected error", err);
    return errorResponse("UNKNOWN", 500);
  }
}
