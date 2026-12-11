import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import logo from '../assets/images/eclectary logo nb.png';

import { useAuth } from '../context/AuthContext';

import '../styles/seller-onboarding.css';

/* =========================================
   TYPES
   ========================================= */

type SellerType = 'individual' | 'business';

type SellerPreferences = {
  language: string;
  country: string;
  currency: string;
  shopName: string;
  sellerType: SellerType;
};

type PersonalInformation = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type BusinessInformation = {
  legalBusinessName: string;
  businessStructure: string;
  registrationNumber: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type PreferenceField =
  | 'language'
  | 'country'
  | 'currency'
  | 'shopName';

type OnboardingErrors = Partial<
  Record<PreferenceField, string>
>;

type PersonalErrors = Partial<
  Record<keyof PersonalInformation, string>
>;

type BusinessErrors = Partial<
  Record<keyof BusinessInformation, string>
>;

type InformationField<T> = {
  name: keyof T;
  label: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
};

/* =========================================
   CONSTANTS
   ========================================= */

const STEPS = [
  {
    label: 'Shop Preferences',
    title: 'Shop Preferences',
    description: "Let's establish the basics of your new shop.",
  },
  {
    label: 'Shop Name',
    title: 'Name Your Shop',
    description: 'Choose a name that reflects your creative business.',
  },
  {
    label: 'Payments',
    title: "How You'll Get Paid",
    description: "Set up how you'll receive your earnings from Eclectary.",
  },
  {
    label: 'Billing',
    title: 'Set Up Billing',
    description: 'Manage your marketplace billing and fees.',
  },
  {
    label: 'Verification',
    title: 'Verify Your Identity',
    description: 'Help us maintain a safe and trustworthy marketplace.',
  },
  {
    label: 'Security',
    title: 'Secure Your Shop',
    description: 'Protect your account and your creative business.',
  },
  {
    label: 'Agreements',
    title: 'Seller Agreements',
    description: 'Review your responsibilities as an Eclectary seller.',
  },
  {
    label: 'Create Shop',
    title: 'Create Your Shop',
    description: "You're almost ready to start building your shop.",
  },
];

const LANGUAGES = [
  'English',
  'French',
  'Spanish',
  'German',
  'Dutch',
];

const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'Netherlands',
  'Australia',
];

const CURRENCIES = [
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'AUD', label: 'AUD - Australian Dollar' },
];

const BUSINESS_STRUCTURES = [
  'Limited liability company (LLC)',
  'Corporation',
  'Partnership',
  'Limited company',
  'Other registered business',
];

const POLICIES = [
  'Seller Agreement',
  'Marketplace and Listing Standards',
  'Fees and Payment Policy',
  'Privacy and Data Protection',
];

const PERSONAL_FIELDS: InformationField<PersonalInformation>[] = [
  {
    name: 'firstName',
    label: 'Legal first name',
    placeholder: 'First name',
    autoComplete: 'given-name',
    required: true,
  },
  {
    name: 'lastName',
    label: 'Legal last name',
    placeholder: 'Last name',
    autoComplete: 'family-name',
    required: true,
  },
  {
    name: 'dateOfBirth',
    label: 'Date of birth',
    type: 'date',
    autoComplete: 'bday',
    required: true,
  },
  {
    name: 'country',
    label: 'Country of residence',
    autoComplete: 'country-name',
    required: true,
  },
  {
    name: 'address',
    label: 'Residential address',
    placeholder: 'Street address',
    autoComplete: 'address-line1',
    required: true,
  },
  {
    name: 'apartment',
    label: 'Apartment, suite, etc. (optional)',
    placeholder: 'Apartment or suite',
    autoComplete: 'address-line2',
  },
  {
    name: 'city',
    label: 'City',
    placeholder: 'City',
    autoComplete: 'address-level2',
    required: true,
  },
  {
    name: 'state',
    label: 'State, province or region',
    placeholder: 'State or region',
    autoComplete: 'address-level1',
  },
  {
    name: 'postalCode',
    label: 'Postal or ZIP code',
    placeholder: 'Postal code',
    autoComplete: 'postal-code',
    required: true,
  },
];

const BUSINESS_FIELDS: InformationField<BusinessInformation>[] = [
  {
    name: 'legalBusinessName',
    label: 'Legal business name',
    placeholder: 'Registered business name',
    autoComplete: 'organization',
    required: true,
  },
  {
    name: 'businessStructure',
    label: 'Business structure',
    required: true,
  },
  {
    name: 'registrationNumber',
    label: 'Business registration number',
    placeholder: 'Registration number, if applicable',
  },
  {
    name: 'country',
    label: 'Country of registration',
    autoComplete: 'country-name',
    required: true,
  },
  {
    name: 'address',
    label: 'Business address',
    placeholder: 'Street address',
    autoComplete: 'address-line1',
    required: true,
  },
  {
    name: 'apartment',
    label: 'Suite or unit (optional)',
    placeholder: 'Suite or unit',
    autoComplete: 'address-line2',
  },
  {
    name: 'city',
    label: 'City',
    placeholder: 'City',
    autoComplete: 'address-level2',
    required: true,
  },
  {
    name: 'state',
    label: 'State, province or region',
    placeholder: 'State or region',
    autoComplete: 'address-level1',
  },
  {
    name: 'postalCode',
    label: 'Postal or ZIP code',
    placeholder: 'Postal code',
    autoComplete: 'postal-code',
    required: true,
  },
];

/* =========================================
   ICONS
   ========================================= */

function BackIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m12 5-7 7 7 7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function InformationIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6" />
      <circle
        cx="12"
        cy="7.5"
        r=".8"
        fill="currentColor"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14v3" />
    </svg>
  );
}

/* =========================================
   VALIDATION HELPERS
   ========================================= */

function getLocalDateString() {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, '0');

  const day = String(
    date.getDate(),
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function validatePersonalInformation(
  information: PersonalInformation,
): PersonalErrors {
  const errors: PersonalErrors = {};

  PERSONAL_FIELDS.forEach((field) => {
    if (
      field.required &&
      !information[field.name].trim()
    ) {
      errors[field.name] =
        `${field.label} is required.`;
    }
  });

  if (information.dateOfBirth) {
    const dateOfBirth = new Date(
      `${information.dateOfBirth}T00:00:00`,
    );

    if (
      Number.isNaN(dateOfBirth.getTime()) ||
      information.dateOfBirth > getLocalDateString()
    ) {
      errors.dateOfBirth =
        'Please enter a valid date of birth.';
    }
  }

  if (
    ['United States', 'Canada', 'Australia'].includes(
      information.country,
    ) &&
    !information.state.trim()
  ) {
    errors.state =
      'Please enter your state, province or region.';
  }

  return errors;
}

function validateBusinessInformation(
  information: BusinessInformation,
): BusinessErrors {
  const errors: BusinessErrors = {};

  BUSINESS_FIELDS.forEach((field) => {
    if (
      field.required &&
      !information[field.name].trim()
    ) {
      errors[field.name] =
        `${field.label} is required.`;
    }
  });

  if (
    ['United States', 'Canada', 'Australia'].includes(
      information.country,
    ) &&
    !information.state.trim()
  ) {
    errors.state =
      'Please enter your state, province or region.';
  }

  return errors;
}

/* =========================================
   SELLER ONBOARDING
   ========================================= */

function BecomeSeller() {
  const { user, loading } = useAuth();

  const [currentStep, setCurrentStep] = useState(0);
  const [furthestStep, setFurthestStep] = useState(0);

  const [preferences, setPreferences] =
    useState<SellerPreferences>({
      language: 'English',
      country: '',
      currency: '',
      shopName: '',
      sellerType: 'individual',
    });

  const [personalInformation, setPersonalInformation] =
    useState<PersonalInformation>({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      address: '',
      apartment: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
    });

  const [businessInformation, setBusinessInformation] =
    useState<BusinessInformation>({
      legalBusinessName: '',
      businessStructure: '',
      registrationNumber: '',
      address: '',
      apartment: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
    });

  const [errors, setErrors] =
    useState<OnboardingErrors>({});

  const [personalErrors, setPersonalErrors] =
    useState<PersonalErrors>({});

  const [businessErrors, setBusinessErrors] =
    useState<BusinessErrors>({});

  const [notice, setNotice] = useState('');

  const [showExitConfirmation, setShowExitConfirmation] =
    useState(false);

  const activeStep = STEPS[currentStep];

  const isFinalStep =
    currentStep === STEPS.length - 1;

  /* =========================================
     UPDATE FORM VALUES
     ========================================= */

  function updatePreference<K extends keyof SellerPreferences>(
    field: K,
    value: SellerPreferences[K],
  ) {
    setPreferences((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (field !== 'sellerType') {
      setErrors((previous) => {
        const next = { ...previous };

        delete next[field as PreferenceField];

        return next;
      });
    }

    if (field === 'sellerType') {
      setPersonalErrors({});
      setBusinessErrors({});
    }

    if (field === 'country') {
      const country = String(value);

      setPersonalInformation((previous) => ({
        ...previous,
        country: previous.country || country,
      }));

      setBusinessInformation((previous) => ({
        ...previous,
        country: previous.country || country,
      }));
    }

    setNotice('');
  }

  function updatePersonalInformation(
    field: keyof PersonalInformation,
    value: string,
  ) {
    setPersonalInformation((previous) => ({
      ...previous,
      [field]: value,
    }));

    setPersonalErrors((previous) => {
      const next = { ...previous };

      delete next[field];

      return next;
    });

    setNotice('');
  }

  function updateBusinessInformation(
    field: keyof BusinessInformation,
    value: string,
  ) {
    setBusinessInformation((previous) => ({
      ...previous,
      [field]: value,
    }));

    setBusinessErrors((previous) => {
      const next = { ...previous };

      delete next[field];

      return next;
    });

    setNotice('');
  }

  /* =========================================
     STEP VALIDATION
     ========================================= */

  function getStepErrors(
    step: number,
  ): OnboardingErrors {
    const nextErrors: OnboardingErrors = {};

    if (step === 0) {
      if (!preferences.language) {
        nextErrors.language =
          'Please select your shop language.';
      }

      if (!preferences.country) {
        nextErrors.country =
          'Please select your shop country.';
      }

      if (!preferences.currency) {
        nextErrors.currency =
          'Please select your shop currency.';
      }
    }

    if (
      step === 1 &&
      !preferences.shopName.trim()
    ) {
      nextErrors.shopName =
        'Please enter your shop name.';
    }

    return nextErrors;
  }

  function validateStep(step: number) {
    const nextErrors = getStepErrors(step);

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return false;
    }

    if (step === 2) {
      const nextPersonalErrors =
        validatePersonalInformation(
          personalInformation,
        );

      const nextBusinessErrors =
        preferences.sellerType === 'business'
          ? validateBusinessInformation(
              businessInformation,
            )
          : {};

      setPersonalErrors(nextPersonalErrors);
      setBusinessErrors(nextBusinessErrors);

      return (
        Object.keys(nextPersonalErrors).length === 0 &&
        Object.keys(nextBusinessErrors).length === 0
      );
    }

    return true;
  }

  /* =========================================
     STEP NAVIGATION
     ========================================= */

  function changeStep(step: number) {
    setCurrentStep(step);
    setErrors({});
    setPersonalErrors({});
    setBusinessErrors({});
    setNotice('');
    setShowExitConfirmation(false);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  function goToStep(step: number) {
    if (
      step < 0 ||
      step > furthestStep
    ) {
      return;
    }

    if (step > currentStep) {
      for (
        let index = 0;
        index < step;
        index += 1
      ) {
        const nextErrors =
          getStepErrors(index);

        if (
          Object.keys(nextErrors).length > 0
        ) {
          changeStep(index);
          setErrors(nextErrors);
          return;
        }

        if (index === 2) {
          const nextPersonalErrors =
            validatePersonalInformation(
              personalInformation,
            );

          const nextBusinessErrors =
            preferences.sellerType === 'business'
              ? validateBusinessInformation(
                  businessInformation,
                )
              : {};

          if (
            Object.keys(nextPersonalErrors).length > 0 ||
            Object.keys(nextBusinessErrors).length > 0
          ) {
            changeStep(index);

            setPersonalErrors(
              nextPersonalErrors,
            );

            setBusinessErrors(
              nextBusinessErrors,
            );

            return;
          }
        }
      }
    }

    changeStep(step);
  }

  function handleContinue() {
    if (
      !validateStep(currentStep) ||
      isFinalStep
    ) {
      return;
    }

    const nextStep = currentStep + 1;

    setFurthestStep((previous) =>
      Math.max(previous, nextStep),
    );

    changeStep(nextStep);
  }

  function handleBack() {
    if (currentStep > 0) {
      changeStep(currentStep - 1);
    }
  }

  function showIntegrationNotice(
    integration: string,
  ) {
    setNotice(
      `${integration} will be available once the required integration is connected.`,
    );
  }

  function openExitConfirmation() {
    setNotice('');
    setShowExitConfirmation(true);
  }

  /* =========================================
     AUTHENTICATION
     ========================================= */

  if (loading) {
    return (
      <div className="seller-onboarding-loading">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/account/login"
        replace
      />
    );
  }

  if (user.role === 'seller') {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  if (user.role === 'administrator') {
    return (
      <Navigate
        to="/account/profile"
        replace
      />
    );
  }

  /* =========================================
     STEP 1: SHOP PREFERENCES
     ========================================= */

  function renderShopPreferences() {
    return (
      <section className="seller-onboarding-panel">
        <div className="seller-onboarding-field-row">
          <div className="seller-onboarding-field-description">
            <label htmlFor="seller-shop-language">
              Shop language
            </label>

            <p>
              Choose the primary language for your shop
              and product listings.
            </p>
          </div>

          <div className="seller-onboarding-field">
            <select
              id="seller-shop-language"
              value={preferences.language}
              onChange={(event) =>
                updatePreference(
                  'language',
                  event.target.value,
                )
              }
              aria-invalid={Boolean(errors.language)}
              aria-describedby={
                errors.language
                  ? 'seller-language-error'
                  : undefined
              }
              required
            >
              {LANGUAGES.map((language) => (
                <option
                  key={language}
                  value={language}
                >
                  {language}
                </option>
              ))}
            </select>

            {errors.language && (
              <span
                id="seller-language-error"
                className="seller-onboarding-error"
              >
                {errors.language}
              </span>
            )}
          </div>
        </div>

        <div className="seller-onboarding-field-row">
          <div className="seller-onboarding-field-description">
            <label htmlFor="seller-shop-country">
              Shop country
            </label>

            <p>
              Select the country where your shop or
              business is based.
            </p>
          </div>

          <div className="seller-onboarding-field">
            <select
              id="seller-shop-country"
              value={preferences.country}
              onChange={(event) =>
                updatePreference(
                  'country',
                  event.target.value,
                )
              }
              aria-invalid={Boolean(errors.country)}
              aria-describedby={
                errors.country
                  ? 'seller-country-error'
                  : undefined
              }
              required
            >
              <option value="">
                Select your country
              </option>

              {COUNTRIES.map((country) => (
                <option
                  key={country}
                  value={country}
                >
                  {country}
                </option>
              ))}
            </select>

            {errors.country && (
              <span
                id="seller-country-error"
                className="seller-onboarding-error"
              >
                {errors.country}
              </span>
            )}
          </div>
        </div>

        <div className="seller-onboarding-field-row">
          <div className="seller-onboarding-field-description">
            <label htmlFor="seller-shop-currency">
              Shop currency
            </label>

            <p>
              Choose the currency you will use to price
              your products.
            </p>
          </div>

          <div className="seller-onboarding-field">
            <select
              id="seller-shop-currency"
              value={preferences.currency}
              onChange={(event) =>
                updatePreference(
                  'currency',
                  event.target.value,
                )
              }
              aria-invalid={Boolean(errors.currency)}
              aria-describedby={
                errors.currency
                  ? 'seller-currency-error'
                  : undefined
              }
              required
            >
              <option value="">
                Select your currency
              </option>

              {CURRENCIES.map((currency) => (
                <option
                  key={currency.value}
                  value={currency.value}
                >
                  {currency.label}
                </option>
              ))}
            </select>

            {errors.currency && (
              <span
                id="seller-currency-error"
                className="seller-onboarding-error"
              >
                {errors.currency}
              </span>
            )}
          </div>
        </div>
      </section>
    );
  }

  /* =========================================
     STEP 2: SHOP NAME
     ========================================= */

  function renderShopName() {
    return (
      <>
        <section className="seller-onboarding-panel">
          <h2>Choose your shop name</h2>

          <p>
            Your shop name helps buyers find and recognize
            your business.
          </p>

          <div className="seller-onboarding-name-field">
            <label htmlFor="seller-shop-name">
              Shop name
            </label>

            <input
              id="seller-shop-name"
              type="text"
              value={preferences.shopName}
              placeholder="Enter your shop name"
              autoComplete="organization"
              onChange={(event) =>
                updatePreference(
                  'shopName',
                  event.target.value,
                )
              }
              aria-invalid={Boolean(errors.shopName)}
              aria-describedby={
                errors.shopName
                  ? 'seller-shop-name-error'
                  : 'seller-shop-name-help'
              }
              required
            />

            {errors.shopName && (
              <span
                id="seller-shop-name-error"
                className="seller-onboarding-error"
              >
                {errors.shopName}
              </span>
            )}

            <p id="seller-shop-name-help">
              Shop name availability will be checked
              before shop creation.
            </p>
          </div>
        </section>

        <div className="seller-onboarding-note">
          <InformationIcon />

          <div>
            <h3>Make it your own</h3>

            <p>
              You can customize your logo, banner, shop
              story and listings later in your Seller
              Dashboard.
            </p>
          </div>
        </div>
      </>
    );
  }

  /* =========================================
     PERSONAL INFORMATION FIELDS
     ========================================= */

  function renderPersonalFields() {
    return (
      <div className="seller-onboarding-field-grid">
        {PERSONAL_FIELDS.map((field) => {
          const fieldId =
            `seller-personal-${field.name}`;

          const error =
            personalErrors[field.name];

          return (
            <div
              className="seller-onboarding-field"
              key={field.name}
            >
              <label htmlFor={fieldId}>
                {field.label}
              </label>

              {field.name === 'country' ? (
                <select
                  id={fieldId}
                  value={personalInformation.country}
                  autoComplete="section-seller-personal country-name"
                  onChange={(event) =>
                    updatePersonalInformation(
                      'country',
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error
                      ? `${fieldId}-error`
                      : undefined
                  }
                  required
                >
                  <option value="">
                    Select your country
                  </option>

                  {COUNTRIES.map((country) => (
                    <option
                      key={country}
                      value={country}
                    >
                      {country}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={fieldId}
                  type={field.type || 'text'}
                  value={
                    personalInformation[field.name]
                  }
                  placeholder={field.placeholder}
                  autoComplete={
                    field.autoComplete
                      ? `section-seller-personal ${field.autoComplete}`
                      : undefined
                  }
                  max={
                    field.type === 'date'
                      ? getLocalDateString()
                      : undefined
                  }
                  onChange={(event) =>
                    updatePersonalInformation(
                      field.name,
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error
                      ? `${fieldId}-error`
                      : undefined
                  }
                  required={field.required}
                />
              )}

              {error && (
                <span
                  id={`${fieldId}-error`}
                  className="seller-onboarding-error"
                >
                  {error}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  /* =========================================
     BUSINESS INFORMATION FIELDS
     ========================================= */

  function renderBusinessFields() {
    return (
      <div className="seller-onboarding-field-grid">
        {BUSINESS_FIELDS.map((field) => {
          const fieldId =
            `seller-business-${field.name}`;

          const error =
            businessErrors[field.name];

          return (
            <div
              className="seller-onboarding-field"
              key={field.name}
            >
              <label htmlFor={fieldId}>
                {field.label}
              </label>

              {field.name === 'businessStructure' ? (
                <select
                  id={fieldId}
                  value={
                    businessInformation.businessStructure
                  }
                  onChange={(event) =>
                    updateBusinessInformation(
                      'businessStructure',
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error
                      ? `${fieldId}-error`
                      : undefined
                  }
                  required
                >
                  <option value="">
                    Select business structure
                  </option>

                  {BUSINESS_STRUCTURES.map((structure) => (
                    <option
                      key={structure}
                      value={structure}
                    >
                      {structure}
                    </option>
                  ))}
                </select>
              ) : field.name === 'country' ? (
                <select
                  id={fieldId}
                  value={businessInformation.country}
                  autoComplete="section-seller-business country-name"
                  onChange={(event) =>
                    updateBusinessInformation(
                      'country',
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error
                      ? `${fieldId}-error`
                      : undefined
                  }
                  required
                >
                  <option value="">
                    Select your country
                  </option>

                  {COUNTRIES.map((country) => (
                    <option
                      key={country}
                      value={country}
                    >
                      {country}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={fieldId}
                  type={field.type || 'text'}
                  value={
                    businessInformation[field.name]
                  }
                  placeholder={field.placeholder}
                  autoComplete={
                    field.autoComplete
                      ? `section-seller-business ${field.autoComplete}`
                      : undefined
                  }
                  onChange={(event) =>
                    updateBusinessInformation(
                      field.name,
                      event.target.value,
                    )
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error
                      ? `${fieldId}-error`
                      : undefined
                  }
                  required={field.required}
                />
              )}

              {error && (
                <span
                  id={`${fieldId}-error`}
                  className="seller-onboarding-error"
                >
                  {error}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  /* =========================================
     STEP 3: PAYMENTS
     ========================================= */

  function renderPayments() {
    const isBusiness =
      preferences.sellerType === 'business';

    return (
      <>
        <section className="seller-onboarding-panel">
          <div className="seller-onboarding-section">
            <h2>Seller Information</h2>

            <p>
              Choose your legal seller type for payment
              and tax purposes.
            </p>

            <fieldset className="seller-onboarding-types">
              <legend className="seller-onboarding-sr-only">
                Seller type
              </legend>

              <label
                className={[
                  'seller-onboarding-type',
                  !isBusiness
                    ? 'seller-onboarding-type--selected'
                    : '',
                ].filter(Boolean).join(' ')}
              >
                <input
                  type="radio"
                  name="seller-type"
                  value="individual"
                  checked={!isBusiness}
                  onChange={() =>
                    updatePreference(
                      'sellerType',
                      'individual',
                    )
                  }
                />

                <div>
                  <span className="seller-onboarding-type-title">
                    Individual or sole proprietor
                  </span>

                  <p>
                    I sell as an individual or operate
                    as a sole proprietor.
                  </p>
                </div>
              </label>

              <label
                className={[
                  'seller-onboarding-type',
                  isBusiness
                    ? 'seller-onboarding-type--selected'
                    : '',
                ].filter(Boolean).join(' ')}
              >
                <input
                  type="radio"
                  name="seller-type"
                  value="business"
                  checked={isBusiness}
                  onChange={() =>
                    updatePreference(
                      'sellerType',
                      'business',
                    )
                  }
                />

                <div>
                  <span className="seller-onboarding-type-title">
                    Registered business
                  </span>

                  <p>
                    I sell through a registered business
                    entity.
                  </p>
                </div>
              </label>
            </fieldset>
          </div>

          {isBusiness && (
            <div className="seller-onboarding-section">
              <h2>Business Information</h2>

              <p>
                Enter your business information as it
                appears on your official registration
                documents.
              </p>

              {renderBusinessFields()}
            </div>
          )}

          <div className="seller-onboarding-section">
            <h2>
              {isBusiness
                ? 'Business Representative'
                : 'Personal Information'}
            </h2>

            <p>
              {isBusiness
                ? 'Provide the personal information of the authorized representative responsible for this seller account.'
                : 'Enter your legal name and residential information directly on Eclectary.'}
            </p>

            {renderPersonalFields()}
          </div>

          <div className="seller-onboarding-section">
            <h2>Tax Information & Payouts</h2>

            <div className="seller-onboarding-integration-row">
              <p>
                Connect your payout account through Stripe
                to receive your earnings. Additional tax
                or payment information may be required
                during payout setup.
              </p>

              <button
                type="button"
                className="seller-onboarding-button seller-onboarding-button--outline"
                onClick={() =>
                  showIntegrationNotice(
                    'Stripe payout setup',
                  )
                }
              >
                Connect Payout Account
              </button>
            </div>
          </div>
        </section>

        <div className="seller-onboarding-note">
          <LockIcon />

          <div>
            <h3>Your personal and financial information</h3>

            <p>
              Personal and business information entered
              here is intended for seller account
              administration and is not part of your
              public storefront. Banking details and
              sensitive payment information will be
              handled through the payment provider.
            </p>
          </div>
        </div>

        <div className="seller-onboarding-note">
          <InformationIcon />

          <div>
            <h3>Seller setup is currently in development</h3>

            <p>
              Information entered during this session is
              not yet saved to Eclectary. Please use
              sample information while testing.
            </p>
          </div>
        </div>
      </>
    );
  }

  /* =========================================
     STEP 4: BILLING
     ========================================= */

  function renderBilling() {
    return (
      <section className="seller-onboarding-panel">
        <div className="seller-onboarding-section">
          <div className="seller-onboarding-integration-row">
            <div>
              <h2>Billing method</h2>

              <p>
                Add a billing method for applicable
                marketplace charges.
              </p>
            </div>

            <button
              type="button"
              className="seller-onboarding-button seller-onboarding-button--outline"
              onClick={() =>
                showIntegrationNotice('Billing setup')
              }
            >
              Add Billing Method
            </button>
          </div>
        </div>

        <div className="seller-onboarding-section">
          <h2>Marketplace Fees</h2>

          <p>
            Advertising and marketing are included within
            Eclectary's transaction fees.
          </p>

          <p>
            Sellers approved through our separate verified
            seller program qualify for reduced transaction
            fees.
          </p>

          <p>
            The complete fee schedule will be provided
            before accepting your seller agreements.
          </p>
        </div>
      </section>
    );
  }

  /* =========================================
     STEP 5: IDENTITY VERIFICATION
     ========================================= */

  function renderVerification() {
    return (
      <>
        <section className="seller-onboarding-panel">
          <div className="seller-onboarding-integration-row">
            <div>
              <h2>Identity verification</h2>

              <p>
                Complete the required identity and
                applicable business checks to help
                protect buyers and sellers.
              </p>
            </div>

            <button
              type="button"
              className="seller-onboarding-button seller-onboarding-button--outline"
              onClick={() =>
                showIntegrationNotice(
                  'Identity verification',
                )
              }
            >
              Verify Identity
            </button>
          </div>
        </section>

        <div className="seller-onboarding-note">
          <InformationIcon />

          <div>
            <h3>Separate verification processes</h3>

            <p>
              Mandatory identity verification does not
              automatically qualify you for our verified
              seller program or reduced transaction fees.
              Information about that program will be
              available separately in your Seller Dashboard.
            </p>
          </div>
        </div>
      </>
    );
  }

  /* =========================================
     STEP 6: ACCOUNT SECURITY
     ========================================= */

  function renderSecurity() {
    return (
      <>
        <section className="seller-onboarding-panel">
          <div className="seller-onboarding-integration-row">
            <div>
              <h2>Two-factor authentication</h2>

              <p>
                Add another layer of security to your
                account and protect your creative business.
              </p>
            </div>

            <button
              type="button"
              className="seller-onboarding-button seller-onboarding-button--outline"
              onClick={() =>
                showIntegrationNotice(
                  'Two-factor authentication',
                )
              }
            >
              Set Up Authentication
            </button>
          </div>
        </section>

        <div className="seller-onboarding-note">
          <LockIcon />

          <div>
            <h3>Account recovery</h3>

            <p>
              Keep your recovery information somewhere
              safe so you can regain access to your account
              if needed.
            </p>
          </div>
        </div>
      </>
    );
  }

  /* =========================================
     STEP 7: SELLER AGREEMENTS
     ========================================= */

  function renderAgreements() {
    return (
      <section className="seller-onboarding-panel">
        <div className="seller-onboarding-section">
          <h2>Seller Policies</h2>

          <p>
            Review the applicable agreements before
            creating your Eclectary shop.
          </p>

          <div className="seller-onboarding-policy-list">
            {POLICIES.map((policy) => (
              <div
                className="seller-onboarding-policy-row"
                key={policy}
              >
                <span>{policy}</span>

                <button
                  type="button"
                  className="seller-onboarding-text-button"
                  onClick={() =>
                    showIntegrationNotice(policy)
                  }
                >
                  View policy
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="seller-onboarding-section">
          <label className="seller-onboarding-agreement">
            <input
              type="checkbox"
              disabled
            />

            <span>
              I have reviewed and agree to the applicable
              Eclectary seller policies.
            </span>
          </label>

          <p>
            Agreement acceptance will be enabled when
            the finalized policies are connected.
          </p>
        </div>
      </section>
    );
  }

  /* =========================================
     STEP 8: CREATE SHOP
     ========================================= */

  function renderCreateShop() {
    const summary = [
      {
        label: 'Shop name',
        value: preferences.shopName,
      },
      {
        label: 'Country',
        value: preferences.country,
      },
      {
        label: 'Language',
        value: preferences.language,
      },
      {
        label: 'Currency',
        value: preferences.currency,
      },
      {
        label: 'Seller type',
        value:
          preferences.sellerType === 'business'
            ? 'Registered business'
            : 'Individual or sole proprietor',
      },
      {
        label: 'Shop visibility',
        value: 'Private (planned)',
      },
    ];

    return (
      <>
        <section className="seller-onboarding-panel">
          <div className="seller-onboarding-section">
            <h2>Shop Overview</h2>

            <p>
              Review your shop information before
              completing your seller setup.
            </p>

            <dl className="seller-onboarding-summary">
              {summary.map((item) => (
                <div
                  className="seller-onboarding-summary-row"
                  key={item.label}
                >
                  <dt>{item.label}</dt>

                  <dd>
                    {item.value || 'Not provided'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="seller-onboarding-section">
            <h2>Remaining Requirements</h2>

            <ul className="seller-onboarding-requirements">
              <li>Payment and payout account setup</li>
              <li>Billing method setup</li>
              <li>Identity verification</li>
              <li>Account security setup</li>
              <li>Seller agreement acceptance</li>
            </ul>

            <p>
              Shop creation will become available once
              these integrations are connected and the
              required steps are completed.
            </p>
          </div>
        </section>

        <div className="seller-onboarding-note">
          <LockIcon />

          <div>
            <h3>Your shop is yours to build</h3>

            <p>
              Your shop will remain private while you
              prepare your storefront and products.
              Once your first listing is approved and
              published, and all mandatory seller
              requirements are satisfied, your shop
              can become publicly visible.
            </p>
          </div>
        </div>
      </>
    );
  }

  /* =========================================
     CURRENT STEP
     ========================================= */

  function renderCurrentStep() {
    switch (currentStep) {
      case 0:
        return renderShopPreferences();

      case 1:
        return renderShopName();

      case 2:
        return renderPayments();

      case 3:
        return renderBilling();

      case 4:
        return renderVerification();

      case 5:
        return renderSecurity();

      case 6:
        return renderAgreements();

      case 7:
        return renderCreateShop();

      default:
        return renderShopPreferences();
    }
  }

  /* =========================================
     PAGE LAYOUT
     ========================================= */

  return (
    <div className="seller-onboarding-page">

      {/* CHECKOUT-STYLE NAVIGATION */}

      <header className="seller-onboarding-header">
        <div className="seller-onboarding-header__inner">
          <button
            type="button"
            className="seller-onboarding-header__back"
            onClick={openExitConfirmation}
          >
            <BackIcon />

            <span>My Account</span>
          </button>

          <div className="seller-onboarding-header__brand">
            <img
              src={logo}
              alt="Eclectary"
            />
          </div>

          <div className="seller-onboarding-header__label">
            Seller Onboarding
          </div>
        </div>
      </header>

      <div className="seller-onboarding-container">

        {/* ONBOARDING PROGRESS */}

        <nav
          className="seller-onboarding-progress"
          aria-label="Seller onboarding progress"
        >
          <ol>
            {STEPS.map((step, index) => {
              const isActive =
                index === currentStep;

              const isVisited =
                index < currentStep;

              return (
                <li
                  key={step.label}
                  className={[
                    'seller-onboarding-progress-step',
                    isActive
                      ? 'seller-onboarding-progress-step--active'
                      : '',
                    isVisited
                      ? 'seller-onboarding-progress-step--visited'
                      : '',
                  ].filter(Boolean).join(' ')}
                >
                  <button
                    type="button"
                    disabled={index > furthestStep}
                    aria-current={
                      isActive
                        ? 'step'
                        : undefined
                    }
                    onClick={() => goToStep(index)}
                  >
                    <span
                      className="seller-onboarding-progress-dot"
                      aria-hidden="true"
                    >
                      {isVisited && <CheckIcon />}
                    </span>

                    <span className="seller-onboarding-progress-label">
                      {step.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* PAGE HEADING */}

        <div className="seller-onboarding-heading">
          <h1>{activeStep.title}</h1>

          <div
            className="seller-onboarding-divider"
            aria-hidden="true"
          >
            <span />
            <i />
            <span />
          </div>

          <p>{activeStep.description}</p>
        </div>

        {/* ONBOARDING CONTENT */}

        <div className="seller-onboarding-content">
          {renderCurrentStep()}

          {notice && (
            <div
              className="seller-onboarding-notice"
              role="status"
            >
              <InformationIcon />

              <p>{notice}</p>
            </div>
          )}

          <div className="seller-onboarding-actions">
            <button
              type="button"
              className="seller-onboarding-text-button"
              onClick={openExitConfirmation}
            >
              Save & Exit
            </button>

            <div className="seller-onboarding-navigation">
              {currentStep > 0 && (
                <button
                  type="button"
                  className="seller-onboarding-button seller-onboarding-button--outline"
                  onClick={handleBack}
                >
                  Back
                </button>
              )}

              <button
                type="button"
                className="seller-onboarding-button"
                onClick={handleContinue}
                disabled={isFinalStep}
              >
                {isFinalStep
                  ? 'Create My Shop'
                  : 'Save and Continue'}
              </button>
            </div>
          </div>

          {showExitConfirmation && (
            <section
              className="seller-onboarding-exit-confirmation"
              aria-labelledby="seller-exit-heading"
            >
              <h2 id="seller-exit-heading">
                Leave shop setup?
              </h2>

              <p>
                Saving your progress is not available
                yet. If you leave now, your current setup
                information will be lost.
              </p>

              <div className="seller-onboarding-exit-actions">
                <button
                  type="button"
                  className="seller-onboarding-button seller-onboarding-button--outline"
                  onClick={() =>
                    setShowExitConfirmation(false)
                  }
                >
                  Continue Setup
                </button>

                <Link
                  to="/account/profile"
                  className="seller-onboarding-button"
                >
                  Leave Setup
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ONBOARDING FOOTER */}

      <footer className="seller-onboarding-footer">
        <nav aria-label="Seller onboarding support">
          {[
            'Help Center',
            'Seller Support',
            'Terms of Use',
            'Privacy Policy',
          ].map((item) => (
            <button
              type="button"
              key={item}
              onClick={() =>
                showIntegrationNotice(item)
              }
            >
              {item}
            </button>
          ))}
        </nav>

        <p>
          © {new Date().getFullYear()} Eclectary.
          All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default BecomeSeller;