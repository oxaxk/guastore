import { SHOP_ORIGIN, STRUCTURED_DATA_ID, productStructuredData } from '../src/lib/seo.mjs';

export function renderPageHead(html, canonical, { sku, available } = {}) {
  const data = productStructuredData(sku, available);
  const structuredData = data
    ? `\n    <script id="${STRUCTURED_DATA_ID}" type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    : '';
  return html.replace('</head>', `    <link rel="canonical" href="${SHOP_ORIGIN}${canonical}" />${structuredData}\n  </head>`);
}
