import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const FeaturedCollection = () => {
  const [productsList, setProductList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isInView, setIsInView] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [toast, setToast] = useState(null);
  const sectionRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`);
      setProductList(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setError('Unable to load the collection right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const resolveImageUrl = (path) => {
    if (!path) return '';
    return path.startsWith('http') ? path : `${import.meta.env.VITE_API_URL}${path}`;
  };

  const handleAddToCart = async (e, product) => {
    e.preventDefault();
    e.stopPropagation();

    if (!product || product.stockQuantity <= 0 || addingId === product._id) return;

    try {
      setAddingId(product._id);
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/cart-product/${product._id}`,
        {},
        {
          headers: {
            'session-id': getSessionId(),
          },
        }
      );
      window.dispatchEvent(new Event('cartUpdated'));
      showToast(`${product.productName} added to your bag`, 'success');
    } catch (err) {
      console.error('Failed to add to cart:', err);
      showToast(err.response?.data?.message || 'Could not add watch to bag.', 'error');
    } finally {
      setAddingId(null);
    }
  };

  const useSpotlightLayout = productsList.length >= 3;

  return (
    <section
      ref={sectionRef}
      id="featured-collection"
      className="relative w-full overflow-hidden bg-[#FAF9F6] py-14 px-4 sm:py-20 sm:px-6 md:px-10 lg:px-16"
    >
      {/* Subtle Ambient Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-[#C49B66]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl">
        {/* Editorial Section Header */}
        <div
          className={`mb-10 flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-6 transition-all duration-700 ease-out sm:mb-12 sm:flex-row sm:items-end ${
            isInView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C49B66]">
              Curated Horology
            </span>
            <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl md:text-4xl">
              Featured Timepieces
            </h2>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-stone-500 sm:text-sm">
              Precision craftsmanship and distinctive silhouettes handpicked for collectors and everyday wear.
            </p>
          </div>

          {productsList?.length > 0 && (
            <Link
              to="/shop-collection"
              className="group inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-900 shadow-xs transition-all duration-300 hover:border-stone-900 hover:bg-stone-900 hover:text-white sm:self-auto"
            >
              <span>Explore Full Catalog</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </Link>
          )}
        </div>

        {/* Shimmer Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {[...Array(5)].map((_, idx) => (
              <div
                key={idx}
                className={`animate-pulse rounded-2xl border border-stone-200/60 bg-white p-3 ${
                  idx === 0 ? 'col-span-2 lg:row-span-2' : ''
                }`}
              >
                <div
                  className={`w-full rounded-xl bg-stone-200/70 ${
                    idx === 0 ? 'aspect-[4/3] lg:aspect-square' : 'aspect-[4/5]'
                  }`}
                />
                <div className="mt-4 space-y-2.5 px-1">
                  <div className="h-3 w-20 rounded bg-stone-200/70" />
                  <div className="h-4 w-3/4 rounded bg-stone-200/90" />
                  <div className="h-4 w-1/3 rounded bg-stone-200/70" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-white px-6 py-14 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchProducts}
              className="mt-4 rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
            >
              Retry Loading
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && (!productsList || productsList.length === 0) && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 px-4 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-700">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="6" />
                <polyline points="12 10 12 12 13 13" />
                <path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05" />
                <path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05" />
              </svg>
            </div>
            <h3 className="mt-4 font-serif text-lg font-semibold text-stone-900">
              No Timepieces Listed Yet
            </h3>
            <p className="mt-1 max-w-sm text-xs text-stone-500 sm:text-sm">
              New arrivals are being prepared for the vault. Check back shortly.
            </p>
          </div>
        )}

        {/* Bento / Spotlight Product Showcase */}
        {!loading && !error && productsList?.length > 0 && (
          <div
            className={`grid gap-4 sm:gap-6 ${
              useSpotlightLayout
                ? 'grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 max-w-4xl mx-auto'
            }`}
          >
            {productsList.map((product, index) => {
              const isHeroCard = useSpotlightLayout && index === 0;
              const isOutOfStock = product.stockQuantity <= 0;
              const isAdding = addingId === product._id;
              const productUrl = `/product-details/${product._id}`;
              const primaryImg = resolveImageUrl(product.productImages?.[0]);
              const secondaryImg = resolveImageUrl(product.productImages?.[1]);

              return (
                <article
                  key={product._id}
                  style={{ transitionDelay: `${Math.min(index * 90, 540)}ms` }}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-xs transition-all duration-700 ease-out hover:-translate-y-1 hover:border-[#C49B66]/50 hover:shadow-xl ${
                    isHeroCard ? 'col-span-2 lg:col-span-2 lg:row-span-2' : ''
                  } ${
                    isInView
                      ? 'translate-y-0 scale-100 opacity-100'
                      : 'translate-y-8 scale-[0.98] opacity-0'
                  }`}
                >
                  {/* Image Stage */}
                  <div
                    className={`relative w-full overflow-hidden bg-[#F2EFE9] ${
                      isHeroCard
                        ? 'aspect-[4/3] sm:aspect-[16/11] lg:aspect-auto lg:flex-1 lg:min-h-[380px]'
                        : 'aspect-[4/5]'
                    }`}
                  >
                    {/* Top Status Badges */}
                    <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
                      {isOutOfStock ? (
                        <span className="rounded-full bg-stone-900/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                          Sold Out
                        </span>
                      ) : isHeroCard ? (
                        <span className="rounded-full bg-[#C49B66] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow-sm">
                          Featured Spotlight
                        </span>
                      ) : product.stockQuantity <= 3 ? (
                        <span className="rounded-full bg-amber-950/80 px-2.5 py-1 text-[10px] font-medium text-amber-200 backdrop-blur-md">
                          Only {product.stockQuantity} left
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>

                    <Link to={productUrl} className="block h-full w-full">
                      {primaryImg ? (
                        <>
                          <img
                            src={primaryImg}
                            alt={product.productName || 'Watch'}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-all duration-700 ease-out ${
                              isOutOfStock
                                ? 'opacity-65 grayscale-[30%]'
                                : secondaryImg
                                ? 'group-hover:scale-105 group-hover:opacity-0'
                                : 'group-hover:scale-105'
                            }`}
                          />
                          {secondaryImg && !isOutOfStock && (
                            <img
                              src={secondaryImg}
                              alt={`${product.productName} alternate angle`}
                              loading="lazy"
                              className="absolute inset-0 h-full w-full object-cover opacity-0 scale-105 transition-all duration-700 ease-out group-hover:scale-100 group-hover:opacity-100"
                            />
                          )}
                        </>
                      ) : (
                        <div className="flex h-full items-center justify-center px-4 text-center text-xs text-stone-400">
                          No image available
                        </div>
                      )}
                    </Link>

                    {/* Floating Glassmorphic Quick Actions (Desktop Hover) */}
                    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 hidden translate-y-3 items-center gap-2 opacity-0 transition-all duration-300 ease-out lg:flex lg:group-hover:pointer-events-auto lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                      <Link
                        to={productUrl}
                        className="flex-1 rounded-xl bg-white/90 py-2.5 text-center text-xs font-semibold text-stone-900 shadow-lg backdrop-blur-md transition hover:bg-white"
                      >
                        View Details
                      </Link>
                      {!isOutOfStock && (
                        <button
                          type="button"
                          onClick={(e) => handleAddToCart(e, product)}
                          disabled={isAdding}
                          className="rounded-xl bg-stone-900/95 px-4 py-2.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-[#C49B66] disabled:opacity-60"
                        >
                          {isAdding ? 'Adding...' : '+ Bag'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Metadata */}
                  <div
                    className={`flex flex-col justify-between bg-white ${
                      isHeroCard ? 'p-5 sm:p-6' : 'p-3.5 sm:p-4'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C49B66] sm:text-[11px]">
                          {product.category || 'Timepiece'}
                        </span>
                        {product.rating && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="11"
                              height="11"
                              viewBox="0 0 24 24"
                              fill="#C49B66"
                              stroke="#C49B66"
                              strokeWidth="1"
                              aria-hidden="true"
                            >
                              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                            {product.rating}
                          </span>
                        )}
                      </div>

                      <Link to={productUrl}>
                        <h3
                          className={`mt-1 font-serif font-semibold text-stone-900 transition-colors group-hover:text-[#C49B66] ${
                            isHeroCard
                              ? 'text-lg sm:text-xl lg:text-2xl'
                              : 'line-clamp-1 text-sm sm:text-base'
                          }`}
                        >
                          {product.productName}
                        </h3>
                      </Link>

                      {isHeroCard && product.description && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-500 sm:text-sm">
                          {product.description}
                        </p>
                      )}
                    </div>

                    <div
                      className={`flex items-center justify-between gap-2 border-t border-stone-100 ${
                        isHeroCard ? 'mt-4 pt-4' : 'mt-3 pt-3'
                      }`}
                    >
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-stone-400">
                          Price
                        </span>
                        <span
                          className={`font-bold tracking-tight ${
                            isOutOfStock ? 'text-stone-400 line-through' : 'text-stone-900'
                          } ${isHeroCard ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'}`}
                        >
                          PKR {product.price ? product.price.toLocaleString() : '0'}
                        </span>
                      </div>

                      {/* Mobile / Always-Accessible Add to Bag Button */}
                      <button
                        type="button"
                        onClick={(e) => handleAddToCart(e, product)}
                        disabled={isOutOfStock || isAdding}
                        aria-label={
                          isOutOfStock
                            ? `${product.productName} is sold out`
                            : `Add ${product.productName} to bag`
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          isOutOfStock
                            ? 'cursor-not-allowed bg-stone-100 text-stone-400'
                            : 'bg-stone-900 text-white hover:bg-[#C49B66] lg:bg-stone-100 lg:text-stone-900 lg:hover:bg-stone-900 lg:hover:text-white'
                        }`}
                      >
                        {isAdding ? (
                          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                            <path d="M3 6h18" />
                            <path d="M16 10a4 4 0 0 1-8 0" />
                          </svg>
                        )}
                        <span className={isHeroCard ? 'inline' : 'hidden sm:inline'}>
                          {isOutOfStock ? 'Sold Out' : isAdding ? 'Adding' : 'Add'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Non-Blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-5 z-50 flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-950/95 px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md transition-all duration-300"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              toast.type === 'error' ? 'bg-red-400' : 'bg-[#C49B66]'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </section>
  );
};

export default FeaturedCollection;