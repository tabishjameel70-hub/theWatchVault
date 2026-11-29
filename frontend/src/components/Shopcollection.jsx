import React, { useState, useEffect } from 'react';
import axios from 'axios';
// Helper to manage guest sessions for the cart
const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const Shop = () => {
  const [productsList, setProductList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch all products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      setProductList(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      setError('Failed to load the collection. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Handle Cart Additions
  const handleAddToCart = async (e, productId) => {
    e.preventDefault();
    
    const product = productsList.find((p) => p._id === productId || p.id === productId);
    
    if (product && product.stockQuantity <= 0) {
      alert("Sorry, this product is currently out of stock.");
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`, {}, {
        headers: {
          'session-id': getSessionId()
        }
      });

      // Dispatch event to update navbar cart count instantly
      window.dispatchEvent(new Event('cartUpdated'));

    } catch (error) {
      console.error("Failed to add to cart", error);
      alert(error.response?.data?.message || "Could not add product to cart. Please try again.");
    }
  };

  return (
<div className="min-h-screen bg-[#FCFCF9] font-sans selection:bg-[#c19a6b] selection:text-white">
  {/* --- HERO BANNER --- */}
  <section className="w-full bg-[#162032] px-4 pt-6 pb-14 sm:px-6 sm:pt-8 sm:pb-16 md:px-12 lg:px-16 lg:pb-20">
    <div className="mx-auto max-w-[1400px]">
      {/* Back Button */}
      <div className="mb-6 sm:mb-8">
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = '/';
            }
          }}
          className="group inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-gray-200 backdrop-blur-xs transition-colors hover:border-[#c19a6b] hover:text-[#c19a6b] sm:text-sm"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>Back</span>
        </button>
      </div>

      {/* Hero Text */}
      <div className="mx-auto max-w-3xl text-center">
        <span className="mb-3 block text-[11px] font-bold uppercase tracking-[0.25em] text-[#c19a6b] sm:mb-4 sm:text-xs">
          The Watch Vault
        </span>
        <h1 className="mb-4 font-serif text-3xl text-white sm:mb-6 sm:text-4xl md:text-5xl">
          The Complete Collection
        </h1>
        <p className="mx-auto max-w-xl text-xs font-light leading-relaxed text-gray-400 sm:text-sm md:text-base">
          Explore our curated selection of authentic, premium timepieces. From daily sophistication to rare collector editions, find the perfect watch to elevate your wrist.
        </p>
      </div>
    </div>
  </section>

  {/* --- SHOP GRID SECTION --- */}
  <section className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14 md:px-12 lg:px-16 lg:py-16">
    {/* Toolbar (Filters / Count) */}
    <div className="mb-8 flex flex-col items-stretch justify-between gap-3 border-b border-gray-200 pb-4 sm:mb-10 sm:flex-row sm:items-center sm:gap-4">
      <p className="text-xs font-medium text-gray-500 sm:text-sm">
        Showing <span className="text-gray-900">{productsList.length}</span> timepieces
      </p>
      <div className="flex items-center gap-4">
        <select className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 outline-none focus:border-[#c19a6b] sm:w-auto sm:text-sm">
          <option>Sort by: Featured</option>
          <option>Price: Low to High</option>
          <option>Price: High to Low</option>
          <option>Newest Arrivals</option>
        </select>
      </div>
    </div>

    {/* Loading and Error States */}
    {loading && (
      <div className="flex items-center justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#c19a6b]"></div>
      </div>
    )}

    {error && (
      <div className="mx-auto max-w-2xl rounded-xl bg-red-50 py-16 text-center text-sm text-red-500">
        {error}
      </div>
    )}

    {/* Empty State vs. Product Grid */}
    {!loading && !error && (
      !productsList || productsList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-[#F7F5F0]/60 px-4 py-14 text-center sm:py-16">
          <span className="text-3xl sm:text-4xl" aria-hidden="true">
            ⌚
          </span>
          <h3 className="mt-3 font-serif text-base font-semibold text-gray-800 sm:text-lg">
            No Products Available
          </h3>
          <p className="mt-1 max-w-sm text-xs text-gray-500 sm:text-sm">
            There are currently no watches available in this collection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {productsList.map((product) => {
            const isOutOfStock = product.stockQuantity <= 0;
            const productUrl = `/product-details/${product._id}`;

            return (
              <article
                key={product._id}
                className="group flex h-full flex-col"
              >
                {/* Image Container */}
                <div className="relative mb-3 aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#F7F5F0] sm:mb-4 sm:aspect-square">
                  {/* Out of Stock Badge */}
                  {isOutOfStock && (
                    <div className="absolute top-2 left-2 z-10 rounded bg-red-600/90 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm sm:top-3 sm:left-3 sm:px-3 sm:py-1.5 sm:text-[10px]">
                      Out of Stock
                    </div>
                  )}

                  {/* Clickable Image for Mobile/Tablet & Desktop */}
                  <a href={productUrl} className="block h-full w-full">
                    {product.productImages?.length > 0 ? (
                      <img
                        src={
                          product.productImages[0].startsWith('http')
                            ? product.productImages[0]
                            : `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${product.productImages[0]}`
                        }
                        alt={product.productName || 'Watch'}
                        className={`h-full w-full object-cover transition-transform duration-700 ${
                          isOutOfStock ? 'opacity-70' : 'group-hover:scale-105'
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center px-2 text-center text-xs text-gray-400 sm:text-sm">
                        No image
                      </div>
                    )}
                  </a>

                  {/* Desktop Hover Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden justify-center p-4 opacity-0 translate-y-4 transition-all duration-300 ease-out lg:flex lg:group-hover:pointer-events-auto lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                    <a
                      href={productUrl}
                      className="block w-full rounded-full bg-gray-900/95 px-6 py-3 text-center text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black"
                    >
                      View Details
                    </a>
                  </div>
                </div>

                {/* Product Details Container */}
                <div className="flex flex-grow flex-col">
                  <a href={productUrl} className="block">
                    <h3 className="line-clamp-1 font-serif text-sm font-semibold leading-tight text-gray-900 transition-colors hover:text-[#c19a6b] sm:text-base">
                      {product.productName}
                    </h3>
                  </a>

                  <p className="mt-1 mb-3 truncate text-[11px] capitalize text-gray-400 sm:mb-4 sm:text-xs">
                    {product.category || 'Luxury Watch'}
                  </p>

                  {/* Price and Cart Button Pushed to Bottom */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-3 sm:pt-4">
                    <div className="min-w-0">
                      <span
                        className={`block truncate text-xs font-bold sm:text-base ${
                          isOutOfStock ? 'text-gray-400' : 'text-[#162032]'
                        }`}
                      >
                        PKR {product.price ? product.price.toLocaleString() : '0'}
                      </span>
                    </div>

                    {/* Quick Add Button */}
                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(e, product._id)}
                      disabled={isOutOfStock}
                      title={isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                      aria-label={
                        isOutOfStock
                          ? `${product.productName} is out of stock`
                          : `Add ${product.productName} to cart`
                      }
                      className={`shrink-0 rounded-full p-2.5 transition-all duration-300 sm:p-3 ${
                        isOutOfStock
                          ? 'cursor-not-allowed bg-gray-100 text-gray-300'
                          : 'bg-stone-100 text-gray-600 shadow-sm hover:bg-[#162032] hover:text-white'
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        className="sm:h-[18px] sm:w-[18px]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="8" cy="21" r="1" />
                        <circle cx="19" cy="21" r="1" />
                        <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )
    )}
  </section>
</div>
  );
};

export default Shop;