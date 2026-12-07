
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import logo from '../assets/images/eclectary logo nb.png';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

import '../styles/storefront-nav.css';

interface StorefrontNavProps {
  searchTerm?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  children?: ReactNode;
}

function StorefrontNav({
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  children,
}: StorefrontNavProps) {
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { user, token, loading } = useAuth();
  const [localSearchTerm, setLocalSearchTerm] = useState('');

  const isLoggedIn = !loading && Boolean(user && token);
  const currentSearchTerm = searchTerm ?? localSearchTerm;

  const changeSearchTerm = (value: string) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearchTerm(value);
    }
  };

  const submitSearch = (value: string) => {
    if (onSearchSubmit) {
      onSearchSubmit(value);
    } else {
      const term = value.trim();
      navigate(term ? `/shop?search=${encodeURIComponent(term)}` : '/shop');
    }
  };

  return (
    <section className="shop-collection-nav">
      <div
        className="shop-collection-nav__bottom"
        aria-label="Storefront navigation"
      >
        <Link
          className="shop-collection-nav__brand"
          to="/"
          aria-label="Eclectary home"
        >
          <img src={logo} alt="Eclectary" />
        </Link>

        <form
          className="shop-collection-nav__search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch(currentSearchTerm);
          }}
        >
          <span
            className="shop-collection-nav__search-icon"
            aria-hidden="true"
          >
            ⌕
          </span>
          <input
            type="search"
            value={currentSearchTerm}
            onChange={(event) => changeSearchTerm(event.target.value)}
            placeholder="Search handmade, digital & more..."
            aria-label="Search creations, creators, ideas"
          />
          <button type="submit">Search</button>
        </form>

        <div className="shop-collection-nav__actions">
          {isLoggedIn && (
            <Link
              to="/favorites"
              className="shop-collection-nav__action shop-collection-nav__favorites"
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
          )}

          <Link
            to="/cart"
            className="shop-collection-nav__action shop-collection-nav__cart"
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

          <Link
            to={isLoggedIn ? '/account/profile' : '/account/login'}
            className="shop-collection-nav__action"
            title={isLoggedIn ? 'Account' : 'Login'}
            aria-label={isLoggedIn ? 'Account' : 'Login'}
          >
            {isLoggedIn ? 'Account' : 'Login'}
          </Link>
        </div>
      </div>

      {children}
    </section>
  );
}

export default StorefrontNav;
