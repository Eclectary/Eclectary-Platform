import { Link } from 'react-router-dom';

import logo from '../assets/images/eclectary logo nb.png';

import '../styles/checkout-header.css';

interface CheckoutHeaderProps {
  currentStep?: 'checkout' | 'confirmation';
}

function CheckoutHeader({
  currentStep = 'checkout',
}: CheckoutHeaderProps) {
  const isConfirmation =
    currentStep === 'confirmation';

  return (
    <header className="checkout-header">
      <div className="checkout-header__inner">

        {/* ECLECTARY LOGO */}

        <Link
          className="checkout-header__brand"
          to="/"
          aria-label="Eclectary home"
        >
          <img
            src={logo}
            alt="Eclectary"
          />
        </Link>

        {/* CHECKOUT PROGRESS */}

        <nav
          className="checkout-header__progress"
          aria-label="Checkout progress"
        >
          <ol>
            <li className="checkout-header__step checkout-header__step--completed">
              {isConfirmation ? (
                <span>
                  <span aria-hidden="true">✓</span>
                  Cart
                </span>
              ) : (
                <Link to="/cart">
                  <span aria-hidden="true">✓</span>
                  Cart
                </Link>
              )}
            </li>

            <li
              className="checkout-header__separator"
              aria-hidden="true"
            >
              ›
            </li>

            <li
              className={`checkout-header__step ${
                isConfirmation
                  ? 'checkout-header__step--completed'
                  : 'checkout-header__step--active'
              }`}
              aria-current={
                !isConfirmation
                  ? 'step'
                  : undefined
              }
            >
              <span>
                {isConfirmation && (
                  <span aria-hidden="true">✓</span>
                )}

                Checkout
              </span>
            </li>

            <li
              className="checkout-header__separator"
              aria-hidden="true"
            >
              ›
            </li>

            <li
              className={`checkout-header__step ${
                isConfirmation
                  ? 'checkout-header__step--active'
                  : ''
              }`}
              aria-current={
                isConfirmation
                  ? 'step'
                  : undefined
              }
            >
              Confirmation
            </li>
          </ol>
        </nav>

        {/* CHECKOUT STATUS */}

        <div className="checkout-header__status">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {isConfirmation ? (
              <>
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                />

                <path d="M8 12L11 15L16 9" />
              </>
            ) : (
              <>
                <path d="M5 4H19V21L15.5 18.5L12 21L8.5 18.5L5 21Z" />

                <path d="M9 8H15" />
                <path d="M9 12H15" />
              </>
            )}
          </svg>

          <span>
            {isConfirmation
              ? 'Order confirmation'
              : 'Order checkout'}
          </span>
        </div>
      </div>
    </header>
  );
}

export default CheckoutHeader;