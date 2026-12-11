import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import StorefrontNav from '../components/StorefrontNav';
import { getOrders } from '../services/orderApi';
import type { Order } from '../types/order';
import '../styles/orders.css';

const ORDERS_PER_PAGE = 10;
const DEFAULT_TIMEFRAME = '90';

function formatDate(dateString: string): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatStatus(status: string): string {
  if (status.toLowerCase() === 'pending') {
    return 'Pending payment';
  }

  return status
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function matchesTimeframe(
  dateString: string,
  timeframe: string
): boolean {
  if (timeframe === 'all') {
    return true;
  }

  const orderDate = new Date(dateString);

  if (Number.isNaN(orderDate.getTime())) {
    return false;
  }

  const now = new Date();

  if (timeframe.startsWith('year-')) {
    const year = Number(timeframe.slice(5));

    return orderDate.getFullYear() === year;
  }

  const cutoff = new Date(now);

  if (timeframe === '6months') {
    cutoff.setMonth(cutoff.getMonth() - 6);
  } else {
    cutoff.setDate(
      cutoff.getDate() - Number(timeframe)
    );
  }

  return orderDate >= cutoff && orderDate <= now;
}

function DiamondDivider() {
  return (
    <div
      className="orders-divider"
      aria-hidden="true"
    >
      <span />
      <i />
      <span />
    </div>
  );
}

function ProductPlaceholder() {
  return (
    <div
      className="order-card__image-placeholder"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7h16l1 14H3L4 7Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </svg>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const itemCount = order.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const status = order.status.toLowerCase();

  const statusClass = status.replace(
    /[^a-z0-9_-]/g,
    '-'
  );

  return (
    <article className="order-card">
      <header className="order-card__header">
        <div className="order-card__header-field">
          <span className="order-card__label">
            Order Number
          </span>

          <h3 className="order-card__id">
            #{order.id}
          </h3>
        </div>

        <div className="order-card__header-field">
          <span className="order-card__label">
            Order Placed
          </span>

          <span className="order-card__value">
            {formatDate(order.created_at)}
          </span>
        </div>

        <div className="order-card__header-field">
          <span className="order-card__label">
            Order Total
          </span>

          <strong className="order-card__header-price">
            {formatMoney(order.final_total)}
          </strong>
        </div>

        <div className="order-card__header-field">
          <span className="order-card__label">
            Items
          </span>

          <span className="order-card__value">
            {itemCount}{' '}
            {itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        <span
          className={`order-card__status order-card__status--${statusClass}`}
        >
          {formatStatus(order.status)}
        </span>
      </header>

      <div className="order-card__body">
        <section
          className="order-card__items"
          aria-label={`Items in order ${order.id}`}
        >
          {order.items.map((item) => (
            <div
              key={item.id}
              className="order-card__item"
            >
              <ProductPlaceholder />

              <div className="order-card__item-info">
                <h4 className="order-card__item-title">
                  {item.title}
                </h4>

                <p className="order-card__item-meta">
                  Quantity: {item.quantity}
                </p>

                <p className="order-card__item-meta">
                  {formatMoney(item.price)} each
                </p>
              </div>

              <strong className="order-card__item-line">
                {formatMoney(
                  item.price * item.quantity
                )}
              </strong>
            </div>
          ))}
        </section>

        <section
          className="order-card__totals"
          aria-label={`Totals for order ${order.id}`}
        >
          <div className="order-card__total-row">
            <span>Subtotal</span>

            <strong>
              {formatMoney(order.subtotal)}
            </strong>
          </div>

          <div className="order-card__total-row">
            <span>Shipping</span>

            <strong>
              {formatMoney(order.shipping_amount)}
            </strong>
          </div>

          <div className="order-card__total-row order-card__total-row--final">
            <span>Total</span>

            <strong>
              {formatMoney(order.final_total)}
            </strong>
          </div>

          {status === 'pending' && (
            <p className="order-card__payment-note">
              Payment not yet collected.
            </p>
          )}
        </section>
      </div>
    </article>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(
    null
  );

  const [search, setSearch] = useState('');

  const [statusFilter, setStatusFilter] =
    useState('all');

  const [timeframe, setTimeframe] = useState(
    DEFAULT_TIMEFRAME
  );

  const [currentPage, setCurrentPage] = useState(1);

  const fetchOrders = useCallback(() => {
    void getOrders()
      .then((data) => {
        const sorted = [...data].sort((a, b) => {
          const dateA = new Date(
            a.created_at
          ).getTime();

          const dateB = new Date(
            b.created_at
          ).getTime();

          return dateB - dateA;
        });

        setOrders(sorted);
        setError(null);
      })
      .catch(() => {
        setError(
          'We could not load your orders. Please try again.'
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const retryOrders = () => {
    setLoading(true);
    setError(null);
    fetchOrders();
  };

  const availableStatuses = useMemo(() => {
    return Array.from(
      new Set(
        orders.map((order) =>
          order.status.toLowerCase()
        )
      )
    ).sort((a, b) =>
      formatStatus(a).localeCompare(
        formatStatus(b)
      )
    );
  }, [orders]);

  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>();

    orders.forEach((order) => {
      const date = new Date(order.created_at);

      if (!Number.isNaN(date.getTime())) {
        const year = date.getFullYear();

        if (year < currentYear) {
          years.add(year);
        }
      }
    });

    return Array.from(years).sort(
      (a, b) => b - a
    );
  }, [orders, currentYear]);

  const filteredOrders = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase()
      .replace(/^#/, '');

    return orders.filter((order) => {
      const matchesSearch =
        query === '' ||
        String(order.id).includes(query) ||
        order.items.some((item) =>
          item.title.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        order.status.toLowerCase() === statusFilter;

      const matchesDate = matchesTimeframe(
        order.created_at,
        timeframe
      );

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDate
      );
    });
  }, [
    orders,
    search,
    statusFilter,
    timeframe,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredOrders.length / ORDERS_PER_PAGE
    )
  );

  const activePage = Math.min(
    currentPage,
    totalPages
  );

  const firstIndex =
    (activePage - 1) * ORDERS_PER_PAGE;

  const visibleOrders = filteredOrders.slice(
    firstIndex,
    firstIndex + ORDERS_PER_PAGE
  );

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    timeframe !== DEFAULT_TIMEFRAME;

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setTimeframe(DEFAULT_TIMEFRAME);
    setCurrentPage(1);
  };

  const showAllOrders = () => {
    setSearch('');
    setStatusFilter('all');
    setTimeframe('all');
    setCurrentPage(1);
  };

  const changePage = (page: number) => {
    setCurrentPage(
      Math.max(1, Math.min(page, totalPages))
    );

    document
      .getElementById('orders-results')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];

    const start = Math.max(
      1,
      Math.min(activePage - 2, totalPages - 4)
    );

    const end = Math.min(
      totalPages,
      start + 4
    );

    for (let page = start; page <= end; page++) {
      pages.push(page);
    }

    return pages;
  }, [activePage, totalPages]);

  return (
    <div className="orders-page">
      <StorefrontNav />

      <section className="orders-container">
        <header className="orders-header">
          <div className="orders-header__content">
            <h1>Your Orders</h1>

            <DiamondDivider />

            <p>
              Keep track of your purchases and
              revisit your favorite finds.
            </p>
          </div>

          <Link
            className="orders-button orders-button--secondary"
            to="/shop"
          >
            Continue Shopping
          </Link>
        </header>

        {loading ? (
          <div
            className="orders-state"
            role="status"
          >
            <p>Loading your orders...</p>
          </div>
        ) : error ? (
          <div
            className="orders-state orders-state--error"
            role="alert"
          >
            <h2>Unable to load orders</h2>

            <p>{error}</p>

            <button
              type="button"
              className="orders-button"
              onClick={retryOrders}
            >
              Try Again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-state">
            <div className="orders-state__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 7h16l1 14H3L4 7Z" />
                <path d="M8 8V6a4 4 0 0 1 8 0v2" />
              </svg>
            </div>

            <h2>No orders yet</h2>

            <p>
              Your purchases will appear here once
              you place your first order.
            </p>

            <Link
              className="orders-button"
              to="/shop"
            >
              Explore Eclectary
            </Link>
          </div>
        ) : (
          <>
            <section
              className="orders-toolbar"
              aria-label="Filter your orders"
              id="orders-results"
            >
              <div className="orders-toolbar__count">
                <h2 aria-live="polite">
                  {filteredOrders.length}{' '}
                  {filteredOrders.length === 1
                    ? 'Order'
                    : 'Orders'}
                </h2>

                {filteredOrders.length !==
                  orders.length && (
                  <span>
                    of {orders.length} total
                  </span>
                )}
              </div>

              <div className="orders-toolbar__filters">
                <div className="orders-search">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle
                      cx="10.5"
                      cy="10.5"
                      r="6.5"
                    />

                    <path d="m16 16 4.5 4.5" />
                  </svg>

                  <input
                    type="search"
                    aria-label="Search your orders"
                    placeholder="Search your orders"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>

                <div className="orders-select">
                  <select
                    aria-label="Filter by order status"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(
                        event.target.value
                      );

                      setCurrentPage(1);
                    }}
                  >
                    <option value="all">
                      All statuses
                    </option>

                    {availableStatuses.map(
                      (status) => (
                        <option
                          key={status}
                          value={status}
                        >
                          {formatStatus(status)}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="orders-select">
                  <select
                    aria-label="Filter by timeframe"
                    value={timeframe}
                    onChange={(event) => {
                      setTimeframe(
                        event.target.value
                      );

                      setCurrentPage(1);
                    }}
                  >
                    <option value="30">
                      Last 30 days
                    </option>

                    <option value="90">
                      Last 90 days
                    </option>

                    <option value="6months">
                      Last 6 months
                    </option>

                    <option
                      value={`year-${currentYear}`}
                    >
                      This year
                    </option>

                    {availableYears.map((year) => (
                      <option
                        key={year}
                        value={`year-${year}`}
                      >
                        {year}
                      </option>
                    ))}

                    <option value="all">
                      All time
                    </option>
                  </select>
                </div>
              </div>
            </section>

            {hasActiveFilters && (
              <div className="orders-filter-actions">
                <button
                  type="button"
                  className="orders-clear-filters"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            )}

            {filteredOrders.length === 0 ? (
              <div className="orders-state">
                <h2>No matching orders</h2>

                <p>
                  Try a different search, order
                  status or timeframe.
                </p>

                <button
                  type="button"
                  className="orders-button"
                  onClick={showAllOrders}
                >
                  View All Orders
                </button>
              </div>
            ) : (
              <>
                <div className="orders-list">
                  {visibleOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    className="orders-pagination"
                    aria-label="Order history pages"
                  >
                    <p className="orders-pagination__count">
                      Showing {firstIndex + 1}–
                      {Math.min(
                        firstIndex +
                          ORDERS_PER_PAGE,
                        filteredOrders.length
                      )}{' '}
                      of {filteredOrders.length}{' '}
                      orders
                    </p>

                    <div className="orders-pagination__controls">
                      <button
                        type="button"
                        className="orders-pagination__arrow"
                        aria-label="Previous page"
                        disabled={activePage === 1}
                        onClick={() =>
                          changePage(activePage - 1)
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m15 18-6-6 6-6" />
                        </svg>
                      </button>

                      {pageNumbers.map((page) => (
                        <button
                          type="button"
                          key={page}
                          className={`orders-pagination__page ${
                            page === activePage
                              ? 'orders-pagination__page--active'
                              : ''
                          }`}
                          aria-label={`Page ${page}`}
                          aria-current={
                            page === activePage
                              ? 'page'
                              : undefined
                          }
                          onClick={() =>
                            changePage(page)
                          }
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        type="button"
                        className="orders-pagination__arrow"
                        aria-label="Next page"
                        disabled={
                          activePage === totalPages
                        }
                        onClick={() =>
                          changePage(activePage + 1)
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}