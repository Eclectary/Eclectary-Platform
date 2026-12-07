
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function MainLayout() {
  const location = useLocation();

  const isHome = location.pathname === "/";

  const collection = new URLSearchParams(location.search).get("collection");

  const isCollectionPageWithoutNavbar = (
    location.pathname === "/shop"
    && ["purely-handmade", "custom-printing", "digital-creations"].includes(collection ?? "")
  );

  // Product detail pages use the shared StorefrontNav instead.
  const isProductDetailPage = /^\/product\/[^/]+\/?$/.test(location.pathname);

  const hideOriginalNavbar = (
    isHome
    || isCollectionPageWithoutNavbar
    || isProductDetailPage
  );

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
