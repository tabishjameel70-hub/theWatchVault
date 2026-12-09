import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const Navbar = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [productsList, setProductList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/cart-product`, {
        headers: {
          'session-id': getSessionId()
        }
      });
      setProductList(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    window.addEventListener('cartUpdated', fetchProducts);
    return () => window.removeEventListener('cartUpdated', fetchProducts);
  }, []);

  // Lock background scroll while cart drawer is open
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartOpen]);

const updateQuantity = async (productId, currentQty, delta, stockLimit) => {
  const newQty = currentQty + delta;
  if (newQty < 1) return;

  if (stockLimit && newQty > stockLimit) {
    alert(`Cannot add more. Only ${stockLimit} left in stock.`);
    return;
  }

  try {
    await axios.post(
      `${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`,
      { quantity: delta }, // <-- Send delta (-1 or +1) instead of newQty
      {
        headers: { 'session-id': getSessionId() }
      }
    );
    window.dispatchEvent(new Event('cartUpdated'));
  } catch (err) {
    console.error('Error updating quantity:', err);
    alert(err.response?.data?.message || 'Failed to update quantity.');
  }
};
  const removeItem = async (productId) => {
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`, {
        headers: { 'session-id': getSessionId() }
      });
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      console.error('Error removing item:', err);
      alert('Failed to remove item.');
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

  return (
    <>
      <nav className="fixed top-0 left-0 z-40 w-full flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 bg-[#FCFCF9]/95 backdrop-blur-md border-b border-gray-100">
        <a href="/" className="flex-shrink-0 cursor-pointer">
          <h1 className="text-xl sm:text-2xl tracking-wide font-serif text-gray-800 font-semibold">
            TheAnasWatchCo.
          </h1>
        </a>

        <div className="hidden md:flex space-x-8">
          <a href="/" className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors">
            Home
          </a>
          <a href="/contact" className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors">
            Contact
          </a>
        </div>

        <div className="flex items-center space-x-5 sm:space-x-6">
          <a
            href="/login"
            className="text-gray-600 hover:text-gray-900 transition-colors"
            title="Sign In / Login"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </a>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Open shopping cart"
            className="relative text-gray-600 hover:text-gray-900 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            {cartTotals.itemCount > 0 && (
              <span className="absolute -top-2 -right-2.5 bg-[#c19a6b] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-white">
                {cartTotals.itemCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Spacer so fixed navbar doesn't overlap top of page */}
      <div className="h-[68px] sm:h-[76px]" />

      {/* Portal Cart Drawer directly into document.body so it fits exact mobile viewport height */}
      {createPortal(
        <>
          {isCartOpen && (
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px] z-[998] transition-opacity duration-300"
              onClick={() => setIsCartOpen(false)}
            />
          )}

          <aside
            aria-hidden={!isCartOpen}
            className={`fixed top-0 right-0 h-dvh max-h-dvh w-full max-w-[400px] bg-white z-[999] shadow-2xl overflow-hidden transition-transform duration-300 ease-in-out flex flex-col ${
              isCartOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
            }`}
          >
            {/* Fixed Top Header */}
            <div className="shrink-0 flex items-center justify-between px-5 py-4 sm:p-6 border-b border-stone-100">
              <h2 className="text-lg sm:text-xl font-serif text-[#162032] font-semibold">
                Shopping Cart
              </h2>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping cart"
                className="p-2 text-stone-400 hover:text-stone-800 transition-colors rounded-full hover:bg-stone-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Scrollable Middle Items Area */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center items-center h-full">
                  <div className="w-8 h-8 border-4 border-stone-200 border-t-[#c19a6b] rounded-full animate-spin"></div>
                </div>
              ) : error ? (
                <div className="flex flex-col justify-center items-center h-full p-6 text-center">
                  <p className="text-red-500 text-sm mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={fetchProducts}
                    className="text-sm font-bold uppercase tracking-wider text-[#162032] border border-[#162032] px-4 py-2 rounded hover:bg-[#162032] hover:text-white transition"
                  >
                    Retry
                  </button>
                </div>
              ) : productsList.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-6">
                  <svg className="w-16 h-16 text-stone-200 mb-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-stone-500 font-light text-center mb-2">
                    Your cart is currently empty.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="text-[#c19a6b] font-medium text-sm hover:underline hover:text-[#a88355] transition-colors"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                <div className="p-5 sm:p-6 space-y-5">
                  {productsList.map((item) => {
                    const productDoc = item.productId || {};
                    const name = item.productName || productDoc.productName || 'Unknown Watch';
                    const price = item.price || productDoc.price || 0;
                    const qty = item.quantity || 1;
                    const stockLimit = productDoc.stockQuantity;
                    const imageUrl = getImageUrl(item);
                    const actualProductId = productDoc._id || item._id;

                    return (
                      <div key={item._id} className="flex gap-4 border-b border-stone-100 pb-5 last:border-0 last:pb-0">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#f4f1eb] rounded-lg overflow-hidden flex-shrink-0">
                          {imageUrl ? (
                            <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-300">
                              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col flex-1 justify-between min-w-0">
                          <div>
                            <h3 className="text-[#162032] font-serif text-sm sm:text-base leading-tight mb-1 line-clamp-2">
                              {name}
                            </h3>
                            <p className="text-[#c19a6b] font-medium text-sm mt-1">
                              PKR {Number(price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-stone-200 rounded flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => updateQuantity(actualProductId, qty, -1, stockLimit)}
                                disabled={qty <= 1}
                                className="px-2.5 py-0.5 text-stone-500 hover:bg-stone-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                -
                              </button>
                              <span className="px-3 py-0.5 text-xs font-medium text-stone-700 border-l border-r border-stone-200">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(actualProductId, qty, 1, stockLimit)}
                                className="px-2.5 py-0.5 text-stone-500 hover:bg-stone-100 transition-colors"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(actualProductId)}
                              className="text-xs text-red-400 hover:text-red-600 underline underline-offset-2 transition-colors"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pinned Bottom Checkout Footer */}
            <div className="shrink-0 px-5 py-4 sm:p-6 border-t border-stone-100 bg-stone-50/80">
              <div className="flex justify-between mb-2">
                <span className="text-stone-500 text-sm font-medium">Subtotal</span>
                <span className="text-[#162032] font-serif font-semibold">
                  PKR {cartTotals.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <p className="text-xs text-stone-400 mb-4 text-center">
                Shipping and taxes calculated at checkout.
              </p>

              <a
                href="/checkout"
                className={`block text-center w-full py-3.5 sm:py-4 text-white font-bold uppercase tracking-wider text-sm rounded-lg transition-colors ${
                  productsList.length > 0
                    ? 'bg-[#162032] hover:bg-[#0f172a] active:scale-[0.98]'
                    : 'bg-stone-300 pointer-events-none'
                }`}
              >
                Checkout
              </a>
            </div>
          </aside>
        </>,
        document.body
      )}
    </>
  );
};

export default Navbar;