import type { NextRequest } from "next/server";

import { errorResponse } from "@/lib/apiErrors";
import { getProductByBarcode, OpenFoodFactsError } from "@/services/openFoodFacts";
import { validateBarcode } from "@/utils/barcode";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/products/[barcode]">) {
  const { barcode } = await ctx.params;
  const check = validateBarcode(barcode);
  if (!check.valid) return errorResponse("INVALID_BARCODE", 400);

  try {
    const result = await getProductByBarcode(check.code);
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=3600" },
    });
  } catch (err) {
    if (err instanceof OpenFoodFactsError) return errorResponse(err.code, err.status);
    console.error("[api/products] unexpected error", err);
    return errorResponse("UNKNOWN", 500);
  }
}
