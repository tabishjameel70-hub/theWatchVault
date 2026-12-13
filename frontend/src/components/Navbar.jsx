import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Collection', path: '/shop-collection' },
  { label: 'Contact', path: '/contact' },
];

const Navbar = () => {
  const location = useLocation();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [productsList, setProductList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerNotice, setDrawerNotice] = useState('');
  const [busyItemId, setBusyItemId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [badgePulse, setBadgePulse] = useState(false);
  const noticeTimerRef = useRef(null);

  const showDrawerNotice = (msg) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setDrawerNotice(msg);
    noticeTimerRef.current = setTimeout(() => setDrawerNotice(''), 3200);
  };

  const fetchProducts = useCallback(async () => {
    try {
      setError('');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/cart-product`, {
        headers: {
          'session-id': getSessionId(),
        },
      });
      setProductList(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch cart products:', err);
      setError('Unable to load your bag. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();

    const handleCartUpdated = () => {
      fetchProducts();
      setBadgePulse(true);
      setTimeout(() => setBadgePulse(false), 450);
    };

    window.addEventListener('cartUpdated', handleCartUpdated);
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdated);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [fetchProducts]);

  // Subtle navbar elevation on scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close drawers cleanly on route change
  useEffect(() => {
    setIsCartOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock background scroll & support Escape key
  useEffect(() => {
    const hasOverlay = isCartOpen || isMobileMenuOpen;
    document.body.style.overflow = hasOverlay ? 'hidden' : '';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsCartOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    if (hasOverlay) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCartOpen, isMobileMenuOpen]);

  const updateQuantity = async (productId, currentQty, delta, stockLimit) => {
    if (busyItemId === productId || removingId === productId) return;
    const newQty = currentQty + delta;
    if (newQty < 1) return;

    if (stockLimit && newQty > stockLimit) {
      showDrawerNotice(`Only ${stockLimit} unit${stockLimit === 1 ? '' : 's'} available in stock.`);
      return;
    }

    try {
      setBusyItemId(productId);
      setDrawerNotice('');
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`,
        { quantity: delta },
        {
          headers: { 'session-id': getSessionId() },
        }
      );
      await fetchProducts();
    } catch (err) {
      console.error('Error updating quantity:', err);
      showDrawerNotice(err.response?.data?.message || 'Could not update quantity.');
    } finally {
      setBusyItemId(null);
    }
  };

  const removeItem = async (productId) => {
    if (busyItemId === productId || removingId === productId) return;
    try {
      setRemovingId(productId);
      setDrawerNotice('');
      await Promise.all([
        axios.delete(`${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`, {
          headers: { 'session-id': getSessionId() },
        }),
        new Promise((resolve) => setTimeout(resolve, 280)),
      ]);
      await fetchProducts();
    } catch (err) {
      console.error('Error removing item:', err);
      showDrawerNotice('Failed to remove item from bag.');
    } finally {
      setRemovingId(null);
    }
  };

  const cartTotals = productsList.reduce(
    (totals, item) => {
      const price = item.price || item.productId?.price || 0;
      const qty = item.quantity || 1;
      totals.subtotal += price * qty;
      totals.itemCount += qty;
      return totals;
    },
    { subtotal: 0, itemCount: 0 }
  );

  const getImageUrl = (item) => {
    const images = item.productImages || item.productId?.productImages;
    if (!images || images.length === 0) return null;
    return images[0].startsWith('http')
      ? images[0]
      : `${import.meta.env.VITE_API_URL}${images[0]}`;
  };

  const hasOpenDrawer = isCartOpen || isMobileMenuOpen;

  return (
    <>
      <header
        className={`fixed top-0 left-0 z-40 w-full transition-all duration-300 ${
          isScrolled
            ? 'border-b border-stone-200/80 bg-[#FAF9F6]/95 py-3 shadow-xs backdrop-blur-xl'
            : 'border-b border-stone-200/40 bg-[#FAF9F6]/80 py-4 sm:py-5 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 md:px-10 lg:px-16">
          {/* Left: Mobile Menu Trigger + Brand Wordmark */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-lg p-2 text-stone-700 transition hover:bg-stone-200/60 hover:text-stone-900 md:hidden"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="16" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </svg>
            </button>

            <Link to="/" className="group flex items-center gap-2.5">
              <span className="hidden h-2 w-2 rounded-full bg-[#C49B66] transition-transform duration-300 group-hover:scale-125 sm:inline-block" />
              <span className="font-serif text-lg font-semibold tracking-tight text-stone-900 sm:text-2xl">
                TheAnasWatch<span className="text-[#C49B66]">Co.</span>
              </span>
            </Link>
          </div>

          {/* Center: Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative py-1 text-xs font-semibold uppercase tracking-[0.16em] transition-colors duration-200 after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[#C49B66] after:transition-all after:duration-300 ${
                    isActive
                      ? 'text-stone-900 after:w-full'
                      : 'text-stone-500 hover:text-stone-900 after:w-0 hover:after:w-full'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Account & Bag Trigger */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              title="Admin / Account Login"
              aria-label="Account login"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-200/60 hover:text-stone-900"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping bag"
              className="group relative inline-flex items-center gap-2 rounded-full border border-stone-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-stone-900 shadow-2xs transition-all duration-300 hover:border-stone-900 hover:bg-stone-900 hover:text-white active:scale-95"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform duration-300 group-hover:-rotate-6"
              >
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span className="hidden sm:inline">Bag</span>
              <span
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C49B66] px-1.5 text-[10px] font-bold tabular-nums text-white transition-transform duration-300 ease-out ${
                  badgePulse ? 'scale-125' : 'scale-100'
                }`}
              >
                {cartTotals.itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Dynamic Spacer Matching Fixed Header Height */}
      <div className="h-[68px] sm:h-[78px]" />

      {/* Portals for Mobile Menu & Smooth Slide-Over Bag */}
      {createPortal(
        <>
          {/* Always-Mounted Backdrop for Smooth Fade-In & Fade-Out */}
          <div
            aria-hidden="true"
            onClick={() => {
              setIsCartOpen(false);
              setIsMobileMenuOpen(false);
            }}
            className={`fixed inset-0 z-[998] bg-stone-950/50 backdrop-blur-[3px] transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              hasOpenDrawer
                ? 'pointer-events-auto opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          />

          {/* Mobile Navigation Drawer */}
          <aside
            aria-hidden={!isMobileMenuOpen}
            className={`fixed top-0 left-0 z-[999] flex h-dvh w-full max-w-[300px] flex-col bg-[#FAF9F6] shadow-2xl will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] md:hidden ${
              isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-4">
              <span className="font-serif text-lg font-semibold text-stone-900">
                TheAnasWatch<span className="text-[#C49B66]">Co.</span>
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-full p-2 text-stone-500 transition-all duration-200 hover:rotate-90 hover:bg-stone-200/60 hover:text-stone-900"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1.5 p-4">
              {NAV_LINKS.map((link, idx) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    style={{ transitionDelay: isMobileMenuOpen ? `${idx * 50}ms` : '0ms' }}
                    className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-300 ${
                      isMobileMenuOpen
                        ? 'translate-x-0 opacity-100'
                        : '-translate-x-4 opacity-0'
                    } ${
                      isActive
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-700 hover:bg-stone-200/60 hover:text-stone-900'
                    }`}
                  >
                    <span>{link.label}</span>
                    <span className="text-xs opacity-60">&rarr;</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-stone-200/80 p-5">
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white py-3 text-xs font-semibold uppercase tracking-wider text-stone-900 transition hover:border-stone-900"
              >
                <span>Account / Admin Portal</span>
              </Link>
            </div>
          </aside>

          {/* Smooth Slide-Over Shopping Bag Drawer */}
          <aside
            aria-hidden={!isCartOpen}
            className={`fixed top-0 right-0 z-[999] flex h-dvh max-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-white shadow-[-20px_0_60px_-15px_rgba(0,0,0,0.22)] will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              isCartOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
            }`}
          >
            {/* Drawer Header */}
            <div className="shrink-0 flex items-center justify-between border-b border-stone-200/80 bg-[#FAF9F6] px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <h2 className="font-serif text-lg font-semibold text-stone-900 sm:text-xl">
                  Your Vault Bag
                </h2>
                <p className="text-[11px] tabular-nums text-stone-500">
                  {cartTotals.itemCount}{' '}
                  {cartTotals.itemCount === 1 ? 'timepiece' : 'timepieces'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
                className="rounded-full p-2 text-stone-400 transition-all duration-200 hover:rotate-90 hover:bg-stone-200/60 hover:text-stone-900 active:scale-90"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Smooth Animated Stock / Error Banner */}
            <div
              className={`shrink-0 overflow-hidden transition-all duration-300 ease-out ${
                drawerNotice ? 'max-h-16 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs font-medium text-amber-900">
                {drawerNotice}
              </div>
            </div>

            {/* Scrollable Cart Items (Isolated from Lenis) */}
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth"
            >
              {loading ? (
                <div className="space-y-4 p-5 sm:p-6">
                  {[...Array(3)].map((_, idx) => (
                    <div
                      key={idx}
                      className="flex animate-pulse gap-4 rounded-xl border border-stone-200/60 bg-[#FAF9F6]/60 p-3"
                    >
                      <div className="h-20 w-20 shrink-0 rounded-lg bg-stone-200/80" />
                      <div className="flex-1 space-y-2.5 py-1">
                        <div className="h-4 w-3/4 rounded bg-stone-200/90" />
                        <div className="h-3.5 w-1/3 rounded bg-stone-200/70" />
                        <div className="h-7 w-24 rounded-lg bg-stone-200/70" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <p className="mb-4 text-sm text-red-600">{error}</p>
                  <button
                    type="button"
                    onClick={fetchProducts}
                    className="rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-stone-800"
                  >
                    Retry
                  </button>
                </div>
              ) : productsList.length === 0 ? (
                <div
                  className={`flex h-full flex-col items-center justify-center p-6 text-center transition-all duration-500 delay-150 ${
                    isCartOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                  }`}
                >
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FAF9F6] text-stone-400">
                    <svg
                      className="h-7 w-7"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.3}
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                      />
                    </svg>
                  </div>
                  <p className="font-serif text-base font-semibold text-stone-900">
                    Your bag is empty
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-stone-500">
                    Explore our curated watches and add your next timepiece here.
                  </p>
                  <Link
                    to="/shop-collection"
                    onClick={() => setIsCartOpen(false)}
                    className="mt-5 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#C49B66] active:scale-95"
                  >
                    Browse Collection
                  </Link>
                </div>
              ) : (
                <div className="space-y-3.5 p-5 sm:p-6">
                  {productsList.map((item, idx) => {
                    const productDoc = item.productId || {};
                    const name = item.productName || productDoc.productName || 'Unknown Watch';
                    const price = item.price || productDoc.price || 0;
                    const qty = item.quantity || 1;
                    const stockLimit = productDoc.stockQuantity;
                    const imageUrl = getImageUrl(item);
                    const actualProductId = productDoc._id || item._id;
                    const isBusy = busyItemId === actualProductId;
                    const isRemoving = removingId === actualProductId;
                    const atStockCap = Boolean(stockLimit && qty >= stockLimit);

                    return (
                      <div
                        key={item._id}
                        style={{
                          transitionDelay:
                            isCartOpen && !isRemoving ? `${Math.min(idx * 55, 300)}ms` : '0ms',
                        }}
                        className={`group flex gap-4 rounded-xl border border-stone-200/75 bg-[#FAF9F6]/70 p-3 will-change-transform transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C49B66]/45 hover:bg-white hover:shadow-sm ${
                          isRemoving
                            ? 'translate-x-8 scale-95 opacity-0 pointer-events-none'
                            : isCartOpen
                            ? 'translate-x-0 scale-100 opacity-100'
                            : 'translate-x-6 scale-95 opacity-0'
                        }`}
                      >
                        <Link
                          to={`/product-details/${actualProductId}`}
                          onClick={() => setIsCartOpen(false)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F2EFE9] sm:h-24 sm:w-24"
                        >
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={name}
                              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-300">
                              <svg
                                className="h-6 w-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.2}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                            </div>
                          )}
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <Link
                              to={`/product-details/${actualProductId}`}
                              onClick={() => setIsCartOpen(false)}
                            >
                              <h3 className="line-clamp-1 font-serif text-sm font-semibold text-stone-900 transition-colors hover:text-[#C49B66]">
                                {name}
                              </h3>
                            </Link>
                            <p className="mt-0.5 text-xs font-bold tabular-nums text-[#C49B66]">
                              PKR {Number(price).toLocaleString()}
                            </p>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between">
                            <div
                              className={`inline-flex items-center overflow-hidden rounded-lg border border-stone-200 bg-white transition-opacity duration-200 ${
                                isBusy ? 'opacity-60' : 'opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => updateQuantity(actualProductId, qty, -1, stockLimit)}
                                disabled={qty <= 1 || isBusy}
                                aria-label="Decrease quantity"
                                className="px-2.5 py-1 text-xs font-semibold text-stone-600 transition-all hover:bg-stone-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                &minus;
                              </button>
                              <span className="border-x border-stone-200 px-3 py-1 text-xs font-semibold tabular-nums text-stone-900">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(actualProductId, qty, 1, stockLimit)}
                                disabled={atStockCap || isBusy}
                                aria-label="Increase quantity"
                                className="px-2.5 py-1 text-xs font-semibold text-stone-600 transition-all hover:bg-stone-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(actualProductId)}
                              disabled={isBusy || isRemoving}
                              className="text-[11px] font-medium text-stone-400 underline underline-offset-2 transition-colors hover:text-red-600 disabled:opacity-40"
                            >
                              {isRemoving ? 'Removing...' : 'Remove'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pinned Checkout Footer */}
            <div className="shrink-0 border-t border-stone-200/80 bg-[#FAF9F6] px-5 py-4 sm:p-6">
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Subtotal
                </span>
                <span className="font-serif text-lg font-bold tabular-nums text-stone-900 transition-all duration-300">
                  PKR {cartTotals.subtotal.toLocaleString()}
                </span>
              </div>
              <p className="mb-4 text-[11px] text-stone-500">
                Nationwide Cash on Delivery &bull; Shipping calculated at checkout
              </p>

              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className={`block w-full rounded-xl py-3.5 text-center text-xs font-bold uppercase tracking-[0.16em] text-white shadow-sm transition-all duration-300 ${
                  productsList.length > 0
                    ? 'bg-stone-900 hover:-translate-y-0.5 hover:bg-[#C49B66] hover:shadow-md active:translate-y-0 active:scale-[0.99]'
                    : 'pointer-events-none bg-stone-300'
                }`}
              >
                Proceed to Checkout
              </Link>
            </div>
          </aside>
        </>,
        document.body
      )}
    </>
  );
};

export default Navbar;