import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/admin/inventory', label: 'Inventory', icon: '📦' },
  { to: '/admin/recent-orders', label: 'Recent Orders', icon: '🛍️' },
  { to: '/admin/admin-page', label: 'Admins', icon: '🛡️' },
];

export default function AdminInventory() {
  const [productsList, setProductList] = useState([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    window.location.replace('/admin/login');
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
        },
      });
      setProductList(response.data.data || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#FDFDFB] font-sans text-gray-800 md:flex-row">
      {/* Mobile Top Bar (< 768px) */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-800 bg-[#1C2020] px-4 py-3.5 text-white shadow-md md:hidden">
        <div>
          <h1 className="font-serif text-lg font-semibold leading-tight text-white">
            TheAnasWatchCo.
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

      {/* Mobile Backdrop Overlay */}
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
                TheAnasWatchCo.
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
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#C49B66] text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`
                }
              >
                <span className="w-5 text-center text-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-gray-800 p-5 lg:p-6">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-2 text-sm text-gray-400 transition-colors hover:bg-gray-800/60 hover:text-white"
          >
            <span aria-hidden="true">↪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
          <header className="flex flex-col gap-4 border-b border-gray-100 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-8 lg:px-10 lg:py-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B08A58] sm:text-xs">
                TheAnasWatchCo. / Admin
              </p>
              <h2 className="mt-1 font-serif text-xl font-bold text-gray-900 sm:text-2xl">
                Inventory Management
              </h2>
              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                View all watches added to your store.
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

          {/* Products Section */}
          <section className="flex-1 px-4 py-6 sm:px-6 md:px-8 lg:px-10 lg:py-7">
            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-serif text-lg font-bold text-gray-900">
                    All Inventory Products
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                    Products created from your admin dashboard.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <span className="rounded-full bg-[#F2E8DA] px-3.5 py-1.5 text-xs font-semibold text-[#8A673E]">
                    Total: {productsList.length}
                  </span>

                  <button
                    type="button"
                    onClick={fetchProducts}
                    disabled={loading}
                    className="min-h-[38px] rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-[#C49B66] hover:text-gray-900 disabled:opacity-50 sm:text-sm"
                  >
                    {loading ? 'Loading...' : 'Refresh'}
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-gray-500">
                  Loading products...
                </div>
              ) : error ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-red-600">{error}</p>
                  <button
                    type="button"
                    onClick={fetchProducts}
                    className="mt-4 min-h-[40px] rounded-lg bg-[#1C2020] px-4 py-2 text-sm text-white"
                  >
                    Try Again
                  </button>
                </div>
              ) : productsList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 px-4 py-14 text-center sm:py-16">
                  <p className="text-4xl">⌚</p>
                  <h4 className="mt-3 font-serif text-lg font-semibold">
                    No products found
                  </h4>
                  <p className="mt-2 text-sm text-gray-500">
                    Add products from your Dashboard to see them here.
                  </p>
                  <Link
                    to="/admin/dashboard"
                    className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-[#C49B66] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B08A58]"
                  >
                    Go to Dashboard
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                  {productsList.map((product) => (
                    <article
                      key={product._id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white transition hover:border-[#C49B66]/50 hover:shadow-lg"
                    >
                      {/* Product Image */}
                      <div className="h-48 overflow-hidden bg-[#F7F5F0] sm:h-52">
                        {product.productImages?.length > 0 ? (
                          <img
                            src={
                              product.productImages[0].startsWith('http')
                                ? product.productImages[0]
                                : `${import.meta.env.VITE_API_URL}${product.productImages[0]}`
                            }
                            alt={product.productName || 'Watch'}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-gray-400">
                            No image available
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex min-w-0 items-start justify-between gap-2.5">
                          <h4 className="truncate font-serif text-base font-semibold text-gray-900 sm:text-lg">
                            {product.productName}
                          </h4>
                          <p className="shrink-0 text-sm font-bold text-[#8A673E]">
                            PKR {Number(product.price || 0).toLocaleString()}
                          </p>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs text-gray-500 sm:text-sm">
                          {product.description || 'No description available.'}
                        </p>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="rounded-md bg-gray-100 px-2.5 py-1 text-[10px] font-semibold uppercase text-gray-600">
                              {product.category || 'Uncategorized'}
                            </span>
                            <span
                              className={`rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase ${
                                Number(product.stockQuantity) > 0
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {Number(product.stockQuantity) > 0
                                ? `Stock: ${product.stockQuantity}`
                                : 'Out of Stock'}
                            </span>
                          </div>

                          <Link
                            to={`/admin/products/${product._id}`}
                            className="inline-flex min-h-[32px] items-center rounded-md bg-amber-50 px-3 py-1.5 text-xs font-bold uppercase text-[#8A673E] transition-colors hover:bg-amber-100"
                          >
                            Edit
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}