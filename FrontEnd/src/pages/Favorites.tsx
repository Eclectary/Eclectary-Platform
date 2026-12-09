import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import ProductCard from '../components/ProductCard';
import StorefrontNav from '../components/StorefrontNav';
import { useWishlist } from '../context/WishlistContext';
import { getProducts } from '../services/productApi';
import type { Product } from '../types/product';

import '../styles/wishlist.css';

function Favorites() {
  const { ids, clearWishlist } = useWishlist();

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(
    null
  );
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      setProductsLoading(true);
      setProductsError(null);

      try {
        const data = await getProducts();

        if (active) {
          setProducts(data);
        }
      } catch {
        if (active) {
          setProductsError(
            'Unable to load your favorites. Please try again.'
          );
        }
      } finally {
        if (active) {
          setProductsLoading(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [retryCount]);

  const favoriteProducts = products.filter(
    (product) => ids.includes(product.id)
  );

  return (
    <>
      <StorefrontNav />

      <div className="wishlist-background">
        <section
          className="wishlist-page"
          aria-labelledby="wishlist-title"
        >
          <header className="wishlist-page__header">
            <div className="wishlist-page__heading">
              <h1 id="wishlist-title">Favorites</h1>

              <div
                className="wishlist-page__flourish"
                aria-hidden="true"
              >
                <span />
                <i />
                <span />
              </div>

              <p className="wishlist-page__subtitle">
                Keep the things that call to you close.
              </p>
            </div>

            <div className="wishlist-page__summary">
              <span aria-live="polite">
                {productsLoading
                  ? 'Loading favorites...'
                  : productsError
                    ? 'Favorites unavailable'
                    : `${favoriteProducts.length} saved item${
                        favoriteProducts.length === 1 ? '' : 's'
                      }`}
              </span>

              {!productsLoading &&
                !productsError &&
                ids.length > 0 && (
                  <button
                    type="button"
                    className="wishlist-page__clear"
                    onClick={clearWishlist}
                  >
                    Clear all
                  </button>
                )}
            </div>
          </header>

          {productsLoading ? (
            <div className="wishlist-page__empty">
              <div
                className="wishlist-page__empty-content"
                role="status"
              >
                <h2>Loading your favorites...</h2>

                <p>
                  Gathering the pieces you've saved.
                </p>
              </div>
            </div>
          ) : productsError ? (
            <div className="wishlist-page__empty">
              <div
                className="wishlist-page__empty-content"
                role="alert"
              >
                <h2>Unable to load favorites.</h2>

                <p>{productsError}</p>

                <button
                  type="button"
                  className="wishlist-page__cta"
                  onClick={() =>
                    setRetryCount((count) => count + 1)
                  }
                >
                  Try again
                </button>
              </div>
            </div>
          ) : favoriteProducts.length > 0 ? (
            <div
              className="wishlist-page__grid"
              aria-live="polite"
            >
              {favoriteProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          ) : (
            <div
              className="wishlist-page__empty"
              aria-live="polite"
            >
              <div className="wishlist-page__empty-content">
                <svg
                  className="wishlist-page__empty-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
                </svg>

                <h2>
                  {ids.length > 0
                    ? 'Your saved items are unavailable.'
                    : 'Your favorites list is empty.'}
                </h2>

                <p>
                  {ids.length > 0
                    ? 'Your saved pieces may no longer be available in the shop.'
                    : 'Save pieces you love and come back to them anytime.'}
                </p>

                <Link
                  to="/shop"
                  className="wishlist-page__cta"
                >
                  Browse the shop
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export default Favorites;