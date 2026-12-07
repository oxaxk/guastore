import { PRODUCTS } from './catalogue.mjs';
import { FREE_SHIPPING_STONE_COUNT, SHIPPING_DE_CENTS } from './shipping-terms.mjs';

export const SHOP_ORIGIN = 'https://guasha-shop.de';
export const STRUCTURED_DATA_ID = 'gua-product-data';
const SCHEMA = 'https://schema.org';
const SHIPPING_PATH = '/legal/versand';
const RETURNS_PATH = '/legal/widerruf';
const SHIPPING_POLICY_ID = `${SHOP_ORIGIN}${SHIPPING_PATH}#versandservice`;
const RETURN_POLICY_ID = `${SHOP_ORIGIN}${RETURNS_PATH}#rueckgabe`;

export const STATIC_CANONICALS = Object.freeze({
  '/': 'home',
  '/shop': 'shop',
  '/how-to': 'how-to',
  '/about': 'about',
  '/contact': 'contact',
  '/shop/product/the-rose': 'the-rose',
  [SHIPPING_PATH]: 'legal-versand',
  [RETURNS_PATH]: 'legal-widerruf',
});

export function canonicalPath(pathname) {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (Object.hasOwn(STATIC_CANONICALS, path)) return path;
  if (path === '/index') return '/';

  const sku = /^\/shop\/(?:product\/)?([^/]+)$/.exec(path)?.[1];
  if (sku && (Object.hasOwn(PRODUCTS, sku) || sku === 'the-rose')) {
    return `/shop/product/${sku}`;
  }
  return null;
}

function quantityShippingRate(range, cents) {
  return {
    '@type': 'ShippingConditions',
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'DE' },
    numItems: { '@type': 'QuantitativeValue', ...range },
    shippingRate: { '@type': 'MonetaryAmount', value: cents / 100, currency: 'EUR' },
  };
}

export function merchantPolicyStructuredData(path) {
  if (path !== SHIPPING_PATH && path !== RETURNS_PATH) return null;
  const shop = {
    '@context': SCHEMA,
    '@type': 'OnlineStore',
    '@id': `${SHOP_ORIGIN}/#shop`,
    name: 'GUA SHOP',
    url: `${SHOP_ORIGIN}/`,
  };

  if (path === SHIPPING_PATH) {
    shop.hasShippingService = {
      '@type': 'ShippingService',
      '@id': SHIPPING_POLICY_ID,
      name: 'Versand innerhalb Deutschlands',
      shippingConditions: [
        quantityShippingRate({ maxValue: FREE_SHIPPING_STONE_COUNT - 1 }, SHIPPING_DE_CENTS),
        quantityShippingRate({ minValue: FREE_SHIPPING_STONE_COUNT }, 0),
      ],
    };
  } else {
    shop.hasMerchantReturnPolicy = {
      '@type': 'MerchantReturnPolicy',
      '@id': RETURN_POLICY_ID,
      merchantReturnLink: `${SHOP_ORIGIN}${RETURNS_PATH}`,
      description: 'Verbraucher können den Vertrag binnen 14 Tagen ab Erhalt der Ware widerrufen. Anschließend haben sie bis zu 14 Tage ab Erklärung des Widerrufs für die Rücksendung oder Übergabe. Sie tragen die unmittelbaren Rücksendekosten, sofern im Einzelfall nichts anderes vereinbart wurde.',
    };
  }
  return shop;
}

export function productStructuredData(sku, available) {
  if (!Object.hasOwn(PRODUCTS, sku)) return null;
  const product = PRODUCTS[sku];
  const url = `${SHOP_ORIGIN}/shop/product/${sku}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: [`${SHOP_ORIGIN}${product.image}`],
    sku,
    url,
  };
  if (Number.isSafeInteger(available) && available >= 0) {
    data.offers = {
      '@type': 'Offer',
      url,
      price: (product.unitAmount / 100).toFixed(2),
      priceCurrency: 'EUR',
      availability: available > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        hasShippingService: { '@id': SHIPPING_POLICY_ID },
      },
      hasMerchantReturnPolicy: { '@id': RETURN_POLICY_ID },
    };
  }
  return data;
}
