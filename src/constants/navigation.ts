import type { NavItem } from '@/types/catalog';

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Shop', href: '/shop', hasMegaMenu: true },
  { label: 'Collections', href: '/collections' },
  { label: 'Our Story', href: '/about' },
  { label: 'Visit Store', href: '/visit-store' },
];

export const FOOTER_SHOP_LINKS = [
  { label: 'All Sarees', href: '/shop' },
  { label: 'Silk Sarees', href: '/shop?category=silk' },
  { label: 'Cotton Sarees', href: '/shop?category=cotton' },
  { label: 'Bridal Sarees', href: '/shop?category=bridal' },
  { label: 'Designer Sarees', href: '/shop?category=designer' },
  { label: 'Traditional Sarees', href: '/shop?category=traditional' },
] as const;

export const FOOTER_HOUSE_LINKS = [
  { label: 'Our Story', href: '/about' },
  { label: 'Collections', href: '/collections' },
  { label: 'Visit Store', href: '/visit-store' },
  { label: 'Contact', href: '/contact' },
  { label: 'My Account', href: '/account' },
] as const;

export const FOOTER_POLICY_LINKS = [
  { label: 'Privacy Policy (Pending Legal)', href: '/about#policies' },
  { label: 'Terms of Service (Pending Legal)', href: '/about#policies' },
  { label: 'Shipping & Delivery (Pending Legal)', href: '/about#policies' },
  { label: 'Returns & Exchanges (Pending Legal)', href: '/about#policies' },
  { label: 'Grievance Officer (Pending Legal)', href: '/contact' },
] as const;
