import React, { useState, useEffect, useMemo } from 'react';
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

  // Filter & Sort States
  const [selectedGender, setSelectedGender] = useState('All');
  const [maxPrice, setMaxPrice] = useState(10000);
  const [sortBy, setSortBy] = useState('featured');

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

  // Filtered and Sorted Products
 // Filtered and Sorted Products
  const filteredProducts = useMemo(() => {
    // Normalizes "Men's", "Mens", "Men" -> "men" (same for women/unisex)
    const normalizeGender = (val) =>
      (val || '')
        .toLowerCase()
        .replace(/['’]s\b/g, '') // removes 's (e.g., "men's" -> "men")
        .trim();

    return productsList
      .filter((product) => {
        // 1. Price Filter (0 to maxPrice)
        const price = Number(product.price) || 0;
        const matchesPrice = price >= 0 && price <= maxPrice;

        // 2. Gender/Category Filter
        const productGender = normalizeGender(product.gender || product.category);
        const targetGender = normalizeGender(selectedGender);

        const matchesGender =
          selectedGender === 'All' || productGender === targetGender;

        return matchesPrice && matchesGender;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        return 0;
      });
  }, [productsList, selectedGender, maxPrice, sortBy]);

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedGender('All');
    setMaxPrice(10000);
    setSortBy('featured');
  };

  // Handle Cart Additions
  const handleAddToCart = async (e, productId) => {
    e.preventDefault();

    const product = productsList.find((p) => p._id === productId || p.id === productId);

    if (product && product.stockQuantity <= 0) {
      alert('Sorry, this product is currently out of stock.');
      return;
    }

    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/cart-product/${productId}`,
        {},
        {
          headers: {
            'session-id': getSessionId(),
          },
        }
      );

      // Dispatch event to update navbar cart count instantly
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (error) {
      console.error('Failed to add to cart', error);
      alert(error.response?.data?.message || 'Could not add product to cart. Please try again.');
    }
  };

  const genderOptions = ['All', 'Men', 'Women', 'Unisex'];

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
              TheAnasWatchCo.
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
        {/* Filter & Sort Toolbar */}
        <div className="mb-8 rounded-xl border border-gray-200/80 bg-white p-4 shadow-2xs sm:mb-10 sm:p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Gender Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Collection:
              </span>
              {genderOptions.map((gender) => {
                const isActive = selectedGender === gender;
                return (
                  <button
                    key={gender}
                    type="button"
                    onClick={() => setSelectedGender(gender)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 sm:text-sm ${
                      isActive
                        ? 'bg-[#162032] text-white shadow-xs'
                        : 'bg-[#F7F5F0] text-gray-600 hover:bg-gray-200/70 hover:text-gray-900'
                    }`}
                  >
                    {gender}
                  </button>
                );
              })}
            </div>

            {/* Price Range Slider (0 - 10,000 PKR) & Sort */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:justify-end lg:gap-6">
              {/* Price Slider */}
              <div className="flex flex-col gap-1.5 sm:min-w-[220px]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-500">Max Price</span>
                  <span className="font-bold text-[#162032]">
                    PKR 0 – {maxPrice.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10000}
                  step={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  aria-label="Filter by maximum price"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-[#c19a6b]"
                />
                <div className="flex justify-between text-[10px] text-gray-400">
                  <span>PKR 0</span>
                  <span>PKR 5k</span>
                  <span>PKR 10k</span>
                </div>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-[#FCFCF9] px-3 py-2 text-xs font-medium text-gray-700 outline-none transition-colors focus:border-[#c19a6b] sm:w-auto sm:text-sm"
                >
                  <option value="featured">Sort by: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Results Count & Reset */}
          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500 sm:text-sm">
            <p>
              Showing <span className="font-semibold text-gray-900">{filteredProducts.length}</span> of{' '}
              <span className="text-gray-700">{productsList.length}</span> timepieces
            </p>
            {(selectedGender !== 'All' || maxPrice < 10000 || sortBy !== 'featured') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-medium text-[#c19a6b] underline-offset-4 transition-colors hover:text-[#162032] hover:underline"
              >
                Reset Filters
              </button>
            )}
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
        {!loading &&
          !error &&
          (!filteredProducts || filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-[#F7F5F0]/60 px-4 py-14 text-center sm:py-16">
              <span className="text-3xl sm:text-4xl" aria-hidden="true">
                ⌚
              </span>
              <h3 className="mt-3 font-serif text-base font-semibold text-gray-800 sm:text-lg">
                No Timepieces Match Your Filters
              </h3>
              <p className="mt-1 max-w-sm text-xs text-gray-500 sm:text-sm">
                Try adjusting your price range or selecting a different collection category.
              </p>
              {(selectedGender !== 'All' || maxPrice < 10000) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 rounded-full bg-[#162032] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c19a6b]"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stockQuantity <= 0;
                const productUrl = `/product-details/${product._id}`;

                return (
                  <article key={product._id} className="group flex h-full flex-col">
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
                        {product.gender || product.category || 'Luxury Watch'}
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
          ))}
      </section>
    </div>
  );
};

export default Shop;