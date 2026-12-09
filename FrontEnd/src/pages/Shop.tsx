import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  useLocation,
  useSearchParams,
} from 'react-router-dom';

import { SlidersHorizontal } from 'lucide-react';

import ProductCard from '../components/ProductCard';
import DepartmentSidebar from '../components/DepartmentSidebar';
import StorefrontNav from '../components/StorefrontNav';
import Searchbar from '../components/Searchbar';
import SellerCard from '../components/SellerCard';

import {
  intentions,
  intentionKeywords,
} from '../data/intentions';

import {
  COLOR_OPTIONS,
  MATERIAL_OPTIONS,
  normalizeAttribute,
} from '../data/productAttributes';

import { getProducts } from '../services/productApi';
import { getCategories } from '../services/categoryApi';
import { getPublicSellers } from '../services/sellerApi';
import { getProductCollection } from '../data/categories';

import type {
  Category,
  Product,
  Seller,
} from '../types';

import '../styles/shop.css';
import '../styles/shop-category-sellers.css';
import '../styles/shop-heading.css';

/* PRICE FILTERS */

const PRICE_BUCKETS: Array<{
  id: string;
  label: string;
  min: number;
  max?: number;
}> = [
  { id: 'under-25', label: 'Under $25', min: 0, max: 25 },
  { id: '25-50', label: '$25 to $50', min: 25, max: 50 },
  { id: '50-100', label: '$50 to $100', min: 50, max: 100 },
  { id: 'over-100', label: 'Over $100', min: 100 },
];

/* SORT OPTIONS */

const SORT_OPTIONS: Array<{
  id: string;
  label: string;
}> = [
  { id: '', label: 'Recommended' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'rating-desc', label: 'Top Rated' },
  { id: 'newest', label: 'Newest' },
];

/* DEPARTMENT INFORMATION */

const collectionNames: Record<string, string> = {
  'custom-printing': 'Custom Printing',
  'purely-handmade': 'Handmade',
  'digital-creations': 'Digital Creations',
};

const collectionDescriptions: Record<string, string> = {
  'purely-handmade':
    'Handcrafted goods from independent makers.',

  'digital-creations':
    'Digital art, resources, and instant downloads.',

  'custom-printing':
    'Artist-designed and personalized physical goods.',
};

const DESKTOP_MEDIA_QUERY = '(min-width: 901px)';

const SIDEBAR_STORAGE_KEY =
  'eclectary-desktop-filters-collapsed';

/* DESKTOP RESPONSIVE STATE */

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined'
      ? true
      : window.matchMedia(DESKTOP_MEDIA_QUERY).matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      DESKTOP_MEDIA_QUERY
    );

    const syncIsDesktop = (
      event: MediaQueryListEvent
    ) => {
      setIsDesktop(event.matches);
    };

    mediaQuery.addEventListener(
      'change',
      syncIsDesktop
    );

    return () => {
      mediaQuery.removeEventListener(
        'change',
        syncIsDesktop
      );
    };
  }, []);

  return isDesktop;
}

function Shop() {
  const location = useLocation();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const urlSearchTerm =
    searchParams.get('search') ?? '';

  const [searchTerm, setSearchTerm] =
    useState(urlSearchTerm);

  const [
    previousUrlSearchTerm,
    setPreviousUrlSearchTerm,
  ] = useState(urlSearchTerm);

  if (previousUrlSearchTerm !== urlSearchTerm) {
    setPreviousUrlSearchTerm(urlSearchTerm);
    setSearchTerm(urlSearchTerm);
  }

  /* PRODUCT DATA */

  const [products, setProducts] =
    useState<Product[]>([]);

  const [productsLoading, setProductsLoading] =
    useState(true);

  const [productsError, setProductsError] =
    useState<string | null>(null);

  /* SELLER DATA */

  const [sellers, setSellers] =
    useState<Seller[]>([]);

  const [sellersLoading, setSellersLoading] =
    useState(true);

  const [sellersError, setSellersError] =
    useState<string | null>(null);

  /* CATEGORY DATA */

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [categoriesLoading, setCategoriesLoading] =
    useState(true);

  const [categoriesError, setCategoriesError] =
    useState<string | null>(null);

  /* FILTER SIDEBAR */

  const [isFiltersOpen, setIsFiltersOpen] =
    useState(false);

  const [
    desktopFiltersCollapsed,
    setDesktopFiltersCollapsed,
  ] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      return (
        window.sessionStorage.getItem(
          SIDEBAR_STORAGE_KEY
        ) === 'true'
      );
    } catch (error) {
      console.warn(
        'Unable to read the filter sidebar preference.',
        error
      );

      return false;
    }
  });

  const filterToggleRef =
    useRef<HTMLButtonElement>(null);

  const sidebarRef =
    useRef<HTMLElement>(null);

  const isDesktop = useIsDesktop();

  const desktopCollapsed =
    isDesktop && desktopFiltersCollapsed;

  const [
    openFilterSections,
    setOpenFilterSections,
  ] = useState(() => ({
    categories: false,
    intentions: false,
    price: true,
  }));

  /* URL FILTER PARAMETERS */

  const collection =
    searchParams.get('collection') ?? '';

  const intentionParam = collection
    ? `intention-${collection}`
    : 'intention';

  const intention =
    searchParams.get(intentionParam) ?? '';

  const category =
    searchParams.get('category') ?? '';

  const subcategory =
    searchParams.get('subcategory') ?? '';

  const priceBucket =
    searchParams.get('price') ?? '';

  const materials = useMemo(
    () =>
      searchParams
        .getAll('material')
        .filter((value) => value.trim()),
    [searchParams]
  );

  const colors = useMemo(
    () =>
      searchParams
        .getAll('color')
        .filter((value) => value.trim()),
    [searchParams]
  );

  const country =
    searchParams.get('country') ?? '';

  const personalizable =
    searchParams.get('personalizable') === 'true';

  const madeToOrder =
    searchParams.get('made-to-order') === 'true';

  const sort =
    searchParams.get('sort') ?? '';

  const collectionName =
    collectionNames[collection];

  /* DEPARTMENT CATEGORIES */

  const departmentCategories = collection
    ? categories.filter(
        (item) => item.collection === collection
      )
    : [];

  const selectedCategory =
    departmentCategories.find(
      (item) => item.id === category
    );

  const activeCategory =
    selectedCategory ? category : '';

  const activeSubcategory =
    selectedCategory?.childSubcategories?.includes(
      subcategory
    )
      ? subcategory
      : '';

  /* DYNAMIC STOREFRONT HEADING */

  const storefrontTitle =
    activeSubcategory ||
    selectedCategory?.name ||
    collectionName ||
    'Find pieces made with intention.';

  const storefrontDescription =
    activeSubcategory
      ? `Discover ${activeSubcategory.toLowerCase()} from independent makers and creators.`
      : selectedCategory
        ? `Discover ${selectedCategory.name.toLowerCase()} from independent makers and creators.`
        : collectionDescriptions[collection];

  /* DESKTOP SIDEBAR PREFERENCE */

  const setDesktopSidebarCollapsed = (
    collapsed: boolean
  ) => {
    setDesktopFiltersCollapsed(collapsed);

    try {
      window.sessionStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(collapsed)
      );
    } catch (error) {
      console.warn(
        'Unable to save the filter sidebar preference.',
        error
      );
    }
  };

  /* UPDATE URL FILTERS */

  const setFilterParam = (
    key: string,
    nextValue: string
  ) => {
    const nextParams =
      new URLSearchParams(searchParams);

    if (nextValue) {
      nextParams.set(key, nextValue);
    } else {
      nextParams.delete(key);
    }

    setSearchParams(nextParams);
  };

  const toggleMultiFilter = (
    key: 'material' | 'color',
    value: string
  ) => {
    const nextParams =
      new URLSearchParams(searchParams);

    const values = nextParams.getAll(key);

    const isSelected = values.some(
      (item) =>
        normalizeAttribute(item) ===
        normalizeAttribute(value)
    );

    nextParams.delete(key);

    values
      .filter(
        (item) =>
          normalizeAttribute(item) !==
          normalizeAttribute(value)
      )
      .forEach((item) =>
        nextParams.append(key, item)
      );

    if (!isSelected) {
      nextParams.append(key, value);
    }

    setSearchParams(nextParams);
  };

  /* SEARCH */

  const changeSearchTerm = (
    nextSearchTerm: string
  ) => {
    setSearchTerm(nextSearchTerm);

    if (!nextSearchTerm) {
      setFilterParam('search', '');
    }
  };

  const submitSearch = (
    nextSearchTerm: string
  ) => {
    const submittedSearchTerm =
      nextSearchTerm.trim();

    setSearchTerm(submittedSearchTerm);

    setFilterParam(
      'search',
      submittedSearchTerm
    );
  };

  /* CATEGORY AND INTENTION FILTERS */

  const selectIntention = (
    nextIntention: string
  ) =>
    setFilterParam(
      intentionParam,
      nextIntention
    );

  const selectCategory = (
    nextCategory: string,
    nextSubcategory = ''
  ) => {
    const nextParams =
      new URLSearchParams(searchParams);

    if (nextCategory) {
      nextParams.set(
        'category',
        nextCategory
      );
    } else {
      nextParams.delete('category');
    }

    if (nextSubcategory) {
      nextParams.set(
        'subcategory',
        nextSubcategory
      );
    } else {
      nextParams.delete('subcategory');
    }

    setSearchParams(nextParams);
  };

  const selectPrice = (
    nextPrice: string
  ) => setFilterParam('price', nextPrice);

  const selectSort = (
    nextSort: string
  ) => setFilterParam('sort', nextSort);

  /* CLEAR DEPARTMENT FILTERS */

  const clearDepartmentFilters = () => {
    const nextParams =
      new URLSearchParams(searchParams);

    nextParams.delete(intentionParam);
    nextParams.delete('category');
    nextParams.delete('subcategory');
    nextParams.delete('price');
    nextParams.delete('sort');

    [
      'material',
      'color',
      'country',
      'personalizable',
      'made-to-order',
    ].forEach((key) =>
      nextParams.delete(key)
    );

    setSearchParams(nextParams);
  };

  /* RETRY PRODUCT REQUEST */

  const retryProducts = useCallback(
    async () => {
      setProductsLoading(true);
      setProductsError(null);

      try {
        setProducts(await getProducts());
      } catch {
        setProductsError(
          'Unable to load products.'
        );
      } finally {
        setProductsLoading(false);
      }
    },
    []
  );

  /* RETRY SELLER REQUEST */

  const retrySellers = useCallback(
    async () => {
      setSellersLoading(true);
      setSellersError(null);

      try {
        setSellers(
          await getPublicSellers()
        );
      } catch {
        setSellersError(
          'Unable to load makers.'
        );
      } finally {
        setSellersLoading(false);
      }
    },
    []
  );

  /* RETRY CATEGORY REQUEST */

  const retryCategories = useCallback(
    async () => {
      setCategoriesLoading(true);
      setCategoriesError(null);

      try {
        setCategories(
          await getCategories()
        );
      } catch {
        setCategoriesError(
          'Unable to load categories.'
        );
      } finally {
        setCategoriesLoading(false);
      }
    },
    []
  );

  /* LOAD MARKETPLACE DATA */

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      const productRequest =
        getProducts()
          .then((data) => {
            if (active) {
              setProducts(data);
            }
          })
          .catch(() => {
            if (active) {
              setProductsError(
                'Unable to load products.'
              );
            }
          })
          .finally(() => {
            if (active) {
              setProductsLoading(false);
            }
          });

      const sellerRequest =
        getPublicSellers()
          .then((data) => {
            if (active) {
              setSellers(data);
            }
          })
          .catch(() => {
            if (active) {
              setSellersError(
                'Unable to load makers.'
              );
            }
          })
          .finally(() => {
            if (active) {
              setSellersLoading(false);
            }
          });

      const categoryRequest =
        getCategories()
          .then((data) => {
            if (active) {
              setCategories(data);
            }
          })
          .catch(() => {
            if (active) {
              setCategoriesError(
                'Unable to load categories.'
              );
            }
          })
          .finally(() => {
            if (active) {
              setCategoriesLoading(false);
            }
          });

      await Promise.all([
        productRequest,
        sellerRequest,
        categoryRequest,
      ]);
    };

    void loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  /* MEET THE MAKERS SCROLL */

  useEffect(() => {
    if (
      location.hash === '#makers' &&
      !sellersLoading
    ) {
      document
        .getElementById('makers')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    }
  }, [location.hash, sellersLoading]);

  /* MOBILE FILTER KEYBOARD SUPPORT */

  useEffect(() => {
    if (!isFiltersOpen || isDesktop) {
      return undefined;
    }

    const firstFocusable =
      sidebarRef.current?.querySelector<HTMLElement>(
        'button, summary'
      );

    firstFocusable?.focus();

    const closeOnEscape = (
      event: KeyboardEvent
    ) => {
      if (event.key === 'Escape') {
        setIsFiltersOpen(false);
        filterToggleRef.current?.focus();
      }
    };

    document.addEventListener(
      'keydown',
      closeOnEscape
    );

    return () => {
      document.removeEventListener(
        'keydown',
        closeOnEscape
      );
    };
  }, [isDesktop, isFiltersOpen]);

  /* VALIDATE CATEGORY PARAMETERS */

  useEffect(() => {
    if (
      categoriesLoading ||
      categoriesError
    ) {
      return;
    }

    if (
      category &&
      !selectedCategory
    ) {
      const nextParams =
        new URLSearchParams(searchParams);

      nextParams.delete('category');
      nextParams.delete('subcategory');

      setSearchParams(nextParams, {
        replace: true,
      });

      return;
    }

    if (
      subcategory &&
      !activeSubcategory
    ) {
      const nextParams =
        new URLSearchParams(searchParams);

      nextParams.delete('subcategory');

      setSearchParams(nextParams, {
        replace: true,
      });
    }
  }, [
    activeSubcategory,
    categoriesError,
    categoriesLoading,
    category,
    searchParams,
    selectedCategory,
    setSearchParams,
    subcategory,
  ]);

  /* SELECTED PRICE RANGE */

  const activePriceBucket =
    PRICE_BUCKETS.find(
      (bucket) =>
        bucket.id === priceBucket
    );

  /* DEPARTMENT PRODUCTS */

  const collectionProducts = useMemo(
    () =>
      collection
        ? products.filter(
            (product) =>
              getProductCollection(
                product,
                categories
              ) === collection
          )
        : products,
    [
      products,
      categories,
      collection,
    ]
  );

  /* CATEGORY AND SUBCATEGORY PRODUCTS */

  const categoryProducts = useMemo(() => {
    if (!activeCategory || !selectedCategory) {
      return collectionProducts;
    }

    return collectionProducts.filter(
      (product) => {
        const matchesCategory =
          (
            product.category !== undefined &&
            (
              product.category ===
                selectedCategory.slug ||
              product.category ===
                selectedCategory.id
            )
          ) ||
          (
            selectedCategory.apiId !== undefined &&
            product.category_id ===
              selectedCategory.apiId
          );

        if (!matchesCategory) {
          return false;
        }

        if (activeSubcategory) {
          return (
            product.subcategory ===
            activeSubcategory
          );
        }

        return true;
      }
    );
  }, [
    activeCategory,
    activeSubcategory,
    collectionProducts,
    selectedCategory,
  ]);

  /* AVAILABLE FILTER OPTIONS */

  const filterOptions = useMemo(() => {
    const uniqueNames = (
      values: (string | null | undefined)[]
    ) => {
      const names = new Map<string, string>();

      values.forEach((value) => {
        const name = value?.trim();

        if (
          name &&
          !names.has(name.toLowerCase())
        ) {
          names.set(
            name.toLowerCase(),
            name
          );
        }
      });

      return [...names.values()];
    };

    return {
      materials: uniqueNames([
        ...MATERIAL_OPTIONS,

        ...collectionProducts.flatMap(
          (product) =>
            product.materials ?? []
        ),

        ...materials,
      ]),

      colors: uniqueNames([
        ...COLOR_OPTIONS,

        ...collectionProducts.flatMap(
          (product) =>
            product.colors ?? []
        ),

        ...colors,
      ]),

      countries: uniqueNames(
        collectionProducts.map(
          (product) =>
            product.seller_country
        )
      ).sort((a, b) =>
        a.localeCompare(b)
      ),

      intentions: uniqueNames([
        ...intentions,

        ...collectionProducts.flatMap(
          (product) =>
            product.intentions ?? []
        ),
      ]).sort((a, b) =>
        a.localeCompare(b)
      ),
    };
  }, [
    collectionProducts,
    materials,
    colors,
  ]);

  /* FILTER AND SORT PRODUCTS */

  const filteredProducts = useMemo(() => {
    const normalized =
      searchTerm.trim().toLowerCase();

    /* INTENTION FILTER */

    const intentionProducts = intention
      ? categoryProducts.filter((product) => {
          const productIntentions =
            product.intentions ?? [];

          if (
            intention ===
            'Other Intentions'
          ) {
            return productIntentions.includes(
              'Other Intentions'
            );
          }

          const normalize = (
            value: string
          ) =>
            ` ${value
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, ' ')
              .trim()} `;

          const keywords = [
            intention,

            ...(
              intentionKeywords[intention] ??
              []
            ),
          ];

          const productTerms = [
            ...productIntentions,
            product.tag ?? '',
          ].filter(
            (value): value is string =>
              typeof value === 'string'
          );

          return productTerms.some(
            (term) =>
              keywords.some(
                (keyword) =>
                  normalize(term).includes(
                    normalize(keyword)
                  )
              )
          );
        })
      : categoryProducts;

    /* PRICE FILTER */

    const priceProducts =
      activePriceBucket
        ? intentionProducts.filter(
            (product) =>
              product.price >=
                activePriceBucket.min &&
              (
                activePriceBucket.max ===
                  undefined ||
                product.price <
                  activePriceBucket.max
              )
          )
        : intentionProducts;

    /* ADDITIONAL DEPARTMENT FILTERS */

    const additionalFilteredProducts =
      collectionName
        ? priceProducts.filter((product) => {
            const matchesName = (
              values: string[] | undefined,
              selected: string[]
            ) =>
              selected.length === 0 ||
              (values ?? []).some(
                (value) =>
                  selected.some(
                    (item) =>
                      normalizeAttribute(value) ===
                      normalizeAttribute(item)
                  )
              );

            return (
              (
                collection ===
                  'digital-creations' ||
                matchesName(
                  product.materials,
                  materials
                )
              ) &&
              matchesName(
                product.colors,
                colors
              ) &&
              (
                !country ||
                product.seller_country
                  ?.trim()
                  .toLowerCase() ===
                  country.trim().toLowerCase()
              ) &&
              (
                !personalizable ||
                product.personalizable
              ) &&
              (
                !madeToOrder ||
                product.made_to_order
              )
            );
          })
        : priceProducts;

    /* TEXT SEARCH */

    const searchedProducts = normalized
      ? additionalFilteredProducts.filter(
          (product) => {
            const haystack = [
              product.title,
              product.description,
              product.creator,
              product.category_name,
              product.subcategory,
              product.tag,
              ...(product.intentions ?? []),
            ]
              .join(' ')
              .toLowerCase();

            return haystack.includes(
              normalized
            );
          }
        )
      : additionalFilteredProducts;

    /* SORT PRODUCTS */

    const sortedProducts = [
      ...searchedProducts,
    ];

    switch (sort) {
      case 'price-asc':
        sortedProducts.sort(
          (a, b) =>
            a.price - b.price
        );
        break;

      case 'price-desc':
        sortedProducts.sort(
          (a, b) =>
            b.price - a.price
        );
        break;

      case 'rating-desc':
        sortedProducts.sort(
          (a, b) =>
            (b.rating ?? 0) -
            (a.rating ?? 0)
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

    return sortedProducts;
  }, [
    categoryProducts,
    activePriceBucket,
    collection,
    collectionName,
    colors,
    country,
    intention,
    madeToOrder,
    materials,
    personalizable,
    searchTerm,
    sort,
  ]);

  /* GENERAL SHOP SELLERS */

  const filteredSellers = useMemo(() => {
    if (collection) {
      return [];
    }

    const normalized =
      searchTerm.trim().toLowerCase();

    if (!normalized) {
      return sellers;
    }

    return sellers.filter((seller) => {
      const haystack = [
        seller.name,
        seller.specialty,
        seller.bio,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }, [
    collection,
    searchTerm,
    sellers,
  ]);

  /* CATEGORY-SPECIFIC SELLERS */

  const categorySellers = useMemo(() => {
    if (!collectionName || !activeCategory) {
      return [];
    }

    const sellerIds = new Set<string>();

    categoryProducts.forEach((product) => {
      if (
        product.seller_id !== undefined &&
        product.seller_id !== null
      ) {
        sellerIds.add(
          String(product.seller_id)
        );
      }
    });

    const matchingSellers = new Map<
      string,
      Seller
    >();

    sellers.forEach((seller) => {
      const sellerId = String(seller.id);

      if (sellerIds.has(sellerId)) {
        matchingSellers.set(
          sellerId,
          seller
        );
      }
    });

    return [...matchingSellers.values()].sort(
      (a, b) =>
        a.name.localeCompare(b.name)
    );
  }, [
    activeCategory,
    categoryProducts,
    collectionName,
    sellers,
  ]);

  const showCategorySellers = Boolean(
    collectionName &&
    activeCategory &&
    !categoriesLoading &&
    !categoriesError
  );

  const categorySellersLoading =
    productsLoading || sellersLoading;

  /* PAGE CONTENT */

  return (
    <div className="shop-page">

      {/* DEPARTMENT NAVIGATION */}

      {collectionName && (
        <StorefrontNav
          searchTerm={searchTerm}
          onSearchChange={changeSearchTerm}
          onSearchSubmit={submitSearch}
        >
          <nav
            className="shop-department-links"
            aria-label={`${collectionName} navigation`}
          >
            <div className="shop-department-links__featured">

              {/* CATEGORIES DROPDOWN */}

              <details className="shop-categories-menu">
                <summary className="shop-collection-nav__action">
                  <span
                    className="shop-categories-icon"
                    aria-hidden="true"
                  >
                    ☰
                  </span>

                  Categories
                </summary>

                <div className="shop-categories-menu__panel">
                  <button
                    type="button"
                    onClick={() =>
                      selectCategory('')
                    }
                  >
                    All Categories
                  </button>

                  {departmentCategories.map(
                    (item) => (
                      <details
                        key={item.id}
                        className="shop-category-group"
                      >
                        <summary>
                          {item.name}
                        </summary>

                        <div className="shop-category-group__children">
                          <button
                            type="button"
                            onClick={() =>
                              selectCategory(
                                item.id
                              )
                            }
                          >
                            View All
                          </button>

                          {item.childSubcategories?.map(
                            (child) => (
                              <button
                                key={child}
                                type="button"
                                onClick={() =>
                                  selectCategory(
                                    item.id,
                                    child
                                  )
                                }
                              >
                                {child}
                              </button>
                            )
                          )}
                        </div>
                      </details>
                    )
                  )}
                </div>
              </details>

              <span className="shop-department-links__item shop-department-links__item--featured">
                Top Sellers
              </span>

              <span className="shop-department-links__item shop-department-links__item--featured">
                Specials
              </span>
            </div>

            {/* FEATURED CATEGORY LINKS */}

            <div className="shop-department-links__categories">
              {departmentCategories
                .slice(0, 5)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`shop-department-links__item${
                      activeCategory === item.id
                        ? ' is-active'
                        : ''
                    }`}
                    onClick={() =>
                      selectCategory(item.id)
                    }
                  >
                    {item.name}
                  </button>
                ))}
            </div>
          </nav>
        </StorefrontNav>
      )}

      {/* STOREFRONT HEADING */}

      {collectionName ? (
        <header className="shop-storefront-heading">

          <h1 className="shop-storefront-heading__title">
            {storefrontTitle}
          </h1>

          <div
            className="shop-storefront-heading__flourish"
            aria-hidden="true"
          >
            <span />
            <i />
            <span />
          </div>

          {storefrontDescription && (
            <p className="shop-storefront-heading__description">
              {storefrontDescription}
            </p>
          )}

        </header>
      ) : (
        <header className="shop-hero">
          <div>
            <p className="eyebrow">
              Shop the collection
            </p>

            <h1>
              Find pieces made with intention.
            </h1>
          </div>
        </header>
      )}

      {/* GENERAL SHOP SEARCH */}

      {!collection && (
        <Searchbar
          value={searchTerm}
          onChange={changeSearchTerm}
          onSubmit={submitSearch}
          className="shop-search"
        />
      )}

      {/* DEPARTMENT SHOP LAYOUT */}

      {collectionName ? (
        <div
          className={`shop-layout${
            desktopCollapsed
              ? ' shop-layout--filters-collapsed'
              : ''
          }`}
        >

          {/* MOBILE FILTER TOGGLE */}

          <button
            type="button"
            className="shop-filters-toggle"
            ref={filterToggleRef}
            aria-expanded={isFiltersOpen}
            aria-controls="shop-filters"
            onClick={() =>
              setIsFiltersOpen(
                (isOpen) => !isOpen
              )
            }
          >
            <span aria-hidden="true">
              ✦
            </span>

            Browse {collectionName}
          </button>

          {/* DEPARTMENT SIDEBAR */}

          <aside
            id="shop-filters"
            ref={sidebarRef}
            className={`shop-sidebar${
              isFiltersOpen
                ? ' shop-sidebar--open'
                : ''
            }`}
            hidden={desktopCollapsed}
            aria-label={`${collectionName} navigation and filters`}
            aria-modal={!isDesktop}
            tabIndex={-1}
          >
            <div className="shop-sidebar__content">

              {categoriesLoading && (
                <p
                  className="shop-data-state"
                  role="status"
                >
                  Loading categories...
                </p>
              )}

              {!categoriesLoading &&
                categoriesError && (
                  <div
                    className="shop-data-state"
                    role="alert"
                  >
                    <p>
                      {categoriesError}
                    </p>

                    <button
                      type="button"
                      className="shop-clear-search"
                      onClick={() =>
                        void retryCategories()
                      }
                    >
                      Retry loading categories
                    </button>
                  </div>
                )}

              <DepartmentSidebar
                key={collection}
                department={
                  collection as
                    | 'purely-handmade'
                    | 'digital-creations'
                    | 'custom-printing'
                }
                categories={departmentCategories}
                activeCategory={activeCategory}
                activeSubcategory={activeSubcategory}
                activeIntention={intention}
                activePrice={priceBucket}
                priceBuckets={PRICE_BUCKETS}
                intentions={filterOptions.intentions}
                materials={filterOptions.materials}
                colors={filterOptions.colors}
                countries={filterOptions.countries}
                activeMaterials={materials}
                activeColors={colors}
                activeCountry={country}
                personalizable={personalizable}
                madeToOrder={madeToOrder}
                onFilterSelect={setFilterParam}
                onMultiFilterToggle={toggleMultiFilter}
                openSections={openFilterSections}
                onSectionToggle={(section, open) =>
                  setOpenFilterSections(
                    (sections) => ({
                      ...sections,
                      [section]: open,
                    })
                  )
                }
                onCategorySelect={selectCategory}
                onIntentionSelect={selectIntention}
                onPriceSelect={selectPrice}
                onClear={clearDepartmentFilters}
              />
            </div>
          </aside>

          {/* MOBILE SIDEBAR BACKDROP */}

          {isFiltersOpen && !isDesktop && (
            <button
              type="button"
              className="shop-sidebar-backdrop"
              aria-label="Close department navigation"
              onClick={() => {
                setIsFiltersOpen(false);
                filterToggleRef.current?.focus();
              }}
            />
          )}

          {/* DEPARTMENT PRODUCT RESULTS */}

          <div className="shop-main">

            {/* RESULTS TOOLBAR */}

            <div className="shop-toolbar">
              {isDesktop && (
                <button
                  type="button"
                  className="shop-toolbar__filters"
                  aria-label={
                    desktopCollapsed
                      ? 'Expand filters'
                      : 'Collapse filters'
                  }
                  aria-expanded={!desktopCollapsed}
                  aria-controls="shop-filters"
                  onClick={() =>
                    setDesktopSidebarCollapsed(
                      !desktopCollapsed
                    )
                  }
                >
                  <SlidersHorizontal
                    size={18}
                    aria-hidden="true"
                  />

                  Filters
                </button>
              )}

              {!productsLoading &&
              !productsError &&
              (
                searchTerm ||
                intention ||
                category ||
                priceBucket ||
                (
                  collection !==
                    'digital-creations' &&
                  materials.length > 0
                ) ||
                colors.length > 0 ||
                country ||
                personalizable ||
                madeToOrder
              ) ? (
                <p className="shop-results-summary">
                  {filteredProducts.length}{' '}
                  result
                  {filteredProducts.length === 1
                    ? ''
                    : 's'}

                  {searchTerm &&
                    ` for “${searchTerm}”`}

                  {intention &&
                    ` with the intention “${intention}”`}

                  {activeCategory &&
                    ` in “${
                      selectedCategory?.name ??
                      activeCategory
                    }”`}

                  {activeSubcategory &&
                    ` / ${activeSubcategory}`}

                  {activePriceBucket &&
                    ` priced ${activePriceBucket.label.toLowerCase()}`}
                </p>
              ) : (
                <span />
              )}

              {/* SORTING */}

              <label className="shop-sort">
                <span>Sort by</span>

                <select
                  value={sort}
                  onChange={(event) =>
                    selectSort(
                      event.target.value
                    )
                  }
                >
                  {SORT_OPTIONS.map(
                    (option) => (
                      <option
                        key={
                          option.id || 'default'
                        }
                        value={option.id}
                      >
                        {option.label}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>

            {/* DEPARTMENT PRODUCT GRID */}

            {productsLoading ? (
              <p
                className="shop-data-state"
                role="status"
              >
                Loading products...
              </p>
            ) : productsError ? (
              <div
                className="shop-data-state"
                role="alert"
              >
                <p>{productsError}</p>

                <button
                  type="button"
                  className="shop-clear-search"
                  onClick={() =>
                    void retryProducts()
                  }
                >
                  Retry loading products
                </button>
              </div>
            ) : filteredProducts.length > 0 ? (
              <section
                className="shop-grid"
                aria-label="Shop products"
              >
                {filteredProducts.map(
                  (product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                    />
                  )
                )}
              </section>
            ) : (
              <div
                className="shop-empty-state"
                aria-live="polite"
              >
                <h2>
                  No products match these filters.
                </h2>

                <p>
                  Try clearing a filter or
                  searching a different keyword.
                </p>

                <button
                  type="button"
                  className="shop-clear-search"
                  onClick={clearDepartmentFilters}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (

        /* GENERAL SHOP CONTENT */

        <>
          <section
            className="shop-intentions"
            aria-labelledby="shop-intentions-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">
                Shop by intention
              </p>

              <h2 id="shop-intentions-heading">
                Find what calls to you.
              </h2>
            </div>

            <div
              className="shop-intentions__list"
              role="group"
              aria-label="Filter products by intention"
            >
              <button
                type="button"
                className={`shop-intention${
                  !intention
                    ? ' shop-intention--active'
                    : ''
                }`}
                aria-pressed={!intention}
                onClick={() =>
                  selectIntention('')
                }
              >
                All intentions
              </button>

              {intentions.map(
                (availableIntention) => (
                  <button
                    key={availableIntention}
                    type="button"
                    className={`shop-intention${
                      intention === availableIntention
                        ? ' shop-intention--active'
                        : ''
                    }`}
                    aria-pressed={
                      intention === availableIntention
                    }
                    onClick={() =>
                      selectIntention(
                        availableIntention
                      )
                    }
                  >
                    {availableIntention}
                  </button>
                )
              )}
            </div>
          </section>

          {/* GENERAL SHOP TOOLBAR */}

          {(
            productsLoading ||
            productsError ||
            searchTerm ||
            intention ||
            filteredProducts.length > 0
          ) && (
            <div className="shop-toolbar">
              {!productsLoading &&
              !productsError &&
              (searchTerm || intention) ? (
                <p className="shop-results-summary">
                  {filteredProducts.length +
                    filteredSellers.length}{' '}
                  result
                  {filteredProducts.length +
                    filteredSellers.length === 1
                    ? ''
                    : 's'}

                  {searchTerm &&
                    ` for “${searchTerm}”`}

                  {intention &&
                    ` with the intention “${intention}”`}
                </p>
              ) : (
                <span />
              )}

              {!productsLoading &&
                !productsError &&
                filteredProducts.length > 0 && (
                  <label className="shop-sort">
                    <span>Sort by</span>

                    <select
                      value={sort}
                      onChange={(event) =>
                        selectSort(
                          event.target.value
                        )
                      }
                    >
                      {SORT_OPTIONS.map(
                        (option) => (
                          <option
                            key={
                              option.id ||
                              'default'
                            }
                            value={option.id}
                          >
                            {option.label}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                )}
            </div>
          )}

          {/* GENERAL SHOP PRODUCT GRID */}

          {productsLoading ? (
            <p
              className="shop-data-state"
              role="status"
            >
              Loading products...
            </p>
          ) : productsError ? (
            <div
              className="shop-data-state"
              role="alert"
            >
              <p>{productsError}</p>

              <button
                type="button"
                className="shop-clear-search"
                onClick={() =>
                  void retryProducts()
                }
              >
                Retry loading products
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            <section
              className="shop-grid"
              aria-label="Shop products"
            >
              {filteredProducts.map(
                (product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                  />
                )
              )}
            </section>
          ) : (
            <div
              className="shop-empty-state"
              aria-live="polite"
            >
              <h2>
                No products match your search.
              </h2>

              <p>
                Try another keyword like
                “ceramics,” “journal,” or “moss.”
              </p>

              <button
                type="button"
                className="shop-clear-search"
                onClick={() =>
                  changeSearchTerm('')
                }
              >
                Clear search
              </button>
            </div>
          )}
        </>
      )}

      {/* SHOPS IN THE SELECTED CATEGORY */}

      {showCategorySellers && (
        <section
          className="shop-category-sellers"
          aria-labelledby="category-sellers-heading"
        >
          <header className="shop-category-sellers__heading">
            <h2 id="category-sellers-heading">
              {activeSubcategory
                ? 'Shops in this subcategory'
                : 'Shops in this category'}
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

          {categorySellersLoading ? (
            <p
              className="shop-category-sellers__state"
              role="status"
            >
              Loading shops...
            </p>
          ) : productsError || sellersError ? (
            <div
              className="shop-category-sellers__state"
              role="alert"
            >
              <p>
                Unable to load shops in this category.
              </p>

              <button
                type="button"
                className="shop-clear-search"
                onClick={() => {
                  if (productsError) {
                    void retryProducts();
                  }

                  if (sellersError) {
                    void retrySellers();
                  }
                }}
              >
                Try again
              </button>
            </div>
          ) : categorySellers.length > 0 ? (
            <div className="shop-category-sellers__grid">
              {categorySellers.map((seller) => (
                <SellerCard
                  key={seller.id}
                  seller={seller}
                />
              ))}
            </div>
          ) : (
            <p
              className="shop-category-sellers__state"
              role="status"
            >
              No shops are available in this{' '}
              {activeSubcategory
                ? 'subcategory'
                : 'category'}{' '}
              yet.
            </p>
          )}
        </section>
      )}

      {/* GENERAL SHOP MEET THE MAKERS */}

      {!collection && (
        <section
          id="makers"
          className="shop-sellers"
          aria-label="Meet the makers"
        >
          <div className="section-heading section-heading--row">
            <div>
              <p className="eyebrow">
                Shop by maker
              </p>

              <h2>Meet the Makers</h2>
            </div>
          </div>

          {sellersLoading ? (
            <p
              className="shop-data-state"
              role="status"
            >
              Loading makers...
            </p>
          ) : sellersError ? (
            <div
              className="shop-data-state"
              role="alert"
            >
              <p>{sellersError}</p>

              <button
                type="button"
                className="shop-clear-search"
                onClick={() =>
                  void retrySellers()
                }
              >
                Retry loading makers
              </button>
            </div>
          ) : filteredSellers.length > 0 ? (
            <div className="shop-sellers-grid">
              {filteredSellers.map(
                (seller) => (
                  <SellerCard
                    key={seller.id}
                    seller={seller}
                  />
                )
              )}
            </div>
          ) : (
            <p
              className="shop-data-state"
              role="status"
            >
              {searchTerm
                ? 'No makers match your search.'
                : 'No makers available yet.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default Shop;