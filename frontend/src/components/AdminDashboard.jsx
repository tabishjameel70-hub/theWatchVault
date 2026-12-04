import React, { useRef, useState, useEffect } from 'react';
import { uploadFilesToCloudinary } from '../utils/uploadToCloudinary';
import axios from 'axios';

const AdminDashboard = () => {
  const [productsList, setProductList] = useState([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [orders, setOrders] = useState([]);

  const [formData, setFormData] = useState({
    productName: '',
    category: "Men's",
    price: '',
    stockQuantity: '',
    description: ''
  });

  const [productMedia, setProductMedia] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fileInputRef = useRef(null);
  const API_URL = import.meta.env.VITE_API_URL;

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('adminToken')}`
  });

  const handleUnauthorized = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('adminToken');
      window.location.replace('/admin/login');
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/products`, {
        headers: getAuthHeaders()
      });
      setProductList(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      handleUnauthorized(err);
    }
  };

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(`${API_URL}/api/orders`, {
        headers: getAuthHeaders()
      });
      setOrders(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      handleUnauthorized(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleMediaChange = (e) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);

    if (selectedFiles.length > 4) {
      setError('You can upload up to 4 files total (e.g., 3 images + 1 video).');
      e.target.value = '';
      setProductMedia([]);
      return;
    }

    const hasAtLeastOneImage = selectedFiles.some((f) => f.type.startsWith('image/'));
    if (!hasAtLeastOneImage) {
      setError('Please include at least 1 cover image along with any video.');
      e.target.value = '';
      setProductMedia([]);
      return;
    }

    setError('');
    setProductMedia(selectedFiles);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    if (productMedia.length === 0) {
      setError('Please select at least 1 image.');
      setIsLoading(false);
      return;
    }

    try {
      // 1. Upload all selected images & videos directly to Cloudinary (bypasses Vercel 4.5MB limit)
      const uploadedUrls = await uploadFilesToCloudinary(productMedia);

      // 2. Send lightweight JSON payload with the Cloudinary URLs to Express
      const payload = {
        productName: formData.productName.trim(),
        category: formData.category,
        price: Number(formData.price),
        description: formData.description.trim(),
        stockQuantity: Number(formData.stockQuantity || 0),
        productImages: uploadedUrls,
      };

      const response = await axios.post(
        `${API_URL}/api/admin/productlisting`,
        payload,
        {
          headers: getAuthHeaders()
        }
      );

      setSuccess('Product created successfully!');
      if (response.data?.data) {
        setProductList((prev) => [response.data.data, ...prev]);
      }

      setFormData({
        productName: '',
        category: "Men's",
        price: '',
        stockQuantity: '',
        description: ''
      });
      setProductMedia([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error(err);
      handleUnauthorized(err);
      const serverMsg = err.response?.data?.message || err.message || 'Failed to create product';
      const detailMsg = err.response?.data?.error;
      setError(detailMsg ? `${serverMsg}: ${detailMsg}` : serverMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FDFDFB] font-sans text-gray-800 md:flex-row">
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-800 bg-[#1C2020] px-4 py-3.5 text-white shadow-md md:hidden">
        <div>
          <h1 className="font-serif text-lg font-semibold leading-tight text-white">
            The Watch Vault
          </h1>
          <p className="text-[9px] uppercase tracking-[0.22em] text-[#C49B66]">
            Administration
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileMenuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-700 text-gray-200 transition-colors hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#C49B66]"
        >
          {isMobileMenuOpen ? (
            <span className="text-lg font-bold" aria-hidden="true">✕</span>
          ) : (
            <span className="text-xl" aria-hidden="true">☰</span>
          )}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] transition-opacity md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col justify-between bg-[#1C2020] text-gray-300 shadow-2xl transition-transform duration-200 ease-in-out md:sticky md:top-0 md:z-auto md:h-screen md:w-56 md:translate-x-0 md:shadow-xl lg:w-64 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between border-b border-gray-700 p-5 lg:p-6">
            <div>
              <h1 className="font-serif text-xl font-semibold text-white">
                The Watch Vault
              </h1>
              <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-[#C49B66]">
                Administration
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white md:hidden"
            >
              ✕
            </button>
          </div>

          <nav className="mt-5 space-y-1.5 px-3 lg:mt-6 lg:space-y-2 lg:px-4">
            <a
              href="/admin/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg bg-[#C49B66] px-4 py-3 text-sm font-medium text-white transition-colors"
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">📊</span>
              <span>Dashboard</span>
            </a>
            <a
              href="/admin/inventory"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">📦</span>
              <span>Inventory</span>
            </a>
            <a
              href="/admin/recent-orders"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">🛍️</span>
              <span>Recent Orders</span>
            </a>
          </nav>
        </div>

        <div className="border-t border-gray-800 p-5 lg:p-6">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('adminToken');
              window.location.replace('/admin/login');
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-sm text-gray-400 transition-colors hover:bg-gray-800/60 hover:text-white"
          >
            <span aria-hidden="true">↪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl">
          <header className="flex flex-col gap-4 border-b border-gray-100 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-8 lg:px-10 lg:py-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B08A58] sm:text-xs">
                The Watch Vault / Admin
              </p>
              <h2 className="mt-1 font-serif text-xl font-bold text-gray-900 sm:text-2xl">
                Dashboard
              </h2>
              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                Manage your watch collection and store activity.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start rounded-full border border-gray-100 bg-white px-3 py-1.5 shadow-2xs sm:self-auto sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2E8DA] text-sm font-semibold text-[#8A673E] sm:h-10 sm:w-10 sm:text-base">
                A
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight text-gray-800">Admin</p>
                <p className="text-xs text-gray-500">Store administrator</p>
              </div>
            </div>
          </header>

          <div className="px-4 py-6 sm:px-6 md:px-8 lg:px-10 lg:py-7">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7 xl:grid-cols-3">
              <section className="h-fit rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#B08A58]">
                    Inventory
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-bold text-gray-900 sm:text-xl">
                    Create Product
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                    Add a watch with up to 3 images and 1 video.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="productName" className="mb-1.5 block text-xs font-medium text-gray-600">
                      Product Name *
                    </label>
                    <input
                      id="productName"
                      name="productName"
                      type="text"
                      value={formData.productName}
                      onChange={handleChange}
                      placeholder="Rolex Submariner"
                      required
                      className="w-full rounded-lg border border-gray-200 p-2.5 text-base outline-none transition focus:border-[#C49B66] focus:ring-2 focus:ring-[#C49B66]/15 sm:text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="category" className="mb-1.5 block text-xs font-medium text-gray-600">
                        Category *
                      </label>
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                        className="w-full rounded-lg border border-gray-200 bg-white p-2.5 text-base outline-none focus:border-[#C49B66] sm:text-sm"
                      >
                        <option value="Men's">Men&apos;s</option>
                        <option value="Women's">Women&apos;s</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="price" className="mb-1.5 block text-xs font-medium text-gray-600">
                        Price (PKR) *
                      </label>
                      <input
                        id="price"
                        name="price"
                        type="number"
                        min="1"
                        step="1"
                        value={formData.price}
                        onChange={handleChange}
                        placeholder="125000"
                        required
                        className="w-full rounded-lg border border-gray-200 p-2.5 text-base outline-none focus:border-[#C49B66] sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="stockQuantity" className="mb-1.5 block text-xs font-medium text-gray-600">
                      Stock Quantity
                    </label>
                    <input
                      id="stockQuantity"
                      name="stockQuantity"
                      type="number"
                      min="0"
                      step="1"
                      value={formData.stockQuantity}
                      onChange={handleChange}
                      placeholder="10"
                      className="w-full rounded-lg border border-gray-200 p-2.5 text-base outline-none focus:border-[#C49B66] sm:text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="mb-1.5 block text-xs font-medium text-gray-600">
                      Description *
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={4}
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Describe the watch, materials, movement, and features..."
                      required
                      className="w-full resize-y rounded-lg border border-gray-200 p-2.5 text-base outline-none focus:border-[#C49B66] sm:text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="productImages" className="mb-1.5 block text-xs font-medium text-gray-600">
                  Product Images &amp; Video (Max 4 files: up to 3 images + 1 video) *
                    </label>
                    <input
                      ref={fileInputRef}
                      id="productImages"
                      name="productImages"
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleMediaChange}
                      required
                      className="w-full rounded-lg border border-gray-200 p-2 text-xs text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-200"
                    />
                    {productMedia.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-gray-500">
                        {productMedia.map((file, idx) => (
                          <li key={idx} className="truncate">
                            {idx + 1}. {file.name} ({file.type.startsWith('video/') ? 'Video' : 'Image'})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {error && (
                    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  {success && (
                    <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                      {success}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="mt-2 min-h-11 w-full rounded-lg bg-[#C49B66] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B08A58] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? 'Uploading Media & Saving...' : 'Save Product'}
                  </button>
                </form>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;