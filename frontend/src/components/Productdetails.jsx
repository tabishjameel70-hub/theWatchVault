import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).substring(2, 11);
    localStorage.setItem('guest_session_id', sessionId);
  }
  return sessionId;
};

const isVideoUrl = (url = '') => {
  return /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(url) || url.includes('/video/upload/');
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [error, setError] = useState('');

  const resolveMediaUrl = (raw = '') =>
    raw.startsWith('http') ? raw : `${import.meta.env.VITE_API_URL}${raw}`;

  useEffect(() => {
    const fetchProductAndRelated = async () => {
      try {
        setLoading(true);
        setError('');
        setSelectedIndex(0);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Fetch specific product and all products in parallel
        const [productRes, allProductsRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/api/product-details/${id}`),
          axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`)
        ]);

        const currentData = productRes.data?.data;
        if (!currentData) {
          setError('Product not found.');
          return;
        }

        const formattedCurrent = {
          id: currentData._id || id,
          name: currentData.productName || '',
          description: currentData.description || '',
          price: Number(currentData.price) || 0,
          stock: Number(currentData.stockQuantity) || 0,
          category: currentData.category || "Men's",
          productImages: currentData.productImages || []
        };
        setProduct(formattedCurrent);

        // Normalize all products response
        const rawList =
          allProductsRes.data?.data ||
          allProductsRes.data?.products ||
          allProductsRes.data ||
          [];
        const list = Array.isArray(rawList) ? rawList : [];

        // Exclude current product, prioritize matching category, fallback to others, cap at 4
        const otherProducts = list.filter((item) => (item._id || item.id) !== formattedCurrent.id);
        const sameCategory = otherProducts.filter(
          (item) => (item.category || '').toLowerCase() === formattedCurrent.category.toLowerCase()
        );
        const differentCategory = otherProducts.filter(
          (item) => (item.category || '').toLowerCase() !== formattedCurrent.category.toLowerCase()
        );

        setRelatedProducts([...sameCategory, ...differentCategory].slice(0, 4));
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError('Failed to load product details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProductAndRelated();
    }
  }, [id]);

  const addItemToCart = async () => {
    await axios.post(
      `${import.meta.env.VITE_API_URL}/api/cart-product/${id}`,
      {},
      {
        headers: {
          'session-id': getSessionId()
        }
      }
    );
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const handleAddToCart = async () => {
    try {
      setAddingToCart(true);
      await addItemToCart();
      navigate('/');
    } catch (err) {
      console.error('Failed to add to cart', err);
      alert(err.response?.data?.message || 'Could not add product to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    try {
      setBuyingNow(true);
      await addItemToCart();
      navigate('/checkout');
    } catch (err) {
      console.error('Failed to proceed to checkout', err);
      alert(err.response?.data?.message || 'Could not proceed to checkout. Please try again.');
    } finally {
      setBuyingNow(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-stone-200 border-t-[#C49B66] rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6">
        <div className="bg-white border border-stone-200 shadow-sm p-8 max-w-md w-full text-center rounded-2xl">
          <p className="text-[#1C2020] font-serif text-xl mb-2">Notice</p>
          <p className="text-stone-500 mb-6 text-sm">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 bg-[#1C2020] hover:bg-black text-white transition-colors text-xs font-semibold tracking-wider uppercase rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const mediaList = product.productImages || [];
  const activeMedia = mediaList[selectedIndex] ? resolveMediaUrl(mediaList[selectedIndex]) : null;
  const inStock = product.stock > 0;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C2020] font-sans">
      {/* Top Breadcrumb Bar */}
      <div className="border-b border-stone-200/70 bg-white/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center gap-2 truncate">
            <Link to="/" className="hover:text-[#C49B66] transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-stone-400">{product.category}</span>
            <span>/</span>
            <span className="text-[#1C2020] font-medium truncate">{product.name}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="shrink-0 font-medium text-stone-600 hover:text-[#1C2020] transition-colors"
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Main Product Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* Left Column (7 cols): Editorial Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            {/* Vertical Thumbnail Strip on Desktop / Horizontal on Mobile */}
            {mediaList.length > 1 && (
              <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto sm:max-h-[540px] pb-1 sm:pb-0 sm:pr-1 shrink-0">
                {mediaList.map((rawUrl, index) => {
                  const fullUrl = resolveMediaUrl(rawUrl);
                  const isVideo = isVideoUrl(fullUrl);
                  const isSelected = index === selectedIndex;

                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedIndex(index)}
                      aria-label={`View ${isVideo ? 'video' : 'image'} ${index + 1}`}
                      className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all ${
                        isSelected
                          ? 'border-[#C49B66] shadow-sm'
                          : 'border-stone-200/80 opacity-65 hover:opacity-100'
                      }`}
                    >
                      {isVideo ? (
                        <div className="relative h-full w-full bg-[#1C2020] flex items-center justify-center">
                          <video src={fullUrl} muted className="h-full w-full object-cover opacity-75" />
                          <span className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[9px] font-bold text-[#1C2020] shadow">
                            ▶
                          </span>
                        </div>
                      ) : (
                        <img
                          src={fullUrl}
                          alt={`${product.name} thumbnail ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Showcase Viewer */}
            <div className="flex-1 bg-white rounded-2xl border border-stone-200/70 shadow-sm overflow-hidden">
              {activeMedia ? (
                <div className="relative w-full aspect-square max-h-[560px] overflow-hidden group bg-[#F3EFEA]">
                  {isVideoUrl(activeMedia) ? (
                    <video
                      key={activeMedia}
                      src={activeMedia}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={activeMedia}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                </div>
              ) : (
                <div className="w-full aspect-square max-h-[560px] flex items-center justify-center bg-[#F3EFEA]">
                  <span className="text-stone-400 font-serif italic text-lg">
                    Image not available
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (5 cols): Sticky Product Info & Actions */}
          <div className="lg:col-span-5 lg:sticky lg:top-8 bg-white rounded-2xl border border-stone-200/70 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49B66]">
                {product.category}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  inStock
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                    : 'bg-red-50 text-red-700 border border-red-200/70'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    inStock ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
                {inStock ? `In Stock (${product.stock})` : 'Out of Stock'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-semibold text-[#1C2020] leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 pb-6 border-b border-stone-100">
              <p className="text-2xl sm:text-3xl font-serif text-[#1C2020]">
                PKR{' '}
                {product.price.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </p>
              <p className="mt-1 text-xs text-stone-400">Inclusive of standard packaging</p>
            </div>

            <div className="py-6">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400 mb-2.5">
                Description
              </h2>
              <p className="text-sm sm:text-base text-stone-600 leading-relaxed font-normal">
                {product.description || 'No description available for this timepiece.'}
              </p>
            </div>

            {/* Highlights Strip */}
            <div className="grid grid-cols-2 gap-3 py-4 mb-6 border-y border-stone-100 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <span className="text-[#C49B66]">✦</span>
                <span>Quality Inspected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#C49B66]">✦</span>
                <span>Nationwide Delivery</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={!inStock || addingToCart || buyingNow}
                onClick={handleAddToCart}
                className={`flex-1 py-3.5 px-6 text-xs font-bold uppercase tracking-[0.16em] transition-all duration-200 rounded-xl ${
                  inStock
                    ? 'border border-[#1C2020] bg-white text-[#1C2020] hover:bg-stone-100 active:scale-[0.99]'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                }`}
              >
                {addingToCart
                  ? 'Adding...'
                  : inStock
                  ? 'Add to Cart'
                  : 'Currently Unavailable'}
              </button>

              {inStock && (
                <button
                  type="button"
                  disabled={addingToCart || buyingNow}
                  onClick={handleBuyNow}
                  className="flex-1 py-3.5 px-6 text-xs font-bold uppercase tracking-[0.16em] transition-all duration-200 rounded-xl shadow-sm bg-[#1C2020] text-white hover:bg-[#C49B66] active:scale-[0.99] disabled:opacity-60"
                >
                  {buyingNow ? 'Processing...' : 'Buy Now'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-stone-200/80">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49B66]">
                  Curated For You
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-serif font-semibold text-[#1C2020]">
                  Related Timepieces
                </h2>
              </div>
              <Link
                to="/"
                className="text-xs font-semibold uppercase tracking-wider text-stone-500 hover:text-[#C49B66] transition-colors"
              >
                View Full Collection →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((item) => {
                const itemId = item._id || item.id;
                const firstMedia = item.productImages?.[0]
                  ? resolveMediaUrl(item.productImages[0])
                  : null;
                const itemInStock = (Number(item.stockQuantity) || 0) > 0;

                return (
                  <Link
                    key={itemId}
                   to={`/product-details/${itemId}`}
                    className="group bg-white rounded-2xl border border-stone-200/70 overflow-hidden shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col"
                  >
                    <div className="relative aspect-square bg-[#F3EFEA] overflow-hidden">
                      {firstMedia ? (
                        isVideoUrl(firstMedia) ? (
                          <video
                            src={firstMedia}
                            muted
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={firstMedia}
                            alt={item.productName}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400 font-serif italic text-sm">
                          No Image
                        </div>
                      )}

                      {!itemInStock && (
                        <span className="absolute top-3 left-3 rounded-full bg-[#1C2020]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                          Sold Out
                        </span>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C49B66]">
                          {item.category || "Men's"}
                        </p>
                        <h3 className="mt-1 font-serif text-base font-semibold text-[#1C2020] line-clamp-1 group-hover:text-[#C49B66] transition-colors">
                          {item.productName}
                        </h3>
                      </div>

                      <p className="mt-3 font-serif text-sm font-semibold text-stone-800">
                        PKR{' '}
                        {Number(item.price || 0).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;