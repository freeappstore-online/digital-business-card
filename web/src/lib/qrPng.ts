import { encode } from 'uqr';

const QUIET_ZONE = 4;
const TARGET_PX = 1024;

/** Render a QR code to a PNG blob (black on white, with a quiet zone). */
export function qrPngBlob(value: string): Promise<Blob> {
  const { data, size } = encode(value, { ecc: 'M', border: 0 });
  const modules = size + QUIET_ZONE * 2;
  const scale = Math.max(1, Math.floor(TARGET_PX / modules));
  const canvas = document.createElement('canvas');
  canvas.width = modules * scale;
  canvas.height = modules * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas is not available'));

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (data[y][x]) {
        ctx.fillRect((x + QUIET_ZONE) * scale, (y + QUIET_ZONE) * scale, scale, scale);
      }
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

export async function downloadQrPng(value: string, name: string): Promise<void> {
  const blob = await qrPngBlob(value);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
  anchor.href = url;
  anchor.download = `${slug}-qr.png`;
  anchor.click();
  URL.revokeObjectURL(url);
}
