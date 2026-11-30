import assert from 'node:assert/strict';
import test from 'node:test';
import { receiveProductPage } from '../api/product-page/[sku].mjs';
import { canonicalPath, productStructuredData, SHOP_ORIGIN } from '../src/lib/seo.mjs';
import { CATALOG, validateCheckoutCart } from './checkout-policy.mjs';

const shell = '<html><head></head><body><div id="root"></div></body></html>';
const readShell = async () => shell;

test('SEO routes resolve to their own paths, and aliases use canonical product pages', () => {
  for (const path of ['/', '/shop', '/about', '/contact', '/how-to']) {
    assert.equal(canonicalPath(path), path);
  }
  for (const sku of [...Object.keys(CATALOG), 'the-rose']) {
    assert.equal(canonicalPath(`/shop/${sku}/`), `/shop/product/${sku}`);
    assert.equal(canonicalPath(`/shop/product/${sku}`), `/shop/product/${sku}`);
  }
  assert.equal(canonicalPath('/shop/unknown'), null);
  assert.equal(canonicalPath('/checkout/success'), null);
  assert.equal(productStructuredData('the-rose', 1), null);
});

for (const sku of Object.keys(CATALOG)) {
  test(`${sku} initial HTML matches checkout pricing and live availability`, async () => {
    for (const [route, stock] of [
      ['shop/product', 1],
      ['api/product-page', 0],
      ['shop', undefined],
    ]) {
      const url = `${SHOP_ORIGIN}/${route}/${sku}?sku=the-rose`;
      const response = await receiveProductPage(new Request(url), {
        readShell,
        async readInventory() {
          if (stock === undefined) throw Error('fixture lookup failed');
          return { [sku]: stock };
        },
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const html = await response.text();
      assert.match(html, new RegExp(`rel="canonical" href="${SHOP_ORIGIN}/shop/product/${sku}"`));
      const data = JSON.parse(/type="application\/ld\+json">([^<]+)/.exec(html)[1]);
      assert.equal(data.sku, sku);
      assert.equal(data.name, CATALOG[sku].name);
      if (stock === undefined) {
        assert.equal(data.offers, undefined);
        continue;
      }
      const cart = validateCheckoutCart({ items: [{ sku, quantity: 1 }] }, { [sku]: 1 });
      assert.equal(data.offers.price, (cart.subtotalCents / 100).toFixed(2));
      assert.equal(data.offers.priceCurrency, 'EUR');
      assert.equal(data.offers.availability, `https://schema.org/${stock ? 'InStock' : 'OutOfStock'}`);
    }
  });
}

test('the HTML endpoint serves only the two purchaseable product routes', async () => {
  const readInventory = async () => assert.fail('Should not read inventory');
  const url = `${SHOP_ORIGIN}/api/product-page`;
  const rose = await receiveProductPage(new Request(`${url}/the-rose`), { readShell, readInventory });
  const post = await receiveProductPage(new Request(`${url}/the-jade`, { method: 'POST' }), { readShell, readInventory });
  assert.equal(rose.status, 404);
  assert.equal(post.status, 405);
});
