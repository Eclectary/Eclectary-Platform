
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
  ) return undefined;

  return `${pathname}${search}${hash}`;
}

function isDepartment(
  collection: unknown
): collection is NonNullable<Product['collection']> {
  return (
    collection === 'purely-handmade' ||
    collection === 'digital-creations' ||
    collection === 'custom-printing'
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

function sameSeller(item: Product, current: Product): boolean {
  if (item.seller_id != null && current.seller_id != null) {
    return String(item.seller_id) === String(current.seller_id);
  }

  return Boolean(
    item.creator &&
    current.creator &&
    item.creator.trim().toLowerCase() ===
      current.creator.trim().toLowerCase()
  );
}

function collectionLabel(
  collection: Product['collection']
): string | undefined {
  if (collection === 'purely-handmade') return 'Purely Handmade';
  if (collection === 'digital-creations') return 'Digital Creations';
  if (collection === 'custom-printing') return 'Custom Printing';
  return undefined;
}

// Future API field. FAQs remain hidden without real seller data.
type ProductWithFaqs = Product & {
  faqs?: Array<{ question: string; answer: string }>;
};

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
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

        if (
          !origin &&
          !collection &&
          data.category_id !== undefined
        ) {
          try {
            collection = getProductCollection(
              data,
              await getCategories()
            );
          } catch (cause) {
            console.warn(
              'Unable to determine the product department.',
              cause
            );
          }
        }

        if (active) {
          setDepartment(collection);
          setProduct(data);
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

  if (productId && loading) {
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
        <p role="alert">Unable to load this product.</p>
        <Link className="product-detail__back-link" to={backTo}>
          Return to the shop
        </Link>
      </section>
    );
  }

  if (!product) {
    return (
      <section
        className="product-detail product-detail--empty"
        aria-live="polite"
      >
        <p className="product-detail__eyebrow">
          Product not found
        </p>
        <h1>That item is no longer available.</h1>
        <Link className="product-detail__back-link" to={backTo}>
          Return to the shop
        </Link>
      </section>
    );
  }

  return (
    <ProductDetailContent
      product={product}
      allProducts={allProducts}
      relatedError={relatedError}
      backTo={backTo}
    />
  );
}

function ProductDetailContent({
  product,
  allProducts,
  relatedError,
  backTo,
}: {
  product: Product;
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

  const { toggleWishlist, isWishlisted } = useWishlist();

  const [publicSeller, setPublicSeller] =
    useState<Seller | null>(null);
  const [sellerError, setSellerError] = useState(false);

  const seller =
    product.seller_id !== undefined
      ? publicSeller
      : getSellers().find(
          (item) => item.name === product.creator
        );

  const [selectedImage, setSelectedImage] = useState(
    product.image ?? ''
  );
  const [quantity, setQuantity] = useState(1);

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

  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const mainImage = selectedImage || product.image;
  const rating = product.rating;
  const reviewCount = product.reviewCount;

  const hasReviews =
    typeof rating === 'number' &&
    (reviewCount === undefined || reviewCount > 0);

  const segments = hasReviews
    ? getStarSegments(rating)
    : undefined;

  const starDisplay = segments
    ? `${'★'.repeat(segments.filled)}${'☆'.repeat(segments.empty)}`
    : '';

  const reviewLabel =
    reviewCount === undefined
      ? 'View rating'
      : `${reviewCount} ${
          reviewCount === 1 ? 'review' : 'reviews'
        }`;

  const sellerCountry =
    product.seller_country || seller?.country;

  const isDigital =
    product.collection === 'digital-creations';

  const isPurchasable = isVisibleProduct(product);

  const faqs = (product as ProductWithFaqs).faqs?.filter(
    (faq) =>
      typeof faq.question === 'string' &&
      faq.question.trim() &&
      typeof faq.answer === 'string' &&
      faq.answer.trim()
  ) ?? [];

  const otherProducts = allProducts.filter(
    (item) =>
      String(item.id) !== String(product.id) &&
      isVisibleProduct(item)
  );

  const moreFromSeller = otherProducts
    .filter((item) => sameSeller(item, product))
    .slice(0, 4);

  const fromOtherSellers = otherProducts.filter(
    (item) => !sameSeller(item, product)
  );

  const relatedProducts = [...fromOtherSellers]
    .sort((a, b) => {
      const aMatch =
        Number(
          a.category_id !== undefined &&
          a.category_id === product.category_id
        ) +
        Number(
          Boolean(
            a.category &&
            a.category === product.category
          )
        );

      const bMatch =
        Number(
          b.category_id !== undefined &&
          b.category_id === product.category_id
        ) +
        Number(
          Boolean(
            b.category &&
            b.category === product.category
          )
        );

      return bMatch - aMatch;
    })
    .slice(0, 3);

  return (
    <article className="product-detail">
      <Link
        className="product-detail__back-link"
        to={backTo}
      >
        ← Back to shop
      </Link>

      <div className="product-detail__layout">
        {/* LEFT: PRODUCT GALLERY */}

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
                aria-label={`View product image ${index + 1}`}
              >
                <ProductImage
                  image={image}
                  alt={`${product.title} view ${index + 1}`}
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

        {/* MIDDLE: RESTORED PRODUCT DESCRIPTION */}

        <div className="product-detail__content">
          {product.tag && (
            <p className="product-detail__eyebrow">
              {product.tag}
            </p>
          )}

          <h1>{product.title}</h1>

          {hasReviews ? (
            <div
              className="product-detail__rating"
              aria-label={
                reviewCount === undefined
                  ? `Rated ${rating.toFixed(1)} out of 5`
                  : `Rated ${rating.toFixed(1)} out of 5 from ${reviewLabel}`
              }
            >
              <span
                className="product-detail__stars"
                aria-hidden="true"
              >
                {starDisplay}
              </span>
              <span>{rating.toFixed(1)}</span>
              <a
                className="product-detail__review-link"
                href="#customer-reviews"
              >
                · {reviewLabel}
              </a>
            </div>
          ) : (
            <p className="product-detail__rating">
              No reviews yet
            </p>
          )}

          {product.description && (
            <p className="product-detail__description">
              {product.description}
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
                Unable to load this maker's profile.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT: PURCHASE AND SHIPPING INFORMATION */}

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
              <span id="quantity-label">Quantity</span>

              <div
                className="product-detail__quantity-control"
                role="group"
                aria-labelledby="quantity-label"
              >
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(1, current - 1)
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
                    setQuantity((current) =>
                      Math.min(99, current + 1)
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
                !isPurchasable
              }
              onClick={() => addToCart(product, quantity)}
            >
              {mutationLoading
                ? 'Saving...'
                : !isPurchasable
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

          <div className="product-detail__purchase-shipping">
            <h2>
              {isDigital
                ? 'Digital delivery'
                : 'Shipping & Returns'}
            </h2>

            {isDigital ? (
              <p>
                Digital listing. Download instructions and usage
                terms have not been provided separately.
              </p>
            ) : (
              <dl className="product-detail__fulfillment-details">
                {sellerCountry && (
                  <div>
                    <dt>Ships from</dt>
                    <dd>{sellerCountry}</dd>
                  </div>
                )}

                <div>
                  <dt>Processing time</dt>
                  <dd>Not provided</dd>
                </div>

                <div>
                  <dt>Shipping cost</dt>
                  <dd>Not listed</dd>
                </div>

                <div>
                  <dt>Returns & exchanges</dt>
                  <dd>Policy not provided</dd>
                </div>
              </dl>
            )}
          </div>
        </aside>
      </div>

      {/* LOWER PRODUCT DETAILS */}

      <div className="product-detail__information">
        <div
          className={`product-detail__information-grid ${
            faqs.length === 0
              ? 'product-detail__information-grid--single'
              : ''
          }`}
        >
          <section className="product-detail__info-section product-detail__about">
            <h2>About this item</h2>

            {product.description ? (
              <p className="product-detail__full-description">
                {product.description}
              </p>
            ) : (
              <p className="product-detail__full-description">
                The seller has not added a description yet.
              </p>
            )}

            <div className="product-detail__highlights">
              <h3>Item details</h3>

              <dl className="product-detail__details">
                {collectionLabel(product.collection) && (
                  <div>
                    <dt>Department</dt>
                    <dd>
                      {collectionLabel(product.collection)}
                    </dd>
                  </div>
                )}

                {(product.category_name || product.category) && (
                  <div>
                    <dt>Category</dt>
                    <dd>
                      {product.category_name ||
                        product.category}
                    </dd>
                  </div>
                )}

                {product.subcategory && (
                  <div>
                    <dt>Subcategory</dt>
                    <dd>{product.subcategory}</dd>
                  </div>
                )}

                {product.tag && (
                  <div>
                    <dt>Product type</dt>
                    <dd>{product.tag}</dd>
                  </div>
                )}

                {product.materials &&
                  product.materials.length > 0 && (
                    <div>
                      <dt>Materials</dt>
                      <dd>{product.materials.join(', ')}</dd>
                    </div>
                  )}

                {product.colors &&
                  product.colors.length > 0 && (
                    <div>
                      <dt>Colors</dt>
                      <dd>{product.colors.join(', ')}</dd>
                    </div>
                  )}

                {product.intentions &&
                  product.intentions.length > 0 && (
                    <div>
                      <dt>Intentions</dt>
                      <dd>{product.intentions.join(', ')}</dd>
                    </div>
                  )}
              </dl>
            </div>
          </section>

          {/* FAQs ONLY WHEN SELLER PROVIDES THEM */}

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
                    key={`${faq.question}-${index}`}
                    className="product-detail__faq"
                  >
                    <summary>{faq.question}</summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* CUSTOMER REVIEWS */}

        <section
          id="customer-reviews"
          className="product-detail__info-section product-detail__reviews"
          aria-labelledby="customer-reviews-heading"
        >
          <div className="product-detail__section-header">
            <h2 id="customer-reviews-heading">
              Customer reviews
            </h2>
          </div>

          {hasReviews ? (
            <div className="product-detail__review-summary">
              <strong className="product-detail__review-score">
                {rating.toFixed(1)}
              </strong>

              <div>
                <span
                  className="product-detail__stars"
                  aria-hidden="true"
                >
                  {starDisplay}
                </span>
                <p>
                  {reviewCount === undefined
                    ? 'Product rating'
                    : reviewLabel}
                </p>
              </div>
            </div>
          ) : (
            <div className="product-detail__review-list">
              <p>No reviews yet.</p>
            </div>
          )}

          {hasReviews && (
            <div className="product-detail__review-list">
              <p>
                Individual customer reviews are not available
                here yet.
              </p>
            </div>
          )}
        </section>

        {/* MEET THE MAKER */}

        {seller && (
          <section
            className="product-detail__maker"
            aria-labelledby="meet-maker-heading"
          >
            <div className="product-detail__maker-avatar">
              {seller.image ? (
                <img
                  className="product-detail__maker-image"
                  src={seller.image}
                  alt=""
                />
              ) : (
                <span aria-hidden="true">✦</span>
              )}
            </div>

            <div className="product-detail__maker-content">
              <p className="product-detail__eyebrow">
                Meet the Maker
              </p>

              <h2 id="meet-maker-heading">
                {seller.name}
              </h2>

              {seller.specialty && (
                <p>{seller.specialty}</p>
              )}

              {seller.bio && (
                <p>{seller.bio}</p>
              )}

              <Link
                className="product-detail__shop-link"
                to={`/seller/${seller.id}`}
              >
                Visit shop
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* MORE FROM THIS MAKER */}

      {moreFromSeller.length > 0 && (
        <section
          className="product-detail__related"
          aria-labelledby="more-from-maker-heading"
        >
          <div className="product-detail__related-header">
            <h2 id="more-from-maker-heading">
              More from this Maker
            </h2>

            {seller && (
              <Link
                className="product-detail__related-link"
                to={`/seller/${seller.id}`}
              >
                Visit shop
              </Link>
            )}
          </div>

          <div className="product-detail__related-grid product-detail__seller-products">
            {moreFromSeller.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
              />
            ))}
          </div>
        </section>
      )}

      {/* YOU MAY ALSO LIKE */}

      {relatedError && (
        <p role="alert">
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
