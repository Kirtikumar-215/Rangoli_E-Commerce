import Link from 'next/link';
import {
  FOOTER_HOUSE_LINKS,
  FOOTER_POLICY_LINKS,
  FOOTER_SHOP_LINKS,
} from '@/constants/navigation';
import { SITE_CONFIG } from '@/config/site';
import { Container } from '@/components/ui/container';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      data-slot="footer"
      className="on-dark border-t border-gold/30 bg-burgundy-deep text-ivory"
    >
      <Container className="py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-4">
            <p className="font-serif text-3xl tracking-[0.26em] text-ivory">RANGOLI</p>
            <p className="max-w-sm text-sm leading-relaxed text-ivory/75">
              A contemporary Indian saree house uniting timeless woven craft with calm,
              modern retail presentation across online and physical store channels.
            </p>
            <div className="space-y-1 pt-2 text-xs text-ivory/70">
              <p>{SITE_CONFIG.storeInfo.addressPlaceholder}</p>
              <p>{SITE_CONFIG.storeInfo.hoursPlaceholder}</p>
              <p>{SITE_CONFIG.storeInfo.phonePlaceholder}</p>
              <p>{SITE_CONFIG.storeInfo.emailPlaceholder}</p>
            </div>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2">
            <h2 className="mb-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold">
              Shop
            </h2>
            <ul className="space-y-2.5 text-sm text-ivory/80">
              {FOOTER_SHOP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* House */}
          <div className="lg:col-span-2">
            <h2 className="mb-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold">
              The House
            </h2>
            <ul className="space-y-2.5 text-sm text-ivory/80">
              {FOOTER_HOUSE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Social Placeholder */}
          <div className="lg:col-span-4">
            <h2 className="mb-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold">
              Policies &amp; Governance
            </h2>
            <ul className="space-y-2.5 text-sm text-ivory/80">
              {FOOTER_POLICY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-ivory/15 pt-4 text-xs text-ivory/65">
              {SITE_CONFIG.socials.note}
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-ivory/15 pt-6 text-xs text-ivory/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {SITE_CONFIG.brandName}. All currency displayed in INR (&#8377;).
          </p>
          <p>Preview Mode — Legal, GST, client media &amp; store details pending approval.</p>
        </div>
      </Container>
    </footer>
  );
}
