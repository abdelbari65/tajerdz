"use client";
// Shrink a photo in the browser before upload: max side 1400px, WebP (or JPEG), ~80% quality.
// Phone photos of 3–8 MB become ~150–400 KB, so the store opens fast on mobile data.
export async function shrink(file, max = 1400) {
  if (!file || !/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) || file.size < 250e3) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const webp = await new Promise(r => c.toBlob(r, "image/webp", 0.8));
    const blob = webp && webp.type === "image/webp" ? webp : await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + "." + ext, { type: blob.type });
  } catch { return file; }
}
