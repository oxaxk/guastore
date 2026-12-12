import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import RitualCarousel from '@/components/shop/RitualCarousel';
import { PRODUCTS } from '@/lib/catalogue.mjs';
import { FREE_SHIPPING_STONE_COUNT, SHIPPING_DE_CENTS, formatPrice } from '@/lib/commerce';
import './Home.css';

const stones = [
  { sku: 'the-steel', theme: 'steel' },
  { sku: 'the-jade', theme: 'jade' },
] as const;

export default function Home() {
  const [stoneTheme, setStoneTheme] = useState<(typeof stones)[number]['theme']>('steel');
  const shipping = formatPrice(SHIPPING_DE_CENTS / 100);

  return (
    <div className="storefront" data-finish={stoneTheme}>
      <div className="storefront__delivery">
        <Link to="/legal/versand">Kostenloser Versand in Deutschland ab {FREE_SHIPPING_STONE_COUNT} Steinen</Link>
      </div>

      <section className="storefront__wrap storefront__hero" aria-labelledby="storefront-title">
        <div className="storefront__intro">
          <h1 id="storefront-title">Gua Sha für jeden Tag.</h1>
          <p>Zwei Varianten für deine Gesichtsmassage.</p>
          <Link className="storefront__button" to="/shop">Zum Shop</Link>
        </div>

        <div id="steine" className="storefront__pair" aria-label="Gua Sha im Vergleich">
          {stones.map(stone => {
            const product = PRODUCTS[stone.sku];
            return (
              <article className={`storefront__stone storefront__stone--${stone.theme}`} key={stone.sku}>
                <button
                  className="storefront__visual"
                  type="button"
                  aria-label={`${product.name} hervorheben`}
                  aria-pressed={stoneTheme === stone.theme}
                  onClick={() => setStoneTheme(stone.theme)}
                >
                  <img src={product.image} alt="" decoding="async" fetchPriority="high" />
                </button>
                <div className="storefront__product">
                  <div>
                    <h2>{product.name}</h2>
                    <p className="storefront__price">{formatPrice(product.unitAmount / 100)}</p>
                  </div>
                  <Link to={`/shop/product/${stone.sku}`} aria-label={`${product.name} ansehen`}>
                    Ansehen <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
          <p className="storefront__pair-note">
            Einzelversand in Deutschland {shipping}.
            <Link to="/shop/product/the-rose">Rosenquarz · Ausverkauft</Link>
          </p>
        </div>
      </section>

      <section className="storefront__method" aria-labelledby="storefront-method">
        <div className="storefront__wrap">
          <header className="storefront__section-head">
            <div>
              <h2 id="storefront-method">So benutzt du Gua Sha</h2>
              <p>Mit leichtem Druck über gereinigte, eingeölte Haut streichen.</p>
            </div>
            <Link className="storefront__text-link" to="/how-to">
              Zur Anleitung <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <RitualCarousel />
        </div>
      </section>

      <section className="storefront__wrap storefront__service" aria-labelledby="storefront-service">
        <h2 id="storefront-service">Versand & Rückgabe</h2>
        <div className="storefront__policy">
          <h3>Deutschland-Versand</h3>
          <p>Ein Stein kostet {shipping} Versand. Ab {FREE_SHIPPING_STONE_COUNT} Steinen liefern wir versandkostenfrei, auch wenn du Steel und Jade kombinierst.</p>
          <Link className="storefront__text-link" to="/legal/versand">Versandbedingungen</Link>
        </div>
        <div className="storefront__policy">
          <h3>Widerruf</h3>
          <p>Du kannst innerhalb von 14 Tagen ab Erhalt der Ware widerrufen.</p>
          <Link className="storefront__text-link" to="/legal/widerruf">Widerrufsbelehrung</Link>
        </div>
      </section>
    </div>
  );
}
