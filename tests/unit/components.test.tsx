import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, beforeEach } from 'vitest';
import { ProductCard } from '@/components/products/product-card';
import { PriceDisplay } from '@/components/ui/price-display';
import { Progressive3DViewer } from '@/components/3d/progressive-3d-viewer';
import { detectWebGLCapability } from '@/components/3d/webgl-detection';
import { SAMPLE_NEW_ARRIVALS } from '@/constants/preview-catalog';
import { useUiPreviewStore } from '@/lib/store';

describe('Design system & commerce components', () => {
  beforeEach(() => {
    useUiPreviewStore.setState({
      wishlistIds: [],
      cartItems: [],
      cartSummary: null,
      cartRevalidating: false,
      mobileMenuOpen: false,
      cartDrawerOpen: false,
      searchOpen: false,
      quickViewProductId: null,
    });
  });

  it('renders INR price and discount percentage in PriceDisplay', () => {
    render(<PriceDisplay pricePaise={2450000} mrpPaise={2850000} />);
    expect(screen.getByText('₹24,500')).toBeInTheDocument();
    expect(screen.getByText('₹28,500')).toBeInTheDocument();
    expect(screen.getByText('14% off')).toBeInTheDocument();
  });

  it('toggles wishlist state and opens quick view from ProductCard', () => {
    const product = SAMPLE_NEW_ARRIVALS[0]!;
    render(<ProductCard product={product} />);

    const wishlistBtn = screen.getByRole('button', {
      name: new RegExp(`Save ${product.name} to wishlist`, 'i'),
    });
    expect(wishlistBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wishlistBtn);
    expect(useUiPreviewStore.getState().wishlistIds).toContain(product.id);
    expect(
      screen.getByRole('button', {
        name: new RegExp(`Remove ${product.name} from wishlist`, 'i'),
      }),
    ).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /quick view/i }));
    expect(useUiPreviewStore.getState().quickViewProductId).toBe(product.id);
  });

  it('falls back cleanly to 2D editorial view when WebGL 2 is unavailable', () => {
    expect(detectWebGLCapability().supported).toBe(false);

    render(
      <Progressive3DViewer
        posterSrc="/images/banners/hero-editorial-desktop.jpg"
        posterAlt="Sample saree poster"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /check 3d capability/i }));
    expect(screen.getByText(/2d editorial view active/i)).toBeInTheDocument();
    expect(screen.getByText(/requires webgl 2/i)).toBeInTheDocument();
  });
});
