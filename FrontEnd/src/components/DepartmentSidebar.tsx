
import type { Category } from '../types/category';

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
  activeCategory,
  activeSubcategory,
  activeIntention,
  activePrice,
  priceBuckets,
  intentions,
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
    activePrice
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
    </>
  );
}

export default DepartmentSidebar;
