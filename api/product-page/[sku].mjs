import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PRODUCTS } from '../../src/lib/catalogue.mjs';
import { canonicalPath } from '../../src/lib/seo.mjs';
import { readLiveInventory } from '../../server/live-inventory.mjs';
import { renderPageHead } from '../../server/page-head.mjs';

export async function receiveProductPage(request, {
  env = process.env,
  readInventory = readLiveInventory,
  readShell = () => readFile(join(process.cwd(), 'dist/_pages/shell.html'), 'utf8'),
} = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const pathname = new URL(request.url).pathname;
  const canonical = canonicalPath(pathname.replace(/^\/api\/product-page\//, '/shop/product/'));
  const sku = canonical?.split('/').pop();
  if (!sku || !Object.hasOwn(PRODUCTS, sku)) return new Response(null, { status: 404 });

  const [html, availability] = await Promise.all([
    readShell(),
    readInventory(env).catch(() => undefined),
  ]);
  return new Response(request.method === 'HEAD' ? null : renderPageHead(html, canonical, {
    sku, available: availability?.[sku],
  }), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export default { fetch: receiveProductPage };
