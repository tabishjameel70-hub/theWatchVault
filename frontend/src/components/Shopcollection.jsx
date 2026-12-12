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

  // Filter, Search & Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState('All');
  const [maxPrice, setMaxPrice] = useState(10000);
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [addedId, setAddedId] = useState(null);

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

  // Category counts for sidebar badges
  const categoryCounts = useMemo(() => {
    const normalizeGender = (val) =>
      (val || '').toLowerCase().replace(/['’]s\b/g, '').trim();

    const counts = { All: productsList.length, Men: 0, Women: 0, Unisex: 0 };
    productsList.forEach((p) => {
      const g = normalizeGender(p.gender || p.category);
      if (g === 'men') counts.Men += 1;
      else if (g === 'women') counts.Women += 1;
      else if (g === 'unisex') counts.Unisex += 1;
    });
    return counts;
  }, [productsList]);

  // Filtered and Sorted Products
  const filteredProducts = useMemo(() => {
    const normalizeGender = (val) =>
      (val || '').toLowerCase().replace(/['’]s\b/g, '').trim();

    const query = searchQuery.toLowerCase().trim();

    return productsList
      .filter((product) => {
        // 1. Search Filter
        const name = (product.productName || '').toLowerCase();
        const brand = (product.brand || '').toLowerCase();
        const cat = (product.category || product.gender || '').toLowerCase();
        const matchesSearch =
          !query || name.includes(query) || brand.includes(query) || cat.includes(query);

        // 2. Price Filter (0 to maxPrice)
        const price = Number(product.price) || 0;
        const matchesPrice = price >= 0 && price <= maxPrice;

        // 3. Gender/Category Filter
        const productGender = normalizeGender(product.gender || product.category);
        const targetGender = normalizeGender(selectedGender);
        const matchesGender =
          selectedGender === 'All' || productGender === targetGender;

        return matchesSearch && matchesPrice && matchesGender;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        return 0;
      });
  }, [productsList, searchQuery, selectedGender, maxPrice, sortBy]);

  const activeFilterCount =
    (selectedGender !== 'All' ? 1 : 0) +
    (maxPrice < 10000 ? 1 : 0) +
    (searchQuery.trim() !== '' ? 1 : 0);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedGender('All');
    setMaxPrice(10000);
    setSortBy('featured');
  };

  // Handle Cart Additions
  const handleAddToCart = async (e, productId) => {
    e.preventDefault();
    e.stopPropagation();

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

      setAddedId(productId);
      setTimeout(() => setAddedId(null), 1500);
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (error) {
      console.error('Failed to add to cart', error);
      alert(error.response?.data?.message || 'Could not add product to cart. Please try again.');
    }
  };

  const genderOptions = ['All', 'Men', 'Women', 'Unisex'];
  const pricePresets = [2000, 3500, 5000, 10000];

  const FilterControls = () => (
    <div className="space-y-7">
      {/* Search Input inside Sidebar */}
      <div>
        <label className="mb-2.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A958C]">
          Search Timepieces
        </label>
        <div className="relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-gray-400"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rolex, Skmei, Seiko..."
            className="w-full rounded-xl border border-[#E5E0D5] bg-[#FCFCF9] py-2.5 pr-9 pl-10 text-xs text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-[#c19a6b] focus:bg-white focus:ring-2 focus:ring-[#c19a6b]/15 sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <hr className="border-[#EFECE4]" />

      {/* Category / Gender Selector */}
      <div>
        <label className="mb-3 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A958C]">
          Category
        </label>
        <div className="space-y-1.5">
          {genderOptions.map((gender) => {
            const isActive = selectedGender === gender;
            return (
              <button
                key={gender}
                type="button"
                onClick={() => setSelectedGender(gender)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all sm:text-sm ${
                  isActive
                    ? 'bg-[#162032] text-white shadow-xs'
                    : 'text-gray-700 hover:bg-[#F5F2EB]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`h-2 w-2 rounded-full transition-colors ${
                      isActive ? 'bg-[#c19a6b]' : 'bg-gray-300'
                    }`}
                  />
                  {gender === 'All' ? 'All Timepieces' : `${gender}'s Watches`}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? 'bg-white/15 text-[#c19a6b]'
                      : 'bg-[#F5F2EB] text-gray-500'
                  }`}
                >
                  {categoryCounts[gender] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#EFECE4]" />

      {/* Price Range */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <label className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A958C]">
            Price Range
          </label>
          <span className="rounded-md bg-[#F5F2EB] px-2.5 py-1 text-xs font-bold text-[#162032]">
            Up to PKR {maxPrice.toLocaleString()}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={10000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum price filter"
          className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#E5E0D5] accent-[#162032]"
        />
        <div className="mt-1.5 flex justify-between text-[11px] font-medium text-gray-400">
          <span>PKR 0</span>
          <span>PKR 5,000</span>
          <span>PKR 10,000</span>
        </div>

        {/* Quick Budget Chips */}
        <div className="mt-3.5 grid grid-cols-2 gap-1.5">
          {pricePresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setMaxPrice(preset)}
              className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
                maxPrice === preset
                  ? 'border-[#162032] bg-[#162032] text-white'
                  : 'border-[#E5E0D5] bg-[#FCFCF9] text-gray-600 hover:border-[#c19a6b] hover:text-gray-900'
              }`}
            >
              {preset === 10000 ? 'All (≤ 10k)' : `Under ${preset.toLocaleString()}`}
            </button>
          ))}
        </div>
      </div>

      {/* Reset All Button */}
      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={handleResetFilters}
          className="w-full rounded-xl border border-[#c19a6b]/40 bg-[#c19a6b]/10 py-2.5 text-xs font-semibold text-[#8C6A3E] transition-colors hover:bg-[#c19a6b] hover:text-white"
        >
          Reset All Filters ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F5] font-sans text-[#162032] selection:bg-[#c19a6b] selection:text-white">
      {/* --- REFINED COMPACT EDITORIAL HEADER --- */}
      <header className="border-b border-[#EAE5DA] bg-[#111927] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-11 md:px-10 lg:px-14">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) window.history.back();
                  else window.location.href = '/';
                }}
                className="group mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 transition-colors hover:text-[#c19a6b]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform group-hover:-translate-x-0.5"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                Back to Home
              </button>

              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#c19a6b]">
                TheAnasWatchCo. Catalog
              </p>
              <h1 className="mt-1.5 font-serif text-3xl tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Curated Timepieces
              </h1>
            </div>

            {/* Hero Search Bar for Immediate Access */}
            <div className="w-full md:max-w-sm">
              <div className="relative">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-gray-400"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search watch model or brand..."
                  className="w-full rounded-full border border-white/15 bg-white/10 py-3 pr-10 pl-11 text-xs text-white placeholder:text-gray-400 backdrop-blur-xs outline-none transition-all focus:border-[#c19a6b] focus:bg-white/15 sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs text-gray-300 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* --- MAIN CONTENT: SIDEBAR + PRODUCT GRID --- */}
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 md:px-10 lg:px-14">
        {/* Top Utility Bar (Results Count, Mobile Filter Trigger, Sort) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DA] pb-4">
          <div className="flex items-center gap-3">
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFD9CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#162032] shadow-2xs lg:hidden"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" x2="20" y1="21" y2="21" />
                <line x1="4" x2="20" y1="14" y2="14" />
                <line x1="4" x2="20" y1="7" y2="7" />
                <circle cx="9" cy="7" r="2" />
                <circle cx="15" cy="14" r="2" />
                <circle cx="9" cy="21" r="2" />
              </svg>
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#c19a6b] text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <p className="text-xs text-gray-500 sm:text-sm">
              Showing <span className="font-bold text-[#162032]">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'watch' : 'watches'}
              {selectedGender !== 'All' && (
                <span className="ml-1 text-gray-400">in {selectedGender}'s</span>
              )}
            </p>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-gray-400 sm:inline">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-[#DFD9CE] bg-white px-3.5 py-2 text-xs font-medium text-[#162032] outline-none transition-colors focus:border-[#c19a6b] sm:text-sm"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Collapsible Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="mb-6 rounded-2xl border border-[#EAE5DA] bg-white p-5 shadow-sm lg:hidden">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-serif text-base font-semibold">Refine Collection</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="text-xs font-medium text-gray-500 hover:text-gray-900"
              >
                Done
              </button>
            </div>
            <FilterControls />
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          {/* --- DESKTOP STICKY FILTER SIDEBAR --- */}
          <aside className="hidden w-72 shrink-0 rounded-2xl border border-[#EAE5DA] bg-white p-6 shadow-2xs lg:sticky lg:top-6 lg:block">
            <FilterControls />
          </aside>

          {/* --- PRODUCT GRID AREA --- */}
          <div className="min-w-0 flex-1">
            {loading && (
              <div className="flex items-center justify-center py-24">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#c19a6b]" />
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-red-100 bg-red-50/70 py-16 text-center text-sm text-red-600">
                {error}
              </div>
            )}

            {!loading &&
              !error &&
              (filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD9CE] bg-white px-6 py-16 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB] text-2xl">
                    ⌚
                  </div>
                  <h3 className="mt-4 font-serif text-lg font-semibold text-[#162032]">
                    No Matching Timepieces
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-gray-500 sm:text-sm">
                    We couldn't find any watches matching "{searchQuery || selectedGender}" within PKR 0 – {maxPrice.toLocaleString()}.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 rounded-full bg-[#162032] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#c19a6b]"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3">
                  {filteredProducts.map((product) => {
                    const isOutOfStock = product.stockQuantity <= 0;
                    const isJustAdded = addedId === product._id;
                    const productUrl = `/product-details/${product._id}`;

                    return (
                      <article
                        key={product._id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE5DA] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#c19a6b]/50 hover:shadow-md"
                      >
                        {/* Image Container */}
                        <a
                          href={productUrl}
                          className="relative block aspect-square w-full overflow-hidden bg-[#F5F2EB]"
                        >
                          {/* Category Pill Badge */}
                          <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#162032] backdrop-blur-xs sm:top-3 sm:left-3">
                            {product.gender || product.category || 'Watch'}
                          </span>

                          {/* Out of Stock Badge */}
                          {isOutOfStock && (
                            <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:top-3 sm:right-3">
                              Sold Out
                            </span>
                          )}

                          {product.productImages?.length > 0 ? (
                            <img
                              src={
                                product.productImages[0].startsWith('http')
                                  ? product.productImages[0]
                                  : `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${product.productImages[0]}`
                              }
                              alt={product.productName || 'Watch'}
                              className={`h-full w-full object-cover transition-transform duration-700 ${
                                isOutOfStock ? 'opacity-65 grayscale-[30%]' : 'group-hover:scale-105'
                              }`}
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-gray-400">
                              No image
                            </div>
                          )}
                        </a>

                        {/* Card Body */}
                        <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                          <a href={productUrl}>
                            <h3 className="line-clamp-1 font-serif text-sm font-semibold text-[#162032] transition-colors group-hover:text-[#c19a6b] sm:text-base">
                              {product.productName}
                            </h3>
                          </a>

                          <div className="mt-1 flex items-baseline justify-between gap-2">
                            <span
                              className={`text-sm font-bold sm:text-base ${
                                isOutOfStock ? 'text-gray-400' : 'text-[#162032]'
                              }`}
                            >
                              PKR {product.price ? product.price.toLocaleString() : '0'}
                            </span>
                          </div>

                          {/* Action Footer */}
                          <div className="mt-4 flex items-center gap-2 pt-1">
                            <a
                              href={productUrl}
                              className="flex-1 rounded-xl border border-[#DFD9CE] py-2 text-center text-xs font-semibold text-[#162032] transition-colors hover:border-[#162032] hover:bg-[#162032] hover:text-white"
                            >
                              Details
                            </a>

                            <button
                              type="button"
                              onClick={(e) => handleAddToCart(e, product._id)}
                              disabled={isOutOfStock}
                              className={`flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                                isOutOfStock
                                  ? 'cursor-not-allowed bg-gray-100 text-gray-400'
                                  : isJustAdded
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-[#162032] text-white hover:bg-[#c19a6b]'
                              }`}
                            >
                              {isJustAdded ? (
                                <span>✓ Added</span>
                              ) : (
                                <>
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <circle cx="8" cy="21" r="1" />
                                    <circle cx="19" cy="21" r="1" />
                                    <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                                  </svg>
                                  <span className="hidden sm:inline">Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Shop;