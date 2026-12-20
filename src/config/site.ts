export const SITE_CONFIG = {
  brandName: 'RANGOLI',
  tagline: 'Heritage Indian Sarees & Contemporary Drapes',
  description:
    'Discover RANGOLI — a curated destination for fine Indian silk, handloom cotton, bridal, and heirloom sarees with online shopping and physical atelier experiences.',
  currency: 'INR',
  locale: 'en-IN',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://example.com',
  announcement: {
    enabled: true,
    // Configurable placeholder text — update once client approves live launch offer (Q-01 / Q-08).
    message: 'Preview Mode · Staging Credentials & Client Policies Pending',
    href: '/collections',
    ctaLabel: 'Explore Collections',
  },
  storeInfo: {
    // Strictly placeholders — never fabricate real street address, phone, or hours (Q-11).
    cityPlaceholder: '[Store City — Pending Client Input]',
    addressPlaceholder: '[Flagship Store Address — Pending Client Input]',
    hoursPlaceholder: '[Opening Hours — Pending Client Input]',
    phonePlaceholder: '[Store Telephone — Pending Client Input]',
    emailPlaceholder: '[Customer Care Email — Pending Client Input]',
  },
  socials: {
    // Strictly unlinked placeholders until verified client handles are provided (Q-01).
    note: 'Official social profiles pending client confirmation.',
  },
} as const;
