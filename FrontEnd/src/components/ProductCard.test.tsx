import { beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import ProductCard from '../components/ProductCard';
import type { Product } from '../types/product';
import { WishlistProvider } from '../context/WishlistContext';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import api from '../services/api';
import { getProducts } from '../services/productApi';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

const getMock = vi.mocked(api.get);

const mockProduct: Product = {
  id: 1,
  active: true,
  title: 'Test Mug',
  price: 29.99,
  creator: 'Test Creator',
  tag: 'Ceramics',
  rating: 4.5,
  image: 'https://example.com/mug.jpg',
};

const renderProductCard = (product: Product = mockProduct) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ProductCard product={product} />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>,
  );
};

describe('ProductCard', () => {
  beforeEach(() => {
    getMock.mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('renders a Rails-shaped product after API normalization', async () => {
    getMock.mockResolvedValue({
      data: {
        data: [{
          id: 42,
          title: 'Rails Mug',
          price: '18.50',
          creator: 'Rails Maker',
          category: '7',
          category_id: 7,
          created_at: '2026-03-01T12:00:00Z',
        }],
      },
    });

    const [product] = await getProducts();
    renderProductCard(product);

    expect(screen.getByRole('heading', { name: 'Rails Mug' })).toBeInTheDocument();
    expect(screen.getByText('by Rails Maker')).toBeInTheDocument();
    expect(screen.getByText('$18.50')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Rails Mug' })).toHaveAttribute('href', '/product/42');
  });

  it('should render product card with all required information', () => {
    renderProductCard();

    expect(screen.getByText('Test Mug')).toBeInTheDocument();
    expect(screen.getByText('Ceramics')).toBeInTheDocument();
    expect(screen.getByLabelText('Rated 4.5 out of 5.')).toBeInTheDocument();
    expect(screen.getByText('by Test Creator')).toBeInTheDocument();
    expect(screen.getByText('$29.99')).toBeInTheDocument();
  });

  it('should render product image with correct alt text', () => {
    renderProductCard();

    const image = screen.getByAltText('Test Mug');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/mug.jpg');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(screen.queryByRole('img', { name: 'No image available for Test Mug' })).not.toBeInTheDocument();
  });

  it('should render safely when optional product fields are unavailable', () => {
    renderProductCard({
      id: 2,
      active: true,
      title: 'Unrated Item',
      price: 12,
      creator: 'Seller',
    });

    expect(screen.getByRole('img', { name: 'No image available for Unrated Item' })).toBeInTheDocument();
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.queryByText('undefined')).not.toBeInTheDocument();
  });

  it('should render the image placeholder for an empty image URL', () => {
    renderProductCard({ ...mockProduct, image: '' });

    expect(screen.getByRole('img', { name: 'No image available for Test Mug' })).toBeInTheDocument();
    expect(screen.queryByAltText('Test Mug')).not.toBeInTheDocument();
  });

  it('should show the accessible placeholder when the product image fails to load', () => {
    renderProductCard();

    fireEvent.error(screen.getByAltText('Test Mug'));

    expect(screen.getByRole('img', { name: 'No image available for Test Mug' })).toBeInTheDocument();
  });

  it('should render links to product detail page', () => {
    renderProductCard();

    const links = screen.getAllByRole('link');
    const productLinks = links.filter((link) => link.getAttribute('href') === '/product/1');

    expect(productLinks.length).toBeGreaterThan(0);
  });

  it('should render wishlist button with correct aria labels when not saved', () => {
    renderProductCard();

    const wishlistBtn = screen.getByRole('button', {
      name: /add Test Mug to wishlist/i,
    });

    expect(wishlistBtn).toBeInTheDocument();
    expect(wishlistBtn).toHaveAttribute('title', 'Add to wishlist');
  });

  it('should toggle wishlist on button click', async () => {
    const user = userEvent.setup();
    renderProductCard();

    const wishlistBtn = screen.getByRole('button', {
      name: /add Test Mug to wishlist/i,
    });

    expect(wishlistBtn).toHaveTextContent('♡');

    await user.click(wishlistBtn);

    const removedBtn = screen.getByRole('button', {
      name: /remove Test Mug from wishlist/i,
    });

    expect(removedBtn).toHaveTextContent('♥');
  });

  it('adds an active product to the cart and keeps product-detail links', async () => {
    const user = userEvent.setup();
    renderProductCard();

    const addButton = screen.getByRole('button', { name: 'Add Test Mug to cart' });
    await waitFor(() => expect(addButton).toBeEnabled());
    await user.click(addButton);

    await waitFor(() => {
      const cartItems = JSON.parse(window.localStorage.getItem('eclectary-cart') ?? '[]');
      expect(cartItems).toEqual([
        expect.objectContaining({ productId: 1, quantity: 1 }),
      ]);
    });
    expect(screen.getAllByRole('link').some((link) => link.getAttribute('href') === '/product/1'))
      .toBe(true);
  });

  it('keeps inactive products viewable without offering direct add-to-cart', () => {
    renderProductCard({ ...mockProduct, active: false });

    expect(screen.getByRole('link', { name: 'View item' })).toHaveAttribute('href', '/product/1');
    expect(screen.queryByRole('button', { name: 'Add Test Mug to cart' })).not.toBeInTheDocument();
  });

  it('does not offer direct add-to-cart for products pending approval', () => {
    renderProductCard({ ...mockProduct, approval_status: 'pending' });

    expect(screen.getByRole('link', { name: 'View item' })).toHaveAttribute('href', '/product/1');
    expect(screen.queryByRole('button', { name: 'Add Test Mug to cart' })).not.toBeInTheDocument();
  });

  it('should format price correctly', () => {
    const productWithDecimal: Product = {
      ...mockProduct,
      price: 29.5,
    };

    renderProductCard(productWithDecimal);
    expect(screen.getByText('$29.50')).toBeInTheDocument();
  });

  it('should handle high rating display', () => {
    const productWithHighRating: Product = {
      ...mockProduct,
      rating: 4.9,
    };

    renderProductCard(productWithHighRating);
    expect(screen.getByLabelText('Rated 4.9 out of 5.')).toBeInTheDocument();
  });

  it('should display review count with correct singular/plural wording', () => {
    const productWithOneReview: Product = {
      ...mockProduct,
      rating: 5.0,
      reviewCount: 1,
    };

    renderProductCard(productWithOneReview);
    expect(screen.getByLabelText('Rated 5.0 out of 5 from 1 review.')).toBeInTheDocument();
    expect(screen.getByText('(1)')).toBeInTheDocument();

    const productWithManyReviews: Product = {
      ...mockProduct,
      rating: 4.8,
      reviewCount: 24,
    };

    renderProductCard(productWithManyReviews);
    expect(screen.getByLabelText('Rated 4.8 out of 5 from 24 reviews.')).toBeInTheDocument();
    expect(screen.getByText('(24)')).toBeInTheDocument();
  });

  it('should show "No reviews yet" for products with zero reviews', () => {
    const productWithNoReviews: Product = {
      ...mockProduct,
      reviewCount: 0,
    };

    renderProductCard(productWithNoReviews);
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.queryByText('★★★★★')).not.toBeInTheDocument();
  });

  it('should handle product with long title', () => {
    const productWithLongTitle: Product = {
      ...mockProduct,
      title: 'This is a very long product title that might wrap to multiple lines',
    };

    renderProductCard(productWithLongTitle);
    const title = screen.getByRole('link', { name: productWithLongTitle.title });
    expect(title).toHaveAttribute('title', productWithLongTitle.title);
    expect(title).toHaveAttribute('href', '/product/1');
  });

  it('should render as an article element', () => {
    const { container } = renderProductCard();
    const article = container.querySelector('article.product-card');
    expect(article).toBeInTheDocument();
  });
});
