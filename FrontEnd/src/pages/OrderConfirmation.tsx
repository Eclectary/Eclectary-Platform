import { Link, useLocation } from 'react-router-dom';
import { useCheckout } from '../context/CheckoutContext';
import logo from '../assets/images/eclectary logo nb.png';
import '../styles/order-confirmation.css';

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatStatus(status: string): string {
  if (status.toLowerCase() === 'pending') {
    return 'Pending payment';
  }

  return status
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function DiamondDivider({
  summary = false,
}: {
  summary?: boolean;
}) {
  return (
    <div
      className={`confirmation-divider ${
        summary ? 'confirmation-divider--summary' : ''
      }`}
      aria-hidden="true"
    >
      <span />
      <i />
      <span />
    </div>
  );
}

function ConfirmationHeader() {
  return (
    <header className="confirmation-header">
      <div className="confirmation-header__inner">
        <div className="confirmation-header__spacer" />

        <Link
          className="confirmation-header__brand"
          to="/"
          aria-label="Eclectary home"
        >
          <img src={logo} alt="Eclectary" />
        </Link>

        <div className="confirmation-header__label">
          Order Confirmation
        </div>
      </div>
    </header>
  );
}

function ConfirmationProgress() {
  return (
    <nav
      className="confirmation-progress"
      aria-label="Checkout progress"
    >
      <span className="confirmation-progress__complete">
        <span aria-hidden="true">✓</span>
        Cart
      </span>

      <span
        className="confirmation-progress__separator"
        aria-hidden="true"
      >
        ›
      </span>

      <span className="confirmation-progress__complete">
        <span aria-hidden="true">✓</span>
        Checkout
      </span>

      <span
        className="confirmation-progress__separator"
        aria-hidden="true"
      >
        ›
      </span>

      <span
        className="confirmation-progress__active"
        aria-current="step"
      >
        Confirmation
      </span>
    </nav>
  );
}

export default function OrderConfirmation() {
  const { state: navigationState } = useLocation();
  const { state: checkoutState } = useCheckout();

  const orderId: unknown =
    navigationState && typeof navigationState === 'object'
      ? Reflect.get(navigationState, 'orderId')
      : undefined;

  if (
    checkoutState.status !== 'success' ||
    checkoutState.order.id !== orderId
  ) {
    return (
      <div className="order-confirmation">
        <ConfirmationHeader />

        <section className="confirmation-empty">
          <h1>Order confirmation unavailable</h1>

          <DiamondDivider />

          <p>
            We could not find this order confirmation
            for your current account.
          </p>

          <p>
            You can check your order history to view
            your previous purchases.
          </p>

          <div className="confirmation-actions">
            <Link
              className="confirmation-button confirmation-button--secondary"
              to="/account/orders"
            >
              View My Orders
            </Link>

            <Link
              className="confirmation-button"
              to="/shop"
            >
              Continue Shopping
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const { order, cartClearWarning } = checkoutState;

  const firstName =
    order.customer_name.trim().split(/\s+/)[0] ||
    'Customer';

  return (
    <div className="order-confirmation">
      <ConfirmationHeader />

      <div className="confirmation-content">
        <header className="confirmation-heading">
          <h1>Order Confirmation</h1>

          <DiamondDivider />

          <ConfirmationProgress />

          <div
            className="confirmation-success-icon"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 12 5 5L20 7" />
            </svg>
          </div>

          <h2>Thank you, {firstName}!</h2>

          <p className="confirmation-heading__message">
            Your order has been received.
          </p>

          <p className="confirmation-heading__note">
            Payment has not been processed.
          </p>
        </header>

        {cartClearWarning && (
          <div
            className="confirmation-notice"
            role="alert"
          >
            {cartClearWarning}
          </div>
        )}

        <div className="confirmation-layout">
          <div className="confirmation-sections">
            <section
              className="confirmation-panel"
              aria-label="Order information"
            >
              <header className="confirmation-order-header">
                <div>
                  <h2>Order #{order.id}</h2>

                  <p className="confirmation-muted">
                    Placed on {formatDate(order.created_at)}
                  </p>
                </div>

                <span className="confirmation-status">
                  {formatStatus(order.status)}
                </span>
              </header>

              <div className="confirmation-details">
                <div className="confirmation-details__group">
                  <h3>Shipping Address</h3>

                  <address>
                    <span>{order.customer_name}</span>
                    <span>{order.shipping_address}</span>

                    <span>
                      {order.shipping_city},{' '}
                      {order.shipping_state}{' '}
                      {order.shipping_postal_code}
                    </span>

                    <span>United States</span>
                  </address>
                </div>

                <div className="confirmation-details__group">
                  <h3>Payment Information</h3>

                  <p>Payment not yet processed</p>

                  <p className="confirmation-muted">
                    No payment has been collected.
                  </p>
                </div>
              </div>
            </section>

            <section
              className="confirmation-panel confirmation-items"
              aria-label="Purchased items"
            >
              <h2>Your Items</h2>

              <div className="confirmation-items__list">
                {order.items.map((item) => (
                  <article
                    className="confirmation-item"
                    key={item.id}
                  >
                    <div
                      className="confirmation-item__placeholder"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M4 7h16l1 14H3L4 7Z" />
                        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
                      </svg>
                    </div>

                    <div className="confirmation-item__details">
                      <h3>{item.title}</h3>

                      <p>
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <span className="confirmation-item__price">
                      {formatMoney(
                        item.price * item.quantity
                      )}
                    </span>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside
            className="confirmation-panel confirmation-summary"
            aria-label="Order summary"
          >
            <h2>Order Summary</h2>

            <DiamondDivider summary />

            <div className="confirmation-summary__breakdown">
              <div className="confirmation-summary__row">
                <span>Subtotal</span>

                <strong>
                  {formatMoney(order.subtotal)}
                </strong>
              </div>

              <div className="confirmation-summary__row">
                <span>Shipping</span>

                <strong>
                  {formatMoney(order.shipping_amount)}
                </strong>
              </div>
            </div>

            <div className="confirmation-summary__total">
              <span>Order total</span>

              <strong>
                {formatMoney(order.final_total)}
              </strong>
            </div>

            <div className="confirmation-summary__note">
              <p>Payment has not been collected.</p>
            </div>
          </aside>
        </div>

        <div className="confirmation-actions">
          <Link
            className="confirmation-button confirmation-button--secondary"
            to="/account/orders"
          >
            View My Orders
          </Link>

          <Link
            className="confirmation-button"
            to="/shop"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}