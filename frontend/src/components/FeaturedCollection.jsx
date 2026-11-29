import React, { useState, useEffect } from 'react';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const FeaturedCollection = () => {
  const [productsList, setProductList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch all products for the grid
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`);
      setProductList(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleAddToCart = async (e, productId) => {
    e.preventDefault();
    const product = productsList.find((p) => p._id === productId || p.id === productId);
    // Safety check just in case a user bypasses the disabled UI button
    if (product && product.stockQuantity <= 0) {
      alert("Sorry, this product is currently out of stock.");
      return;
    }
    try {
      // Send request to add to cart
      await axios.post(`${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`, {}, {
        headers: {
          'session-id': getSessionId()
        }
      });
      // Dispatch custom event so other components update dynamically
      window.dispatchEvent(new Event('cartUpdated'));
      // Optional: Replace with a toast notification in the future
      alert("Product added to cart successfully!");
    } catch (error) {
      console.error("Failed to add to cart", error);
      alert(error.response?.data?.message || "Could not add product to cart. Please try again.");
    }
  };

  return (
<section className="w-full bg-white py-10 px-4 sm:py-14 sm:px-6 md:px-10 lg:py-16 lg:px-16">
  <div className="mx-auto max-w-7xl">
    {/* Header Section */}
    <div className="mb-7 flex flex-col justify-between gap-3 sm:mb-10 sm:flex-row sm:items-end">
      <div>
        <h2 className="font-serif text-xl font-semibold text-gray-800 sm:text-2xl md:text-3xl">
          Our Featured Collection
        </h2>
        <p className="mt-1.5 text-xs text-gray-500 sm:mt-2 sm:text-sm">
          Discover the finest selection of premium watches.
        </p>
      </div>

      {productsList?.length > 0 && (
        <a
          href="/shop-collection"
          className="inline-flex shrink-0 items-center gap-1 self-start text-xs font-medium text-[#C49B66] transition-colors hover:text-[#B08A58] sm:self-auto sm:text-sm"
        >
          View All <span aria-hidden="true">&rarr;</span>
        </a>
      )}
    </div>

    {/* Loading and Error States */}
    {loading && (
      <div className="py-12 text-center text-sm text-gray-500">
        Loading collection...
      </div>
    )}
    {error && (
      <div className="py-12 text-center text-sm text-red-500">{error}</div>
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
            There are currently no watches in the featured collection. Check back soon.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {productsList.map((product) => {
            const isOutOfStock = product.stockQuantity <= 0;
            const productUrl = `/product-details/${product._id}`;

            return (
              <article key={product._id} className="group flex flex-col">
                {/* Product Image Container */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#F7F5F0] sm:aspect-square">
                  {isOutOfStock && (
                    <div className="absolute top-2 left-2 z-10 rounded bg-red-600/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[10px]">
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
                            : `${import.meta.env.VITE_API_URL}${product.productImages[0]}`
                        }
                        alt={product.productName || 'Watch'}
                        className={`h-full w-full object-cover transition-transform duration-700 ${
                          isOutOfStock ? 'opacity-70' : 'group-hover:scale-105'
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center px-2 text-center text-xs text-gray-400 sm:text-sm">
                        No image available
                      </div>
                    )}
                  </a>

                  {/* Desktop Hover Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden justify-center p-3 opacity-0 translate-y-4 transition-all duration-300 ease-out lg:flex lg:group-hover:pointer-events-auto lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                    <a
                      href={productUrl}
                      className="block w-full rounded-full bg-gray-900/95 px-6 py-2.5 text-center text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black"
                    >
                      Product Details
                    </a>
                  </div>
                </div>

                {/* Product Details */}
                <div className="flex flex-1 flex-col pt-2.5 sm:pt-3">
                  <a href={productUrl}>
                    <h3 className="line-clamp-1 text-xs font-semibold text-gray-900 hover:underline sm:text-sm">
                      {product.productName}
                    </h3>
                  </a>
                  <p className="mt-0.5 truncate text-[11px] capitalize text-gray-400 sm:text-xs">
                    {product.category}
                  </p>

                  <div className="mt-auto flex items-end justify-between gap-2 pt-2.5 sm:pt-3">
                    <div className="min-w-0">
                      <span
                        className={`block truncate text-xs font-bold sm:text-sm ${
                          isOutOfStock ? 'text-gray-400' : 'text-gray-900'
                        }`}
                      >
                        PKR {product.price ? product.price.toLocaleString() : '0'}
                      </span>
                      <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#D4AF37] sm:text-xs">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                        <span>{product.rating || '4.5'}</span>
                      </div>
                    </div>

                    {/* Quick Add Icon Button */}
                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(e, product._id)}
                      disabled={isOutOfStock}
                      aria-label={
                        isOutOfStock
                          ? `${product.productName} is out of stock`
                          : `Add ${product.productName} to cart`
                      }
                      className={`shrink-0 rounded-lg border p-2 transition-colors sm:p-2.5 ${
                        isOutOfStock
                          ? 'cursor-not-allowed border-gray-100 bg-gray-100 text-gray-300'
                          : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200 hover:bg-gray-100 hover:text-gray-900'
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
  </div>
</section>
  );
};

export default FeaturedCollection;