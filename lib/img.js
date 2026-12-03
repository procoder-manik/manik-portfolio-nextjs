/* Uploads live on Cloudinary at full size (some screenshots are several megabytes). This asks Cloudinary for a copy
   in a modern format, compressed and no wider than needed. Other addresses, and ones already resized, pass through. */
export function sized(src, width = 800) {
  if (typeof src !== 'string') return src;
  return src.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/)/, (m, base, v) => `${base}f_auto,q_auto:eco,c_limit,w_${width}/${v}`);
}
