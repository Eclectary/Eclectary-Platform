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

type ProductExtras = Product & {
  short_description?: string | null;
  faqs?: Array<{
    question: string;
    answer: string;
  }>;
};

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
  const custom = product.short_description?.trim();

  if (custom) return custom;

  const full = product.description?.replace(/\s+/g, ' ').trim();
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

function departmentLabel(
  collection: Product['collection']
): string | null {
  switch (collection) {
    case 'purely-handmade':
      return 'Purely Handmade';
    case 'digital-creations':
      return 'Digital Creations';
    case 'custom-printing':
      return 'Custom Printing';
    default:
      return null;
  }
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

  const rating =
    typeof product.rating === 'number' &&
    Number.isFinite(product.rating) &&
    product.rating >= 0 &&
    product.rating <= 5
      ? product.rating
      : undefined;

  const reviewCount = product.reviewCount;

  const ratingSegments =
    rating !== undefined
      ? getStarSegments(rating)
      : undefined;

  const stars = ratingSegments
    ? `${'★'.repeat(ratingSegments.filled)}${'☆'.repeat(ratingSegments.empty)}`
    : '';

  const shortDescription = getShortDescription(
    product as ProductExtras
  );

  const faqs = (
    (product as ProductExtras).faqs ?? []
  ).filter(
    (faq) =>
      typeof faq.question === 'string' &&
      faq.question.trim().length > 0 &&
      typeof faq.answer === 'string' &&
      faq.answer.trim().length > 0
  );

  const isDigital =
    (department ?? product.collection) === 'digital-creations';

  const sellerCountry =
    product.seller_country || seller?.country;

  const collectionLabel = departmentLabel(
    department ?? product.collection
  );

  /* PURCHASE INFORMATION */

  const purchaseDetails: Array<{
    label: string;
    value: string;
  }> = [];

  if (sellerCountry) {
    purchaseDetails.push({
      label: 'Seller location',
      value: sellerCountry,
    });
  }

  if (collectionLabel) {
    purchaseDetails.push({
      label: 'Department',
      value: collectionLabel,
    });
  }

  if (product.made_to_order === true) {
    purchaseDetails.push({
      label: 'Production',
      value: 'Made to order',
    });
  }

  if (product.personalizable === true) {
    purchaseDetails.push({
      label: 'Personalization',
      value: 'Available',
    });
  }

  /* PRODUCT ATTRIBUTES */

  const itemDetails: Array<{
    label: string;
    value: string;
  }> = [];

  if (product.category_name || product.category) {
    itemDetails.push({
      label: 'Category',
      value: product.category_name || product.category || '',
    });
  }

  if (product.subcategory) {
    itemDetails.push({
      label: 'Subcategory',
      value: product.subcategory,
    });
  }

  if (product.materials?.length) {
    itemDetails.push({
      label: 'Materials',
      value: product.materials.join(', '),
    });
  }

  if (product.colors?.length) {
    itemDetails.push({
      label: 'Colors',
      value: product.colors.join(', '),
    });
  }

  if (product.intentions?.length) {
    itemDetails.push({
      label: 'Intentions',
      value: product.intentions.join(', '),
    });
  }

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
            item.collection === product.collection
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
              <span
                className="product-detail__stars"
                aria-label={`${rating.toFixed(1)} out of 5 stars`}
              >
                {stars}
              </span>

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

          {/* ADDITIONAL PURCHASE INFORMATION */}

          {purchaseDetails.length > 0 && (
            <div className="product-detail__purchase-information">
              <dl className="product-detail__purchase-details">
                {purchaseDetails.map((detail) => (
                  <div key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* SHIPPING & RETURNS */}

          <div className="product-detail__purchase-shipping">
            <a
              href="#shipping-returns"
              className="product-detail__shipping-link"
            >
              {isDigital
                ? 'Digital Delivery'
                : 'Shipping & Returns'}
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

          {product.description ? (
            <p className="product-detail__full-description">
              {product.description}
            </p>
          ) : (
            <p className="product-detail__empty-note">
              The seller hasn't added a description yet.
            </p>
          )}

          {itemDetails.length > 0 && (
            <dl className="product-detail__details">
              {itemDetails.map((detail) => (
                <div key={detail.label}>
                  <dt>{detail.label}</dt>
                  <dd>{detail.value}</dd>
                </div>
              ))}
            </dl>
          )}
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
            <p className="product-detail__empty-note">
              Delivery instructions and file details
              are not yet available.
            </p>
          ) : (
            <div className="product-detail__shipping-columns">

              <div className="product-detail__shipping-column">
                <h3>Shipping</h3>

                <dl className="product-detail__fulfillment-details">
                  <div>
                    <dt>Processing time</dt>
                    <dd>Not provided</dd>
                  </div>

                  <div>
                    <dt>Shipping cost</dt>
                    <dd>Not listed</dd>
                  </div>
                </dl>
              </div>

              <div className="product-detail__shipping-column">
                <h3>Returns & Exchanges</h3>

                <p className="product-detail__empty-note">
                  The seller hasn't provided a return
                  or exchange policy yet.
                </p>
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
          <h2 id="customer-reviews-heading">
            Customer Reviews
          </h2>

          {rating !== undefined ? (
            <div className="product-detail__review-summary">

              <strong className="product-detail__review-score">
                {rating.toFixed(1)}
              </strong>

              <div>
                <span
                  className="product-detail__stars"
                  aria-label={`${rating.toFixed(1)} out of 5 stars`}
                >
                  {stars}
                </span>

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
            <p className="product-detail__empty-note">
              No reviews yet.
            </p>
          )}

          {reviewCount !== undefined && reviewCount > 0 && (
            <p className="product-detail__review-note">
              Individual customer reviews will appear
              here when review data is available.
            </p>
          )}
        </section>

        {/* MEET THE MAKER */}

        {(seller || moreFromSeller.length > 0) && (
          <section
            className="product-detail__maker"
            aria-labelledby="meet-maker-heading"
          >
            <h2 id="meet-maker-heading">
              Meet the Maker
            </h2>

            {seller && (
              <div className="product-detail__maker-profile">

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

                  <h3 className="product-detail__maker-name">
                    {seller.name}
                  </h3>

                  {seller.specialty && (
                    <p className="product-detail__maker-specialty">
                      {seller.specialty}
                    </p>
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
              </div>
            )}

            {/* MORE FROM THIS MAKER */}

            {moreFromSeller.length > 0 && (
              <div className="product-detail__maker-more">

                <div className="product-detail__related-header">
                  <h3>More from This Maker</h3>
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
                        <h3>{item.title}</h3>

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