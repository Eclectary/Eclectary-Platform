import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';

import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import StorefrontNav from '../components/StorefrontNav';
import { products } from '../data/products';
import {
  getPublicSellerById,
  getSellerById,
} from '../services/sellerApi';
import { getProducts } from '../services/productApi';
import type { Product, Seller } from '../types';
import '../styles/seller-detail.css';

type ShopSection =
  | 'items'
  | 'about'
  | 'reviews'
  | 'policies';

type ShopSort =
  | 'default'
  | 'price-low'
  | 'price-high'
  | 'name-ascending'
  | 'name-descending';

type SellerProfile = {
  id: string;
  seller?: Seller;
  products: Product[];
  error?: string;
};

type ShopSeller = Seller & {
  banner_url?: string | null;
};

const shopSections: {
  id: ShopSection;
  label: string;
}[] = [
  { id: 'items', label: 'Shop Items' },
  { id: 'about', label: 'About the Maker' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'policies', label: 'Shop Policies' },
];

function isVisibleProduct(product: Product): boolean {
  return (
    product.active &&
    (
      product.approval_status === undefined ||
      product.approval_status === 'approved'
    )
  );
}

function normalizeText(value: unknown): string {
  return typeof value === 'string'
    ? value.trim()
    : '';
}

function SearchIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function ShopIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10v10h16V10" />
      <path d="M3 10l2-6h14l2 6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M10 20v-6h4v6" />
    </svg>
  );
}

function SellerDetail() {
  const { id } = useParams();

  return (
    <>
      <StorefrontNav />

      <SellerDetailLoader
        key={id}
        sellerId={id}
      />
    </>
  );
}

function SellerDetailLoader({
  sellerId,
}: {
  sellerId?: string;
}) {
  const isPublicSeller = Boolean(
    sellerId && /^\d+$/.test(sellerId)
  );

  const [profile, setProfile] =
    useState<SellerProfile | null>(null);

  const currentProfile =
    profile?.id === sellerId
      ? profile
      : null;

  const loading =
    isPublicSeller && !currentProfile;

  const error = currentProfile?.error;

  const seller = isPublicSeller
    ? currentProfile?.seller
    : (
        sellerId
          ? getSellerById(sellerId)
          : undefined
      );

  const sellerProducts = (
    isPublicSeller
      ? currentProfile?.products ?? []
      : seller
        ? products.filter(
            (product) => product.creator === seller.name
          )
        : []
  ).filter(isVisibleProduct);

  useEffect(() => {
    if (!sellerId || !isPublicSeller) return;

    let active = true;

    const loadSeller = async () => {
      let sellerLoaded = false;

      try {
        const publicSeller =
          await getPublicSellerById(sellerId);

        sellerLoaded = true;

        const catalog = await getProducts();

        if (!active) return;

        setProfile({
          id: sellerId,
          seller: publicSeller,
          products: catalog
            .filter(
              (product) =>
                product.seller_id != null &&
                String(product.seller_id) ===
                  String(publicSeller.id)
            )
            .map((product) => ({
              ...product,
              price: Number(product.price),
              creator: publicSeller.name,
            })),
        });
      } catch (cause) {
        if (!active) return;

        setProfile({
          id: sellerId,
          products: [],
          error:
            !sellerLoaded &&
            isAxiosError(cause) &&
            cause.response?.status === 404
              ? undefined
              : 'Unable to load this shop.',
        });
      }
    };

    void loadSeller();

    return () => {
      active = false;
    };
  }, [sellerId, isPublicSeller]);

  if (loading || error) {
    return (
      <section className="seller-detail seller-detail--empty">
        <p role={error ? 'alert' : 'status'}>
          {error || 'Loading shop...'}
        </p>

        <Link
          className="seller-detail__back-link"
          to="/shop"
        >
          Return to the shop
        </Link>
      </section>
    );
  }

  if (!seller) {
    return (
      <section
        className="seller-detail seller-detail--empty"
        aria-live="polite"
      >
        <p className="seller-detail__eyebrow">
          Seller not found
        </p>

        <h1>That shop is unavailable.</h1>

        <Link
          className="seller-detail__back-link"
          to="/shop"
        >
          Return to the shop
        </Link>
      </section>
    );
  }

  return (
    <SellerShop
      seller={seller}
      sellerProducts={sellerProducts}
    />
  );
}

function SellerShop({
  seller,
  sellerProducts,
}: {
  seller: ShopSeller;
  sellerProducts: Product[];
}) {
  const [activeSection, setActiveSection] =
    useState<ShopSection>('items');

  const [searchQuery, setSearchQuery] =
    useState('');

  const [sortBy, setSortBy] =
    useState<ShopSort>('default');

  const bannerUrl = normalizeText(
    seller.banner_url
  );

  const country = normalizeText(
    seller.country
  );

  const specialty = normalizeText(
    seller.specialty
  );

  const bio = normalizeText(
    seller.bio
  );

  const sellerInitial =
    seller.name.trim().charAt(0).toUpperCase() || 'M';

  const normalizedSearch =
    searchQuery.trim().toLowerCase();

  const filteredProducts = sellerProducts.filter(
    (product) => {
      if (!normalizedSearch) return true;

      const searchableText = [
        product.title,
        product.description,
        product.category,
        product.subcategory,
      ]
        .map(normalizeText)
        .join(' ')
        .toLowerCase();

      return normalizedSearch
        .split(/\s+/)
        .every((word) =>
          searchableText.includes(word)
        );
    }
  );

  const visibleProducts = [...filteredProducts];

  switch (sortBy) {
    case 'price-low':
      visibleProducts.sort(
        (a, b) => Number(a.price) - Number(b.price)
      );
      break;

    case 'price-high':
      visibleProducts.sort(
        (a, b) => Number(b.price) - Number(a.price)
      );
      break;

    case 'name-ascending':
      visibleProducts.sort(
        (a, b) => a.title.localeCompare(b.title)
      );
      break;

    case 'name-descending':
      visibleProducts.sort(
        (a, b) => b.title.localeCompare(a.title)
      );
      break;

    default:
      break;
  }

  const ratedProducts = sellerProducts.filter(
    (product) =>
      typeof product.rating === 'number' &&
      Number.isFinite(product.rating) &&
      product.rating >= 0 &&
      product.rating <= 5 &&
      typeof product.reviewCount === 'number' &&
      Number.isFinite(product.reviewCount) &&
      product.reviewCount > 0
  );

  const totalReviews = ratedProducts.reduce(
    (total, product) =>
      total + Number(product.reviewCount),
    0
  );

  const averageRating =
    totalReviews > 0
      ? ratedProducts.reduce(
          (total, product) =>
            total +
            Number(product.rating) *
              Number(product.reviewCount),
          0
        ) / totalReviews
      : null;

  return (
    <article className="seller-detail">

      <Link
        className="seller-detail__back-link"
        to="/shop"
      >
        ← Back to shop
      </Link>

      <div className="seller-detail__surface">

        {/* OPTIONAL SHOP BANNER */}

        {bannerUrl && (
          <div className="seller-detail__banner">
            <ProductImage
              image={bannerUrl}
              alt={`${seller.name} shop banner`}
              className="seller-detail__banner-image"
              fallbackClassName="seller-detail__banner-placeholder"
            />
          </div>
        )}

        {/* SHOP PROFILE */}

        <header className="seller-detail__hero">

          <div className="seller-detail__image-wrap">
            {seller.image ? (
              <ProductImage
                image={seller.image}
                alt={seller.name}
                className="seller-detail__image"
                fallbackClassName="seller-detail__image-placeholder"
              />
            ) : (
              <div
                className="seller-detail__image-placeholder"
                aria-hidden="true"
              >
                {sellerInitial}
              </div>
            )}
          </div>

          <div className="seller-detail__copy">

            <p className="seller-detail__eyebrow">
              Independent maker
            </p>

            <h1>{seller.name}</h1>

            {specialty && (
              <p className="seller-detail__specialty">
                {specialty}
              </p>
            )}

            {bio && (
              <p className="seller-detail__bio">
                {bio}
              </p>
            )}

            <div
              className="seller-detail__stats"
              aria-label={`${seller.name} shop information`}
            >

              <span className="seller-detail__stat">
                <ShopIcon />

                <span>
                  <strong>
                    {sellerProducts.length}
                  </strong>{' '}
                  {sellerProducts.length === 1
                    ? 'item'
                    : 'items'}
                </span>
              </span>

              {averageRating !== null && (
                <span className="seller-detail__stat">
                  <span
                    className="seller-detail__rating-star"
                    aria-hidden="true"
                  >
                    ★
                  </span>

                  <span>
                    <strong>
                      {averageRating.toFixed(1)}
                    </strong>{' '}
                    ({totalReviews}{' '}
                    {totalReviews === 1
                      ? 'review'
                      : 'reviews'})
                  </span>
                </span>
              )}

              {country && (
                <span className="seller-detail__stat">
                  <LocationIcon />
                  <span>{country}</span>
                </span>
              )}

            </div>

          </div>

        </header>

        {/* SHOP NAVIGATION */}

        <nav
          className="seller-detail__navigation"
          aria-label="Shop sections"
        >
          {shopSections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`seller-detail__nav-button ${
                activeSection === section.id
                  ? 'is-active'
                  : ''
              }`}
              aria-pressed={
                activeSection === section.id
              }
              aria-controls="seller-shop-content"
              onClick={() =>
                setActiveSection(section.id)
              }
            >
              {section.label}

              {section.id === 'items' && (
                <span className="seller-detail__nav-count">
                  {sellerProducts.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div
          id="seller-shop-content"
          className="seller-detail__shop-content"
        >

          {/* SHOP ITEMS */}

          {activeSection === 'items' && (
            <section
              className="seller-detail__catalog"
              aria-labelledby="seller-catalog-heading"
            >

              <div className="seller-detail__catalog-heading">

                <div className="seller-detail__section-title">

                  <h2 id="seller-catalog-heading">
                    Shop Items
                  </h2>

                  <p>
                    {visibleProducts.length}{' '}
                    {visibleProducts.length === 1
                      ? 'item'
                      : 'items'}

                    {normalizedSearch
                      ? ' found'
                      : ' in this shop'}
                  </p>

                </div>

                <div className="seller-detail__controls">

                  <div className="seller-detail__search">
                    <SearchIcon />

                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) =>
                        setSearchQuery(event.target.value)
                      }
                      placeholder="Search this shop"
                      aria-label="Search this shop"
                    />

                    {searchQuery && (
                      <button
                        type="button"
                        className="seller-detail__clear-search"
                        aria-label="Clear shop search"
                        onClick={() => setSearchQuery('')}
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="seller-detail__sort">
                    <label htmlFor="seller-shop-sort">
                      Sort by
                    </label>

                    <select
                      id="seller-shop-sort"
                      value={sortBy}
                      onChange={(event) =>
                        setSortBy(
                          event.target.value as ShopSort
                        )
                      }
                    >
                      <option value="default">
                        Default
                      </option>

                      <option value="price-low">
                        Price: Low to High
                      </option>

                      <option value="price-high">
                        Price: High to Low
                      </option>

                      <option value="name-ascending">
                        Name: A–Z
                      </option>

                      <option value="name-descending">
                        Name: Z–A
                      </option>
                    </select>
                  </div>

                </div>

              </div>

              {visibleProducts.length > 0 ? (
                <div className="seller-detail__products">

                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                    />
                  ))}

                </div>
              ) : sellerProducts.length > 0 ? (
                <div className="seller-detail__empty-catalog">

                  <h3>No matching items</h3>

                  <p>
                    Try a different search to explore
                    this maker's collection.
                  </p>

                  <button
                    type="button"
                    className="seller-detail__outline-button"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear search
                  </button>

                </div>
              ) : (
                <div className="seller-detail__empty-catalog">

                  <h3>
                    This maker is preparing their
                    first collection.
                  </h3>

                  <p>
                    Browse the rest of Eclectary while
                    their shop comes together.
                  </p>

                  <Link
                    className="seller-detail__shop-link"
                    to="/shop"
                  >
                    Explore all shops
                  </Link>

                </div>
              )}

            </section>
          )}

          {/* ABOUT THE MAKER */}

          {activeSection === 'about' && (
            <section
              className="seller-detail__information"
              aria-labelledby="seller-about-heading"
            >

              <div className="seller-detail__section-title">
                <h2 id="seller-about-heading">
                  About the Maker
                </h2>
              </div>

              <div className="seller-detail__about-layout">

                <div className="seller-detail__about-image-wrap">

                  {seller.image ? (
                    <ProductImage
                      image={seller.image}
                      alt={seller.name}
                      className="seller-detail__about-image"
                      fallbackClassName="seller-detail__image-placeholder"
                    />
                  ) : (
                    <div
                      className="seller-detail__image-placeholder"
                      aria-hidden="true"
                    >
                      {sellerInitial}
                    </div>
                  )}

                </div>

                <div className="seller-detail__about-copy">

                  <h3>{seller.name}</h3>

                  {specialty && (
                    <p className="seller-detail__specialty">
                      {specialty}
                    </p>
                  )}

                  <p className="seller-detail__full-bio">
                    {bio ||
                      'This maker has not added their story yet.'}
                  </p>

                  {country && (
                    <div className="seller-detail__about-location">
                      <LocationIcon />
                      <span>Located in {country}</span>
                    </div>
                  )}

                </div>

              </div>

            </section>
          )}

          {/* SHOP REVIEWS */}

          {activeSection === 'reviews' && (
            <section
              className="seller-detail__information"
              aria-labelledby="seller-reviews-heading"
            >

              <div className="seller-detail__section-title">
                <h2 id="seller-reviews-heading">
                  Shop Reviews
                </h2>
              </div>

              {averageRating !== null ? (
                <>
                  <div className="seller-detail__review-summary">

                    <strong className="seller-detail__review-score">
                      {averageRating.toFixed(1)}
                    </strong>

                    <div>
                      <div
                        className="seller-detail__review-stars"
                        aria-label={`${averageRating.toFixed(1)} out of 5 stars`}
                      >
                        {'★'.repeat(
                          Math.round(averageRating)
                        )}

                        {'☆'.repeat(
                          5 - Math.round(averageRating)
                        )}
                      </div>

                      <p>
                        Based on {totalReviews}{' '}
                        {totalReviews === 1
                          ? 'product review'
                          : 'product reviews'}
                      </p>
                    </div>

                  </div>

                  <div className="seller-detail__rated-products">

                    {ratedProducts.map((product) => (
                      <Link
                        key={product.id}
                        className="seller-detail__rated-product"
                        to={`/product/${product.id}#customer-reviews`}
                      >

                        <ProductImage
                          image={product.image}
                          alt={product.title}
                          className="seller-detail__rated-image"
                          fallbackClassName="seller-detail__rated-image-placeholder"
                        />

                        <div>
                          <h3>{product.title}</h3>

                          <p>
                            <span className="seller-detail__rating-star">
                              ★
                            </span>{' '}
                            {Number(product.rating).toFixed(1)}
                            {' · '}
                            {product.reviewCount}{' '}
                            {product.reviewCount === 1
                              ? 'review'
                              : 'reviews'}
                          </p>
                        </div>

                        <span className="seller-detail__review-link">
                          View product →
                        </span>

                      </Link>
                    ))}

                  </div>
                </>
              ) : (
                <p className="seller-detail__empty-note">
                  No product reviews available yet.
                </p>
              )}

            </section>
          )}

          {/* SHOP POLICIES */}

          {activeSection === 'policies' && (
            <section
              className="seller-detail__information"
              aria-labelledby="seller-policies-heading"
            >

              <div className="seller-detail__section-title">
                <h2 id="seller-policies-heading">
                  Shop Policies
                </h2>
              </div>

              <div className="seller-detail__policy-grid">

                <div className="seller-detail__policy">
                  <h3>Shipping &amp; Delivery</h3>

                  <p>
                    Check individual product listings
                    for available shipping, processing
                    and delivery information.
                  </p>
                </div>

                <div className="seller-detail__policy">
                  <h3>Returns &amp; Exchanges</h3>

                  <p>
                    Review the return information
                    provided on each product listing.
                  </p>
                </div>

              </div>

              <button
                type="button"
                className="seller-detail__outline-button"
                onClick={() => setActiveSection('items')}
              >
                Browse shop items
              </button>

            </section>
          )}

        </div>

      </div>

    </article>
  );
}

export default SellerDetail;