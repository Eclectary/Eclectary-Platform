import { useState } from 'react';
import type { FormEvent } from 'react';

import { Link, Navigate } from 'react-router-dom';

import logo from '../assets/images/eclectary logo nb.png';

import ProductImage from '../components/ProductImage';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCheckout } from '../context/CheckoutContext';

import type { CartItem } from '../context/CartContext';

import '../styles/checkout.css';

/* =========================================
   TYPES
   ========================================= */

type CustomerInfo = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  postalCode: string;
};

type CustomerErrors = Partial<
  Record<keyof CustomerInfo, string>
>;

type EditableSection = 'contact' | 'shipping' | null;

type SellerGroup = {
  key: string;
  sellerId?: number;
  sellerName: string;
  items: CartItem[];
};

/* =========================================
   CONSTANTS
   ========================================= */

const SHIPPING_ESTIMATE = 6.5;

const US_STATES = [
  ['AL', 'Alabama'],
  ['AK', 'Alaska'],
  ['AZ', 'Arizona'],
  ['AR', 'Arkansas'],
  ['CA', 'California'],
  ['CO', 'Colorado'],
  ['CT', 'Connecticut'],
  ['DE', 'Delaware'],
  ['DC', 'District of Columbia'],
  ['FL', 'Florida'],
  ['GA', 'Georgia'],
  ['HI', 'Hawaii'],
  ['ID', 'Idaho'],
  ['IL', 'Illinois'],
  ['IN', 'Indiana'],
  ['IA', 'Iowa'],
  ['KS', 'Kansas'],
  ['KY', 'Kentucky'],
  ['LA', 'Louisiana'],
  ['ME', 'Maine'],
  ['MD', 'Maryland'],
  ['MA', 'Massachusetts'],
  ['MI', 'Michigan'],
  ['MN', 'Minnesota'],
  ['MS', 'Mississippi'],
  ['MO', 'Missouri'],
  ['MT', 'Montana'],
  ['NE', 'Nebraska'],
  ['NV', 'Nevada'],
  ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'],
  ['NY', 'New York'],
  ['NC', 'North Carolina'],
  ['ND', 'North Dakota'],
  ['OH', 'Ohio'],
  ['OK', 'Oklahoma'],
  ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'],
  ['SD', 'South Dakota'],
  ['TN', 'Tennessee'],
  ['TX', 'Texas'],
  ['UT', 'Utah'],
  ['VT', 'Vermont'],
  ['VA', 'Virginia'],
  ['WA', 'Washington'],
  ['WV', 'West Virginia'],
  ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
];

const CONTACT_FIELDS: Array<keyof CustomerInfo> = [
  'fullName',
  'email',
  'phone',
];

const SHIPPING_FIELDS: Array<keyof CustomerInfo> = [
  'address',
  'city',
  'state',
  'postalCode',
];

const currencyFormatter = new Intl.NumberFormat(
  'en-US',
  {
    style: 'currency',
    currency: 'USD',
  },
);

/* =========================================
   HELPERS
   ========================================= */

function formatCurrency(amount: number) {
  return currencyFormatter.format(amount);
}

function isDigitalItem(item: CartItem) {
  return (
    item.product?.collection === 'digital-creations'
  );
}

function groupCartItems(items: CartItem[]) {
  const groups = new Map<string, SellerGroup>();

  items.forEach((item) => {
    const sellerId = item.product?.seller_id;

    const sellerName =
      item.product?.seller?.trim() ||
      item.product?.creator?.trim() ||
      'Other items';

    const key =
      sellerId != null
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

function validateCustomer(
  customer: CustomerInfo,
  fields: Array<keyof CustomerInfo>,
): CustomerErrors {
  const errors: CustomerErrors = {};

  fields.forEach((field) => {
    if (!customer[field].trim()) {
      errors[field] = 'This field is required.';
    }
  });

  if (
    fields.includes('email') &&
    customer.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      customer.email.trim(),
    )
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (
    fields.includes('state') &&
    customer.state.trim() &&
    !US_STATES.some(
      ([code]) =>
        code === customer.state.trim().toUpperCase(),
    )
  ) {
    errors.state = 'Select a valid state.';
  }

  if (
    fields.includes('postalCode') &&
    customer.postalCode.trim() &&
    !/^\d{5}(?:-\d{4})?$/.test(
      customer.postalCode.trim(),
    )
  ) {
    errors.postalCode = 'Enter a valid ZIP code.';
  }

  return errors;
}

/* =========================================
   DIAMOND DIVIDER
   ========================================= */

function DiamondDivider({
  summary = false,
}: {
  summary?: boolean;
}) {
  return (
    <div
      className={`checkout-divider ${
        summary
          ? 'checkout-summary__divider'
          : ''
      }`}
      aria-hidden="true"
    >
      <span />
      <i />
      <span />
    </div>
  );
}

/* =========================================
   CHECKOUT HEADER
   ========================================= */

function CheckoutHeader() {
  return (
    <header className="checkout-header">
      <div className="checkout-header__inner">
        <Link
          className="checkout-header__back"
          to="/cart"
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

          Back to cart
        </Link>

        <Link
          className="checkout-header__brand"
          to="/"
          aria-label="Eclectary home"
        >
          <img src={logo} alt="Eclectary" />
        </Link>

        <div className="checkout-header__secure">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="10"
              width="16"
              height="11"
              rx="2"
            />

            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>

          Checkout
        </div>
      </div>
    </header>
  );
}

/* =========================================
   CENTERED PAGE HEADING
   ========================================= */

function CheckoutHeading() {
  return (
    <header className="checkout-page__heading">
      <h1>Checkout</h1>

      <DiamondDivider />

      <nav
        className="checkout-progress"
        aria-label="Checkout progress"
      >
        <Link
          to="/cart"
          className="checkout-progress__step checkout-progress__step--complete"
        >
          <span aria-hidden="true">✓</span>
          Cart
        </Link>

        <span
          className="checkout-progress__separator"
          aria-hidden="true"
        >
          ›
        </span>

        <span
          className="checkout-progress__step checkout-progress__step--active"
          aria-current="step"
        >
          Checkout
        </span>

        <span
          className="checkout-progress__separator"
          aria-hidden="true"
        >
          ›
        </span>

        <span className="checkout-progress__step">
          Confirmation
        </span>
      </nav>

      <p>
        Review your details and complete your purchase.
      </p>
    </header>
  );
}

/* =========================================
   SECTION HEADING
   ========================================= */

interface SectionHeadingProps {
  number: number;
  title: string;
  id: string;
  completed?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

function SectionHeading({
  number,
  title,
  id,
  completed,
  expanded,
  disabled,
  actionLabel,
  onAction,
}: SectionHeadingProps) {
  return (
    <div className="checkout-section__header">
      <span
        className={`checkout-section__number ${
          completed
            ? 'checkout-section__number--complete'
            : ''
        }`}
        aria-hidden="true"
      >
        {completed ? '✓' : number}
      </span>

      <h2 id={id}>{title}</h2>

      {onAction && actionLabel && (
        <button
          type="button"
          className="checkout-section__change"
          aria-expanded={expanded}
          disabled={disabled}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/* =========================================
   REUSABLE TEXT FIELD
   ========================================= */

interface CheckoutFieldProps {
  name: keyof CustomerInfo;
  label: string;
  value: string;
  placeholder?: string;
  autoComplete?: string;
  type?: string;
  error?: string;
  onChange: (
    field: keyof CustomerInfo,
    value: string,
  ) => void;
}

function CheckoutField({
  name,
  label,
  value,
  placeholder,
  autoComplete,
  type = 'text',
  error,
  onChange,
}: CheckoutFieldProps) {
  return (
    <div className="checkout-field">
      <label htmlFor={name}>{label}</label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={
          name === 'postalCode'
            ? 'numeric'
            : undefined
        }
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${name}-error` : undefined
        }
        onChange={(event) =>
          onChange(name, event.target.value)
        }
      />

      {error && (
        <p
          id={`${name}-error`}
          className="checkout-error"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================
   MAIN CHECKOUT COMPONENT
   ========================================= */

function Checkout() {
  const {
    user,
    token,
    loading: authLoading,
  } = useAuth();

  const {
    items,
    subtotal,
    loading: cartLoading,
    error: cartError,
    mutationLoading,
    mergeLoading,
    canModifyCart,
  } = useCart();

  const {
    state: checkoutState,
    submit,
    dismiss,
  } = useCheckout();

  /* CUSTOMER DETAILS */

  const [customerFields, setCustomerFields] =
    useState<
      Omit<CustomerInfo, 'email'> & {
        email: string | null;
      }
    >({
      fullName: '',
      email: null,
      phone: '',
      address: '',
      apartment: '',
      city: '',
      state: '',
      postalCode: '',
    });

  const customer: CustomerInfo = {
    ...customerFields,
    email:
      customerFields.email ??
      user?.email ??
      '',
  };

  const [errors, setErrors] =
    useState<CustomerErrors>({});

  const [submissionError, setSubmissionError] =
    useState('');

  /* PROGRESSIVE CHECKOUT */

  const [activeSection, setActiveSection] =
    useState<EditableSection>('contact');

  const [savedContact, setSavedContact] =
    useState<CustomerInfo | null>(null);

  const [savedShipping, setSavedShipping] =
    useState<CustomerInfo | null>(null);

  const contactExpanded =
    activeSection === 'contact';

  const shippingExpanded =
    activeSection === 'shipping';

  /* CART INFORMATION */

  const availableItems = items.filter(
    (
      item,
    ): item is CartItem & {
      product: NonNullable<CartItem['product']>;
    } =>
      item.status === 'available' &&
      item.product !== null,
  );

  const sellerGroups = groupCartItems(items);

  const shopCount = sellerGroups.filter(
    (group) => group.sellerName !== 'Other items',
  ).length;

  const itemCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const hasPendingItems = items.some(
    (item) => item.status === 'pending',
  );

  const hasUnavailableItems = items.some(
    (item) => item.status === 'unavailable',
  );

  const allDigital =
    availableItems.length > 0 &&
    availableItems.length === items.length &&
    availableItems.every(isDigitalItem);

  /*
   * Temporary server shipping charge.
   * Replace during shipping integration.
   */

  const shipping =
    availableItems.length > 0
      ? SHIPPING_ESTIMATE
      : 0;

  const total = subtotal + shipping;

  const isSubmitting =
    checkoutState.status === 'pending';

  const controlsDisabled =
    checkoutState.status !== 'idle';

  const checkoutDisabled =
    controlsDisabled ||
    authLoading ||
    !user ||
    !token ||
    cartLoading ||
    Boolean(cartError) ||
    mutationLoading ||
    mergeLoading ||
    !canModifyCart ||
    hasPendingItems ||
    hasUnavailableItems ||
    availableItems.length === 0 ||
    availableItems.length !== items.length ||
    !savedContact ||
    !savedShipping ||
    activeSection !== null;

  /* =========================================
     FIELD MANAGEMENT
     ========================================= */

  function handleFieldChange(
    field: keyof CustomerInfo,
    value: string,
  ) {
    setCustomerFields((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setSubmissionError('');
  }

  function clearFieldErrors(
    fields: Array<keyof CustomerInfo>,
  ) {
    setErrors((current) => {
      const next = { ...current };

      fields.forEach((field) => {
        delete next[field];
      });

      return next;
    });
  }

  /* =========================================
     SAVE CONTACT DETAILS
     ========================================= */

  function saveContactDetails() {
    const nextErrors = validateCustomer(
      customer,
      CONTACT_FIELDS,
    );

    clearFieldErrors(CONTACT_FIELDS);

    if (Object.keys(nextErrors).length > 0) {
      setErrors((current) => ({
        ...current,
        ...nextErrors,
      }));

      setActiveSection('contact');
      return;
    }

    setSavedContact({ ...customer });
    setSubmissionError('');

    setActiveSection(
      savedShipping ? null : 'shipping',
    );
  }

  /* =========================================
     SAVE SHIPPING DETAILS
     ========================================= */

  function saveShippingDetails() {
    const nextErrors = validateCustomer(
      customer,
      SHIPPING_FIELDS,
    );

    clearFieldErrors(SHIPPING_FIELDS);

    if (Object.keys(nextErrors).length > 0) {
      setErrors((current) => ({
        ...current,
        ...nextErrors,
      }));

      setActiveSection('shipping');
      return;
    }

    setSavedShipping({ ...customer });
    setSubmissionError('');

    setActiveSection(
      savedContact ? null : 'contact',
    );
  }

  /* =========================================
     RESTORE SAVED DETAILS
     ========================================= */

  function restoreContact() {
    if (!savedContact) {
      return;
    }

    setCustomerFields((current) => ({
      ...current,
      fullName: savedContact.fullName,
      email: savedContact.email,
      phone: savedContact.phone,
    }));

    clearFieldErrors(CONTACT_FIELDS);
  }

  function restoreShipping() {
    if (!savedShipping) {
      return;
    }

    setCustomerFields((current) => ({
      ...current,
      address: savedShipping.address,
      apartment: savedShipping.apartment,
      city: savedShipping.city,
      state: savedShipping.state,
      postalCode: savedShipping.postalCode,
    }));

    clearFieldErrors(SHIPPING_FIELDS);
  }

  /* =========================================
     SECTION MANAGEMENT
     ========================================= */

  function openSection(
    section: Exclude<EditableSection, null>,
  ) {
    if (controlsDisabled) {
      return;
    }

    if (activeSection === 'contact') {
      restoreContact();
    }

    if (activeSection === 'shipping') {
      restoreShipping();
    }

    setActiveSection(section);
    setSubmissionError('');
  }

  function cancelSection() {
    if (activeSection === 'contact') {
      restoreContact();

      setActiveSection(
        savedShipping ? null : 'shipping',
      );
    }

    if (activeSection === 'shipping') {
      restoreShipping();

      setActiveSection(
        savedContact ? null : 'contact',
      );
    }
  }

  /* =========================================
     SUBMIT ORDER
     ========================================= */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      checkoutState.status !== 'idle' ||
      checkoutDisabled
    ) {
      return;
    }

    if (!savedContact || !savedShipping) {
      return;
    }

    const confirmedCustomer: CustomerInfo = {
      fullName: savedContact.fullName,
      email: savedContact.email,
      phone: savedContact.phone,
      address: savedShipping.address,
      apartment: savedShipping.apartment,
      city: savedShipping.city,
      state: savedShipping.state,
      postalCode: savedShipping.postalCode,
    };

    const nextErrors = validateCustomer(
      confirmedCustomer,
      [
        ...CONTACT_FIELDS,
        ...SHIPPING_FIELDS,
      ],
    );

    setErrors(nextErrors);
    setSubmissionError('');

    if (Object.keys(nextErrors).length > 0) {
      setActiveSection(
        CONTACT_FIELDS.some(
          (field) => nextErrors[field],
        )
          ? 'contact'
          : 'shipping',
      );

      setSubmissionError(
        'Please review your checkout details.',
      );

      return;
    }

    const completeAddress = [
      confirmedCustomer.address.trim(),
      confirmedCustomer.apartment.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    const started = submit({
      customer_name:
        confirmedCustomer.fullName.trim(),

      customer_email:
        confirmedCustomer.email.trim(),

      customer_phone:
        confirmedCustomer.phone.trim(),

      shipping_address:
        completeAddress,

      shipping_city:
        confirmedCustomer.city.trim(),

      shipping_state:
        confirmedCustomer.state
          .trim()
          .toUpperCase(),

      shipping_postal_code:
        confirmedCustomer.postalCode.trim(),

      items: availableItems.map((item) => ({
        product_id: item.productId,
        quantity: item.quantity,
      })),
    });

    if (!started) {
      setSubmissionError(
        'Checkout could not start. Please check its status before trying again.',
      );
    }
  }

  /* =========================================
     SUCCESSFUL ORDER
     ========================================= */

  if (checkoutState.status === 'success') {
    return (
      <Navigate
        to="/order"
        replace
        state={{
          orderId: checkoutState.order.id,
        }}
      />
    );
  }

  /* =========================================
     EMPTY CHECKOUT
     ========================================= */

  if (
    !cartLoading &&
    !cartError &&
    items.length === 0 &&
    checkoutState.status === 'idle'
  ) {
    return (
      <div className="checkout-page">
        <CheckoutHeader />

        <div className="checkout-page__content">
          <section className="checkout-page__empty">
            <h1>Your checkout is empty.</h1>

            <DiamondDivider />

            <p>
              Add something special to your cart
              before checking out.
            </p>

            <Link
              className="checkout-button"
              to="/categories"
            >
              Explore Eclectary
            </Link>

            <Link
              className="checkout-back-link"
              to="/cart"
            >
              Return to your cart
            </Link>
          </section>
        </div>
      </div>
    );
  }

  /* =========================================
     CHECKOUT PAGE
     ========================================= */

  return (
    <div className="checkout-page">
      <CheckoutHeader />

      <div className="checkout-page__content">
        <CheckoutHeading />

        {cartLoading && (
          <p
            className="checkout-notice"
            role="status"
          >
            Loading your saved cart...
          </p>
        )}

        {cartError && (
          <p
            className="checkout-notice checkout-notice--error"
            role="alert"
          >
            {cartError}
          </p>
        )}

        {(mutationLoading || mergeLoading) &&
          !isSubmitting && (
            <p
              className="checkout-notice"
              role="status"
            >
              Updating your cart...
            </p>
          )}

        {!cartLoading && !cartError && (
          <form
            className="checkout-page__layout"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="checkout-page__sections">

              {/* =============================
                  1. CONTACT INFORMATION
                  ============================= */}

              <section
                className={`checkout-section ${
                  contactExpanded
                    ? 'checkout-section--active'
                    : ''
                }`}
                aria-labelledby="contact-heading"
              >
                <SectionHeading
                  number={1}
                  title="Contact Information"
                  id="contact-heading"
                  completed={Boolean(savedContact)}
                  expanded={contactExpanded}
                  disabled={controlsDisabled}
                  actionLabel={
                    contactExpanded
                      ? savedContact
                        ? 'Cancel'
                        : undefined
                      : savedContact
                        ? 'Change'
                        : 'Add details'
                  }
                  onAction={() =>
                    contactExpanded
                      ? cancelSection()
                      : openSection('contact')
                  }
                />

                <div className="checkout-section__body">
                  {contactExpanded ? (
                    <fieldset
                      className="checkout-section__fields"
                      disabled={controlsDisabled}
                    >
                      <CheckoutField
                        name="fullName"
                        label="Full name"
                        value={customer.fullName}
                        placeholder="First and last name"
                        autoComplete="name"
                        error={errors.fullName}
                        onChange={handleFieldChange}
                      />

                      <div className="checkout-field-row">
                        <CheckoutField
                          name="email"
                          label="Email address"
                          type="email"
                          value={customer.email}
                          placeholder="you@example.com"
                          autoComplete="email"
                          error={errors.email}
                          onChange={handleFieldChange}
                        />

                        <CheckoutField
                          name="phone"
                          label="Phone number"
                          type="tel"
                          value={customer.phone}
                          placeholder="(000) 000-0000"
                          autoComplete="tel"
                          error={errors.phone}
                          onChange={handleFieldChange}
                        />
                      </div>

                      <p className="checkout-section__note">
                        Your email address will be
                        associated with your order.
                      </p>

                      <button
                        className="checkout-button checkout-section__save"
                        type="button"
                        onClick={saveContactDetails}
                      >
                        Save contact details
                      </button>
                    </fieldset>
                  ) : savedContact ? (
                    <div className="checkout-section__saved">
                      <p>{savedContact.fullName}</p>
                      <p>{savedContact.email}</p>
                      <p>{savedContact.phone}</p>
                    </div>
                  ) : (
                    <p className="checkout-section__pending">
                      Contact information is required.
                    </p>
                  )}
                </div>
              </section>

              {/* =============================
                  2. SHIPPING ADDRESS
                  ============================= */}

              <section
                className={`checkout-section ${
                  shippingExpanded
                    ? 'checkout-section--active'
                    : ''
                }`}
                aria-labelledby="shipping-heading"
              >
                <SectionHeading
                  number={2}
                  title="Shipping Address"
                  id="shipping-heading"
                  completed={Boolean(savedShipping)}
                  expanded={shippingExpanded}
                  disabled={
                    controlsDisabled ||
                    !savedContact
                  }
                  actionLabel={
                    shippingExpanded
                      ? savedShipping
                        ? 'Cancel'
                        : undefined
                      : savedShipping
                        ? 'Change'
                        : savedContact
                          ? 'Add address'
                          : undefined
                  }
                  onAction={() =>
                    shippingExpanded
                      ? cancelSection()
                      : openSection('shipping')
                  }
                />

                <div className="checkout-section__body">
                  {shippingExpanded ? (
                    <fieldset
                      className="checkout-section__fields"
                      disabled={controlsDisabled}
                    >
                      {allDigital && (
                        <p className="checkout-section__note">
                          Your items are digital.
                          Address information is still
                          required by the current order
                          system.
                        </p>
                      )}

                      <div className="checkout-field">
                        <label htmlFor="country">
                          Country
                        </label>

                        <select
                          id="country"
                          name="country"
                          autoComplete="country"
                          defaultValue="US"
                        >
                          <option value="US">
                            United States
                          </option>
                        </select>
                      </div>

                      <CheckoutField
                        name="address"
                        label="Street address"
                        value={customer.address}
                        placeholder="Street address"
                        autoComplete="address-line1"
                        error={errors.address}
                        onChange={handleFieldChange}
                      />

                      <CheckoutField
                        name="apartment"
                        label="Apartment, suite, etc. (optional)"
                        value={customer.apartment}
                        placeholder="Apartment or suite number"
                        autoComplete="address-line2"
                        onChange={handleFieldChange}
                      />

                      <div className="checkout-field-row checkout-field-row--shipping">
                        <CheckoutField
                          name="city"
                          label="City"
                          value={customer.city}
                          placeholder="City"
                          autoComplete="address-level2"
                          error={errors.city}
                          onChange={handleFieldChange}
                        />

                        <div className="checkout-field">
                          <label htmlFor="state">
                            State
                          </label>

                          <select
                            id="state"
                            name="state"
                            value={customer.state}
                            autoComplete="address-level1"
                            aria-invalid={
                              Boolean(errors.state)
                            }
                            aria-describedby={
                              errors.state
                                ? 'state-error'
                                : undefined
                            }
                            onChange={(event) =>
                              handleFieldChange(
                                'state',
                                event.target.value,
                              )
                            }
                          >
                            <option value="">
                              Select state
                            </option>

                            {US_STATES.map(
                              ([code, name]) => (
                                <option
                                  key={code}
                                  value={code}
                                >
                                  {name}
                                </option>
                              ),
                            )}
                          </select>

                          {errors.state && (
                            <p
                              id="state-error"
                              className="checkout-error"
                            >
                              {errors.state}
                            </p>
                          )}
                        </div>

                        <CheckoutField
                          name="postalCode"
                          label="ZIP code"
                          value={customer.postalCode}
                          placeholder="ZIP code"
                          autoComplete="postal-code"
                          error={errors.postalCode}
                          onChange={handleFieldChange}
                        />
                      </div>

                      <button
                        className="checkout-button checkout-section__save"
                        type="button"
                        onClick={saveShippingDetails}
                      >
                        Use this address
                      </button>
                    </fieldset>
                  ) : savedShipping ? (
                    <div className="checkout-section__saved">
                      <p>
                        {savedContact?.fullName}
                      </p>

                      <p>{savedShipping.address}</p>

                      {savedShipping.apartment && (
                        <p>
                          {savedShipping.apartment}
                        </p>
                      )}

                      <p>
                        {savedShipping.city},{' '}
                        {savedShipping.state}{' '}
                        {savedShipping.postalCode}
                      </p>

                      <p>United States</p>
                    </div>
                  ) : (
                    <p className="checkout-section__pending">
                      {savedContact
                        ? 'Add your delivery address.'
                        : 'Complete your contact information first.'}
                    </p>
                  )}
                </div>
              </section>

              {/* =============================
                  3. PAYMENT METHOD
                  ============================= */}

              <section
                className="checkout-section checkout-section--payment"
                aria-labelledby="payment-heading"
              >
                <SectionHeading
                  number={3}
                  title="Payment Method"
                  id="payment-heading"
                />

                <div className="checkout-section__body">
                  <div className="checkout-payment-method">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect
                        x="2"
                        y="5"
                        width="20"
                        height="14"
                        rx="2"
                      />

                      <path d="M2 10H22" />
                      <path d="M6 15H10" />
                    </svg>

                    <div>
                      <strong>
                        Credit or debit card
                      </strong>

                      <p>
                        Payment integration pending
                      </p>
                    </div>
                  </div>

                  <p className="checkout-section__note">
                    No payment will be collected
                    while payment processing is
                    unavailable.
                  </p>
                </div>
              </section>

              {/* =============================
                  4. REVIEW ITEMS & DELIVERY
                  ============================= */}

              <section
                className="checkout-section checkout-section--review"
                aria-labelledby="review-heading"
              >
                <div className="checkout-section__header">
                  <span
                    className="checkout-section__number"
                    aria-hidden="true"
                  >
                    4
                  </span>

                  <h2 id="review-heading">
                    Review Items &amp; Delivery
                  </h2>

                  <Link
                    className="checkout-section__change"
                    to="/cart"
                  >
                    Edit cart
                  </Link>
                </div>

                <div className="checkout-section__body">
                  <p className="checkout-section__note">
                    {allDigital
                      ? 'Your order contains digital creations.'
                      : 'Items from different shops may arrive separately.'}
                  </p>

                  <div className="checkout-seller-groups">
                    {sellerGroups.map((group) => {
                      const groupQuantity =
                        group.items.reduce(
                          (count, item) =>
                            count + item.quantity,
                          0,
                        );

                      const groupHasPhysicalItems =
                        group.items.some(
                          (item) =>
                            item.product !== null &&
                            !isDigitalItem(item),
                        );

                      const groupHasDigitalItems =
                        group.items.some(
                          isDigitalItem,
                        );

                      return (
                        <section
                          className="checkout-seller-group"
                          key={group.key}
                        >
                          <header className="checkout-seller-group__header">
                            <h3>
                              {group.sellerId != null ? (
                                <Link
                                  to={`/seller/${group.sellerId}`}
                                >
                                  {group.sellerName}
                                </Link>
                              ) : (
                                group.sellerName
                              )}
                            </h3>

                            <span className="checkout-seller-group__count">
                              {groupQuantity}{' '}
                              {groupQuantity === 1
                                ? 'item'
                                : 'items'}
                            </span>
                          </header>

                          <div className="checkout-seller-group__items">
                            {group.items.map((item) => {
                              const product =
                                item.product;

                              const title =
                                product?.title ??
                                `Product #${item.productId}`;

                              const available =
                                item.status ===
                                  'available' &&
                                product !== null;

                              return (
                                <article
                                  className={`checkout-review-item ${
                                    !available
                                      ? 'checkout-review-item--unavailable'
                                      : ''
                                  }`}
                                  key={item.productId}
                                >
                                  <ProductImage
                                    image={product?.image}
                                    alt={title}
                                    className="checkout-review-item__image"
                                    fallbackClassName="checkout-review-item__image-placeholder"
                                  />

                                  <div className="checkout-review-item__details">
                                    <h4>{title}</h4>

                                    <p>
                                      Quantity:{' '}
                                      {item.quantity}
                                    </p>

                                    {isDigitalItem(item) && (
                                      <span className="checkout-review-item__type">
                                        Digital download
                                      </span>
                                    )}

                                    {!available && (
                                      <p className="checkout-error">
                                        {item.status ===
                                        'pending'
                                          ? 'Checking product...'
                                          : 'Unavailable'}
                                      </p>
                                    )}
                                  </div>

                                  <strong className="checkout-review-item__price">
                                    {available
                                      ? formatCurrency(
                                          product.price *
                                            item.quantity,
                                        )
                                      : 'Unavailable'}
                                  </strong>
                                </article>
                              );
                            })}
                          </div>

                          {groupHasPhysicalItems && (
                            <div className="checkout-delivery-option">
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M3 5H15V17H3Z" />

                                <path d="M15 9H19L22 12V17H15" />

                                <circle
                                  cx="7"
                                  cy="18"
                                  r="2"
                                />

                                <circle
                                  cx="18"
                                  cy="18"
                                  r="2"
                                />
                              </svg>

                              <div>
                                <strong>
                                  Standard shipping
                                </strong>

                                <p>
                                  Live delivery options
                                  pending integration
                                </p>
                              </div>
                            </div>
                          )}

                          {groupHasDigitalItems && (
                            <div className="checkout-delivery-option checkout-delivery-option--digital">
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M12 3V15" />

                                <path d="M7 10L12 15L17 10" />

                                <path d="M5 16V21H19V16" />
                              </svg>

                              <div>
                                <strong>
                                  Digital download
                                </strong>

                                <p>
                                  No physical delivery
                                  required
                                </p>
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* =============================
                  CHECKOUT STATUS
                  ============================= */}

              {hasPendingItems && (
                <p
                  className="checkout-notice"
                  role="status"
                >
                  Checking current product details...
                </p>
              )}

              {hasUnavailableItems && (
                <p
                  className="checkout-notice checkout-notice--error"
                  role="alert"
                >
                  Remove unavailable products from
                  your cart before checking out.
                </p>
              )}

              {isSubmitting && (
                <p
                  className="checkout-notice"
                  role="status"
                >
                  {checkoutState.order
                    ? 'Order created. Clearing your cart...'
                    : 'Creating your order...'}
                </p>
              )}

              {checkoutState.status === 'error' && (
                <div
                  className="checkout-notice checkout-notice--error"
                  role="alert"
                >
                  <p>{checkoutState.error}</p>

                  <button
                    className="checkout-button"
                    type="button"
                    onClick={() => {
                      dismiss();
                      setSubmissionError('');
                    }}
                  >
                    Dismiss and return to checkout
                  </button>
                </div>
              )}
            </div>

            {/* =============================
                ORDER SUMMARY
                ============================= */}

            <aside
              className="checkout-summary"
              aria-label="Order summary"
            >
              <h2>Order Summary</h2>

              <DiamondDivider summary />

              <div className="checkout-summary__breakdown">
                <div className="checkout-summary__row">
                  <span>Items ({itemCount})</span>

                  <strong>
                    {formatCurrency(subtotal)}
                  </strong>
                </div>

                <div className="checkout-summary__row">
                  <span>Shipping</span>

                  <strong>
                    {formatCurrency(shipping)}
                  </strong>
                </div>

                <div className="checkout-summary__row">
                  <span>Sales tax</span>

                  <span className="checkout-summary__estimate">
                    Pending calculation
                  </span>
                </div>
              </div>

              <div className="checkout-summary__total">
                <span>Estimated total</span>

                <strong>
                  {formatCurrency(total)}
                </strong>
              </div>

              {submissionError && (
                <p
                  className="checkout-error"
                  role="alert"
                >
                  {submissionError}
                </p>
              )}

              <button
                className="checkout-submit"
                type="submit"
                disabled={checkoutDisabled}
              >
                {isSubmitting
                  ? 'Creating order...'
                  : 'Create pending order'}
              </button>

              {!savedContact || !savedShipping ? (
                <p className="checkout-summary__note">
                  Complete your contact and address
                  information to continue.
                </p>
              ) : activeSection !== null ? (
                <p className="checkout-summary__note">
                  Save your changes before
                  continuing.
                </p>
              ) : (
                <p className="checkout-summary__note">
                  No payment will be collected
                  during testing.
                </p>
              )}

              {allDigital && (
                <p className="checkout-summary__note">
                  The current order system still
                  applies a fixed shipping charge
                  to digital orders.
                </p>
              )}

              <div className="checkout-summary__footer">
                {shopCount > 0 && (
                  <p>
                    Purchasing from {shopCount}{' '}
                    independent{' '}
                    {shopCount === 1
                      ? 'shop'
                      : 'shops'}
                  </p>
                )}

                <Link
                  className="checkout-back-link"
                  to="/cart"
                >
                  Return to cart
                </Link>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}

export default Checkout;