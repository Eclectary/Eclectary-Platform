
import type { Category } from '../types/category';
import { normalizeAttribute } from '../data/productAttributes';

import '../styles/department-sidebar.css';

export interface DepartmentSidebarProps {
  department: 'purely-handmade' | 'digital-creations' | 'custom-printing';
  categories: Category[];
  activeCategory: string;
  activeSubcategory: string;
  activeIntention: string;
  activePrice: string;
  priceBuckets: Array<{ id: string; label: string }>;
  intentions: readonly string[];
  materials: string[];
  colors: string[];
  countries: string[];
  activeMaterials: string[];
  activeColors: string[];
  activeCountry: string;
  personalizable: boolean;
  madeToOrder: boolean;
  onFilterSelect: (key: string, value: string) => void;
  onMultiFilterToggle: (key: 'material' | 'color', value: string) => void;
  openSections: {
    categories: boolean;
    intentions: boolean;
    price: boolean;
  };
  onSectionToggle: (
    section: 'categories' | 'intentions' | 'price',
    open: boolean
  ) => void;
  onCategorySelect: (
    categoryId: string,
    subcategory?: string
  ) => void;
  onIntentionSelect: (intention: string) => void;
  onPriceSelect: (price: string) => void;
  onClear: () => void;
}

function DepartmentSidebar({
  department,
  activeCategory,
  activeSubcategory,
  activeIntention,
  activePrice,
  priceBuckets,
  intentions,
  materials,
  colors,
  countries,
  activeMaterials,
  activeColors,
  activeCountry,
  personalizable,
  madeToOrder,
  onFilterSelect,
  onMultiFilterToggle,
  openSections,
  onSectionToggle,
  onIntentionSelect,
  onPriceSelect,
  onClear,
}: DepartmentSidebarProps) {
  const hasActiveFilters = Boolean(
    activeCategory ||
    activeSubcategory ||
    activeIntention ||
    activePrice ||
    activeMaterials.length ||
    activeColors.length || activeCountry || personalizable || madeToOrder
  );

  const multiOptionSection = (title: string, key: 'material' | 'color', options: string[], selected: string[]) => (
    <details className="department-sidebar__section">
      <summary className="department-sidebar__heading">{title}</summary>
      <ul className="department-sidebar__list">
        {options.map((option) => (
          <li key={option}>
            <label className="department-sidebar__checkbox">
              <input type="checkbox" checked={selected.some((value) => normalizeAttribute(value) === normalizeAttribute(option))}
                onChange={() => onMultiFilterToggle(key, option)} />
              {option}
            </label>
          </li>
        ))}
      </ul>
    </details>
  );

  const optionSection = (title: string, key: string, options: string[], active: string) => (
    <details className="department-sidebar__section">
      <summary className="department-sidebar__heading">{title}</summary>
      <ul className="department-sidebar__list">
        {options.map((option) => (
          <li key={option}>
            <button type="button" className={`department-sidebar__link${active.toLowerCase() === option.toLowerCase() ? ' department-sidebar__link--active' : ''}`}
              aria-pressed={active.toLowerCase() === option.toLowerCase()}
              onClick={() => onFilterSelect(key, active.toLowerCase() === option.toLowerCase() ? '' : option)}>
              {option}
            </button>
          </li>
        ))}
      </ul>
      {options.length === 0 && <p>No options available yet.</p>}
    </details>
  );

  return (
    <>
      <div className="department-sidebar__header">
        <h2 className="department-sidebar__title">
          Filters
        </h2>

        {hasActiveFilters && (
          <button
            type="button"
            className="department-sidebar__clear"
            onClick={onClear}
          >
            Clear filters
          </button>
        )}
      </div>

      <details
        className="department-sidebar__section department-sidebar__section--intentions"
        open={openSections.intentions}
        onToggle={(event) =>
          onSectionToggle(
            'intentions',
            event.currentTarget.open
          )
        }
      >
        <summary className="department-sidebar__heading">
          Shop by Intention
        </summary>

        <ul className="department-sidebar__list">
          <li>
            <button
              type="button"
              className={`department-sidebar__link${
                !activeIntention
                  ? ' department-sidebar__link--active'
                  : ''
              }`}
              aria-pressed={!activeIntention}
              onClick={() => onIntentionSelect('')}
            >
              All intentions
            </button>
          </li>

          {intentions.map((intention) => (
            <li key={intention}>
              <button
                type="button"
                className={`department-sidebar__link${
                  activeIntention === intention
                    ? ' department-sidebar__link--active'
                    : ''
                }`}
                aria-pressed={
                  activeIntention === intention
                }
                onClick={() =>
                  onIntentionSelect(intention)
                }
              >
                {intention}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details
        className="department-sidebar__section department-sidebar__section--price"
        open={openSections.price}
        onToggle={(event) =>
          onSectionToggle('price', event.currentTarget.open)
        }
      >
        <summary className="department-sidebar__heading">
          Price
        </summary>

        <ul className="department-sidebar__list">
          <li>
            <button
              type="button"
              className={`department-sidebar__link${
                !activePrice
                  ? ' department-sidebar__link--active'
                  : ''
              }`}
              aria-pressed={!activePrice}
              onClick={() => onPriceSelect('')}
            >
              Any price
            </button>
          </li>

          {priceBuckets.map((bucket) => (
            <li key={bucket.id}>
              <button
                type="button"
                className={`department-sidebar__link${
                  activePrice === bucket.id
                    ? ' department-sidebar__link--active'
                    : ''
                }`}
                aria-pressed={activePrice === bucket.id}
                onClick={() => onPriceSelect(bucket.id)}
              >
                {bucket.label}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details className="department-sidebar__section">
        <summary className="department-sidebar__heading">Special Offers</summary>
        <ul className="department-sidebar__list">
          {department !== 'digital-creations' && (
            <li><label className="department-sidebar__checkbox"><input type="checkbox" disabled aria-describedby="shipping-unavailable" /> Free Shipping</label>
              <p id="shipping-unavailable" className="department-sidebar__unavailable">Unavailable until product shipping eligibility is supported.</p></li>
          )}
          <li><label className="department-sidebar__checkbox"><input type="checkbox" disabled aria-describedby="sale-unavailable" /> On Sale</label>
            <p id="sale-unavailable" className="department-sidebar__unavailable">Unavailable until product discounts are supported.</p></li>
        </ul>
      </details>
      <details className="department-sidebar__section">
        <summary className="department-sidebar__heading">Customizable</summary>
        <ul className="department-sidebar__list">
          {([
            ['personalizable', 'Personalizable', personalizable],
            ['made-to-order', 'Made to Order', madeToOrder],
          ] as const).map(([key, label, active]) => (
            <li key={key}>
              <label className="department-sidebar__checkbox">
                <input type="checkbox" checked={active}
                  onChange={(event) => onFilterSelect(key, event.target.checked ? 'true' : '')} />
                {label}
              </label>
            </li>
          ))}
        </ul>
      </details>
      {department !== 'digital-creations' && multiOptionSection('Material', 'material', materials, activeMaterials)}
      {multiOptionSection('Color', 'color', colors, activeColors)}
      {optionSection('Shop Location', 'country', countries, activeCountry)}

    </>
  );
}

export default DepartmentSidebar;
