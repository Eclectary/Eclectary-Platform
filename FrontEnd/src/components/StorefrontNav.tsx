import { useState } from 'react';

import type { ReactNode } from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import logo from '../assets/images/eclectary logo nb.png';

import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

import SearchDepartmentSelect, {
  normalizeSearchDepartment,
} from './SearchDepartmentSelect';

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
  const location = useLocation();

  const { totalItems } = useCart();

  const {
    user,
    token,
    loading,
  } = useAuth();

  /* SEARCH SCOPE FROM THE CURRENT URL */

  const currentParams =
    new URLSearchParams(location.search);

  const isShopPage =
    /^\/shop\/?$/.test(location.pathname);

  const currentDepartment =
    normalizeSearchDepartment(
      isShopPage
        ? currentParams.get('collection')
        : null
    );

  const isSearchResultsPage =
    isShopPage &&
    currentParams.get('mode') === 'search';

  /* LOCAL SEARCH INPUT */

  const [localSearchTerm, setLocalSearchTerm] =
    useState('');

  const currentSearchTerm =
    searchTerm ?? localSearchTerm;

  /* SELECTED SEARCH DEPARTMENT */

  const [
    selectedDepartment,
    setSelectedDepartment,
  ] = useState(currentDepartment);

  const [
    previousDepartment,
    setPreviousDepartment,
  ] = useState(currentDepartment);

  const [
    previousPathname,
    setPreviousPathname,
  ] = useState(location.pathname);

  /*
   * Keep the dropdown synchronized when customers
   * change departments using the search filters
   * or navigate to another page.
   */

  if (
    previousDepartment !== currentDepartment ||
    previousPathname !== location.pathname
  ) {
    setPreviousDepartment(currentDepartment);
    setPreviousPathname(location.pathname);
    setSelectedDepartment(currentDepartment);
  }

  /* ACCOUNT STATUS */

  const isLoggedIn =
    !loading && Boolean(user && token);

  /* UPDATE SEARCH TEXT */

  function changeSearchTerm(value: string) {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearchTerm(value);
    }
  }

  /* BUILD SEARCH RESULTS URL */

  function buildSearchParams(
    department: string,
    term: string
  ) {
    const nextParams = isSearchResultsPage
      ? new URLSearchParams(location.search)
      : new URLSearchParams();

    nextParams.set('mode', 'search');

    if (department) {
      nextParams.set(
        'collection',
        department
      );
    } else {
      nextParams.delete('collection');
    }

    if (term) {
      nextParams.set('search', term);
    } else {
      nextParams.delete('search');
    }

    /* REMOVE INCOMPATIBLE FILTERS */

    if (department !== currentDepartment) {
      nextParams.delete('category');
      nextParams.delete('subcategory');

      if (
        department !== 'purely-handmade' &&
        department !== 'custom-printing'
      ) {
        nextParams.delete('material');
      }

      if (!department) {
        nextParams.delete('personalizable');
        nextParams.delete('made-to-order');
      }
    }

    return nextParams;
  }

  /* CHANGE SEARCH DEPARTMENT */

  function changeDepartment(value: string) {
    const department =
      normalizeSearchDepartment(value);

    setSelectedDepartment(department);

    /*
     * On Search Results, changing the dropdown
     * immediately updates the results and sidebar.
     *
     * On other pages, it only changes the scope
     * of the next submitted search.
     */

    if (isSearchResultsPage) {
      const nextParams = buildSearchParams(
        department,
        currentParams.get('search') ?? ''
      );

      navigate(
        `/shop?${nextParams.toString()}`
      );
    }
  }

  /* SUBMIT SEARCH */

  function submitSearch(value: string) {
    const term = value.trim();

    if (
      isSearchResultsPage &&
      selectedDepartment === currentDepartment &&
      onSearchSubmit
    ) {
      onSearchSubmit(term);
      return;
    }

    const nextParams = buildSearchParams(
      selectedDepartment,
      term
    );

    navigate(
      `/shop?${nextParams.toString()}`
    );
  }

  return (
    <section className="shop-collection-nav">
      <div
        className="shop-collection-nav__bottom"
        aria-label="Storefront navigation"
      >

        {/* ECLECTARY LOGO */}

        <Link
          className="shop-collection-nav__brand"
          to="/"
          aria-label="Eclectary home"
        >
          <img
            src={logo}
            alt="Eclectary"
          />
        </Link>

        {/* SEARCH BAR */}

        <form
          className="shop-collection-nav__search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch(currentSearchTerm);
          }}
        >

          {/* DEPARTMENT SELECTOR */}

          <SearchDepartmentSelect
            value={selectedDepartment}
            onChange={changeDepartment}
          />

          {/* SEARCH ICON */}

          <span
            className="shop-collection-nav__search-icon"
            aria-hidden="true"
          >
            ⌕
          </span>

          {/* SEARCH INPUT */}

          <input
            type="search"
            value={currentSearchTerm}
            onChange={(event) =>
              changeSearchTerm(
                event.target.value
              )
            }
            placeholder="Search handmade, digital & more..."
            aria-label="Search creations, creators, ideas"
          />

          <button type="submit">
            Search
          </button>
        </form>

        {/* ACCOUNT ACTIONS */}

        <div className="shop-collection-nav__actions">

          {/* FAVORITES */}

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

          {/* SHOPPING CART */}

          <Link
            to="/cart"
            className="shop-collection-nav__action shop-collection-nav__cart"
            title={
              totalItems > 0
                ? `Cart (${totalItems})`
                : 'Cart'
            }
            aria-label={
              totalItems > 0
                ? `Cart (${totalItems})`
                : 'Cart'
            }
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

              <circle
                cx="10"
                cy="20"
                r="1"
              />

              <circle
                cx="18"
                cy="20"
                r="1"
              />
            </svg>
          </Link>

          {/* LOGIN / ACCOUNT */}

          <Link
            to={
              isLoggedIn
                ? '/account/profile'
                : '/account/login'
            }
            className="shop-collection-nav__action"
            title={
              isLoggedIn
                ? 'Account'
                : 'Login'
            }
            aria-label={
              isLoggedIn
                ? 'Account'
                : 'Login'
            }
          >
            {isLoggedIn
              ? 'Account'
              : 'Login'}
          </Link>
        </div>
      </div>

      {/* EXISTING DEPARTMENT NAVIGATION */}

      {children}
    </section>
  );
}

export default StorefrontNav;