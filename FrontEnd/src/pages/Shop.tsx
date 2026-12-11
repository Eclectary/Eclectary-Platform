import {
  Navigate,
  useLocation,
  useSearchParams,
} from 'react-router-dom';

import DepartmentShop from './DepartmentShop';
import SearchResults from './SearchResults';

const DEPARTMENTS = [
  'purely-handmade',
  'digital-creations',
  'custom-printing',
];

function Shop() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const collection =
    searchParams.get('collection') ?? '';

  const mode =
    searchParams.get('mode') ?? '';

  const hasDepartment =
    DEPARTMENTS.includes(collection);

  const hasSearch =
    searchParams.has('search');

  /* EXISTING DEPARTMENT STOREFRONTS */

  if (
    hasDepartment &&
    mode !== 'search' &&
    !hasSearch
  ) {
    return <DepartmentShop />;
  }

  /* CONVERT EXISTING SEARCH LINKS */

  if (mode !== 'search') {
    const nextParams =
      new URLSearchParams(searchParams);

    nextParams.set('mode', 'search');

    if (!hasDepartment) {
      nextParams.delete('collection');
    }

    if (hasDepartment && hasSearch) {
      nextParams.delete('category');
      nextParams.delete('subcategory');

      const departmentIntention =
        nextParams.get(`intention-${collection}`);

      if (departmentIntention) {
        nextParams.set(
          'intention',
          departmentIntention
        );
      }

      nextParams.delete(`intention-${collection}`);
    }

    if (location.hash === '#makers') {
      nextParams.set('view', 'shops');
    }

    return (
      <Navigate
        to={{
          pathname: '/shop',
          search: `?${nextParams.toString()}`,
          hash: location.hash,
        }}
        replace
      />
    );
  }

  return <SearchResults />;
}

export default Shop;