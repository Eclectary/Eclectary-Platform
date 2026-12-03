import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import "../styles/navbar.css";
import logo from "../assets/images/eclectary logo nb.png";

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || "http://localhost:3000";

function Navbar() {
    const { totalItems } = useCart();
    const { user, token, loading } = useAuth();
    const isLoggedIn = !loading && Boolean(user && token);

    return (
        <nav className="top-nav" aria-label="Main navigation">
            <Link className="brand" to="/" aria-label="Eclectary home">
                <img src={logo} alt="Eclectary" />
            </Link>

            <div className="primary-nav" aria-label="Eclectary departments">
                <Link className="primary-nav__link" to="/shop?collection=purely-handmade">Handmade</Link>
                <Link className="primary-nav__link" to="/shop?collection=digital-creations">Digital Creations</Link>
                <Link className="primary-nav__link" to="/shop?collection=custom-printing">Custom Printing</Link>
                <a className="primary-nav__link" href={FEEDBACK_URL}>Feedback</a>
            </div>

            <div className="account-actions">
                {isLoggedIn && user?.role === "customer" && (
                    <Link to="/account/become-seller" className="action" title="Become a Seller" aria-label="Become a Seller">
                        <span aria-hidden="true">✦</span>
                        <span>Become a Seller</span>
                    </Link>
                )}

                {isLoggedIn && user?.role === "seller" && (
                    <Link to="/dashboard" className="action" title="Seller Dashboard" aria-label="Seller Dashboard">
                        <span aria-hidden="true">✦</span>
                        <span>Seller Dashboard</span>
                    </Link>
                )}

                <Link
                    to={isLoggedIn ? "/account/profile" : "/account/login"}
                    className="action"
                    title={isLoggedIn ? "Profile" : "Login"}
                    aria-label={isLoggedIn ? "Profile" : "Login"}
                >
                    {isLoggedIn ? "Profile" : "Login"}
                </Link>

                {isLoggedIn && (
                    <Link to="/favorites" className="action" title="Favorites" aria-label="Favorites">
                        <span aria-hidden="true">♡</span>
                        <span>Favorites</span>
                    </Link>
                )}

                <Link
                    to="/cart"
                    className="action"
                    title={totalItems > 0 ? `Cart (${totalItems})` : "Cart"}
                    aria-label={totalItems > 0 ? `Cart (${totalItems})` : "Cart"}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 4h2l2.4 11.5a2 2 0 0 0 2 1.5h7.8a2 2 0 0 0 2-1.6L21 8H6" />
                        <circle cx="10" cy="20" r="1" />
                        <circle cx="18" cy="20" r="1" />
                    </svg>
                </Link>
            </div>
        </nav>
    );
}

export default Navbar;
