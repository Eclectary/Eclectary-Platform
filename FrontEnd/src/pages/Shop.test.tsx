import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';

import { CartProvider } from '../context/CartContext';
import { AuthProvider } from '../context/AuthContext';
import { WishlistProvider } from '../context/WishlistContext';
import { getCategories } from '../services/categoryApi';
import { getProducts } from '../services/productApi';
import { getPublicSellers } from '../services/sellerApi';
import type { Category, Product, Seller } from '../types';
import Shop from './DepartmentShop';

vi.mock('../services/categoryApi', () => ({ getCategories: vi.fn() }));
vi.mock('../services/productApi', () => ({ getProducts: vi.fn() }));
vi.mock('../services/sellerApi', () => ({ getPublicSellers: vi.fn() }));

const getCategoriesMock = vi.mocked(getCategories);
const getProductsMock = vi.mocked(getProducts);
const getPublicSellersMock = vi.mocked(getPublicSellers);
const categories: Category[] = [
  { id: 'art', apiId: 77, slug: 'art', name: 'Art', collection: 'custom-printing' },
];
const products: Product[] = [
  {
    id: 1,
    active: true,
    title: 'First Product',
    description: 'Wheel-thrown stoneware for daily rituals',
    price: 30,
    creator: 'Maker One',
    category: 'art',
    category_id: 77,
    category_name: 'Ceramics',
    subcategory: 'Mugs',
    collection: 'custom-printing',
    rating: 4,
  },
  { id: 2, active: true, title: 'Second Product', price: 10, creator: 'Maker Two', category: 'art', category_id: 77, collection: 'custom-printing', rating: 5 },
  { id: 3, active: true, title: 'Other Product', price: 20, creator: 'Maker Two', category: 'other', category_id: 88, rating: 3 },
];
const sellers: Seller[] = [
  { id: 42, name: 'Maker One', image: '/maker.jpg', specialty: 'Prints', bio: 'Studio one' },
  { id: 91, name: 'Maker Two', image: '/maker.jpg', specialty: 'Paper', bio: 'Studio two' },
];

function RouterTestControls() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <output data-testid="location-search">{location.search}</output>
      <button type="button" onClick={() => navigate('/shop?search=Other')}>Navigate to another search</button>
      <button type="button" onClick={() => navigate(-1)}>Go back</button>
      <button type="button" onClick={() => navigate('/shop?collection=digital-creations')}>Open digital department</button>
      <button type="button" onClick={() => navigate('/shop?collection=purely-handmade')}>Open handmade department</button>
    </>
  );
}

function renderShop(path = '/shop') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Shop />
            <RouterTestControls />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  getCategoriesMock.mockReset();
  getCategoriesMock.mockResolvedValue(categories);
  getProductsMock.mockReset();
  getProductsMock.mockResolvedValue(products);
  getPublicSellersMock.mockReset();
  getPublicSellersMock.mockResolvedValue(sellers);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('Shop live marketplace data', () => {
  it('collapses and expands the desktop sidebar without changing filters or section state', async () => {
    getProductsMock.mockResolvedValue([
      { ...products[0], materials: ['Clay'] },
      { ...products[1], materials: ['Wood'] },
    ]);
    const user = userEvent.setup();
    const { container } = renderShop('/shop?collection=custom-printing&material=Clay&sort=price-asc');
    await screen.findByRole('heading', { name: 'First Product' });
    await user.click(screen.getByText('Material'));
    expect(screen.getByRole('checkbox', { name: 'Clay' })).toBeChecked();
    const collapse = screen.getByRole('button', { name: 'Collapse filters' });
    expect(collapse.closest('.shop-toolbar')).toContainElement(screen.getByLabelText('Sort by'));
    expect(collapse).toHaveTextContent('Filters');
    await user.click(collapse);
    expect(container.querySelector('.shop-layout')).toHaveClass('shop-layout--filters-collapsed');
    expect(container.querySelector('.shop-sidebar')).not.toBeVisible();
    const expand = screen.getByRole('button', { name: 'Expand filters' });
    expect(expand).toBe(collapse);
    expect(container.querySelector('.shop-sidebar')).not.toContainElement(expand);
    expect(expand).toHaveFocus();
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('checkbox', { name: 'Clay' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Second Product' })).not.toBeInTheDocument();
    expect(new URLSearchParams(screen.getByTestId('location-search').textContent ?? '').get('material')).toBe('Clay');
    await user.click(expand);
    expect(container.querySelector('.shop-layout')).not.toHaveClass('shop-layout--filters-collapsed');
    expect(container.querySelector('.shop-sidebar')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Collapse filters' })).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: 'Clay' })).toBeChecked();
    expect(window.sessionStorage.getItem('eclectary-desktop-filters-collapsed')).toBe('false');
  });

  it('remembers the desktop sidebar state across departments and remounts', async () => {
    const user = userEvent.setup();
    const { unmount } = renderShop('/shop?collection=custom-printing');
    await user.click(screen.getByRole('button', { name: 'Collapse filters' }));
    expect(window.sessionStorage.getItem('eclectary-desktop-filters-collapsed')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Open digital department' }));
    expect(screen.getByRole('button', { name: 'Expand filters' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open handmade department' }));
    expect(screen.getByRole('button', { name: 'Expand filters' })).toBeInTheDocument();
    unmount();
    renderShop('/shop?collection=custom-printing');
    expect(screen.getByRole('button', { name: 'Expand filters' })).toBeInTheDocument();
  });

  it('keeps the existing mobile drawer independent of the desktop preference', async () => {
    window.sessionStorage.setItem('eclectary-desktop-filters-collapsed', 'true');
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    const user = userEvent.setup();
    const { container } = renderShop('/shop?collection=custom-printing');
    const browse = screen.getByRole('button', { name: 'Browse Custom Printing' });
    expect(browse).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Expand filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Collapse filters' })).not.toBeInTheDocument();
    await user.click(browse);
    expect(browse).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.shop-sidebar')).toHaveClass('shop-sidebar--open');
    expect(screen.getByRole('button', { name: 'Close department navigation' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(browse).toHaveAttribute('aria-expanded', 'false');
    expect(browse).toHaveFocus();
    expect(window.sessionStorage.getItem('eclectary-desktop-filters-collapsed')).toBe('true');
  });

  it('restores the desktop preference after crossing the mobile breakpoint', async () => {
    let mediaChange: ((event: MediaQueryListEvent) => void) | undefined;
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: true,
      addEventListener: (_event: string, callback: (event: MediaQueryListEvent) => void) => { mediaChange = callback; },
      removeEventListener: vi.fn(),
    }));
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing');
    await user.click(screen.getByRole('button', { name: 'Collapse filters' }));
    act(() => mediaChange?.({ matches: false } as MediaQueryListEvent));
    expect(screen.queryByRole('button', { name: 'Expand filters' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Browse Custom Printing' }));
    expect(screen.getByRole('button', { name: 'Close department navigation' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    act(() => mediaChange?.({ matches: true } as MediaQueryListEvent));
    expect(screen.getByRole('button', { name: 'Expand filters' })).toBeInTheDocument();
  });

  it('combines listing and location filters, custom intentions, sorting and clear while preserving search', async () => {
    getProductsMock.mockResolvedValue([
      { ...products[0], materials: ['Clay', 'Wood'], colors: ['Blue'], seller_country: 'Canada', personalizable: true, made_to_order: true, intentions: ['Moon Ritual'] },
      { ...products[1], materials: ['Clay'], colors: ['Red'], seller_country: 'Canada', personalizable: true },
      { ...products[2], collection: 'purely-handmade', materials: ['Silk'], colors: ['Gold'], seller_country: 'France' },
    ]);
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing&search=Product&sort=price-asc');
    await screen.findByRole('heading', { name: 'First Product' });
    await user.click(screen.getByText('Material'));
    expect(screen.queryByRole('checkbox', { name: 'Silk' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Clay' }));
    await user.click(screen.getByText('Color'));
    await user.click(screen.getByRole('checkbox', { name: 'Blue' }));
    await user.click(screen.getByText('Customizable'));
    await user.click(screen.getByRole('checkbox', { name: 'Personalizable' }));
    await user.click(screen.getByRole('checkbox', { name: 'Made to Order' }));
    expect(screen.getByRole('checkbox', { name: 'Personalizable' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Made to Order' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Personalizable' }));
    expect(screen.getByRole('checkbox', { name: 'Personalizable' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Made to Order' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Personalizable' }));
    await user.click(screen.getByText('Shop Location'));
    await user.click(screen.getByRole('button', { name: 'Canada' }));
    await user.click(screen.getByText('Shop by Intention'));
    await user.click(screen.getByRole('button', { name: 'Moon Ritual' }));
    expect(screen.getByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Second Product' })).not.toBeInTheDocument();
    const params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.get('material')).toBe('Clay');
    expect(params.get('sort')).toBe('price-asc');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    const cleared = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(cleared.get('search')).toBe('Product');
    expect(cleared.get('collection')).toBe('custom-printing');
    expect(cleared.has('material')).toBe(false);
    expect(cleared.has('made-to-order')).toBe(false);
  });

  it('combines multiple material and color selections with OR within each group and AND across groups', async () => {
    getProductsMock.mockResolvedValue([
      { ...products[0], materials: ['clay'], colors: ['Blue'], seller_country: 'Canada' },
      { ...products[1], materials: ['WOOD'], colors: ['Red'], seller_country: 'Canada' },
      { ...products[0], id: 4, title: 'Third Product', materials: ['Clay'], colors: ['Green'], seller_country: 'Canada' },
      { ...products[0], id: 5, title: 'Fourth Product', materials: ['Wood'], colors: ['Red'], seller_country: 'France' },
    ]);
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing&material=Clay&material=Wood&color=Blue&color=Red&country=Canada&sort=price-asc');
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Third Product' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fourth Product' })).not.toBeInTheDocument();
    await user.click(screen.getByText('Material'));
    expect(screen.getByRole('checkbox', { name: 'Clay' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Wood' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Clay' }));
    expect(screen.queryByRole('heading', { name: 'First Product' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    let params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.getAll('material')).toEqual(['Wood']);
    expect(params.getAll('color')).toEqual(['Blue', 'Red']);
    expect(params.get('country')).toBe('Canada');
    await user.click(screen.getByRole('checkbox', { name: 'Clay' }));
    params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.getAll('material')).toEqual(['Wood', 'Clay']);
    expect(screen.getByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    await user.click(screen.getByText('Color'));
    await user.click(screen.getByRole('checkbox', { name: 'Red' }));
    expect(screen.queryByRole('heading', { name: 'Second Product' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    await user.click(screen.getByText('Material'));
    await user.click(screen.getByText('Material'));
    expect(screen.getByRole('checkbox', { name: 'Wood' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.getAll('material')).toEqual([]);
    expect(params.getAll('color')).toEqual([]);
    expect(params.has('country')).toBe(false);
    expect(screen.getByRole('heading', { name: 'Fourth Product' })).toBeInTheDocument();
  });

  it('retains seller-entered names as selectable options', async () => {
    getProductsMock.mockResolvedValue([{ ...products[0], materials: ['Bamboo'], colors: ['Teal'] }]);
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing');
    await screen.findByRole('heading', { name: 'First Product' });
    await user.click(screen.getByText('Material'));
    await user.click(screen.getByRole('checkbox', { name: 'Bamboo' }));
    await user.click(screen.getByText('Color'));
    await user.click(screen.getByRole('checkbox', { name: 'Teal' }));
    expect(screen.getByRole('heading', { name: 'First Product' })).toBeInTheDocument();
  });

  it('ignores a physical material URL filter for digital products', async () => {
    getCategoriesMock.mockResolvedValue([{ id: 'digital-art', apiId: 77, name: 'Digital Art', collection: 'digital-creations' }]);
    getProductsMock.mockResolvedValue([{ ...products[0], collection: 'digital-creations', colors: ['Blue'] }]);
    renderShop('/shop?collection=digital-creations&material=Clay&color=Blue');
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.queryByText('Material')).not.toBeInTheDocument();
  });

  it('offers the standard names even when the current products have no attributes', async () => {
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing');
    await screen.findByRole('heading', { name: 'First Product' });
    await user.click(screen.getByText('Material'));
    for (const name of ['Cotton', 'Linen', 'Wool', 'Wood', 'Metal', 'Glass', 'Ceramic', 'Clay', 'Resin', 'Leather', 'Paper', 'Stone', 'Other']) {
      expect(screen.getByRole('checkbox', { name })).toBeInTheDocument();
    }
    await user.click(screen.getByText('Color'));
    for (const name of ['Black', 'White', 'Gray', 'Brown', 'Beige', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Gold', 'Silver', 'Multicolor']) {
      expect(screen.getByRole('checkbox', { name })).toBeInTheDocument();
    }
  });

  it.each(['purely-handmade', 'custom-printing', 'digital-creations'])(
    'shows login text and an icon-only cart link for %s',
    async (collection) => {
      renderShop(`/shop?collection=${collection}`);
      const login = screen.getByRole('link', { name: 'Login' });
      const cart = screen.getByRole('link', { name: 'Cart' });

      expect(login).toHaveAttribute('href', '/account/login');
      expect(cart).toHaveAttribute('href', '/cart');
      expect(login).toHaveTextContent('Login');
      expect(login.querySelector('[aria-hidden]')).toBeNull();
      expect(cart.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByText('Loading products...')).not.toBeInTheDocument());
    },
  );

  it('loads API products and sellers with existing detail navigation', async () => {
    renderShop();

    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Other Product' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meet the Makers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View First Product' })).toHaveAttribute('href', '/product/1');
    expect(screen.getByRole('link', { name: "View Maker One's shop" })).toHaveAttribute('href', '/seller/42');
    expect(getProductsMock).toHaveBeenCalledOnce();
    expect(getPublicSellersMock).toHaveBeenCalledOnce();
  });

  it('scrolls directly to the makers section when opened with the homepage anchor', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderShop('/shop#makers');

    await screen.findByRole('heading', { name: 'Meet the Makers' });
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('shows loading feedback while products are pending', async () => {
    let resolveProducts!: (data: Product[]) => void;
    getProductsMock.mockReturnValue(new Promise((resolve) => { resolveProducts = resolve; }));
    renderShop('/shop?search=First');

    expect(screen.getByText('Loading products...')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('heading', { name: 'No products match your search.' })).not.toBeInTheDocument();
    await act(async () => resolveProducts(products));
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
  });

  it('shows a product error and retries the API request', async () => {
    getProductsMock.mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(products);
    const user = userEvent.setup();
    renderShop('/shop?search=First');

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load products.');
    expect(screen.queryByRole('heading', { name: 'No products match your search.' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry loading products' }));
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(getProductsMock).toHaveBeenCalledTimes(2);
  });

  it('submits an encoded search query while preserving existing URL filters', async () => {
    const user = userEvent.setup();
    renderShop('/shop?intention=focus&price=under-25&sort=price-asc');

    await user.type(screen.getByRole('searchbox'), 'Second Product');
    await user.click(screen.getByRole('button', { name: 'Submit search' }));

    const params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.get('search')).toBe('Second Product');
    expect(params.get('intention')).toBe('focus');
    expect(params.get('price')).toBe('under-25');
    expect(params.get('sort')).toBe('price-asc');
    expect(screen.getByTestId('location-search')).toHaveTextContent('search=Second+Product');
  });

  it('removes only the search parameter when search is cleared', async () => {
    const user = userEvent.setup();
    renderShop('/shop?search=First&intention=focus&price=under-25');

    const search = screen.getByRole('searchbox');
    expect(search).toHaveValue('First');
    await user.clear(search);

    const params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '');
    expect(params.has('search')).toBe(false);
    expect(params.get('intention')).toBe('focus');
    expect(params.get('price')).toBe('under-25');
  });

  it('loads and filters from a direct search URL', async () => {
    renderShop('/shop?search=Second');

    expect(screen.getByRole('searchbox')).toHaveValue('Second');
    expect(await screen.findByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'First Product' })).not.toBeInTheDocument();
  });

  it('reacts to search URL changes while Shop remains mounted', async () => {
    const user = userEvent.setup();
    renderShop('/shop?search=First');
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Navigate to another search' }));

    expect(screen.getByRole('searchbox')).toHaveValue('Other');
    expect(await screen.findByRole('heading', { name: 'Other Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'First Product' })).not.toBeInTheDocument();
  });

  it('resets an unsubmitted search draft when navigating between search URLs and back', async () => {
    const user = userEvent.setup();
    renderShop('/shop?search=First');
    await screen.findByRole('heading', { name: 'First Product' });
    const search = screen.getByRole('searchbox');
    await user.type(search, ' draft');
    expect(search).toHaveValue('First draft');

    await user.click(screen.getByRole('button', { name: 'Navigate to another search' }));
    expect(search).toHaveValue('Other');
    expect(await screen.findByRole('heading', { name: 'Other Product' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go back' }));
    expect(search).toHaveValue('First');
    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
  });

  it.each([
    ['title', 'First Product'],
    ['description', 'stoneware'],
    ['creator', 'Maker One'],
    ['category name', 'Ceramics'],
    ['subcategory', 'Mugs'],
  ])('matches Rails-shaped product %s text', async (_field, query) => {
    renderShop(`/shop?search=${encodeURIComponent(query)}`);

    expect(await screen.findByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Second Product' })).not.toBeInTheDocument();
  });

  it('shows the search empty state for a successful nonmatching query', async () => {
    renderShop('/shop?search=not-a-real-product');

    expect(await screen.findByRole('heading', { name: 'No products match your search.' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an empty product state after a successful empty response', async () => {
    getProductsMock.mockResolvedValue([]);
    getPublicSellersMock.mockResolvedValue([]);
    renderShop();

    expect(await screen.findByRole('heading', { name: 'No products match your search.' })).toBeInTheDocument();
    expect(screen.getByText('No makers available yet.')).toBeInTheDocument();
  });

  it('filters products by search term and the API category slug/ID', async () => {
    const user = userEvent.setup();
    renderShop('/shop?collection=custom-printing');
    await screen.findByRole('button', { name: 'Art' });

    await user.click(screen.getByRole('button', { name: 'Art' }));
    expect(screen.getByRole('heading', { name: 'First Product' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Other Product' })).not.toBeInTheDocument();

    const search = screen.getByRole('searchbox');
    await user.type(search, 'Second');
    expect(screen.getByRole('heading', { name: 'Second Product' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'First Product' })).not.toBeInTheDocument();
  });

  it('filters seller cards by API seller data and preserves sorting', async () => {
    const user = userEvent.setup();
    renderShop();
    await screen.findByRole('heading', { name: 'First Product' });

    await user.type(screen.getByRole('searchbox'), 'Maker Two');
    expect(screen.getByRole('link', { name: "View Maker Two's shop" })).toHaveAttribute('href', '/seller/91');
    expect(screen.queryByRole('link', { name: "View Maker One's shop" })).not.toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox'));
    await user.selectOptions(screen.getByRole('combobox', { name: /sort by/i }), 'price-asc');
    await waitFor(() => {
      const productHeadings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
      expect(productHeadings.slice(0, 3)).toEqual(['Second Product', 'Other Product', 'First Product']);
    });
  });

  it('shows and retries seller loading errors', async () => {
    getPublicSellersMock.mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(sellers);
    const user = userEvent.setup();
    renderShop();

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load makers.');
    await user.click(screen.getByRole('button', { name: 'Retry loading makers' }));
    expect(await screen.findByRole('link', { name: "View Maker One's shop" })).toBeInTheDocument();
  });
});

describe('Department browsing with Rails-shaped API responses', () => {
  // Categories merged from the Rails API (slug + numeric id) and the local taxonomy metadata.
  const departmentCategories: Category[] = [
    { id: 'ceramics-clay', apiId: 77, slug: 'ceramics-clay', name: 'Ceramics & Clay', collection: 'purely-handmade' },
    { id: 'digital-art', apiId: 88, slug: 'digital-art', name: 'Digital Art', collection: 'digital-creations' },
  ];

  // Rails-shaped products: the serializer never sends `collection`, only `category_id`
  // (numeric) and `category` (that id as a string).
  const departmentProducts: Product[] = [
    { id: 1, active: true, title: 'Handmade Mug', price: 30, creator: 'Maker One', category: '77', category_id: 77 },
    { id: 2, active: true, title: 'Digital Print', price: 10, creator: 'Maker Two', category: '88', category_id: 88 },
    { id: 3, active: true, title: 'Uncategorized Item', price: 20, creator: 'Maker Two' },
  ];

  beforeEach(() => {
    getCategoriesMock.mockReset();
    getCategoriesMock.mockResolvedValue(departmentCategories);
    getProductsMock.mockReset();
    getProductsMock.mockResolvedValue(departmentProducts);
    getPublicSellersMock.mockReset();
    getPublicSellersMock.mockResolvedValue([]);
  });

  it('shows a handmade department product under /shop?collection=purely-handmade', async () => {
    renderShop('/shop?collection=purely-handmade');

    expect(await screen.findByRole('heading', { name: 'Handmade Mug' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Digital Print' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Uncategorized Item' })).not.toBeInTheDocument();
  });

  it('does not show the product under a different department', async () => {
    renderShop('/shop?collection=digital-creations');

    expect(await screen.findByRole('heading', { name: 'Digital Print' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Handmade Mug' })).not.toBeInTheDocument();
  });

  it('displays the product on the unfiltered shop page', async () => {
    renderShop('/shop');

    expect(await screen.findByRole('heading', { name: 'Handmade Mug' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Digital Print' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Uncategorized Item' })).toBeInTheDocument();
  });
});
