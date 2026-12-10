import QRCode from 'qrcode';
export const publicUrl = (path: string) => (import.meta.env.VITE_PUBLIC_BASE_URL || location.origin).replace(/\/$/, '') + path;
export async function downloadQR(path: string, name: string, format: 'svg' | 'png' = 'svg') {
  const a = document.createElement('a'), url = publicUrl(path);
  a.href = format === 'png' ? await QRCode.toDataURL(url, { width: 640, margin: 3 }) : URL.createObjectURL(new Blob([await QRCode.toString(url, { type: 'svg', margin: 3 })], { type: 'image/svg+xml' }));
  a.download = name + '.' + format; a.click(); if (format === 'svg') setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}