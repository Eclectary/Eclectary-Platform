import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

import StorefrontNav from "../components/StorefrontNav";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { getOrders } from "../services/orderApi";
import type { Order } from "../types/order";

import "../styles/profile.css";

type ProfileSection =
  | "overview"
  | "personal"
  | "addresses-payment"
  | "security"
  | "downloads"
  | "messages"
  | "reviews"
  | "preferences"
  | "support";

type IconName =
  | "orders"
  | "heart"
  | "messages"
  | "location"
  | "payment"
  | "security"
  | "preferences"
  | "user"
  | "arrow";

function ProfileIcon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
    orders: (
      <>
        <path d="M4 7h16l1 14H3L4 7Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    messages: (
      <>
        <path d="M3 4h18v13H9l-6 4Z" />
        <path d="M7 9h10M7 13h7" />
      </>
    ),
    location: (
      <>
        <path d="M20 9c0 6-8 12-8 12S4 15 4 9a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="9" r="3" />
      </>
    ),
    payment: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h5" />
      </>
    ),
    security: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    preferences: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
        <circle cx="8" cy="6" r="2" fill="#fff9f1" />
        <circle cx="16" cy="12" r="2" fill="#fff9f1" />
        <circle cx="10" cy="18" r="2" fill="#fff9f1" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
      </>
    ),
    arrow: <path d="m9 18 6-6-6-6" />,
  };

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
      {icons[name]}
    </svg>
  );
}

function DiamondDivider() {
  return (
    <div className="profile-divider" aria-hidden="true">
      <span />
      <i />
      <span />
    </div>
  );
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatStatus(status: string): string {
  if (status.toLowerCase() === "pending") {
    return "Pending payment";
  }

  return status
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function readUserField(
  user: unknown,
  field: string
): string {
  if (!user || typeof user !== "object") {
    return "";
  }

  const value = (user as Record<string, unknown>)[field];

  return typeof value === "string"
    ? value.trim()
    : "";
}

const sectionInformation: Record<
  Exclude<ProfileSection, "overview" | "personal">,
  {
    title: string;
    description: string;
    features: string[];
  }
> = {
  "addresses-payment": {
    title: "Addresses & Payment",
    description:
      "Manage your delivery addresses and preferred payment methods.",
    features: [
      "Saved delivery addresses",
      "Default delivery address",
      "Saved payment methods",
    ],
  },
  security: {
    title: "Login & Security",
    description:
      "Manage your login information and protect your account.",
    features: [
      "Change password",
      "Email verification",
      "Two-factor authentication",
      "Active sessions",
    ],
  },
  downloads: {
    title: "Digital Downloads",
    description:
      "Access and manage your purchased digital creations.",
    features: [
      "Purchased digital files",
      "Download access",
      "Download instructions",
    ],
  },
  messages: {
    title: "Messages",
    description:
      "Communicate with makers about purchases and custom requests.",
    features: [
      "Seller conversations",
      "Order inquiries",
      "Customization requests",
      "Block and report controls",
    ],
  },
  reviews: {
    title: "My Reviews",
    description:
      "Share your experiences and manage your purchase reviews.",
    features: [
      "Purchases awaiting reviews",
      "Submitted reviews",
      "Review editing",
    ],
  },
  preferences: {
    title: "Account Preferences",
    description:
      "Personalize your Eclectary experience.",
    features: [
      "Notification preferences",
      "Marketing communications",
      "Language and currency",
      "Privacy settings",
      "Personal data requests",
      "Account deletion",
    ],
  },
  support: {
    title: "Help & Support",
    description:
      "Find assistance with your purchases and account.",
    features: [
      "Purchase assistance",
      "Returns and refunds",
      "Order disputes",
      "Purchase protection",
      "Customer support",
    ],
  },
};

function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { ids } = useWishlist();

  const [activeSection, setActiveSection] =
    useState<ProfileSection>("overview");

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [ordersRequest, setOrdersRequest] = useState(0);

  const fullName =
    readUserField(user, "full_name") ||
    readUserField(user, "name") ||
    [
      readUserField(user, "first_name"),
      readUserField(user, "last_name"),
    ]
      .filter(Boolean)
      .join(" ");

  const displayName =
    readUserField(user, "display_name") ||
    fullName ||
    "Eclectary Member";

  const memberSince = readUserField(user, "created_at");

  const email = user?.email || "Not provided";

  const initials = useMemo(() => {
    const parts = displayName.split(/\s+/).filter(Boolean);

    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }

    return displayName.slice(0, 2).toUpperCase();
  }, [displayName]);

  useEffect(() => {
    let active = true;

    async function fetchOrders() {
      setOrdersLoading(true);
      setOrdersError("");

      try {
        const data = await getOrders();

        if (!active) return;

        const sorted = [...data].sort((a, b) => {
          const dateA = new Date(a.created_at).getTime();
          const dateB = new Date(b.created_at).getTime();

          return dateB - dateA;
        });

        setOrders(sorted);
      } catch {
        if (!active) return;

        setOrders([]);
        setOrdersError("We could not load your orders.");
      } finally {
        if (active) {
          setOrdersLoading(false);
        }
      }
    }

    if (user?.id) {
      void fetchOrders();
    } else {
      setOrders([]);
      setOrdersLoading(false);
    }

    return () => {
      active = false;
    };
  }, [user?.id, ordersRequest]);

  const recentOrders = useMemo(
    () => orders.slice(0, 3),
    [orders]
  );

  function handleLogout() {
    logout();
    navigate("/");
  }

  function selectSection(section: ProfileSection) {
    setActiveSection(section);
  }

  function renderMenuButton(
    section: ProfileSection,
    label: string
  ) {
    const isActive = activeSection === section;

    return (
      <button
        type="button"
        className={`profile-menu-item ${
          isActive ? "profile-menu-item--active" : ""
        }`}
        aria-current={isActive ? "page" : undefined}
        onClick={() => selectSection(section)}
      >
        {label}
      </button>
    );
  }

  function renderPersonalInformation(
    standalone = false
  ) {
    return (
      <section className="profile-card">
        <div className="profile-card-header">
          <h2>Personal Information</h2>

          {!standalone && (
            <button
              type="button"
              className="profile-text-link"
              onClick={() => selectSection("personal")}
            >
              Edit Profile
            </button>
          )}
        </div>

        <div className="profile-detail-grid">
          <div className="profile-detail-item">
            <span>Full Name</span>
            <strong>
              {fullName || "Not provided"}
            </strong>
          </div>

          <div className="profile-detail-item">
            <span>Email Address</span>
            <strong>{email}</strong>
          </div>

          <div className="profile-detail-item">
            <span>Member Since</span>
            <strong>
              {memberSince
                ? formatDate(memberSince)
                : "Not available"}
            </strong>
          </div>

          <div className="profile-detail-item">
            <span>Default Delivery Address</span>
            <strong className="profile-muted">
              Not available yet
            </strong>
          </div>
        </div>

        {standalone && (
          <div className="profile-development-note">
            <h3>Profile Editing</h3>
            <p>
              Updating your name, email address and profile
              picture is not available yet.
            </p>
          </div>
        )}
      </section>
    );
  }

  function renderRecentOrders() {
    return (
      <section className="profile-card">
        <div className="profile-card-header">
          <h2>Recent Purchases</h2>

          <Link
            className="profile-text-link"
            to="/account/orders"
          >
            View All Orders
          </Link>
        </div>

        <div className="profile-order-list">
          {ordersLoading ? (
            <div className="profile-empty-state" role="status">
              <p>Loading your purchases...</p>
            </div>
          ) : ordersError ? (
            <div className="profile-empty-state" role="alert">
              <p>{ordersError}</p>

              <button
                type="button"
                className="profile-outline-button"
                onClick={() =>
                  setOrdersRequest((current) => current + 1)
                }
              >
                Try Again
              </button>
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="profile-empty-state">
              <div className="profile-empty-icon">
                <ProfileIcon name="orders" />
              </div>

              <h3>No purchases yet</h3>

              <p>
                Your recent purchases will appear here
                once you place an order.
              </p>

              <Link
                className="profile-primary-button"
                to="/shop"
              >
                Explore Eclectary
              </Link>
            </div>
          ) : (
            recentOrders.map((order) => {
              const firstItem = order.items[0];

              const itemSummary = firstItem
                ? `${firstItem.title}${
                    order.items.length > 1
                      ? ` + ${order.items.length - 1} more`
                      : ""
                  }`
                : "Order items";

              const statusClass = order.status
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, "-");

              return (
                <article
                  key={order.id}
                  className="profile-order-item"
                >
                  <div className="profile-order-placeholder">
                    <ProfileIcon name="orders" />
                  </div>

                  <div className="profile-order-information">
                    <p className="profile-order-meta">
                      Order #{order.id}
                      <span aria-hidden="true"> · </span>
                      {formatDate(order.created_at)}
                    </p>

                    <h3>{itemSummary}</h3>

                    <strong className="profile-order-price">
                      {formatMoney(order.final_total)}
                    </strong>
                  </div>

                  <span
                    className={`profile-order-status profile-order-status--${statusClass}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </article>
              );
            })
          )}
        </div>
      </section>
    );
  }

  function renderManageAccount() {
    return (
      <section className="profile-card">
        <div className="profile-card-header">
          <h2>Manage Your Account</h2>
        </div>

        <div className="profile-settings-grid">
          <button
            type="button"
            className="profile-setting"
            onClick={() => selectSection("addresses-payment")}
          >
            <ProfileIcon name="location" />

            <span className="profile-setting-content">
              <strong>Saved Addresses</strong>
              <span>Manage delivery destinations.</span>
            </span>

            <ProfileIcon name="arrow" />
          </button>

          <button
            type="button"
            className="profile-setting"
            onClick={() => selectSection("addresses-payment")}
          >
            <ProfileIcon name="payment" />

            <span className="profile-setting-content">
              <strong>Payment Methods</strong>
              <span>Manage payment options.</span>
            </span>

            <ProfileIcon name="arrow" />
          </button>

          <button
            type="button"
            className="profile-setting"
            onClick={() => selectSection("security")}
          >
            <ProfileIcon name="security" />

            <span className="profile-setting-content">
              <strong>Login &amp; Security</strong>
              <span>Password and account protection.</span>
            </span>

            <ProfileIcon name="arrow" />
          </button>

          <button
            type="button"
            className="profile-setting"
            onClick={() => selectSection("preferences")}
          >
            <ProfileIcon name="preferences" />

            <span className="profile-setting-content">
              <strong>Account Preferences</strong>
              <span>Notifications and privacy.</span>
            </span>

            <ProfileIcon name="arrow" />
          </button>
        </div>
      </section>
    );
  }

  function renderOverview() {
    return (
      <>
        <section
          className="profile-stats-grid"
          aria-label="Account statistics"
        >
          <Link
            className="profile-stat"
            to="/account/orders"
          >
            <span className="profile-stat-icon">
              <ProfileIcon name="orders" />
            </span>

            <span className="profile-stat-content">
              <strong>
                {ordersLoading || ordersError
                  ? "—"
                  : orders.length}
              </strong>

              <span>Your Orders</span>
            </span>
          </Link>

          <Link
            className="profile-stat"
            to="/favorites"
          >
            <span className="profile-stat-icon">
              <ProfileIcon name="heart" />
            </span>

            <span className="profile-stat-content">
              <strong>{ids.length}</strong>
              <span>Saved Favorites</span>
            </span>
          </Link>

          <button
            type="button"
            className="profile-stat"
            onClick={() => selectSection("messages")}
          >
            <span className="profile-stat-icon">
              <ProfileIcon name="messages" />
            </span>

            <span className="profile-stat-content">
              <strong>—</strong>
              <span>Unread Messages</span>
            </span>
          </button>
        </section>

        {renderPersonalInformation()}
        {renderRecentOrders()}
        {renderManageAccount()}
      </>
    );
  }

  function renderSection() {
    if (activeSection === "overview") {
      return renderOverview();
    }

    if (activeSection === "personal") {
      return renderPersonalInformation(true);
    }

    const section = sectionInformation[activeSection];

    return (
      <section className="profile-card profile-section-card">
        <div className="profile-card-header">
          <h2>{section.title}</h2>

          <button
            type="button"
            className="profile-text-link"
            onClick={() => selectSection("overview")}
          >
            Back to Overview
          </button>
        </div>

        <p className="profile-section-description">
          {section.description}
        </p>

        <div className="profile-feature-list">
          {section.features.map((feature) => (
            <div
              className="profile-feature-item"
              key={feature}
            >
              <span>{feature}</span>

              <span className="profile-feature-status">
                Not available yet
              </span>
            </div>
          ))}
        </div>

        <div className="profile-development-note">
          <p>
            This section is not available yet.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="profile-page">
      <StorefrontNav />

      <section className="profile-container">
        <header className="profile-header">
          <h1>My Account</h1>

          <DiamondDivider />

          <p>
            Manage your purchases, personal information
            and shopping preferences.
          </p>
        </header>

        <div className="profile-shell">
          <aside className="profile-sidebar">
            <div className="profile-summary">
              <div
                className="profile-avatar"
                aria-label="User avatar"
              >
                {initials}
              </div>

              <h2>{displayName}</h2>

              <p>{email}</p>
            </div>

            <nav
              className="profile-navigation"
              aria-label="Buyer account navigation"
            >
              <div className="profile-menu-group">
                <h3>My Account</h3>

                {renderMenuButton(
                  "overview",
                  "Account Overview"
                )}

                {renderMenuButton(
                  "personal",
                  "Personal Information"
                )}

                {renderMenuButton(
                  "addresses-payment",
                  "Addresses & Payment"
                )}

                {renderMenuButton(
                  "security",
                  "Login & Security"
                )}
              </div>

              <div className="profile-menu-group">
                <h3>My Shopping</h3>

                <Link
                  className="profile-menu-item"
                  to="/account/orders"
                >
                  Orders &amp; Purchases
                </Link>

                <Link
                  className="profile-menu-item"
                  to="/favorites"
                >
                  Favorites &amp; Saved Shops
                </Link>

                {renderMenuButton(
                  "downloads",
                  "Digital Downloads"
                )}

                {renderMenuButton(
                  "messages",
                  "Messages"
                )}

                {renderMenuButton(
                  "reviews",
                  "My Reviews"
                )}
              </div>

              <div className="profile-menu-group">
                <h3>Preferences &amp; Support</h3>

                {renderMenuButton(
                  "preferences",
                  "Account Preferences"
                )}

                {renderMenuButton(
                  "support",
                  "Help & Support"
                )}
              </div>
            </nav>

            <button
              type="button"
              className="profile-outline-button profile-logout"
              onClick={handleLogout}
            >
              Log Out
            </button>
          </aside>

          <div className="profile-content">
            {renderSection()}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Profile;