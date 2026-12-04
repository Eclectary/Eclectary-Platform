import { Link } from "react-router-dom";
import { siFacebook, siInstagram, siPinterest, siTiktok } from "simple-icons";
import logo from "../assets/images/eclectary logo nb.png";
import "../styles/footer.css";

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || "http://localhost:3000";

function Footer() {
  return (
    <footer className="site-footer" role="contentinfo" aria-label="Site footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-top">
            <Link to="/" className="footer-brand" aria-label="Eclectary home">
              <img src={logo} alt="" />
            </Link>
            <p className="footer-tagline">Find What Calls to You!</p>
            <div className="social-links" aria-label="Follow Eclectary">
              {[
                { name: "Instagram", icon: siInstagram },
                { name: "Facebook", icon: siFacebook },
                { name: "Pinterest", icon: siPinterest },
                { name: "TikTok", icon: siTiktok },
              ].map(({ name, icon }) => (
                <a key={name} href="#" aria-label={name} className="social-link">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                    <path d={icon.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <nav className="footer-columns" aria-label="Footer navigation">
            <div className="footer-col">
              <h3>SHOP</h3>
              <ul>
                <li><Link to="/shop">All Products</Link></li>
                <li><Link to="/shop?collection=purely-handmade">Purely Handmade</Link></li>
                <li><Link to="/shop?collection=digital-creations">Digital Creations</Link></li>
                <li><Link to="/shop?collection=custom-printing">Custom Printing</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>CREATE</h3>
              <ul>
                <li><a href="#">Become a Creator</a></li>
                <li><a href="#">Seller Dashboard</a></li>
                <li><a href="#">Seller Resources</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>ABOUT</h3>
              <ul>
                <li><a href="#">About Eclectary</a></li>
                <li><a href="#">Our Mission</a></li>
                <li><Link to="/shop#makers">Meet the Creators</Link></li>
                <li><a href="#">Blog</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>HELP</h3>
              <ul>
                <li><a href="#">FAQ</a></li>
                <li><a href="#">Contact</a></li>
                <li><a href={FEEDBACK_URL}>Feedback</a></li>
                <li><a href="#">Shipping</a></li>
                <li><a href="#">Returns</a></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="footer-bottom">
          <div className="copyright">© {new Date().getFullYear()} Eclectary</div>
          <div className="legal-links">
            <a href="#">Privacy Policy</a>
            <span className="sep">|</span>
            <a href="#">Terms</a>
            <span className="sep">|</span>
            <a href="#">Seller Agreement</a>
            <span className="sep">|</span>
            <a href="#">Accessibility</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
