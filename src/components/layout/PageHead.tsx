import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SHOP_ORIGIN, STRUCTURED_DATA_ID, canonicalPath, merchantPolicyStructuredData, productStructuredData } from '../../lib/seo.mjs';

export default function PageHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = canonicalPath(pathname);
    const href = path && `${SHOP_ORIGIN}${path}`;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical?.getAttribute('href') === href) return;

    canonical?.remove();
    document.getElementById(STRUCTURED_DATA_ID)?.remove();
    if (!href) return;

    const link = document.createElement('link');
    link.rel = 'canonical';
    link.href = href;
    document.head.append(link);

    const data = productStructuredData(path.split('/').pop(), undefined) ?? merchantPolicyStructuredData(path);
    if (data) {
      const script = document.createElement('script');
      script.id = STRUCTURED_DATA_ID;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(data);
      document.head.append(script);
    }
  }, [pathname]);

  return null;
}
