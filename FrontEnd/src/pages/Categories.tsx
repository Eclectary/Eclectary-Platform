import { useEffect, useState } from 'react';
import {
  Link,
  Navigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';

import { getCategory } from '../data/categories';
import { getCategories } from '../services/categoryApi';

import type { Category as CategoryType } from '../types';

import '../styles/category-detail.css';

const DEPARTMENTS = [
  'purely-handmade',
  'digital-creations',
  'custom-printing',
];

function Category() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const localCategory = id
    ? getCategory(id)
    : undefined;

  const [apiCategories, setApiCategories] =
    useState<CategoryType[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const hasLocalDepartment = DEPARTMENTS.includes(
    localCategory?.collection ?? ''
  );

  /* LOAD CATEGORY INFORMATION WHEN NEEDED */

  useEffect(() => {
    if (hasLocalDepartment) {
      return;
    }

    let active = true;

    async function loadCategories() {
      setLoading(true);
      setError(false);

      try {
        const result = await getCategories();

        if (active) {
          setApiCategories(result);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, [id, hasLocalDepartment, retryCount]);

  /* FIND THE SELECTED CATEGORY */

  const apiCategory = apiCategories.find(
    (category) =>
      category.id === id ||
      category.slug === id ||
      (
        category.apiId !== undefined &&
        String(category.apiId) === id
      )
  );

  const category = hasLocalDepartment
    ? localCategory
    : apiCategory ?? localCategory;

  /* REDIRECT TO THE DEPARTMENT STOREFRONT */

  if (
    category?.collection &&
    DEPARTMENTS.includes(category.collection)
  ) {
    const nextParams = new URLSearchParams(searchParams);

    nextParams.set(
      'collection',
      category.collection
    );

    nextParams.set(
      'category',
      category.id
    );

    const subcategory =
      nextParams.get('subcategory');

    if (
      subcategory &&
      !category.childSubcategories?.includes(subcategory)
    ) {
      nextParams.delete('subcategory');
    }

    return (
      <Navigate
        to={{
          pathname: '/shop',
          search: `?${nextParams.toString()}`,
        }}
        replace
      />
    );
  }

  /* LOADING STATE */

  if (loading) {
    return (
      <section
        className="category-detail category-detail--empty"
        role="status"
      >
        <h1>Loading category...</h1>

        <p>
          Finding the right collection for you.
        </p>
      </section>
    );
  }

  /* ERROR STATE */

  if (error) {
    return (
      <section
        className="category-detail category-detail--empty"
        role="alert"
      >
        <h1>
          Unable to load category information.
        </h1>

        <p>Please try again in a moment.</p>

        <button
          type="button"
          className="shop-clear-search"
          onClick={() =>
            setRetryCount((count) => count + 1)
          }
        >
          Try again
        </button>

        <Link
          className="category-detail__back-link"
          to="/categories"
        >
          Back to all categories
        </Link>
      </section>
    );
  }

  /* UNAVAILABLE CATEGORY */

  return (
    <section
      className="category-detail category-detail--empty"
      aria-live="polite"
    >
      <h1>That category is unavailable.</h1>

      <p>
        Explore our other categories to find
        something that calls to you.
      </p>

      <Link
        className="category-detail__back-link"
        to="/categories"
      >
        Browse all categories
      </Link>
    </section>
  );
}

export default Category;