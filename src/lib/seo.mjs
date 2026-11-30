import { PRODUCTS } from './catalogue.mjs';

export const SHOP_ORIGIN = 'https://guasha-shop.de';
export const STRUCTURED_DATA_ID = 'gua-product-data';
export const STATIC_CANONICALS = Object.freeze({
  '/': 'home',
  '/shop': 'shop',
  '/how-to': 'how-to',
  '/about': 'about',
  '/contact': 'contact',
  '/shop/product/the-rose': 'the-rose',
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
    };
  }
  return data;
}
