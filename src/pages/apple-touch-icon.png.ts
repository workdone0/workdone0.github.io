// The icon phones use when the site is saved to the home screen, made from the favicon.
import sharp from 'sharp';
import icon from '../../public/favicon.svg?raw';

export async function GET() {
  const png = await sharp(Buffer.from(icon)).resize(180, 180, { kernel: 'nearest' }).png({ palette: true }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
