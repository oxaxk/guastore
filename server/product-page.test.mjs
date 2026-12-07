import assert from 'node:assert/strict';
import test from 'node:test';
import { receiveProductPage } from '../api/product-page/[sku].mjs';
import { canonicalPath, productStructuredData, SHOP_ORIGIN } from '../src/lib/seo.mjs';
import { CATALOG, validateCheckoutCart } from './checkout-policy.mjs';
import { renderPageHead } from './page-head.mjs';

const shell = '<html><head></head><body><div id="root"></div></body></html>';
const readShell = async () => shell;
const pageData = html => JSON.parse(/type="application\/ld\+json">([^<]+)/.exec(html)[1]);

test('SEO routes resolve to their own paths, and aliases use canonical product pages', () => {
  for (const path of ['/', '/shop', '/about', '/contact', '/how-to', '/legal/versand', '/legal/widerruf']) {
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
      const data = pageData(html);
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
      assert.deepEqual(data.offers.shippingDetails, {
        '@type': 'OfferShippingDetails',
        hasShippingService: { '@id': pageData(renderPageHead(shell, '/legal/versand')).hasShippingService['@id'] },
      });
      assert.deepEqual(data.offers.hasMerchantReturnPolicy, {
        '@id': pageData(renderPageHead(shell, '/legal/widerruf')).hasMerchantReturnPolicy['@id'],
      });
    }
  });
}

test('the published German shipping conditions use quantity and match checkout', () => {
  const service = pageData(renderPageHead(shell, '/legal/versand')).hasShippingService;
  assert.equal(service['@type'], 'ShippingService');
  const { shippingConditions } = service;
  assert.equal(shippingConditions.length, 2);
  for (const condition of shippingConditions) {
    assert.equal(condition.shippingDestination.addressCountry, 'DE');
    assert.equal(condition.shippingRate.currency, 'EUR');
    assert.equal(condition.orderValue, undefined);
  }
  const combinations = [
    { 'the-steel': 1 }, { 'the-jade': 1 }, { 'the-steel': 2 },
    { 'the-jade': 2 }, { 'the-steel': 1, 'the-jade': 1 }, { 'the-steel': 2, 'the-jade': 1 },
  ];
  for (const volumes of combinations) {
    const items = Object.entries(volumes).map(([sku, quantity]) => ({ sku, quantity }));
    const cart = validateCheckoutCart({ items }, { 'the-steel': 2, 'the-jade': 2 });
    const count = items.reduce((total, item) => total + item.quantity, 0);
    const matches = shippingConditions.filter(({ numItems }) =>
      count >= (numItems.minValue ?? 0) && count <= (numItems.maxValue ?? Infinity));
    assert.equal(matches.length, 1);
    assert.equal(Math.round(matches[0].shippingRate.value * 100), cart.shippingCents);
  }
});

test('the return policy links to the withdrawal terms with separate time limits', () => {
  const shop = pageData(renderPageHead(shell, '/legal/widerruf'));
  const returns = shop.hasMerchantReturnPolicy;
  assert.equal(shop['@type'], 'OnlineStore');
  assert.equal(returns['@type'], 'MerchantReturnPolicy');
  assert.equal(returns.merchantReturnLink, `${SHOP_ORIGIN}/legal/widerruf`);
  assert.match(returns.description, /14 Tagen ab Erhalt/);
  assert.match(returns.description, /14 Tage ab Erklärung/);
  assert.match(returns.description, /unmittelbaren Rücksendekosten, sofern im Einzelfall nichts anderes vereinbart/);
  assert.equal(returns.merchantReturnDays, undefined);
  assert.equal(returns.returnShippingFeesAmount, undefined);
});

test('the HTML endpoint serves only the two purchaseable product routes', async () => {
  const readInventory = async () => assert.fail('Should not read inventory');
  const url = `${SHOP_ORIGIN}/api/product-page`;
  const rose = await receiveProductPage(new Request(`${url}/the-rose`), { readShell, readInventory });
  const post = await receiveProductPage(new Request(`${url}/the-jade`, { method: 'POST' }), { readShell, readInventory });
  assert.equal(rose.status, 404);
  assert.equal(post.status, 405);
});
