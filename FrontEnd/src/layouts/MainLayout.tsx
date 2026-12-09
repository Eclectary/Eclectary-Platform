import { Outlet, useLocation } from 'react-router-dom';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function MainLayout() {
  const location = useLocation();

  const isHome = location.pathname === '/';

  const collection = new URLSearchParams(
    location.search
  ).get('collection');

  const isCollectionPageWithoutNavbar =
    location.pathname === '/shop' &&
    [
      'purely-handmade',
      'custom-printing',
      'digital-creations',
    ].includes(collection ?? '');

  const isProductDetailPage =
    /^\/product\/[^/]+\/?$/.test(location.pathname);

  const isSellerDetailPage =
    /^\/seller\/[^/]+\/?$/.test(location.pathname);

  const isLoginPage =
    /^\/account\/login\/?$/.test(location.pathname);

  const isRegisterPage =
    /^\/account\/register\/?$/.test(location.pathname);

  const isFavoritesPage =
    /^\/(?:favorites|wishlist)\/?$/.test(location.pathname);

  const isCategoriesPage =
    /^\/categories\/?$/.test(location.pathname);

  const hideOriginalNavbar =
    isHome ||
    isCollectionPageWithoutNavbar ||
    isProductDetailPage ||
    isSellerDetailPage ||
    isLoginPage ||
    isRegisterPage ||
    isFavoritesPage ||
    isCategoriesPage;

  return (
    <div className="app-layout">
      {!hideOriginalNavbar && <Navbar />}

      <main className="page-content" role="main">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;