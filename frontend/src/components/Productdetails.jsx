import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const getSessionId = () => {
  let sessionId = localStorage.getItem('guest_session_id');
  if (!sessionId) {
    sessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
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

  const [specificproductsList, setspecificproductsList] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchSpecificProductDetails = async () => {
      try {
        setLoading(true);
        setError(false);
        setSelectedIndex(0);

        const productDetails = await axios.get(`${import.meta.env.VITE_API_URL}/api/product-details/${id}`);
        if (productDetails.data.data) {
          const p = productDetails.data.data;
          setspecificproductsList({
            name: p.productName || '',
            description: p.description || '',
            price: p.price || '',
            stock: p.stockQuantity || '',
            category: p.category || "Men's",
            productImages: p.productImages || []
          });
        }
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError('Failed to load product. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchSpecificProductDetails();
    }
  }, [id]);

  const handleAddToCart = async () => {
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/cart-product/${id}`,
        {},
        {
          headers: {
            'session-id': getSessionId()
          }
        }
      );
      navigate('/');
    } catch (err) {
      console.error('Failed to add to cart', err);
      alert('Could not add product to cart. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-stone-200 border-t-[#c19a6b] rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex flex-col items-center justify-center p-6">
        <div className="bg-white border border-stone-200 shadow-sm p-8 max-w-md w-full text-center rounded-2xl">
          <p className="text-[#162032] font-serif text-xl mb-2">Notice</p>
          <p className="text-stone-500 mb-6">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2 bg-[#162032] hover:bg-[#0f172a] text-white transition-colors text-sm tracking-wider uppercase rounded-lg"
          >
            Return
          </button>
        </div>
      </div>
    );
  }

  if (!specificproductsList) return null;

  const mediaList = specificproductsList.productImages || [];
  const resolveMediaUrl = (raw) =>
    raw.startsWith('http') ? raw : `${import.meta.env.VITE_API_URL}${raw}`;

  const activeMedia = mediaList[selectedIndex] ? resolveMediaUrl(mediaList[selectedIndex]) : null;

  return (
    <div className="min-h-screen bg-[#faf9f6] py-12 px-4 sm:px-6 lg:px-8 font-sans flex items-center justify-center">
      <div className="max-w-5xl w-full bg-white shadow-2xl rounded-3xl overflow-hidden flex flex-col md:flex-row transition-all duration-500">
        
        {/* Left: Product Media Gallery (Main Preview + Thumbnails) */}
        <div className="md:w-1/2 bg-[#f4f1eb] relative flex flex-col justify-center p-6 sm:p-8 md:p-10 gap-4">
          {activeMedia ? (
            <div className="relative w-full aspect-square md:min-h-[420px] rounded-2xl shadow-xl overflow-hidden group bg-white">
              {isVideoUrl(activeMedia) ? (
                <video
                  key={activeMedia}
                  src={activeMedia}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  src={activeMedia}
                  alt={specificproductsList.name || 'Watch'}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
                />
              )}
            </div>
          ) : (
            <div className="text-center bg-white w-full aspect-square md:min-h-[420px] rounded-2xl shadow-xl flex items-center justify-center">
              <span className="text-stone-400 font-serif italic text-lg">Image not available</span>
            </div>
          )}

          {/* Thumbnail Selector Strip (Shown when 2+ images/videos exist) */}
          {mediaList.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto py-1">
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
                        ? 'border-[#c19a6b] scale-105 shadow-md'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    {isVideo ? (
                      <div className="relative h-full w-full bg-[#1C2020] flex items-center justify-center">
                        <video src={fullUrl} muted className="h-full w-full object-cover opacity-70" />
                        <span className="absolute flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[10px] font-bold text-[#162032] shadow">
                          ▶
                        </span>
                      </div>
                    ) : (
                      <img
                        src={fullUrl}
                        alt={`${specificproductsList.name} view ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Product Details Area */}
        <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-white z-10 shadow-[-10px_0_20px_rgba(0,0,0,0.02)]">
          <div className="mb-4">
            <span className="text-[#c19a6b] text-xs font-bold uppercase tracking-[0.2em]">
              {specificproductsList.category}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-serif text-[#162032] mb-6 leading-tight">
            {specificproductsList.name}
          </h1>
          <div className="mb-8">
            <p className="text-2xl font-serif text-[#162032]">
              PKR {Number(specificproductsList.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="w-12 h-[1px] bg-[#c19a6b] mb-8"></div>
          <p className="text-stone-500 leading-relaxed mb-10 font-light">
            {specificproductsList.description}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-auto">
            <button
              disabled={specificproductsList.stock <= 0}
              onClick={handleAddToCart}
              className={`flex-1 py-4 px-8 text-sm font-bold uppercase tracking-wider transition-all duration-300 rounded-lg shadow-sm ${
                specificproductsList.stock > 0
                  ? 'bg-[#c19a6b] text-white hover:bg-[#a88355] active:scale-[0.98]'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              {specificproductsList.stock > 0 ? 'Add to Cart' : 'Unavailable'}
            </button>
            <button
              onClick={() => navigate(-1)}
              className="py-4 px-8 border border-[#162032] text-[#162032] text-sm font-bold uppercase tracking-wider hover:bg-[#162032] hover:text-white transition-all duration-300 rounded-lg"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;+