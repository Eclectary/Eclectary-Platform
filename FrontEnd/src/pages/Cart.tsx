import { Link, useLocation } from 'react-router-dom';

import StorefrontNav from '../components/StorefrontNav';
import ProductImage from '../components/ProductImage';

import { useCart } from '../context/CartContext';
import type { CartItem } from '../context/CartContext';

import '../styles/cart.css';

interface SellerCartGroup {
  key: string;
  sellerId?: number;
  sellerName: string;
  items: CartItem[];
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function formatCurrency(amount: number) {
  return currencyFormatter.format(amount);
}

function getProductType(item: CartItem) {
  switch (item.product?.collection) {
    case 'purely-handmade':
      return 'Handmade';

    case 'digital-creations':
      return 'Digital download';

    case 'custom-printing':
      return 'Custom printing';

    default:
      return null;
  }
}

function groupCartItems(items: CartItem[]) {
  const groups = new Map<string, SellerCartGroup>();

  items.forEach((item) => {
    const product = item.product;

    const sellerId = product?.seller_id;

    const sellerName =
      product?.seller?.trim() ||
      product?.creator?.trim() ||
      'Other items';

    const key =
      sellerId !== undefined && sellerId !== null
        ? `seller-${sellerId}`
        : `name-${sellerName.toLowerCase()}`;

    const existingGroup = groups.get(key);

    if (existingGroup) {
      existingGroup.items.push(item);
    } else {
      groups.set(key, {
        key,
        sellerId,
        sellerName,
        items: [item],
      });
    }
  });

  return Array.from(groups.values());
}

function Cart() {
  const { pathname, search, hash } = useLocation();

  const returnState = {
    from: {
      pathname,
      search,
      hash,
    },
  };

  const {
    items,
    totalItems,
    subtotal,
    loading,
    error,
    mutationLoading,
    mutationError,
    mergeLoading,
    mergeError,
    mergeRetryable,
    mergeSkippedItems,
    retryGuestCartMerge,
    canModifyCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  /* =========================================
     CART GROUPING
     ========================================= */

  const sellerGroups = groupCartItems(items);

  const shopCount = sellerGroups.filter(
    (group) => group.sellerName !== 'Other items',
  ).length;

  const availableItems = items.filter(
    (item) =>
      item.status === 'available' &&
      item.product !== null,
  );

  const availableQuantity = availableItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const hasUnavailableItems = items.some(
    (item) =>
      item.status !== 'available' ||
      item.product === null,
  );

  const allDigital =
    availableItems.length > 0 &&
    availableItems.every(
      (item) =>
        item.product?.collection ===
        'digital-creations',
    );

  const controlsDisabled =
    !canModifyCart ||
    mutationLoading ||
    mergeLoading;

  const checkoutDisabled =
    loading ||
    Boolean(error) ||
    mutationLoading ||
    mergeLoading ||
    hasUnavailableItems ||
    availableItems.length === 0;

  const cartCountLabel =
    `${totalItems} ${totalItems === 1 ? 'item' : 'items'}` +
    (shopCount > 0
      ? ` from ${shopCount} ${shopCount === 1 ? 'shop' : 'shops'}`
      : '');

  /* =========================================
     QUANTITY MANAGEMENT
     ========================================= */

  function handleQuantityChange(
    productId: number,
    value: string,
  ) {
    const parsedQuantity = Number.parseInt(
      value,
      10,
    );

    if (Number.isNaN(parsedQuantity)) {
      return;
    }

    updateQuantity(
      productId,
      Math.min(
        99,
        Math.max(1, parsedQuantity),
      ),
    );
  }

  function handleDecreaseQuantity(
    productId: number,
    quantity: number,
  ) {
    if (quantity <= 1) {
      return;
    }

    updateQuantity(
      productId,
      quantity - 1,
    );
  }

  function handleIncreaseQuantity(
    productId: number,
    quantity: number,
  ) {
    if (quantity >= 99) {
      return;
    }

    updateQuantity(
      productId,
      quantity + 1,
    );
  }

  function handleClearCart() {
    if (
      window.confirm(
        'Are you sure you want to remove all items from your cart?',
      )
    ) {
      clearCart();
    }
  }

  /* =========================================
     PAGE
     ========================================= */

  return (
    <div className="cart-page">

      {/* STOREFRONT NAVIGATION */}

      <StorefrontNav />

      <main className="cart-page__content">

        {/* PAGE HEADING */}

        <header className="cart-page__header">
          <div className="cart-page__heading">
            <h1>Your Cart</h1>

            <div
              className="cart-page__divider"
              aria-hidden="true"
            >
              <span />
              <i />
              <span />
            </div>

            <p className="cart-page__count">
              {cartCountLabel}
            </p>
          </div>

          <Link
            className="cart-page__continue"
            to="/categories"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18L9 12L15 6" />
            </svg>

            Continue shopping
          </Link>
        </header>

        {/* CART STATUS MESSAGES */}

        {(loading ||
          error ||
          mutationLoading ||
          mutationError ||
          mergeLoading ||
          mergeError ||
          mergeSkippedItems.length > 0 ||
          mergeRetryable) && (
          <div className="cart-page__messages">

            {loading && (
              <p
                className="cart-page__message"
                role="status"
              >
                Loading your saved cart...
              </p>
            )}

            {error && (
              <p
                className="cart-page__message cart-page__message--error"
                role="alert"
              >
                {error}
              </p>
            )}

            {mutationLoading && (
              <p
                className="cart-page__message"
                role="status"
              >
                Saving your cart...
              </p>
            )}

            {mutationError && (
              <p
                className="cart-page__message cart-page__message--error"
                role="alert"
              >
                {mutationError}
              </p>
            )}

            {mergeLoading && (
              <p
                className="cart-page__message"
                role="status"
              >
                Transferring your guest cart...
              </p>
            )}

            {mergeError && (
              <p
                className="cart-page__message cart-page__message--error"
                role="alert"
              >
                {mergeError}
              </p>
            )}

            {mergeSkippedItems.length > 0 && (
              <ul
                className="cart-page__skipped-items"
                aria-label="Guest cart items not transferred"
              >
                {mergeSkippedItems.map(
                  (item, index) => (
                    <li key={`${item.index}-${index}`}>
                      {item.reason === 'unavailable_product'
                        ? `Product #${item.product_id} is unavailable.`
                        : item.reason === 'quantity_limit'
                          ? `${item.skipped_quantity} of product #${item.product_id} could not be transferred because its quantity limit was reached.`
                          : item.reason === 'invalid_item'
                            ? 'An invalid guest cart item could not be transferred.'
                            : 'A guest cart item has an invalid product or quantity.'}
                    </li>
                  ),
                )}
              </ul>
            )}

            {mergeRetryable && (
              <button
                className="cart-page__retry"
                type="button"
                disabled={mergeLoading}
                onClick={retryGuestCartMerge}
              >
                {mergeSkippedItems.length > 0
                  ? 'Retry remaining guest items'
                  : 'Retry guest cart transfer'}
              </button>
            )}
          </div>
        )}

        {/* EMPTY CART */}

        {!loading &&
          !error &&
          items.length === 0 && (
            <section className="cart-page__empty">
              <div
                className="cart-page__empty-icon"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 8H11L16 34H37L43 15H13" />
                  <circle cx="19" cy="41" r="2" />
                  <circle cx="34" cy="41" r="2" />
                </svg>
              </div>

              <h2>Your cart is empty.</h2>

              <p>
                Find something that calls to you.
              </p>

              <Link
                className="cart-page__shop-link"
                to="/categories"
              >
                Explore Eclectary
              </Link>
            </section>
          )}

        {/* FILLED CART */}

        {!loading &&
          !error &&
          items.length > 0 && (
            <div className="cart-page__layout">

              {/* SELLER GROUPS */}

              <div
                className="cart-page__list"
                aria-label="Products in cart"
              >
                {sellerGroups.map((group) => (
                  <section
                    className="cart-seller-group"
                    key={group.key}
                    aria-label={`Items from ${group.sellerName}`}
                  >

                    {/* SELLER HEADER */}

                    <header className="cart-seller-group__header">
                      <div
                        className="cart-seller-group__avatar"
                        aria-hidden="true"
                      >
                        {group.sellerName
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <h2>
                        {group.sellerId != null ? (
                          <Link
                            to={`/seller/${group.sellerId}`}
                          >
                            {group.sellerName}
                          </Link>
                        ) : (
                          group.sellerName
                        )}
                      </h2>

                      {group.sellerId != null && (
                        <Link
                          className="cart-seller-group__visit"
                          to={`/seller/${group.sellerId}`}
                        >
                          Visit shop
                          <span aria-hidden="true">
                            ›
                          </span>
                        </Link>
                      )}
                    </header>

                    {/* SELLER PRODUCTS */}

                    <div className="cart-seller-group__items">
                      {group.items.map((item) => {
                        const { product } = item;

                        const isAvailable =
                          item.status === 'available' &&
                          product !== null;

                        const title =
                          product?.title ??
                          `Product #${item.productId}`;

                        const productType =
                          getProductType(item);

                        const productImage = (
                          <ProductImage
                            image={product?.image}
                            alt={title}
                            className="cart-item__image"
                            fallbackClassName="cart-item__image-placeholder"
                          />
                        );

                        return (
                          <article
                            className={`cart-item ${
                              isAvailable
                                ? ''
                                : 'cart-item--unavailable'
                            }`}
                            key={item.productId}
                          >

                            {/* PRODUCT IMAGE */}

                            {isAvailable ? (
                              <Link
                                className="cart-item__image-link"
                                to={`/product/${item.productId}`}
                                state={returnState}
                              >
                                {productImage}
                              </Link>
                            ) : (
                              <div className="cart-item__image-link">
                                {productImage}
                              </div>
                            )}

                            {/* PRODUCT DETAILS */}

                            <div className="cart-item__details">
                              <h3>
                                {isAvailable ? (
                                  <Link
                                    to={`/product/${item.productId}`}
                                    state={returnState}
                                  >
                                    {title}
                                  </Link>
                                ) : (
                                  title
                                )}
                              </h3>

                              {productType && (
                                <span className="cart-item__type">
                                  {productType ===
                                  'Digital download' ? (
                                    <svg
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="1.7"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M12 3V15" />
                                      <path d="M7 10L12 15L17 10" />
                                      <path d="M5 16V21H19V16" />
                                    </svg>
                                  ) : (
                                    <span
                                      className="cart-item__type-diamond"
                                      aria-hidden="true"
                                    />
                                  )}

                                  {productType}
                                </span>
                              )}

                              {isAvailable && (
                                <p className="cart-item__unit-price">
                                  {formatCurrency(product.price)}
                                  {' '}each
                                </p>
                              )}

                              {!isAvailable && (
                                <p
                                  className="cart-item__availability"
                                  role="status"
                                >
                                  {item.status === 'pending'
                                    ? 'Checking current product details...'
                                    : 'This product is no longer available.'}
                                </p>
                              )}
                            </div>

                            {/* QUANTITY CONTROLS */}

                            {isAvailable ? (
                              <div
                                className="cart-item__quantity"
                                aria-label={`Quantity for ${title}`}
                              >
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity for ${title}`}
                                  disabled={
                                    controlsDisabled ||
                                    item.quantity <= 1
                                  }
                                  onClick={() =>
                                    handleDecreaseQuantity(
                                      item.productId,
                                      item.quantity,
                                    )
                                  }
                                >
                                  −
                                </button>

                                <input
                                  type="number"
                                  min="1"
                                  max="99"
                                  step="1"
                                  inputMode="numeric"
                                  aria-label={`Quantity for ${title}`}
                                  value={item.quantity}
                                  disabled={controlsDisabled}
                                  onChange={(event) =>
                                    handleQuantityChange(
                                      item.productId,
                                      event.target.value,
                                    )
                                  }
                                />

                                <button
                                  type="button"
                                  aria-label={`Increase quantity for ${title}`}
                                  disabled={
                                    controlsDisabled ||
                                    item.quantity >= 99
                                  }
                                  onClick={() =>
                                    handleIncreaseQuantity(
                                      item.productId,
                                      item.quantity,
                                    )
                                  }
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <p className="cart-item__unavailable-quantity">
                                Quantity: {item.quantity}
                              </p>
                            )}

                            {/* PRICE AND REMOVE */}

                            <div className="cart-item__actions">
                              <strong className="cart-item__price">
                                {isAvailable
                                  ? formatCurrency(
                                      product.price *
                                        item.quantity,
                                    )
                                  : 'Unavailable'}
                              </strong>

                              <button
                                className="cart-item__remove"
                                type="button"
                                disabled={controlsDisabled}
                                onClick={() =>
                                  removeItem(item.productId)
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}

                {/* CLEAR CART */}

                <div className="cart-page__list-footer">
                  <button
                    className="cart-summary__clear"
                    type="button"
                    disabled={controlsDisabled}
                    onClick={handleClearCart}
                  >
                    Clear cart
                  </button>
                </div>
              </div>

              {/* ORDER SUMMARY */}

              <aside
                className="cart-summary"
                aria-label="Order summary"
              >
                <h2>Order Summary</h2>

                <div
                  className="cart-page__divider cart-summary__divider"
                  aria-hidden="true"
                >
                  <span />
                  <i />
                  <span />
                </div>

                <div className="cart-summary__breakdown">
                  <div className="cart-summary__row">
                    <span>
                      Items ({availableQuantity})
                    </span>

                    <strong>
                      {formatCurrency(subtotal)}
                    </strong>
                  </div>

                  <div className="cart-summary__row">
                    <span>Shipping</span>

                    <span className="cart-summary__estimate">
                      {allDigital
                        ? 'Not required'
                        : 'Calculated at checkout'}
                    </span>
                  </div>

                  <div className="cart-summary__row">
                    <span>Estimated tax</span>

                    <span className="cart-summary__estimate">
                      Calculated at checkout
                    </span>
                  </div>
                </div>

                <div className="cart-summary__total">
                  <span>Subtotal</span>

                  <strong>
                    {formatCurrency(subtotal)}
                  </strong>
                </div>

                {hasUnavailableItems && (
                  <p
                    className="cart-summary__warning"
                    role="status"
                  >
                    Please remove unavailable items
                    or wait for product details to
                    finish loading before checking out.
                  </p>
                )}

                {checkoutDisabled ? (
                  <button
                    className="cart-summary__checkout"
                    type="button"
                    disabled
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <Link
                    className="cart-summary__checkout"
                    to="/checkout"
                  >
                    Proceed to Checkout
                  </Link>
                )}

                <p className="cart-summary__note">
                  {allDigital
                    ? 'Applicable taxes will be confirmed at checkout.'
                    : 'Shipping and taxes will be confirmed at checkout.'}
                </p>
              </aside>
            </div>
          )}
      </main>
    </div>
  );
}

export default Cart;