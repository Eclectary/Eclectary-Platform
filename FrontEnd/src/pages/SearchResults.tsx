import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';

import StorefrontNav from '../components/StorefrontNav';
import ProductCard from '../components/ProductCard';
import SellerCard from '../components/SellerCard';

import { getProducts } from '../services/productApi';
import { getCategories } from '../services/categoryApi';
import { getPublicSellers } from '../services/sellerApi';

import { getProductCollection } from '../data/categories';
import {
  intentions,
  intentionKeywords,
} from '../data/intentions';

import {
  COLOR_OPTIONS,
  MATERIAL_OPTIONS,
  normalizeAttribute,
} from '../data/productAttributes';

import type {
  Category,
  Product,
  Seller,
} from '../types';

import '../styles/shop.css';
import '../styles/shop-heading.css';
import '../styles/department-sidebar.css';
import '../styles/shop-category-sellers.css';
import '../styles/search-results.css';

const DEPARTMENTS = [
  { id: '', name: 'All Departments' },
  { id: 'purely-handmade', name: 'Purely Handmade' },
  { id: 'digital-creations', name: 'Digital Creations' },
  { id: 'custom-printing', name: 'Custom Printing' },
];

const PRICE_BUCKETS: Array<{
  id: string;
  label: string;
  min: number;
  max?: number;
}> = [
  { id: '', label: 'Any price', min: 0 },
  { id: 'under-25', label: 'Under $25', min: 0, max: 25 },
  { id: '25-50', label: '$25 to $50', min: 25, max: 50 },
  { id: '50-100', label: '$50 to $100', min: 50, max: 100 },
  { id: 'over-100', label: 'Over $100', min: 100 },
];

const SORT_OPTIONS = [
  { id: '', label: 'Recommended' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'rating-desc', label: 'Top Rated' },
  { id: 'newest', label: 'Newest' },
];

const RESULT_VIEWS = [
  { id: 'all', label: 'All Results' },
  { id: 'products', label: 'Products' },
  { id: 'shops', label: 'Shops' },
];

const FILTER_KEYS = [
  'category',
  'subcategory',
  'intention',
  'price',
  'material',
  'color',
  'country',
  'personalizable',
  'made-to-order',
];

function uniqueOptions(
  values: (string | null | undefined)[]
) {
  const options = new Map<string, string>();

  values.forEach((value) => {
    const cleaned = value?.trim();

    if (cleaned && !options.has(cleaned.toLowerCase())) {
      options.set(cleaned.toLowerCase(), cleaned);
    }
  });

  return [...options.values()].sort(
    (a, b) => a.localeCompare(b)
  );
}

function matchesCategory(
  product: Product,
  category: Category
) {
  return (
    (
      product.category !== undefined &&
      (
        product.category === category.id ||
        product.category === category.slug
      )
    ) ||
    (
      category.apiId !== undefined &&
      product.category_id === category.apiId
    )
  );
}

function matchesAttribute(
  values: string[] | undefined,
  selected: string[]
) {
  if (selected.length === 0) {
    return true;
  }

  return (values ?? []).some((value) =>
    selected.some(
      (item) =>
        normalizeAttribute(value) ===
        normalizeAttribute(item)
    )
  );
}

function matchesIntention(
  product: Product,
  intention: string
) {
  if (!intention) {
    return true;
  }

  const productIntentions =
    product.intentions ?? [];

  if (intention === 'Other Intentions') {
    return productIntentions.includes(intention);
  }

  const normalize = (value: string) =>
    ` ${value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()} `;

  const keywords = [
    intention,
    ...(intentionKeywords[intention] ?? []),
  ];

  const productTerms = [
    ...productIntentions,
    product.tag ?? '',
  ];

  return productTerms.some((term) =>
    keywords.some((keyword) =>
      normalize(term).includes(normalize(keyword))
    )
  );
}

function SearchResults() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  /* SEARCH PARAMETERS */

  const searchTerm =
    searchParams.get('search') ?? '';

  const requestedDepartment =
    searchParams.get('collection') ?? '';

  const department = DEPARTMENTS.some(
    (item) => item.id === requestedDepartment
  )
    ? requestedDepartment
    : '';

  const departmentName =
    DEPARTMENTS.find(
      (item) => item.id === department
    )?.name ?? 'All Departments';

  const categoryId =
    searchParams.get('category') ?? '';

  const subcategory =
    searchParams.get('subcategory') ?? '';

  const intention =
    searchParams.get('intention') ?? '';

  const price =
    searchParams.get('price') ?? '';

  const country =
    searchParams.get('country') ?? '';

  const sort =
    searchParams.get('sort') ?? '';

  const requestedView =
    searchParams.get('view') ?? 'all';

  const view = RESULT_VIEWS.some(
    (item) => item.id === requestedView
  )
    ? requestedView
    : 'all';

  const selectedColors =
    searchParams.getAll('color');

  const selectedMaterials =
    searchParams.getAll('material');

  const personalizable =
    searchParams.get('personalizable') === 'true';

  const madeToOrder =
    searchParams.get('made-to-order') === 'true';

  const supportsMaterials =
    department === 'purely-handmade' ||
    department === 'custom-printing';

  /* SEARCH INPUT */

  const [draftSearch, setDraftSearch] =
    useState(searchTerm);

  const [previousSearch, setPreviousSearch] =
    useState(searchTerm);

  if (previousSearch !== searchTerm) {
    setPreviousSearch(searchTerm);
    setDraftSearch(searchTerm);
  }

  /* MARKETPLACE DATA */

  const [products, setProducts] =
    useState<Product[]>([]);

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [sellers, setSellers] =
    useState<Seller[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [productsError, setProductsError] =
    useState(false);

  const [categoriesError, setCategoriesError] =
    useState(false);

  const [sellersError, setSellersError] =
    useState(false);

  const [retryCount, setRetryCount] =
    useState(0);

  /* COLLAPSIBLE FILTER SIDEBAR */

  const [filtersCollapsed, setFiltersCollapsed] =
    useState(() => {
      if (typeof window === 'undefined') {
        return false;
      }

      if (window.innerWidth <= 900) {
        return true;
      }

      try {
        return (
          window.sessionStorage.getItem(
            'eclectary-desktop-filters-collapsed'
          ) === 'true'
        );
      } catch {
        return false;
      }
    });

  function toggleFilters() {
    const collapsed = !filtersCollapsed;

    setFiltersCollapsed(collapsed);

    if (window.innerWidth > 900) {
      try {
        window.sessionStorage.setItem(
          'eclectary-desktop-filters-collapsed',
          String(collapsed)
        );
      } catch {
        // The sidebar still works without session storage.
      }
    }
  }

  /* LOAD LIVE DATA */

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);

      setProductsError(false);
      setCategoriesError(false);
      setSellersError(false);

      const [
        productResult,
        categoryResult,
        sellerResult,
      ] = await Promise.allSettled([
        getProducts(),
        getCategories(),
        getPublicSellers(),
      ]);

      if (!active) {
        return;
      }

      if (productResult.status === 'fulfilled') {
        setProducts(productResult.value);
      } else {
        setProducts([]);
        setProductsError(true);
      }

      if (categoryResult.status === 'fulfilled') {
        setCategories(categoryResult.value);
      } else {
        setCategories([]);
        setCategoriesError(true);
      }

      if (sellerResult.status === 'fulfilled') {
        setSellers(sellerResult.value);
      } else {
        setSellers([]);
        setSellersError(true);
      }

      setLoading(false);
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [retryCount]);

  /* UPDATE SEARCH URL */

  function updateFilter(
    key: string,
    value: string
  ) {
    const next =
      new URLSearchParams(searchParams);

    next.set('mode', 'search');

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    setSearchParams(next);
  }

  function submitSearch(value: string) {
    const term = value.trim();

    setDraftSearch(term);
    updateFilter('search', term);
  }

  /* SWITCH DEPARTMENTS */

  function selectDepartment(value: string) {
    const next =
      new URLSearchParams(searchParams);

    next.set('mode', 'search');

    if (value) {
      next.set('collection', value);
    } else {
      next.delete('collection');
    }

    // Remove category restrictions when expanding
    // or switching the department.
    next.delete('category');
    next.delete('subcategory');

    // Material and customization filters are
    // department-specific.
    if (
      value !== 'purely-handmade' &&
      value !== 'custom-printing'
    ) {
      next.delete('material');
    }

    if (!value) {
      next.delete('personalizable');
      next.delete('made-to-order');
    }

    setSearchParams(next);
  }

  /* SELECT CATEGORY */

  function selectCategory(value: string) {
    const next =
      new URLSearchParams(searchParams);

    next.set('mode', 'search');

    if (value) {
      next.set('category', value);
    } else {
      next.delete('category');
    }

    next.delete('subcategory');

    setSearchParams(next);
  }

  /* MULTI-SELECT FILTERS */

  function toggleAttribute(
    key: 'color' | 'material',
    value: string
  ) {
    const next =
      new URLSearchParams(searchParams);

    const existing = next.getAll(key);

    const selected = existing.some(
      (item) =>
        normalizeAttribute(item) ===
        normalizeAttribute(value)
    );

    next.delete(key);

    existing
      .filter(
        (item) =>
          normalizeAttribute(item) !==
          normalizeAttribute(value)
      )
      .forEach((item) =>
        next.append(key, item)
      );

    if (!selected) {
      next.append(key, value);
    }

    next.set('mode', 'search');

    setSearchParams(next);
  }

  /* CLEAR PRODUCT FILTERS */

  function clearFilters() {
    const next =
      new URLSearchParams(searchParams);

    FILTER_KEYS.forEach((key) =>
      next.delete(key)
    );

    next.set('mode', 'search');

    setSearchParams(next);
  }

  /* AVAILABLE CATEGORIES */

  const availableCategories = useMemo(
    () =>
      categories
        .filter(
          (category) =>
            !department ||
            category.collection === department
        )
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name)
        ),
    [categories, department]
  );

  const selectedCategory =
    availableCategories.find(
      (category) => category.id === categoryId
    );

  const activeSubcategory =
    selectedCategory?.childSubcategories?.includes(
      subcategory
    )
      ? subcategory
      : '';

  /* PRODUCTS WITHIN THE SELECTED DEPARTMENT */

  const departmentProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          !department ||
          getProductCollection(
            product,
            categories
          ) === department
      ),
    [products, categories, department]
  );

  /* AVAILABLE FILTER OPTIONS */

  const availableIntentions = uniqueOptions([
    ...intentions,
    ...departmentProducts.flatMap(
      (product) => product.intentions ?? []
    ),
  ]);

  const availableColors = uniqueOptions([
    ...COLOR_OPTIONS,
    ...selectedColors,
    ...departmentProducts.flatMap(
      (product) => product.colors ?? []
    ),
  ]);

  const availableMaterials = uniqueOptions([
    ...MATERIAL_OPTIONS,
    ...selectedMaterials,
    ...departmentProducts.flatMap(
      (product) => product.materials ?? []
    ),
  ]);

  const availableCountries = uniqueOptions([
    country,
    ...departmentProducts.map(
      (product) => product.seller_country
    ),
  ]);

  const activePrice =
    PRICE_BUCKETS.find(
      (bucket) => bucket.id === price
    );

  /* PRODUCT FILTERING */

  const eligibleProducts =
    departmentProducts.filter((product) => {
      if (
        categoryId &&
        (
          !selectedCategory ||
          !matchesCategory(
            product,
            selectedCategory
          )
        )
      ) {
        return false;
      }

      if (
        activeSubcategory &&
        product.subcategory !== activeSubcategory
      ) {
        return false;
      }

      if (!matchesIntention(product, intention)) {
        return false;
      }

      if (activePrice?.id) {
        if (product.price < activePrice.min) {
          return false;
        }

        if (
          activePrice.max !== undefined &&
          product.price >= activePrice.max
        ) {
          return false;
        }
      }

      if (
        !matchesAttribute(
          product.colors,
          selectedColors
        )
      ) {
        return false;
      }

      if (
        supportsMaterials &&
        !matchesAttribute(
          product.materials,
          selectedMaterials
        )
      ) {
        return false;
      }

      if (
        country &&
        product.seller_country
          ?.trim()
          .toLowerCase() !==
          country.trim().toLowerCase()
      ) {
        return false;
      }

      if (
        department &&
        personalizable &&
        !product.personalizable
      ) {
        return false;
      }

      if (
        department &&
        madeToOrder &&
        !product.made_to_order
      ) {
        return false;
      }

      return true;
    });

  /* KEYWORD SEARCH */

  const normalizedSearch =
    searchTerm.trim().toLowerCase();

  const matchingProducts =
    eligibleProducts.filter((product) => {
      if (!normalizedSearch) {
        return true;
      }

      const searchableText = [
        product.title,
        product.description,
        product.creator,
        product.seller,
        product.category_name,
        product.subcategory,
        product.tag,
        ...(product.intentions ?? []),
        ...(product.materials ?? []),
        ...(product.colors ?? []),
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(
        normalizedSearch
      );
    });

  /* PRODUCT SORTING */

  const sortedProducts = [...matchingProducts];

  switch (sort) {
    case 'price-asc':
      sortedProducts.sort(
        (a, b) => a.price - b.price
      );
      break;

    case 'price-desc':
      sortedProducts.sort(
        (a, b) => b.price - a.price
      );
      break;

    case 'rating-desc':
      sortedProducts.sort(
        (a, b) =>
          (b.rating ?? 0) - (a.rating ?? 0)
      );
      break;

    case 'newest':
      sortedProducts.sort(
        (a, b) => b.id - a.id
      );
      break;

    default:
      break;
  }

  /* MATCH SHOPS TO PRODUCTS */

  const eligibleSellerIds = new Set(
    eligibleProducts
      .filter(
        (product) =>
          product.seller_id !== undefined &&
          product.seller_id !== null
      )
      .map(
        (product) => String(product.seller_id)
      )
  );

  const matchingSellerIds = new Set(
    matchingProducts
      .filter(
        (product) =>
          product.seller_id !== undefined &&
          product.seller_id !== null
      )
      .map(
        (product) => String(product.seller_id)
      )
  );

  const hasProductFilters = Boolean(
    categoryId ||
    activeSubcategory ||
    intention ||
    price ||
    selectedColors.length ||
    (
      supportsMaterials &&
      selectedMaterials.length
    ) ||
    country ||
    personalizable ||
    madeToOrder
  );

  const restrictShops =
    Boolean(department) || hasProductFilters;

  const matchingShops = sellers
    .filter((seller) => {
      const id = String(seller.id);

      if (
        restrictShops &&
        !eligibleSellerIds.has(id)
      ) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const sellerText = [
        seller.name,
        seller.specialty,
        seller.bio,
      ]
        .join(' ')
        .toLowerCase();

      return (
        sellerText.includes(normalizedSearch) ||
        matchingSellerIds.has(id)
      );
    })
    .sort(
      (a, b) => a.name.localeCompare(b.name)
    );

  /* RESULT COUNTS */

  const scopeError =
    categoriesError &&
    Boolean(department || categoryId);

  const productResultsUnavailable =
    productsError || scopeError;

  const shopResultsUnavailable =
    sellersError ||
    (
      restrictShops &&
      productResultsUnavailable
    );

  const productCount =
    sortedProducts.length;

  const shopCount =
    matchingShops.length;

  const resultSummary =
    view === 'shops'
      ? `${shopCount} shop${shopCount === 1 ? '' : 's'}`
      : view === 'products'
        ? `${productCount} product${productCount === 1 ? '' : 's'}`
        : `${productCount} product${productCount === 1 ? '' : 's'} · ${shopCount} shop${shopCount === 1 ? '' : 's'}`;

  const resultCountUnavailable =
    view === 'shops'
      ? shopResultsUnavailable
      : view === 'products'
        ? productResultsUnavailable
        : productResultsUnavailable ||
          shopResultsUnavailable;

  /* REUSABLE FILTER OPTIONS */

  function renderOptions(
    values: { id: string; name: string }[],
    selected: string,
    onSelect: (value: string) => void
  ) {
    return (
      <ul className="department-sidebar__list">
        {values.map((option) => (
          <li key={option.id}>
            <button
              type="button"
              className={`department-sidebar__link${
                selected === option.id
                  ? ' department-sidebar__link--active'
                  : ''
              }`}
              aria-pressed={selected === option.id}
              onClick={() => onSelect(option.id)}
            >
              {option.name}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  /* REUSABLE SHOP RESULTS */

  function renderShopResults() {
    if (loading) {
      return (
        <p className="shop-data-state" role="status">
          Loading shops...
        </p>
      );
    }

    if (shopResultsUnavailable) {
      return (
        <div className="shop-data-state" role="alert">
          <p>Unable to load matching shops.</p>

          <button
            type="button"
            className="shop-clear-search"
            onClick={() =>
              setRetryCount((count) => count + 1)
            }
          >
            Try again
          </button>
        </div>
      );
    }

    if (matchingShops.length === 0) {
      return (
        <p className="shop-category-sellers__state">
          No shops match your search.
        </p>
      );
    }

    return (
      <div className="shop-category-sellers__grid">
        {matchingShops.map((seller) => (
          <SellerCard
            key={seller.id}
            seller={seller}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="shop-page search-results-page">

      {/* MAIN STOREFRONT NAVIGATION */}

      <StorefrontNav
        searchTerm={draftSearch}
        onSearchChange={setDraftSearch}
        onSearchSubmit={submitSearch}
      >
        <nav
          className="shop-department-links search-results__navigation"
          aria-label="Marketplace departments"
        >
          <Link
            to="/categories"
            className="shop-department-links__item"
          >
            All Categories
          </Link>

          {DEPARTMENTS.filter(
            (item) => item.id
          ).map((item) => (
            <Link
              key={item.id}
              className="shop-department-links__item"
              to={`/shop?collection=${item.id}`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </StorefrontNav>

      {/* SEARCH RESULTS HEADING */}

      <header className="shop-storefront-heading">
        <h1 className="shop-storefront-heading__title">
          {searchTerm
            ? `Search results for “${searchTerm}”`
            : 'Search Eclectary'}
        </h1>

        <div
          className="shop-storefront-heading__flourish"
          aria-hidden="true"
        >
          <span />
          <i />
          <span />
        </div>

        <p className="shop-storefront-heading__description">
          {department
            ? `Discover creations and independent shops in ${departmentName}.`
            : 'Discover meaningful creations from independent makers and artists.'}
        </p>
      </header>

      {/* SEARCH LAYOUT */}

      <div
        className={`search-results__layout${
          filtersCollapsed
            ? ' search-results__layout--collapsed'
            : ''
        }`}
      >

        {/* RESULTS TOOLBAR */}

        <div className="search-results__toolbar">

          <button
            type="button"
            className="search-results__filter-toggle"
            aria-expanded={!filtersCollapsed}
            aria-controls="search-results-filters"
            onClick={toggleFilters}
          >
            <SlidersHorizontal
              size={18}
              aria-hidden="true"
            />

            Filters
          </button>

          <p
            className="search-results__count"
            aria-live="polite"
          >
            {loading
              ? 'Loading results...'
              : resultCountUnavailable
                ? 'Some results are unavailable'
                : resultSummary}
          </p>

          {view !== 'shops' && (
            <label className="shop-sort">
              <span>Sort by</span>

              <select
                value={sort}
                onChange={(event) =>
                  updateFilter(
                    'sort',
                    event.target.value
                  )
                }
              >
                {SORT_OPTIONS.map((option) => (
                  <option
                    key={option.id || 'default'}
                    value={option.id}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* FILTER SIDEBAR */}

        <aside
          id="search-results-filters"
          className="search-results__sidebar"
          hidden={filtersCollapsed}
          aria-label="Search filters"
        >
          <div className="department-sidebar__header">
            <h2 className="department-sidebar__title">
              Filters
            </h2>

            {hasProductFilters && (
              <button
                type="button"
                className="department-sidebar__clear"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* DEPARTMENT FILTER */}

          <details
            className="department-sidebar__section"
            open
          >
            <summary className="department-sidebar__heading">
              Department
            </summary>

            {renderOptions(
              DEPARTMENTS,
              department,
              selectDepartment
            )}
          </details>

          {/* CATEGORY FILTER */}

          <details className="department-sidebar__section">
            <summary className="department-sidebar__heading">
              Categories
            </summary>

            {categoriesError ? (
              <div role="alert">
                <p>Categories are unavailable.</p>

                <button
                  type="button"
                  className="department-sidebar__clear"
                  onClick={() =>
                    setRetryCount((count) => count + 1)
                  }
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <select
                  className="search-results__category-select"
                  aria-label="Select category"
                  value={categoryId}
                  onChange={(event) =>
                    selectCategory(event.target.value)
                  }
                >
                  <option value="">
                    All categories
                  </option>

                  {department ? (
                    availableCategories.map(
                      (category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      )
                    )
                  ) : (
                    <>
                      {DEPARTMENTS.filter(
                        (item) => item.id
                      ).map((item) => (
                        <optgroup
                          key={item.id}
                          label={item.name}
                        >
                          {availableCategories
                            .filter(
                              (category) =>
                                category.collection ===
                                item.id
                            )
                            .map((category) => (
                              <option
                                key={category.id}
                                value={category.id}
                              >
                                {category.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}

                      {availableCategories
                        .filter(
                          (category) =>
                            !DEPARTMENTS.some(
                              (item) =>
                                item.id ===
                                category.collection
                            )
                        )
                        .map((category) => (
                          <option
                            key={category.id}
                            value={category.id}
                          >
                            {category.name}
                          </option>
                        ))}
                    </>
                  )}
                </select>

                {Boolean(
                  selectedCategory
                    ?.childSubcategories?.length
                ) && (
                  <select
                    className="search-results__category-select"
                    aria-label="Select subcategory"
                    value={activeSubcategory}
                    onChange={(event) =>
                      updateFilter(
                        'subcategory',
                        event.target.value
                      )
                    }
                  >
                    <option value="">
                      All subcategories
                    </option>

                    {selectedCategory
                      ?.childSubcategories
                      ?.map((child) => (
                        <option
                          key={child}
                          value={child}
                        >
                          {child}
                        </option>
                      ))}
                  </select>
                )}
              </>
            )}
          </details>

          {/* INTENTION FILTER */}

          <details className="department-sidebar__section">
            <summary className="department-sidebar__heading">
              Shop by Intention
            </summary>

            {renderOptions(
              [
                { id: '', name: 'All intentions' },
                ...availableIntentions.map(
                  (item) => ({
                    id: item,
                    name: item,
                  })
                ),
              ],
              intention,
              (value) =>
                updateFilter('intention', value)
            )}
          </details>

          {/* PRICE FILTER */}

          <details
            className="department-sidebar__section"
            open
          >
            <summary className="department-sidebar__heading">
              Price
            </summary>

            {renderOptions(
              PRICE_BUCKETS.map((bucket) => ({
                id: bucket.id,
                name: bucket.label,
              })),
              price,
              (value) =>
                updateFilter('price', value)
            )}
          </details>

          {/* MATERIAL FILTER */}

          {supportsMaterials && (
            <details className="department-sidebar__section">
              <summary className="department-sidebar__heading">
                Material
              </summary>

              <ul className="department-sidebar__list">
                {availableMaterials.map(
                  (material) => (
                    <li key={material}>
                      <label className="department-sidebar__checkbox">
                        <input
                          type="checkbox"
                          checked={selectedMaterials.some(
                            (value) =>
                              normalizeAttribute(value) ===
                              normalizeAttribute(material)
                          )}
                          onChange={() =>
                            toggleAttribute(
                              'material',
                              material
                            )
                          }
                        />

                        {material}
                      </label>
                    </li>
                  )
                )}
              </ul>
            </details>
          )}

          {/* COLOR FILTER */}

          <details className="department-sidebar__section">
            <summary className="department-sidebar__heading">
              Color
            </summary>

            <ul className="department-sidebar__list">
              {availableColors.map((color) => (
                <li key={color}>
                  <label className="department-sidebar__checkbox">
                    <input
                      type="checkbox"
                      checked={selectedColors.some(
                        (value) =>
                          normalizeAttribute(value) ===
                          normalizeAttribute(color)
                      )}
                      onChange={() =>
                        toggleAttribute('color', color)
                      }
                    />

                    {color}
                  </label>
                </li>
              ))}
            </ul>
          </details>

          {/* SHOP LOCATION FILTER */}

          <details className="department-sidebar__section">
            <summary className="department-sidebar__heading">
              Shop Location
            </summary>

            {renderOptions(
              [
                { id: '', name: 'Any location' },
                ...availableCountries.map(
                  (item) => ({
                    id: item,
                    name: item,
                  })
                ),
              ],
              country,
              (value) =>
                updateFilter('country', value)
            )}
          </details>

          {/* DEPARTMENT CUSTOMIZATION FILTERS */}

          {department && (
            <details className="department-sidebar__section">
              <summary className="department-sidebar__heading">
                Customizable
              </summary>

              <ul className="department-sidebar__list">
                <li>
                  <label className="department-sidebar__checkbox">
                    <input
                      type="checkbox"
                      checked={personalizable}
                      onChange={(event) =>
                        updateFilter(
                          'personalizable',
                          event.target.checked
                            ? 'true'
                            : ''
                        )
                      }
                    />

                    Personalizable
                  </label>
                </li>

                <li>
                  <label className="department-sidebar__checkbox">
                    <input
                      type="checkbox"
                      checked={madeToOrder}
                      onChange={(event) =>
                        updateFilter(
                          'made-to-order',
                          event.target.checked
                            ? 'true'
                            : ''
                        )
                      }
                    />

                    Made to Order
                  </label>
                </li>
              </ul>
            </details>
          )}
        </aside>

        {/* MAIN SEARCH RESULTS */}

        <div className="search-results__main">

          {/* PRODUCTS AND SHOPS TABS */}

          <div
            className="search-results__tabs"
            role="group"
            aria-label="Search result type"
          >
            {RESULT_VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`search-results__tab${
                  view === item.id
                    ? ' is-active'
                    : ''
                }`}
                aria-pressed={view === item.id}
                onClick={() =>
                  updateFilter(
                    'view',
                    item.id === 'all'
                      ? ''
                      : item.id
                  )
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* PRODUCT RESULTS */}

          {view !== 'shops' && (
            <>
              {loading ? (
                <p
                  className="shop-data-state"
                  role="status"
                >
                  Loading products...
                </p>
              ) : productResultsUnavailable ? (
                <div
                  className="shop-data-state"
                  role="alert"
                >
                  <p>
                    Unable to load product results.
                  </p>

                  <button
                    type="button"
                    className="shop-clear-search"
                    onClick={() =>
                      setRetryCount(
                        (count) => count + 1
                      )
                    }
                  >
                    Try again
                  </button>
                </div>
              ) : sortedProducts.length > 0 ? (
                <section
                  className="shop-grid"
                  aria-label="Matching products"
                >
                  {sortedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                    />
                  ))}
                </section>
              ) : (
                <div
                  className="shop-empty-state"
                  aria-live="polite"
                >
                  <h2>No matching products</h2>

                  <p>
                    Try another keyword or adjust
                    your search filters.
                  </p>

                  {department && (
                    <button
                      type="button"
                      className="shop-clear-search"
                      onClick={() =>
                        selectDepartment('')
                      }
                    >
                      Search All Departments
                    </button>
                  )}

                  {hasProductFilters && (
                    <button
                      type="button"
                      className="department-sidebar__clear"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* SHOPS-ONLY VIEW */}

          {view === 'shops' && (
            <section
              className="search-results__shops-only"
              aria-label="Matching shops"
            >
              {renderShopResults()}
            </section>
          )}
        </div>
      </div>

      {/* SHOPS BELOW ALL RESULTS */}

      {view === 'all' && (
        <section
          id="makers"
          className="shop-category-sellers"
          aria-labelledby="matching-shops-heading"
        >
          <header className="shop-category-sellers__heading">
            <h2 id="matching-shops-heading">
              {searchTerm
                ? 'Matching Shops'
                : 'Discover the Makers'}
            </h2>

            <div
              className="shop-category-sellers__flourish"
              aria-hidden="true"
            >
              <span />
              <i />
              <span />
            </div>
          </header>

          {renderShopResults()}
        </section>
      )}
    </div>
  );
}

export default SearchResults;