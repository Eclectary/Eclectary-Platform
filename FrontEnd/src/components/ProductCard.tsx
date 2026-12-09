import { Link, useLocation } from 'react-router-dom';

import { useWishlist } from '../context/WishlistContext';
import StarRating from './StarRating';
import ProductImage from './ProductImage';
import type { Product } from '../types/product';

import '../styles/product-card.css';

interface ProductCardProps {
  product: Product;
}

function SellerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2H4Z" />
    </svg>
  );
}

function ProductCard({ product }: ProductCardProps) {
  const { pathname, search, hash } = useLocation();

  const returnState = {
    from: {
      pathname,
      search,
      hash,
    },
  };

  const {
    toggleWishlist,
    isWishlisted,
  } = useWishlist();

  const isSaved = isWishlisted(product.id);

  return (
    <article className="product-card">
      <div className="product-card__image-shell">
        <Link
          className="product-card__image-wrap"
          to={`/product/${product.id}`}
          state={returnState}
          aria-label={`View ${product.title}`}
        >
          <ProductImage
            image={product.image}
            alt={product.title}
            className="product-card__image"
            fallbackClassName="product-card__image-placeholder"
            loading="lazy"
          />
        </Link>

        <button
          type="button"
          className={`product-card__wishlist ${
            isSaved ? 'is-active' : ''
          }`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            isSaved
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
          aria-pressed={isSaved}
          title={
            isSaved
              ? 'Remove from wishlist'
              : 'Add to wishlist'
          }
        >
          {isSaved ? '♥' : '♡'}
        </button>
      </div>

      <div className="product-card__content">
        {product.tag && (
          <span className="product-card__tag">
            {product.tag}
          </span>
        )}

        <Link
          to={`/product/${product.id}`}
          state={returnState}
          className="product-card__title-link"
          title={product.title}
        >
          <h3>{product.title}</h3>
        </Link>

        <p className="product-card__creator">
          <SellerIcon />
          <span>{product.creator}</span>
        </p>

        <StarRating
          className="product-card__rating"
          rating={product.rating}
          reviewCount={product.reviewCount}
        />

        <div className="product-card__footer">
          <span className="product-card__price">
            ${product.price.toFixed(2)}
          </span>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;