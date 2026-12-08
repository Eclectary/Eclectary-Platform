import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';

import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import StorefrontNav from '../components/StorefrontNav';
import { getStarSegments } from '../utils/starRating';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { getPublicSellerById, getSellers } from '../services/sellerApi';
import { getProductById, getProducts } from '../services/productApi';
import { getCategories } from '../services/categoryApi';
import {
  categories as categoryMetadata,
  getProductCollection,
} from '../data/categories';
import type { Product, Seller } from '../types';
import '../styles/product-detail.css';

type ProductReview = {
  id?: string | number;
  rating?: number;
  title?: string;
  comment?: string;
  body?: string;
  reviewer_name?: string;
  verified_purchase?: boolean;
  created_at?: string;
  images?: string[];
};

type ProductExtras = Product & {
  short_description?: string | null;
  care_instructions?: string | null;
  dimensions?: string | null;
  capacity?: string | null;
  width?: string | number | null;
  height?: string | number | null;
  depth?: string | number | null;
  dimension_unit?: string | null;
  processing_time?: string | null;
  shipping_origin?: string | null;
  shipping_cost_description?: string | null;
  return_policy?: string | null;
  return_instructions?: string | null;
  delivery_instructions?: string | null;
  file_format?: string | null;
  reviews?: ProductReview[];
  faqs?: Array<{
    question: string;
    answer: string;
  }>;
};

type DetailIconName =
  | 'shipping'
  | 'returns'
  | 'download'
  | 'location'
  | 'package'
  | 'shield'
  | 'personalization'
  | 'chevron'
  | 'handmade'
  | 'materials'
  | 'size'
  | 'care'
  | 'color'
  | 'intention'
  | 'file';

function normalizeText(value: unknown): string {
  return typeof value === 'string'
    ? value.trim()
    : '';
}

function formatMeasurement(
  value: unknown,
  unit: string
): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return [String(value), unit].filter(Boolean).join(' ');
  }

  const text = normalizeText(value);

  if (!text) return '';

  if (/^\d+(?:\.\d+)?$/.test(text) && unit) {
    return `${text} ${unit}`;
  }

  return text;
}

function getOrigin(state: unknown): string | undefined {
  if (!state || typeof state !== 'object') return undefined;

  const from = Reflect.get(state, 'from');

  if (!from || typeof from !== 'object') return undefined;

  const pathname = Reflect.get(from, 'pathname');
  const search = Reflect.get(from, 'search');
  const hash = Reflect.get(from, 'hash');

  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    /[\\?#\u0000-\u001f\u007f]/.test(pathname) ||
    typeof search !== 'string' ||
    (search !== '' && !search.startsWith('?')) ||
    typeof hash !== 'string' ||
    (hash !== '' && !hash.startsWith('#')) ||
    /[\u0000-\u001f\u007f]/.test(search + hash)
  ) {
    return undefined;
  }

  return `${pathname}${search}${hash}`;
}

function isDepartment(
  value: unknown
): value is NonNullable<Product['collection']> {
  return (
    value === 'purely-handmade' ||
    value === 'digital-creations' ||
    value === 'custom-printing'
  );
}

function isVisibleProduct(product: Product): boolean {
  return (
    product.active &&
    (
      product.approval_status === undefined ||
      product.approval_status === 'approved'
    )
  );
}

function sameSeller(a: Product, b: Product): boolean {
  if (a.seller_id != null && b.seller_id != null) {
    return String(a.seller_id) === String(b.seller_id);
  }

  return Boolean(
    a.creator &&
    b.creator &&
    a.creator.trim().toLowerCase() ===
      b.creator.trim().toLowerCase()
  );
}

function getShortDescription(product: ProductExtras): string {
  const custom = normalizeText(product.short_description);

  if (custom) return custom;

  const full = normalizeText(product.description)
    .replace(/\s+/g, ' ');

  if (!full) return '';

  const limit = 160;

  if (full.length <= limit) return full;

  const sentenceEnd = full.search(/[.!?](?:\s|$)/);

  if (sentenceEnd >= 35 && sentenceEnd < limit) {
    return full.slice(0, sentenceEnd + 1);
  }

  const cut = full.lastIndexOf(' ', limit);

  return `${full.slice(0, cut > 80 ? cut : limit).trimEnd()}…`;
}

function getDescriptionParagraphs(
  description?: string | null
): string[] {
  const text = normalizeText(description);

  if (!text) return [];

  return text
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function validRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 5
  );
}

function formatReviewDate(
  value?: string
): string | undefined {
  if (!value) return undefined;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function RatingStars({ rating }: { rating: number }) {
  const segments = getStarSegments(rating);

  return (
    <span
      className="product-detail__stars"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {'★'.repeat(segments.filled)}
      {'☆'.repeat(segments.empty)}
    </span>
  );
}

function DetailIcon({ name }: { name: DetailIconName }) {
  return (
    <svg
      className="product-detail__information-icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'shipping' && (
        <>
          <path d="M3 5h12v12H3z" />
          <path d="M15 9h4l3 4v4h-7" />
          <path d="M15 13h7" />
          <circle cx="7" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
        </>
      )}

      {name === 'returns' && (
        <>
          <path d="M20 7v5h-5" />
          <path d="M4 17v-5h5" />
          <path d="M5.5 8a7 7 0 0 1 11.6-2L20 12" />
          <path d="M18.5 16a7 7 0 0 1-11.6 2L4 12" />
        </>
      )}

      {name === 'download' && (
        <>
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M4 16v5h16v-5" />
        </>
      )}

      {name === 'location' && (
        <>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      )}

      {name === 'package' && (
        <>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
          <path d="m7.5 5.5 9 5" />
        </>
      )}

      {name === 'shield' && (
        <>
          <path d="M12 3 3.5 6.5v5c0 5 3.5 8.5 8.5 10 5-1.5 8.5-5 8.5-10v-5L12 3Z" />
          <path d="m8.5 12 2.5 2.5 4.5-5" />
        </>
      )}

      {name === 'personalization' && (
        <>
          <path d="m14 5 5 5" />
          <path d="M4 20l5-1 12-12-4-4L5 15l-1 5Z" />
          <path d="M4 20h16" />
        </>
      )}

      {name === 'chevron' && (
        <path d="m6 9 6 6 6-6" />
      )}

      {name === 'handmade' && (
        <>
          <path d="M7 11V6a1.5 1.5 0 0 1 3 0v4" />
          <path d="M10 10V4a1.5 1.5 0 0 1 3 0v6" />
          <path d="M13 10V6a1.5 1.5 0 0 1 3 0v5" />
          <path d="M16 11V9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-14 0l-2-3a1.5 1.5 0 0 1 2.5-1.5L7 11Z" />
        </>
      )}

      {name === 'materials' && (
        <>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 12 9 5 9-5" />
          <path d="m3 16 9 5 9-5" />
        </>
      )}

      {name === 'size' && (
        <>
          <path d="m3 17 14-14 4 4L7 21Z" />
          <path d="m13 7 3 3" />
          <path d="m9 11 3 3" />
          <path d="m5 15 3 3" />
        </>
      )}

      {name === 'care' && (
        <>
          <path d="M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12Z" />
          <path d="M8 15a4 4 0 0 0 4 4" />
        </>
      )}

      {name === 'color' && (
        <>
          <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.2h2a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5Z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10" cy="7.5" r="1" />
          <circle cx="15" cy="7.5" r="1" />
        </>
      )}

      {name === 'intention' && (
        <path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8L12 3Z" />
      )}

      {name === 'file' && (
        <>
          <path d="M5 3h9l5 5v13H5Z" />
          <path d="M14 3v6h5" />
          <path d="M8 13h8" />
          <path d="M8 17h6" />
        </>
      )}
    </svg>
  );
}

type PurchaseInformationRowProps = {
  icon: DetailIconName;
  title: string;
  description?: string | null;
};

function PurchaseInformationRow({
  icon,
  title,
  description,
}: PurchaseInformationRowProps) {
  const descriptionText = normalizeText(description);

  return (
    <div className="product-detail__purchase-info-row">
      <DetailIcon name={icon} />

      <div className="product-detail__purchase-info-content">
        <strong>{title}</strong>

        {descriptionText !== '' && (
          <p>{descriptionText}</p>
        )}
      </div>
    </div>
  );
}

function ProductDetail() {
  const { id } = useParams();

  return (
    <>
      <StorefrontNav />
      <ProductDetailLoader key={id} productId={id} />
    </>
  );
}

function ProductDetailLoader({
  productId,
}: {
  productId?: string;
}) {
  const origin = getOrigin(useLocation().state);

  const [product, setProduct] = useState<Product | null>(null);

  const [department, setDepartment] =
    useState<Product['collection']>();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [relatedError, setRelatedError] = useState(false);

  useEffect(() => {
    let active = true;

    if (!productId) {
      setLoading(false);
      return;
    }

    void getProductById(productId)
      .then(async (data) => {
        let collection = isDepartment(data.collection)
          ? data.collection
          : getProductCollection(data, categoryMetadata);

        if (!collection && data.category_id !== undefined) {
          try {
            collection = getProductCollection(
              data,
              await getCategories()
            );
          } catch (cause) {
            console.warn(
              'Unable to determine product department.',
              cause
            );
          }
        }

        if (active) {
          setProduct(data);
          setDepartment(collection);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            !(
              isAxiosError(cause) &&
              cause.response?.status === 404
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    void getProducts()
      .then((data) => {
        if (active) setAllProducts(data);
      })
      .catch(() => {
        if (active) setRelatedError(true);
      });

    return () => {
      active = false;
    };
  }, [productId, origin]);

  const backTo =
    origin ??
    (
      department
        ? `/shop?collection=${encodeURIComponent(department)}`
        : '/shop'
    );

  if (loading) {
    return (
      <section
        className="product-detail product-detail--empty"
        role="status"
      >
        Loading product...
      </section>
    );
  }

  if (error) {
    return (
      <section className="product-detail product-detail--empty">
        <h1>Unable to load this product.</h1>

        <Link className="product-detail__back-link" to={backTo}>
          Return to shop
        </Link>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="product-detail product-detail--empty">
        <h1>That item is no longer available.</h1>

        <Link className="product-detail__back-link" to={backTo}>
          Return to shop
        </Link>
      </section>
    );
  }

  return (
    <ProductDetailContent
      product={product}
      department={department}
      allProducts={allProducts}
      relatedError={relatedError}
      backTo={backTo}
    />
  );
}

function ProductDetailContent({
  product,
  department,
  allProducts,
  relatedError,
  backTo,
}: {
  product: Product;
  department?: Product['collection'];
  allProducts: Product[];
  relatedError: boolean;
  backTo: string;
}) {
  const {
    addToCart,
    isInCart,
    canModifyCart,
    mutationLoading,
    mutationError,
  } = useCart();

  const {
    toggleWishlist,
    isWishlisted,
  } = useWishlist();

  const [publicSeller, setPublicSeller] =
    useState<Seller | null>(null);

  const [sellerError, setSellerError] = useState(false);

  const [selectedImage, setSelectedImage] = useState(
    product.image ?? ''
  );

  const [quantity, setQuantity] = useState(1);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showReturnPolicy, setShowReturnPolicy] = useState(false);

  const extras = product as ProductExtras;

  useEffect(() => {
    let active = true;

    if (product.seller_id === undefined) return;

    void getPublicSellerById(String(product.seller_id))
      .then((data) => {
        if (active) setPublicSeller(data);
      })
      .catch(() => {
        if (active) setSellerError(true);
      });

    return () => {
      active = false;
    };
  }, [product.seller_id]);

  const seller =
    product.seller_id !== undefined
      ? publicSeller
      : getSellers().find(
          (item) => item.name === product.creator
        );

  const gallery = [
    ...new Set(
      (product.images ?? []).filter(Boolean)
    ),
  ];

  if (gallery.length === 0 && product.image) {
    gallery.push(product.image);
  }

  const mainImage = selectedImage || gallery[0] || null;

  const rating = validRating(product.rating)
    ? product.rating
    : undefined;

  const reviews = (
    Array.isArray(extras.reviews)
      ? extras.reviews
      : []
  ).filter(
    (review) =>
      review &&
      (
        Boolean(normalizeText(review.comment)) ||
        Boolean(normalizeText(review.body)) ||
        Boolean(normalizeText(review.title)) ||
        validRating(review.rating) ||
        (
          Array.isArray(review.images) &&
          review.images.length > 0
        )
      )
  );

  const reviewCount =
    product.reviewCount ??
    (reviews.length > 0 ? reviews.length : undefined);

  const visibleReviews = showAllReviews
    ? reviews
    : reviews.slice(0, 1);

  const shortDescription = getShortDescription(extras);

  const descriptionParagraphs = getDescriptionParagraphs(
    product.description
  );

  const faqs = (
    Array.isArray(extras.faqs) ? extras.faqs : []
  ).filter(
    (faq) =>
      faq &&
      typeof faq.question === 'string' &&
      faq.question.trim().length > 0 &&
      typeof faq.answer === 'string' &&
      faq.answer.trim().length > 0
  );

  const collection = department ?? product.collection;

  const isDigital = collection === 'digital-creations';

  /* PURCHASE AND SHIPPING INFORMATION */

  const sellerCountry: string =
    normalizeText(product.seller_country) ||
    normalizeText(seller?.country);

  const shippingOrigin: string =
    normalizeText(extras.shipping_origin);

  const purchaseLocation: string =
    shippingOrigin || sellerCountry;

  const processingTime: string =
    normalizeText(extras.processing_time);

  const returnPolicy: string =
    normalizeText(extras.return_policy);

  const returnInstructions: string =
    normalizeText(extras.return_instructions);

  /* GROUPED PRODUCT HIGHLIGHTS */

  const makerName =
    normalizeText(seller?.name) ||
    normalizeText(product.creator);

  const materials = Array.isArray(product.materials)
    ? product.materials
        .map(normalizeText)
        .filter(Boolean)
        .join(', ')
    : '';

  const colors = Array.isArray(product.colors)
    ? product.colors
        .map(normalizeText)
        .filter(Boolean)
        .join(', ')
    : '';

  const intentions = Array.isArray(product.intentions)
    ? product.intentions
        .map(normalizeText)
        .filter(Boolean)
        .join(', ')
    : '';

  const dimensionUnit = normalizeText(extras.dimension_unit);

  const width = formatMeasurement(extras.width, dimensionUnit);
  const height = formatMeasurement(extras.height, dimensionUnit);
  const depth = formatMeasurement(extras.depth, dimensionUnit);

  const dimensions = normalizeText(extras.dimensions);
  const capacity = normalizeText(extras.capacity);

  const measurements = [
    width ? { label: 'Width', value: width } : null,
    height ? { label: 'Height', value: height } : null,
    depth ? { label: 'Depth', value: depth } : null,
    dimensions && !width && !height && !depth
      ? { label: 'Dimensions', value: dimensions }
      : null,
    capacity
      ? { label: 'Capacity', value: capacity }
      : null,
  ].filter(
    (
      measurement
    ): measurement is { label: string; value: string } =>
      measurement !== null
  );

  const careInstructions = normalizeText(
    extras.care_instructions
  );

  const fileFormat = normalizeText(extras.file_format);

  const hasHighlights = Boolean(
    makerName ||
    isDigital ||
    (!isDigital && purchaseLocation) ||
    materials ||
    measurements.length ||
    colors ||
    intentions ||
    careInstructions ||
    (isDigital && fileFormat)
  );

  /* ADDITIONAL PRODUCTS */

  const otherProducts = allProducts.filter(
    (item) =>
      String(item.id) !== String(product.id) &&
      isVisibleProduct(item)
  );

  const moreFromSeller = otherProducts
    .filter((item) => sameSeller(item, product))
    .slice(0, 6);

  const relatedProducts = otherProducts
    .filter((item) => !sameSeller(item, product))
    .sort((a, b) => {
      const score = (item: Product) =>
        Number(
          item.category_id !== undefined &&
          item.category_id === product.category_id
        ) +
        Number(
          Boolean(
            item.category &&
            item.category === product.category
          )
        ) +
        Number(
          Boolean(
            item.collection &&
            item.collection === collection
          )
        );

      return score(b) - score(a);
    })
    .slice(0, 6);

  return (
    <article className="product-detail">

      <Link
        className="product-detail__back-link"
        to={backTo}
      >
        ← Back to shop
      </Link>

      {/* SHARED PRODUCT SURFACE */}

      <div className="product-detail__surface">

        {/* TOP: THREE COLUMNS */}

        <div className="product-detail__layout">

          {/* LEFT: PRODUCT IMAGES */}

          <div
            className="product-detail__gallery"
            aria-label="Product gallery"
          >
            <div className="product-detail__thumbs">
              {gallery.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`product-detail__thumb ${
                    mainImage === image ? 'is-active' : ''
                  }`}
                  onClick={() => setSelectedImage(image)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={mainImage === image}
                >
                  <ProductImage
                    image={image}
                    alt={`${product.title}, image ${index + 1}`}
                    className="product-detail__thumb-image"
                    fallbackClassName="product-detail__thumb-placeholder"
                  />
                </button>
              ))}
            </div>

            <div className="product-detail__main-image-wrap">
              <ProductImage
                image={mainImage}
                alt={product.title}
                className="product-detail__main-image"
                fallbackClassName="product-detail__main-image-placeholder"
              />
            </div>
          </div>

          {/* MIDDLE: PRODUCT INFORMATION */}

          <div className="product-detail__content">
            {product.tag && (
              <p className="product-detail__eyebrow">
                {product.tag}
              </p>
            )}

            <h1>{product.title}</h1>

            {rating !== undefined ? (
              <div className="product-detail__rating">
                <RatingStars rating={rating} />

                <strong>{rating.toFixed(1)}</strong>

                <a
                  href="#customer-reviews"
                  className="product-detail__review-link"
                >
                  {reviewCount !== undefined
                    ? `${reviewCount} ${
                        reviewCount === 1
                          ? 'review'
                          : 'reviews'
                      }`
                    : 'See rating'}
                </a>
              </div>
            ) : (
              <p className="product-detail__no-reviews">
                No reviews yet
              </p>
            )}

            {shortDescription && (
              <p className="product-detail__description">
                {shortDescription}
              </p>
            )}

            <div className="product-detail__seller">
              <span className="product-detail__seller-label">
                Made by
              </span>

              {seller ? (
                <Link
                  className="product-detail__seller-name"
                  to={`/seller/${seller.id}`}
                >
                  {seller.name}
                </Link>
              ) : (
                <strong className="product-detail__seller-name">
                  {product.creator}
                </strong>
              )}

              {seller && (
                <Link
                  className="product-detail__shop-link"
                  to={`/seller/${seller.id}`}
                >
                  Visit shop
                </Link>
              )}

              {sellerError && (
                <p role="alert">
                  Maker profile unavailable.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT: PURCHASE OPTIONS */}

          <aside
            className="product-detail__purchase"
            aria-label="Purchase options"
          >
            <div className="product-detail__purchase-heading">
              <span className="product-detail__purchase-label">
                Price
              </span>

              <strong className="product-detail__purchase-price">
                ${product.price.toFixed(2)}
              </strong>
            </div>

            <div className="product-detail__actions">
              <div className="product-detail__quantity">
                <span id="quantity-label">
                  Quantity
                </span>

                <div
                  className="product-detail__quantity-control"
                  role="group"
                  aria-labelledby="quantity-label"
                >
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() =>
                      setQuantity((value) =>
                        Math.max(1, value - 1)
                      )
                    }
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>

                  <output aria-live="polite">
                    {quantity}
                  </output>

                  <button
                    type="button"
                    disabled={quantity >= 99}
                    onClick={() =>
                      setQuantity((value) =>
                        Math.min(99, value + 1)
                      )
                    }
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="product-detail__secondary"
                onClick={() => toggleWishlist(product.id)}
              >
                {isWishlisted(product.id)
                  ? '♥ Saved to wishlist'
                  : '♡ Save for later'}
              </button>

              <button
                type="button"
                className="product-detail__button"
                disabled={
                  !canModifyCart ||
                  mutationLoading ||
                  !isVisibleProduct(product)
                }
                onClick={() => addToCart(product, quantity)}
              >
                {mutationLoading
                  ? 'Adding...'
                  : !isVisibleProduct(product)
                    ? 'Unavailable'
                    : isInCart(product.id)
                      ? 'Add another'
                      : 'Add to cart'}
              </button>

              {mutationError && (
                <p
                  className="product-detail__purchase-error"
                  role="alert"
                >
                  {mutationError}
                </p>
              )}
            </div>

            {/* BUYER PURCHASE INFORMATION */}

            <div className="product-detail__purchase-information">

              {isDigital ? (
                <PurchaseInformationRow
                  icon="download"
                  title="Digital product"
                  description="No physical item will be shipped"
                />
              ) : (
                <>
                  {product.made_to_order === true ? (
                    <PurchaseInformationRow
                      icon="package"
                      title="Made to order"
                      description={
                        processingTime
                          ? `Processing: ${processingTime}`
                          : ''
                      }
                    />
                  ) : (
                    processingTime !== '' && (
                      <PurchaseInformationRow
                        icon="package"
                        title="Processing time"
                        description={processingTime}
                      />
                    )
                  )}

                  {purchaseLocation !== '' && (
                    <PurchaseInformationRow
                      icon="location"
                      title={
                        shippingOrigin !== ''
                          ? 'Ships from'
                          : 'Seller location'
                      }
                      description={purchaseLocation}
                    />
                  )}
                </>
              )}

              {product.personalizable === true && (
                <PurchaseInformationRow
                  icon="personalization"
                  title="Personalization available"
                  description="Contact the maker for customization details"
                />
              )}

              <PurchaseInformationRow
                icon="shield"
                title="Shop with confidence"
                description="Purchase through Eclectary"
              />

            </div>

            {/* SHIPPING & RETURNS LINK */}

            <div className="product-detail__purchase-shipping">
              <a
                href="#shipping-returns"
                className="product-detail__shipping-link"
              >
                <span>
                  {isDigital
                    ? 'Digital Delivery'
                    : 'Shipping & Returns'}
                </span>

                <DetailIcon name="chevron" />
              </a>
            </div>

          </aside>
        </div>

        {/* LOWER PRODUCT INFORMATION */}

        <div className="product-detail__information">

          {/* ABOUT THIS ITEM */}

          <section
            className="product-detail__info-section product-detail__about"
            aria-labelledby="about-item-heading"
          >
            <h2 id="about-item-heading">
              About This Item
            </h2>

            {hasHighlights && (
              <div className="product-detail__highlights">

                <h3>Highlights</h3>

                <ul className="product-detail__highlight-list">

                  {/* MAKER */}

                  {makerName && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="handmade" />

                      <div className="product-detail__highlight-content">
                        <p>
                          Made by{' '}

                          {seller ? (
                            <Link
                              className="product-detail__highlight-maker"
                              to={`/seller/${seller.id}`}
                            >
                              {makerName}
                            </Link>
                          ) : (
                            <strong>{makerName}</strong>
                          )}
                        </p>
                      </div>
                    </li>
                  )}

                  {/* SHIPPING OR DIGITAL DELIVERY */}

                  {isDigital ? (
                    <li className="product-detail__highlight">
                      <DetailIcon name="download" />

                      <div className="product-detail__highlight-content">
                        <p>Digital product</p>

                        <p className="product-detail__highlight-note">
                          No physical item will be shipped.
                        </p>
                      </div>
                    </li>
                  ) : (
                    purchaseLocation !== '' && (
                      <li className="product-detail__highlight">
                        <DetailIcon name="shipping" />

                        <div className="product-detail__highlight-content">
                          <p>
                            {shippingOrigin
                              ? 'Ships from '
                              : 'Seller located in '}

                            {purchaseLocation}
                          </p>
                        </div>
                      </li>
                    )
                  )}

                  {/* MATERIALS */}

                  {materials && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="materials" />

                      <div className="product-detail__highlight-content">
                        <p>
                          Materials: {materials}
                        </p>
                      </div>
                    </li>
                  )}

                  {/* GROUPED MEASUREMENTS */}

                  {measurements.length > 0 && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="size" />

                      <div className="product-detail__highlight-content product-detail__highlight-measurements">
                        {measurements.map((measurement) => (
                          <p key={measurement.label}>
                            {measurement.label}: {measurement.value}
                          </p>
                        ))}
                      </div>
                    </li>
                  )}

                  {/* DIGITAL FILE INFORMATION */}

                  {isDigital && fileFormat && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="file" />

                      <div className="product-detail__highlight-content">
                        <p>File format: {fileFormat}</p>
                      </div>
                    </li>
                  )}

                  {/* COLORS */}

                  {colors && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="color" />

                      <div className="product-detail__highlight-content">
                        <p>Colors: {colors}</p>
                      </div>
                    </li>
                  )}

                  {/* INTENTIONS */}

                  {intentions && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="intention" />

                      <div className="product-detail__highlight-content">
                        <p>Intentions: {intentions}</p>
                      </div>
                    </li>
                  )}

                  {/* CARE INFORMATION */}

                  {careInstructions && (
                    <li className="product-detail__highlight">
                      <DetailIcon name="care" />

                      <div className="product-detail__highlight-content">
                        <p>Care: {careInstructions}</p>
                      </div>
                    </li>
                  )}

                </ul>
              </div>
            )}

            {/* FULL DESCRIPTION */}

            <div className="product-detail__about-description">

              <h3>Description</h3>

              {descriptionParagraphs.length > 0 ? (
                <div className="product-detail__description-paragraphs">
                  {descriptionParagraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className="product-detail__full-description"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="product-detail__empty-note">
                  The seller hasn't added a description yet.
                </p>
              )}

            </div>
          </section>

          {/* SHIPPING AND RETURNS */}

          <section
            id="shipping-returns"
            className="product-detail__info-section product-detail__shipping"
            aria-labelledby="shipping-returns-heading"
          >
            <h2 id="shipping-returns-heading">
              {isDigital
                ? 'Digital Delivery'
                : 'Shipping & Returns'}
            </h2>

            {isDigital ? (
              <div className="product-detail__shipping-block">

                <div className="product-detail__shipping-heading">
                  <DetailIcon name="download" />
                  <h3>Delivery information</h3>
                </div>

                <div className="product-detail__shipping-content">
                  <p className="product-detail__shipping-primary">
                    {normalizeText(extras.delivery_instructions) ||
                      'Delivery instructions are not yet available.'}
                  </p>
                </div>

              </div>
            ) : (
              <div className="product-detail__shipping-columns">

                {/* SHIPPING */}

                <div className="product-detail__shipping-block">

                  <div className="product-detail__shipping-heading">
                    <DetailIcon name="shipping" />
                    <h3>Shipping</h3>
                  </div>

                  <div className="product-detail__shipping-content">

                    <p className="product-detail__shipping-note">
                      {processingTime
                        ? `Processing time: ${processingTime}`
                        : 'Processing time not provided.'}
                    </p>

                    <p className="product-detail__shipping-note">
                      {normalizeText(extras.shipping_cost_description) ||
                        'Delivery estimate and shipping cost not yet available.'}
                    </p>

                  </div>
                </div>

                {/* RETURNS AND EXCHANGES */}

                <div className="product-detail__shipping-block">

                  <div className="product-detail__shipping-heading">
                    <DetailIcon name="returns" />
                    <h3>Returns &amp; Exchanges</h3>
                  </div>

                  <div className="product-detail__shipping-content">

                    <p className="product-detail__shipping-primary">
                      {returnPolicy ||
                        'Return policy not yet provided.'}
                    </p>

                    {returnInstructions !== '' && (
                      <>
                        <button
                          type="button"
                          className="product-detail__text-link product-detail__return-link"
                          aria-expanded={showReturnPolicy}
                          aria-controls="product-return-policy"
                          onClick={() =>
                            setShowReturnPolicy((value) => !value)
                          }
                        >
                          {showReturnPolicy
                            ? 'Hide full return policy'
                            : 'View full return policy'}
                        </button>

                        <div
                          id="product-return-policy"
                          className="product-detail__return-policy"
                          hidden={!showReturnPolicy}
                        >
                          <p>{returnInstructions}</p>
                        </div>
                      </>
                    )}

                  </div>
                </div>

              </div>
            )}
          </section>

          {/* PRODUCT FAQS */}

          {faqs.length > 0 && (
            <section
              className="product-detail__info-section product-detail__faqs"
              aria-labelledby="product-faq-heading"
            >
              <h2 id="product-faq-heading">
                Product FAQs
              </h2>

              <div className="product-detail__faq-list">
                {faqs.map((faq, index) => (
                  <details
                    className="product-detail__faq"
                    key={`${faq.question}-${index}`}
                  >
                    <summary>{faq.question}</summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* CUSTOMER REVIEWS */}

          <section
            id="customer-reviews"
            className="product-detail__info-section product-detail__reviews"
            aria-labelledby="customer-reviews-heading"
          >
            <div className="product-detail__section-heading">

              <h2 id="customer-reviews-heading">
                Customer Reviews
              </h2>

              {reviews.length > 1 && (
                <button
                  type="button"
                  className="product-detail__text-link"
                  aria-expanded={showAllReviews}
                  aria-controls="product-review-list"
                  onClick={() => setShowAllReviews((value) => !value)}
                >
                  {showAllReviews
                    ? 'Show fewer reviews'
                    : 'View all reviews'}
                </button>
              )}

            </div>

            {rating !== undefined ? (
              <div className="product-detail__review-summary">

                <strong className="product-detail__review-score">
                  {rating.toFixed(1)}
                </strong>

                <div className="product-detail__review-rating">
                  <RatingStars rating={rating} />

                  {reviewCount !== undefined && (
                    <p>
                      {reviewCount} customer{' '}
                      {reviewCount === 1
                        ? 'review'
                        : 'reviews'}
                    </p>
                  )}
                </div>

              </div>
            ) : (
              reviews.length === 0 && (
                <p className="product-detail__empty-note">
                  No reviews yet.
                </p>
              )
            )}

            {visibleReviews.length > 0 && (
              <div
                id="product-review-list"
                className="product-detail__review-list"
              >
                {visibleReviews.map((review, index) => {
                  const reviewDate = formatReviewDate(
                    review.created_at
                  );

                  return (
                    <article
                      className="product-detail__review"
                      key={review.id ?? index}
                    >
                      <div className="product-detail__review-heading">

                        <h3>
                          {normalizeText(review.reviewer_name) ||
                            'Customer review'}
                        </h3>

                        {validRating(review.rating) && (
                          <RatingStars rating={review.rating} />
                        )}

                      </div>

                      {normalizeText(review.title) !== '' && (
                        <p className="product-detail__review-title">
                          {review.title}
                        </p>
                      )}

                      {(review.comment || review.body) && (
                        <p className="product-detail__review-comment">
                          {review.comment || review.body}
                        </p>
                      )}

                      {Array.isArray(review.images) &&
                        review.images.filter(Boolean).length > 0 && (
                          <div className="product-detail__review-photos">
                            {review.images
                              .filter(Boolean)
                              .map((image, imageIndex) => (
                                <a
                                  key={`${image}-${imageIndex}`}
                                  href={image}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="product-detail__review-photo"
                                >
                                  <ProductImage
                                    image={image}
                                    alt={`Customer review photo ${imageIndex + 1}`}
                                    className="product-detail__review-image"
                                    fallbackClassName="product-detail__mini-placeholder"
                                  />
                                </a>
                              ))}
                          </div>
                        )}

                      {(review.verified_purchase === true ||
                        reviewDate) && (
                          <div className="product-detail__review-meta">

                            {review.verified_purchase === true && (
                              <span>Verified purchase</span>
                            )}

                            {review.verified_purchase === true &&
                              reviewDate && (
                                <span aria-hidden="true">·</span>
                              )}

                            {reviewDate && (
                              <span>{reviewDate}</span>
                            )}

                          </div>
                        )}
                    </article>
                  );
                })}
              </div>
            )}

            {reviews.length === 0 &&
              reviewCount !== undefined &&
              reviewCount > 0 && (
                <p className="product-detail__review-note">
                  Written reviews are not currently available.
                </p>
              )}
          </section>

          {/* MEET THE MAKER */}

          {(seller ||
            product.creator ||
            moreFromSeller.length > 0) && (
              <section
                className="product-detail__info-section product-detail__maker"
                aria-labelledby="meet-maker-heading"
              >
                <h2 id="meet-maker-heading">
                  Meet the Maker
                </h2>

                {(seller || product.creator) && (
                  <div className="product-detail__maker-profile">

                    <div className="product-detail__maker-avatar">
                      {seller?.image ? (
                        <ProductImage
                          image={seller.image}
                          alt={seller.name}
                          className="product-detail__maker-image"
                          fallbackClassName="product-detail__maker-placeholder"
                        />
                      ) : (
                        <span aria-hidden="true">
                          {(seller?.name || product.creator || 'M')
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="product-detail__maker-content">

                      <h3 className="product-detail__maker-name">
                        {seller?.name || product.creator}
                      </h3>

                      {seller?.specialty && (
                        <p className="product-detail__maker-specialty">
                          {seller.specialty}
                        </p>
                      )}

                      {seller?.bio && (
                        <p className="product-detail__maker-bio">
                          {seller.bio}
                        </p>
                      )}

                      {seller && (
                        <Link
                          className="product-detail__shop-link"
                          to={`/seller/${seller.id}`}
                        >
                          Visit Shop
                        </Link>
                      )}

                    </div>
                  </div>
                )}

                {/* MORE FROM THIS MAKER */}

                {moreFromSeller.length > 0 && (
                  <div className="product-detail__maker-more">

                    <div className="product-detail__section-heading">

                      <h3>More from This Maker</h3>

                      {seller && (
                        <Link
                          className="product-detail__text-link"
                          to={`/seller/${seller.id}`}
                        >
                          View all
                        </Link>
                      )}

                    </div>

                    <div className="product-detail__maker-products">
                      {moreFromSeller.map((item) => (
                        <Link
                          key={item.id}
                          className="product-detail__mini-product"
                          to={`/product/${item.id}`}
                        >
                          <div className="product-detail__mini-image-wrap">
                            <ProductImage
                              image={item.image}
                              alt={item.title}
                              className="product-detail__mini-image"
                              fallbackClassName="product-detail__mini-placeholder"
                            />
                          </div>

                          <div className="product-detail__mini-content">

                            <h4>{item.title}</h4>

                            <span className="product-detail__mini-price">
                              ${item.price.toFixed(2)}
                            </span>

                          </div>

                        </Link>
                      ))}
                    </div>

                  </div>
                )}
              </section>
            )}

        </div>

      </div>

      {/* END SHARED PRODUCT SURFACE */}

      {/* YOU MAY ALSO LIKE */}

      {relatedError && (
        <p
          className="product-detail__related-error"
          role="alert"
        >
          Unable to load additional products.
        </p>
      )}

      {relatedProducts.length > 0 && (
        <section
          className="product-detail__related"
          aria-labelledby="related-products-heading"
        >
          <div className="product-detail__related-header">

            <h2 id="related-products-heading">
              You May Also Like
            </h2>

            <Link
              className="product-detail__related-link"
              to="/shop"
            >
              View all
            </Link>

          </div>

          <div className="product-detail__related-grid">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
              />
            ))}
          </div>
        </section>
      )}

    </article>
  );
}

export default ProductDetail;