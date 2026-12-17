/** Product pages live at /product?barcode=…, so the app can be exported as static files. */
export function productHref(barcode: string): string {
  return `/product?barcode=${encodeURIComponent(barcode)}`;
}
