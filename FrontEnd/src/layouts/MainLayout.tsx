import { Outlet, useLocation } from 'react-router-dom';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function MainLayout() {
  const location = useLocation();

  const isHome =
    location.pathname === '/';

  const isShopPage =
    /^\/shop\/?$/.test(location.pathname);

  const isProductDetailPage =
    /^\/product\/[^/]+\/?$/.test(location.pathname);

  const isSellerDetailPage =
    /^\/(?:seller|shop)\/[^/]+\/?$/.test(location.pathname);

  const isLoginPage =
    /^\/account\/login\/?$/.test(location.pathname);

  const isRegisterPage =
    /^\/account\/register\/?$/.test(location.pathname);

  const isFavoritesPage =
    /^\/(?:favorites|wishlist)\/?$/.test(location.pathname);

  const isCategoriesPage =
    /^\/categories\/?$/.test(location.pathname);

  const isCartPage =
    /^\/cart\/?$/.test(location.pathname);

  const isCheckoutPage =
    /^\/checkout\/?$/.test(location.pathname);

  const isOrderConfirmationPage =
    /^\/order\/?$/.test(location.pathname);

  const isOrdersPage =
    /^\/account\/orders\/?$/.test(location.pathname);

  const isProfilePage =
    /^\/account\/profile\/?$/.test(location.pathname);

  const isBecomeSellerPage =
    /^\/account\/become-seller\/?$/.test(location.pathname);

  const hideOriginalNavbar =
    isHome ||
    isShopPage ||
    isProductDetailPage ||
    isSellerDetailPage ||
    isLoginPage ||
    isRegisterPage ||
    isFavoritesPage ||
    isCategoriesPage ||
    isCartPage ||
    isCheckoutPage ||
    isOrderConfirmationPage ||
    isOrdersPage ||
    isProfilePage ||
    isBecomeSellerPage;

  const pageContentClassName = [
    'page-content',
    isCheckoutPage
      ? 'page-content--checkout'
      : '',
    isOrderConfirmationPage
      ? 'page-content--confirmation'
      : '',
  ].filter(Boolean).join(' ');

  /*
   * Seller onboarding uses its own full-height layout,
   * checkout-style header and simplified footer.
   */

  if (isBecomeSellerPage) {
    return (
      <main
        className="seller-onboarding-layout"
        role="main"
      >
        <Outlet />
      </main>
    );
  }

  return (
    <div className="app-layout">
      {!hideOriginalNavbar && <Navbar />}

      <main
        className={pageContentClassName}
        role="main"
      >
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;