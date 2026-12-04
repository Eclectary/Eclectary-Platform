import { Link } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState } from 'react';

import customPrinting from '../assets/images/customprintingbanner.png';
import digitalCreations from '../assets/images/digitalcreationsbanner.png';
import purelyHandmade from '../assets/images/purelyhandmadebanner.png';
import heroBanner from '../assets/images/eclectary hero banner.png';
import logo from '../assets/images/eclectary logo nb.png';
import SellerCard from '../components/SellerCard';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import CategoryCard from '../components/CategoryCard';
import { getCategories } from '../services/categoryApi';
import { getProducts } from '../services/productApi';
import { getPublicSellers } from '../services/sellerApi';

import '../styles/home.css';
import type { Category, Product, Seller } from '../types';

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || 'http://localhost:3000';

function Home() {
  const { items: cartItems, totalItems } = useCart();
  const { user, token, loading } = useAuth();
  const { ids: wishlistIds } = useWishlist();
  const [searchTerm, setSearchTerm] = useState('');
  const isLoggedIn = !loading && Boolean(user && token);
  const [marketplaceProducts, setMarketplaceProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [marketplaceCategories, setMarketplaceCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sellersLoading, setSellersLoading] = useState(true);
  const [sellersError, setSellersError] = useState<string | null>(null);
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const engagedProductIds = [...wishlistIds, ...cartItems.map((item) => item.productId)];
  const engagedProducts = marketplaceProducts.filter((product) =>
    engagedProductIds.includes(product.id)
  );
  const recommendationCategories = new Set(engagedProducts.map((product) => product.category));
  const trendingProducts = [...marketplaceProducts]
    .sort((first, second) => (second.rating ?? 0) - (first.rating ?? 0))
    .slice(0, 5);
  const recommendedProducts = (
    engagedProducts.length > 0
      ? marketplaceProducts.filter(
          (product) =>
            recommendationCategories.has(product.category) &&
            !engagedProductIds.includes(product.id)
        )
      : marketplaceProducts.slice(5, 10)
  ).slice(0, 5);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);

    try {
      const data = await getProducts();
      setMarketplaceProducts(data);
    } catch {
      setProductsError('Unable to load marketplace products.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadProducts);
  }, [loadProducts]);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const data = await getCategories();
        if (active) {
          setMarketplaceCategories(data);
        }
      } catch {
        if (active) {
          setCategoriesError('Unable to load categories.');
        }
      } finally {
        if (active) {
          setCategoriesLoading(false);
        }
      }
    };

    void loadCategories();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;

    const loadSellers = async () => {
      try {
        const data = await getPublicSellers();
        if (active) {
          setSellers(data);
        }
      } catch {
        if (active) {
          setSellersError('Unable to load makers.');
        }
      } finally {
        if (active) {
          setSellersLoading(false);
        }
      }
    };

    void loadSellers();
    return () => { active = false; };
  }, []);

  const filteredSellers = useMemo(
    () => normalizedSearch
      ? sellers.filter((seller) => [seller.name, seller.specialty, seller.bio].join(' ').toLowerCase().includes(normalizedSearch))
      : sellers.slice(0, 4),
    [normalizedSearch, sellers],
  );
  const filteredProducts = useMemo(
    () => normalizedSearch
      ? marketplaceProducts.filter((product) =>
          [product.title, product.creator, product.tag]
            .join(' ')
            .toLowerCase()
            .includes(normalizedSearch)
        )
      : [],
    [normalizedSearch, marketplaceProducts],
  );

  return (
    <div className="legacy-home">
        <nav className="home-bottom-nav" aria-label="Eclectary navigation">
          <Link
            className="home-bottom-nav__brand"
            to="/"
            aria-label="Eclectary home"
          >
            <img src={logo} alt="Eclectary" />
          </Link>

          <div className="home-bottom-nav__links">
            <Link to="/shop">Shop</Link>
            <a href="#meet-the-makers">Meet the Makers</a>
            <Link to="/about">About</Link>
          </div>

          <div className="home-bottom-nav__actions">
            {user?.role !== 'administrator' && (
              <Link
                to={isLoggedIn && user?.role === 'seller'
                  ? '/dashboard'
                  : '/account/become-seller'}
                className="home-bottom-nav__action home-bottom-nav__seller"
                title={isLoggedIn && user?.role === 'seller'
                  ? 'Seller Dashboard'
                  : 'Become a Seller'}
                aria-label={isLoggedIn && user?.role === 'seller'
                  ? 'Seller Dashboard'
                  : 'Become a Seller'}
              >
              
                <svg
                  width="26"
                  height="26"
                  style={{ width: '26px', height: '26px', flexShrink: 0 }}
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 20V40H39V20" />
                  <path d="M10 9H38L42 19H6L10 9Z" />
                  <path d="M6 19C6 23 12 23 12 19C12 23 18 23 18 19C18 23 24 23 24 19C24 23 30 23 30 19C30 23 36 23 36 19C36 23 42 23 42 19" />
                  <path d="M16 40V27H32V40" />
                  <path d="M16 32H32" />
                  <path d="M24 27V40" />
                </svg>

              </Link>
            )}
            {isLoggedIn && (
              <>
                <Link
                  to="/favorites"
                  className="home-bottom-nav__action home-bottom-nav__favorites"
                  title="Favorites"
                  aria-label="Favorites"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20.8 8.8c0 5.5-8.8 10.2-8.8 10.2S3.2 14.3 3.2 8.8A5.2 5.2 0 0 1 12 5.4a5.2 5.2 0 0 1 8.8 3.4Z" />
                  </svg>
                </Link>

                <Link
                  to="/cart"
                  className="home-bottom-nav__action home-bottom-nav__cart"
                  title={totalItems > 0 ? `Cart (${totalItems})` : 'Cart'}
                  aria-label={totalItems > 0 ? `Cart (${totalItems})` : 'Cart'}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 4h2l2.4 11.5a2 2 0 0 0 2 1.5h7.8a2 2 0 0 0 2-1.6L21 8H6" />
                    <circle cx="10" cy="20" r="1" />
                    <circle cx="18" cy="20" r="1" />
                  </svg>
                </Link>
              </>
            )}

            <Link
              to={isLoggedIn ? '/account/profile' : '/account/login'}
              className="home-bottom-nav__action home-bottom-nav__text home-bottom-nav__account"
              title={isLoggedIn ? 'My Account' : 'Login'}
              aria-label={isLoggedIn ? 'My Account' : 'Login'}
            >
              {isLoggedIn ? 'My Account' : 'Login'}
            </Link>

          </div>
        </nav>

        <section className="legacy-hero-banner" aria-label="Eclectary introduction">
        <img src={heroBanner} alt="Find what calls to you and discover creations made with passion." />
      </section>

      <section className="legacy-category-banner" aria-label="Browse Eclectary collections">
        <Link to="/shop?collection=custom-printing"><img src={customPrinting} alt="Custom Printing" /></Link>
        <Link to="/shop?collection=purely-handmade"><img src={purelyHandmade} alt="Purely Handmade" /></Link>
        <Link to="/shop?collection=digital-creations"><img src={digitalCreations} alt="Digital Creations" /></Link>
      </section>
      

      <section className="home-discovery-search" aria-labelledby="discovery-heading">
        <h2 id="discovery-heading">Discover Something Special</h2>
        <p>Explore unique creations from independent makers.</p>

        <div className="home-discovery-search__bar">
          <span className="home-discovery-search__icon" aria-hidden="true">
            ⌕
          </span>

          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search handmade, digital & more..."
            aria-label="Search creations, creators, ideas"
          />

          <button
            type="button"
            onClick={() => {
              document.querySelector('.home-search-results')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
          >
            Search
          </button>
        </div>
      </section>

      {normalizedSearch && (
        <section className="home-search-results" aria-label="Search results">
          <div className="makers-header">
            <h2>Search results</h2>
            {!productsLoading && !productsError && (
              <p>{filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'} and {filteredSellers.length} maker{filteredSellers.length === 1 ? '' : 's'} found</p>
            )}
          </div>

          {productsLoading && <p className="home-product-state" role="status">Loading product results...</p>}
          {!productsLoading && productsError && (
            <p className="home-product-state" role="status">
              Product results are unavailable. Retry loading products in Trending now.
            </p>
          )}
          {!productsLoading && !productsError && filteredProducts.length === 0 && (
            <p className="home-product-state" role="status">No products match your search.</p>
          )}
          {!productsLoading && !productsError && filteredProducts.length > 0 && (
            <div className="home-search-products">
              {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          )}
        </section>
      )}

      <section className="home-market-section home-products-section" aria-labelledby="trending-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-section-kicker">Popular right now</p>
            <h2 id="trending-heading">Trending now</h2>
          </div>
          <Link to="/shop" className="home-section-link">See all <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-product-grid">
          {productsLoading && <p className="home-product-state" role="status">Loading products...</p>}

          {!productsLoading && productsError && (
            <div className="home-product-state" role="alert">
              <p>{productsError}</p>
              <button type="button" className="home-product-retry" onClick={() => void loadProducts()}>
                Retry loading products
              </button>
            </div>
          )}

          {!productsLoading && !productsError && trendingProducts.length === 0 && (
            <p className="home-product-state" role="status">No products available yet.</p>
          )}

          {!productsLoading && !productsError && trendingProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="home-market-section home-category-section" aria-labelledby="categories-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-section-kicker">Find your next favorite</p>
            <h2 id="categories-heading">Shop by category</h2>
          </div>
          <Link to="/categories" className="home-section-link">Browse categories <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-category-grid">
          {categoriesLoading && <p role="status">Loading categories...</p>}
          {!categoriesLoading && categoriesError && <p role="alert">{categoriesError}</p>}
          {!categoriesLoading && !categoriesError && marketplaceCategories.length === 0 && (
            <p>No categories available yet.</p>
          )}
          {!categoriesLoading && !categoriesError && marketplaceCategories.slice(0, 10).map((category) => (
            <CategoryCard key={category.apiId ?? category.id} category={category} />
          ))}
        </div>
      </section>

      <section className="home-market-section home-products-section home-recommendation-section" aria-labelledby="recommendations-heading">
        <div className="home-section-heading">
          <div>
            <p className="home-section-kicker">A little inspiration</p>
            <h2 id="recommendations-heading">Picked for you</h2>
          </div>
          <Link to="/shop" className="home-section-link">Explore more <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-product-grid">
          {productsLoading && (
            <p className="home-product-state" role="status">Recommendations will appear when products finish loading.</p>
          )}
          {!productsLoading && productsError && (
            <p className="home-product-state">Recommendations are unavailable until products can be loaded.</p>
          )}
          {!productsLoading && !productsError && marketplaceProducts.length === 0 && (
            <p className="home-product-state" role="status">No recommendations available yet.</p>
          )}
          {!productsLoading && !productsError && marketplaceProducts.length > 0 && recommendedProducts.length === 0 && (
            <p className="home-product-state" role="status">More recommendations will appear as the marketplace grows.</p>
          )}
          {recommendedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      <section className="makers-section">
        <div className="makers-header"><h2>Meet the Makers</h2></div>
        <div className="makers-grid">
          {sellersLoading && <p role="status">Loading makers...</p>}
          {!sellersLoading && sellersError && <p role="alert">{sellersError}</p>}
          {!sellersLoading && !sellersError && filteredSellers.length === 0 && (
            <p>{normalizedSearch ? 'No makers match your search.' : 'No makers available yet.'}</p>
          )}
          {!sellersLoading && !sellersError && filteredSellers.map((seller) => <SellerCard key={seller.id} seller={seller} />)}
        </div>
        <div className="makers-footer"><Link to="/shop#makers">View All Makers <span aria-hidden="true">→</span></Link></div>
      </section>

      <section className="home-feedback-banner" aria-labelledby="feedback-heading">
        <div>
          <p className="home-section-kicker">Help shape Eclectary</p>
          <h2 id="feedback-heading">Have an idea or request?</h2>
          <p>Tell us what you would love to see, find, or experience next.</p>
        </div>
        <a className="home-feedback-banner__link" href={FEEDBACK_URL}>Share feedback <span aria-hidden="true">→</span></a>
      </section>
    </div>
  );
}

export default Home;
