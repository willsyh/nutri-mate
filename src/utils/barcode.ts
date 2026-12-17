const GTIN_LENGTHS = new Set([8, 12, 13, 14]);

export function cleanBarcode(input: string): string {
  return input.replace(/[\s-]/g, "");
}

/** GS1 mod-10 check digit validation for EAN-8, UPC-A, EAN-13 and GTIN-14. */
function hasValidCheckDigit(code: string): boolean {
  const digits = code.split("").map(Number);
  const check = digits.pop()!;
  let sum = 0;
  // weights alternate 3,1,3,1... starting from the digit right before the check digit
  for (let i = digits.length - 1, w = 3; i >= 0; i--, w = w === 3 ? 1 : 3) {
    sum += digits[i] * w;
  }
  return (10 - (sum % 10)) % 10 === check;
}

export type BarcodeValidation =
  | { valid: true; code: string }
  | { valid: false; reason: string };

export function validateBarcode(input: string): BarcodeValidation {
  const code = cleanBarcode(input);
  if (!code) return { valid: false, reason: "Enter the numbers printed under the barcode." };
  if (!/^\d+$/.test(code)) return { valid: false, reason: "Barcodes contain digits only." };
  if (!GTIN_LENGTHS.has(code.length)) {
    return { valid: false, reason: "Barcodes are 8, 12, 13 or 14 digits long." };
  }
  if (!hasValidCheckDigit(code)) {
    return {
      valid: false,
      reason: "This barcode doesn't look right. Check the digits and try again.",
    };
  }
  return { valid: true, code };
}
