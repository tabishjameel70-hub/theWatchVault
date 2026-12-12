import React, { useState, useEffect, Fragment } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';

const RecentOrders = () => {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [totalProducts, setTotalProducts] = useState(0);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'UNVERIFIED' | 'VERIFIED' | 'COD'

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      setError(false);
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/orders`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
        },
      });
      const data = response.data.data || response.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProductsCount = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
        },
      });
      const data = response.data.data || [];
      setTotalProducts(data.length);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchProductsCount();
  }, []);

  const toggleRow = (id) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  // Step 1 for Easypaisa orders: Verify payment after checking WhatsApp slip
  const handleVerifyPayment = async (e, orderId) => {
    e.stopPropagation();
    if (!window.confirm('Confirm that you received the Easypaisa payment for this order?')) return;

    try {
      setActionLoadingId(orderId);
      await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/orders/${orderId}`,
        {
          paymentStatus: 'Verified',
          orderStatus: 'Processing',
          status: 'processing',
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
          },
        }
      );

      setOrders((prev) =>
        prev.map((order) =>
          (order._id || order.id) === orderId
            ? {
                ...order,
                paymentStatus: 'Verified',
                orderStatus: 'Processing',
                status: 'processing',
              }
            : order
        )
      );
    } catch (err) {
      console.error('Failed to verify payment:', err);
      alert(err.response?.data?.message || 'Failed to verify payment.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Step 2: Mark order as completed/delivered
  const handleCompleteOrder = async (e, orderId) => {
    e.stopPropagation();
    try {
      setActionLoadingId(orderId);
      await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/orders/${orderId}`,
        { status: 'completed', orderStatus: 'Delivered' },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
          },
        }
      );

      setOrders((prev) =>
        prev.map((order) =>
          (order._id || order.id) === orderId
            ? { ...order, status: 'completed', orderStatus: 'Delivered' }
            : order
        )
      );
    } catch (err) {
      console.error('Failed to complete order:', err);
      alert(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteOrder = async (e, orderId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete/cancel this order?')) return;

    try {
      setActionLoadingId(orderId);
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
        },
      });

      setOrders((prev) => prev.filter((order) => (order._id || order.id) !== orderId));
      if (expandedRowId === orderId) setExpandedRowId(null);
    } catch (err) {
      console.error('Failed to delete order:', err);
      alert(err.response?.data?.message || 'Failed to delete order.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getImageUrl = (item) => {
    if (!item) return null;
    const images = item.productImages || item.productId?.productImages;
    if (!images || images.length === 0) return null;
    const imagePath = images[0].startsWith('/') ? images[0] : `/${images[0]}`;
    return images[0].startsWith('http')
      ? images[0]
      : `${import.meta.env.VITE_API_URL}${imagePath}`;
  };

  const extractPhone = (order) => {
    const sources = [order, order.user, order.address, order.shippingAddress];
    const keys = [
      'phoneNum',
      'phone',
      'phoneNumber',
      'mobile',
      'mobileNumber',
      'contact',
      'contactNumber',
      'whatsapp',
    ];

    for (const source of sources) {
      if (source && typeof source === 'object') {
        for (const key of keys) {
          if (source[key]) return source[key];
        }
      }
    }
    return 'No phone provided';
  };

  // Helper to check payment state
  const getPaymentMeta = (order) => {
    const method = (order.paymentMethod || 'COD').toLowerCase();
    const pStatus = (order.paymentStatus || '').toLowerCase();
    const isEasypaisa = method === 'easypaisa';
    const isVerified = pStatus === 'verified';
    const needsVerification = isEasypaisa && !isVerified;

    return {
      isEasypaisa,
      isVerified,
      needsVerification,
      label: isEasypaisa ? 'Easypaisa' : 'COD',
    };
  };

  // Filter orders by payment tab
  const filteredOrders = orders.filter((order) => {
    const { isEasypaisa, isVerified, needsVerification } = getPaymentMeta(order);
    if (paymentFilter === 'UNVERIFIED') return needsVerification;
    if (paymentFilter === 'VERIFIED') return isEasypaisa && isVerified;
    if (paymentFilter === 'COD') return !isEasypaisa;
    return true;
  });

  const unverifiedCount = orders.filter((o) => getPaymentMeta(o).needsVerification).length;

  // Exclude unverified Easypaisa orders from confirmed revenue
  const totalRevenue = orders.reduce((sum, order) => {
    const { needsVerification } = getPaymentMeta(order);
    if (needsVerification) return sum;
    return sum + Number(order.totalAmount || order.price || 0);
  }, 0);

  const totalOrdersCount = orders.length;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#FAFAFA] font-sans md:flex-row">
      {/* ================= MOBILE TOP BAR (< 768px) ================= */}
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

      {/* Mobile Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] transition-opacity md:hidden"
          aria-hidden="true"
        />
      )}

      {/* ================= SIDEBAR ================= */}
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
            <Link
              to="/admin"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                location.pathname === '/admin'
                  ? 'bg-[#C49B66] text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">📊</span>
              <span className="text-sm font-medium">Dashboard</span>
            </Link>

            <Link
              to="/admin/inventory"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                location.pathname === '/admin/inventory'
                  ? 'bg-[#C49B66] text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">📦</span>
              <span className="text-sm font-medium">Inventory</span>
            </Link>

            <Link
              to="/admin/recent-orders"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center justify-between rounded-lg px-4 py-3 transition-colors ${
                location.pathname === '/admin/recent-orders'
                  ? 'bg-[#C49B66] text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="w-5 text-center text-lg" aria-hidden="true">🧾</span>
                <span className="text-sm font-medium">Recent Orders</span>
              </span>
              {unverifiedCount > 0 && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-900">
                  {unverifiedCount}
                </span>
              )}
            </Link>

            <Link
              to="/admin/admin-page"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                location.pathname === '/admin/admin-page'
                  ? 'bg-[#C49B66] text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span className="w-5 text-center text-lg" aria-hidden="true">🛡️</span>
              <span className="text-sm font-medium">Admins</span>
            </Link>
          </nav>
        </div>

        <div className="border-t border-gray-800 p-5 lg:p-6">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('adminToken');
              window.location.href = '/login';
            }}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-2 text-sm text-gray-400 transition-colors hover:bg-gray-800/60 hover:text-white"
          >
            <span aria-hidden="true">↪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ================= MAIN CONTENT ================= */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8 lg:p-10">
        <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 animate-in fade-in duration-300">
          {/* Top Header */}
          <header className="mb-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#B08A58]">
                TheAnasWatchCo. / Admin
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                Recent Orders
              </h2>
            </div>

            <div className="flex items-center gap-3 self-start rounded-full border border-slate-100 bg-white px-3 py-1.5 shadow-2xs sm:self-auto sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <div className="text-left sm:text-right order-2 sm:order-1">
                <p className="text-sm font-bold leading-tight text-slate-900">Anas</p>
                <p className="text-xs text-slate-500">Store administrator</p>
              </div>
              <div className="order-1 sm:order-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C49B66]/30 bg-[#C49B66]/20 font-serif text-base font-bold text-[#C49B66] sm:h-10 sm:w-10 sm:text-lg">
                A
              </div>
            </div>
          </header>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Confirmed Revenue
              </p>
              <h4 className="mt-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                PKR {totalRevenue.toLocaleString()}
              </h4>
              <p className="mt-1 text-xs text-slate-400">COD &amp; Verified Easypaisa</p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Payment Verification
              </p>
              <h4 className="mt-2 font-serif text-2xl font-bold text-amber-600 sm:text-3xl">
                {unverifiedCount}
              </h4>
              <p className="mt-1 text-xs text-slate-400">Awaiting WhatsApp slip check</p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:col-span-2 sm:p-6 lg:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Orders / Products
              </p>
              <h4 className="mt-2 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
                {totalOrdersCount} <span className="text-base font-normal text-slate-400">/ {totalProducts} items</span>
              </h4>
              <p className="mt-1 text-xs text-slate-400">All orders &amp; active inventory</p>
            </div>
          </div>

          {/* Recent Orders Section */}
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Order History
              </h3>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: `All (${orders.length})` },
                  { key: 'UNVERIFIED', label: `Awaiting Slip (${unverifiedCount})` },
                  { key: 'VERIFIED', label: 'Easypaisa Verified' },
                  { key: 'COD', label: 'COD' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPaymentFilter(tab.key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      paymentFilter === tab.key
                        ? 'bg-[#1C2020] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ================= MOBILE CARD LIST (< 768px) ================= */}
            <div className="space-y-3 md:hidden">
              {isLoading ? (
                <p className="py-10 text-center text-sm text-slate-400">Loading orders...</p>
              ) : error ? (
                <p className="py-10 text-center text-sm text-rose-500">Failed to load orders.</p>
              ) : filteredOrders.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No orders in this filter.</p>
              ) : (
                filteredOrders.map((order) => {
                  const orderId = order._id || order.id;
                  const isExpanded = expandedRowId === orderId;
                  const isActionLoading = actionLoadingId === orderId;
                  const normalizedStatus = (order.orderStatus || order.status || 'pending').toLowerCase();
                  const isCompleted =
                    normalizedStatus === 'completed' || normalizedStatus === 'delivered';

                  const { isEasypaisa, isVerified, needsVerification } = getPaymentMeta(order);

                  const firstItem = order.items?.[0];
                  const productData = firstItem?.productId;
                  const imageUrl = getImageUrl(firstItem);
                  const isMultiple = order.items?.length > 1;

                  const customerName =
                    order.name || order.user?.name || order.address?.name || 'Guest User';
                  const email = order.email || order.user?.email || 'No email provided';
                  const phone = extractPhone(order);

                  const fullAddress =
                    typeof order.address === 'object' && order.address !== null
                      ? `${order.address.street || ''}${
                          order.address.city ? `, ${order.address.city}` : ''
                        }`.trim() || 'No full address provided'
                      : order.address || 'No full address provided';

                  return (
                    <div
                      key={orderId}
                      className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs"
                    >
                      <div
                        onClick={() => toggleRow(orderId)}
                        className="cursor-pointer p-4 transition-colors active:bg-slate-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-600">
                              #ORD-{order._id ? order._id.slice(-8).toUpperCase() : order.id}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {/* Payment Badge */}
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                isEasypaisa
                                  ? isVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-700'
                                  : 'border-slate-200 bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isEasypaisa
                                ? isVerified
                                  ? 'Easypaisa ✓'
                                  : 'Easypaisa • Unverified'
                                : 'COD'}
                            </span>

                            <svg
                              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 9l-7 7-7-7"
                              />
                            </svg>
                          </div>
                        </div>

                        {/* Product + Customer Summary */}
                        <div className="mt-3 flex items-center gap-3">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={productData?.productName || 'Product'}
                              className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                              onError={(e) => (e.target.style.display = 'none')}
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                              Img
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {productData?.productName || 'Unknown Watch'}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {customerName}
                              {isMultiple && (
                                <span className="ml-1.5 rounded bg-[#C49B66]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#B08A58]">
                                  +{order.items.length - 1} more
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Footer: Total + Action Buttons */}
                        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-slate-400">
                              Total
                            </p>
                            <p className="text-sm font-bold text-slate-900">
                              Rs. {Number(order.totalAmount || order.price || 0).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {needsVerification ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isActionLoading}
                                  onClick={(e) => handleVerifyPayment(e, orderId)}
                                  className="inline-flex min-h-[36px] items-center rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-amber-400 disabled:opacity-50"
                                >
                                  {isActionLoading ? '...' : 'Verify Slip'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isActionLoading}
                                  onClick={(e) => handleDeleteOrder(e, orderId)}
                                  className="inline-flex min-h-[36px] items-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : !isCompleted ? (
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={(e) => handleCompleteOrder(e, orderId)}
                                className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {isActionLoading ? 'Updating...' : 'Complete'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={(e) => handleDeleteOrder(e, orderId)}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50"
                              >
                                {isActionLoading ? 'Deleting...' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Mobile Expanded Drawer */}
                      {isExpanded && (
                        <div className="border-t border-slate-200 border-l-4 border-l-[#C49B66] bg-[#F8F9FA] p-4 space-y-4">
                          <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Shipping Destination
                            </h4>
                            <p className="mt-1 text-xs font-semibold text-slate-800">
                              {customerName}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                              {fullAddress}
                            </p>
                          </div>

                          <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Customer Contact
                            </h4>
                            <p className="mt-1 break-all text-xs text-slate-600">
                              <span className="font-medium text-slate-800">Email:</span> {email}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              <span className="font-medium text-slate-800">Phone:</span> {phone}
                            </p>
                          </div>

                          <div>
                            <h4 className="border-t border-slate-200 pt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Items in this order
                            </h4>
                            <div className="mt-2 space-y-2">
                              {order.items?.map((item, index) => {
                                const itemProductData = item.productId;
                                const itemImgUrl = getImageUrl(item);

                                return (
                                  <div
                                    key={index}
                                    className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5"
                                  >
                                    {itemImgUrl ? (
                                      <img
                                        src={itemImgUrl}
                                        alt="product"
                                        className="h-10 w-10 shrink-0 rounded-md border border-slate-100 object-cover"
                                        onError={(e) => (e.target.style.display = 'none')}
                                      />
                                    ) : (
                                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-100 bg-slate-50 text-[10px] text-slate-400">
                                        Img
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-xs font-semibold text-slate-900">
                                        {itemProductData?.productName || 'Unknown Watch'}
                                      </p>
                                      <div className="mt-0.5 flex items-center justify-between text-[11px]">
                                        <span className="text-slate-500">
                                          Qty: {item.quantity || 1}
                                        </span>
                                        <span className="font-bold text-[#C49B66]">
                                          Rs.{' '}
                                          {Number(
                                            item.price || itemProductData?.price || 0
                                          ).toLocaleString()}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* ================= TABLET & DESKTOP TABLE (>= 768px) ================= */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-100 md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Order ID
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Customer
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Product
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Amount
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Payment
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Order Status
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Date
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 lg:px-5 lg:py-4">
                      Actions
                    </th>
                    <th className="px-3 py-3.5 text-right lg:px-4 lg:py-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-sm text-slate-400">
                        Loading orders...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-sm text-rose-500">
                        Failed to load orders.
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-sm text-slate-400">
                        No orders in this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => {
                      const orderId = order._id || order.id;
                      const isExpanded = expandedRowId === orderId;
                      const isActionLoading = actionLoadingId === orderId;
                      const normalizedStatus = (
                        order.orderStatus ||
                        order.status ||
                        'pending'
                      ).toLowerCase();
                      const isCompleted =
                        normalizedStatus === 'completed' || normalizedStatus === 'delivered';

                      const { isEasypaisa, isVerified, needsVerification } = getPaymentMeta(order);

                      const firstItem = order.items?.[0];
                      const productData = firstItem?.productId;
                      const imageUrl = getImageUrl(firstItem);
                      const isMultiple = order.items?.length > 1;

                      const customerName =
                        order.name || order.user?.name || order.address?.name || 'Guest User';
                      const email = order.email || order.user?.email || 'No email provided';
                      const phone = extractPhone(order);

                      const fullAddress =
                        typeof order.address === 'object' && order.address !== null
                          ? `${order.address.street || ''}${
                              order.address.city ? `, ${order.address.city}` : ''
                            }`.trim() || 'No full address provided'
                          : order.address || 'No full address provided';

                      return (
                        <Fragment key={orderId}>
                          <tr
                            onClick={() => toggleRow(orderId)}
                            className={`group cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50/70 ${
                              isExpanded ? 'bg-slate-50/50' : ''
                            }`}
                          >
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-slate-600 lg:px-5 lg:py-4">
                              #ORD-{order._id ? order._id.slice(-8).toUpperCase() : order.id}
                            </td>

                            <td className="max-w-[140px] truncate px-4 py-3.5 font-medium text-gray-600 lg:max-w-[160px] lg:px-5">
                              {customerName}
                            </td>

                            <td className="px-4 py-3.5 lg:px-5 lg:py-4">
                              <div className="flex items-center gap-3">
                                {imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={productData?.productName || 'Product'}
                                    className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover"
                                    onError={(e) => (e.target.style.display = 'none')}
                                  />
                                ) : (
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                                    Img
                                  </div>
                                )}
                                <div className="flex flex-col">
                                  <span className="max-w-[120px] truncate font-medium text-slate-900 lg:max-w-[150px]">
                                    {productData?.productName || 'Unknown Watch'}
                                  </span>
                                  {isMultiple && (
                                    <span className="mt-0.5 w-fit rounded-md bg-[#C49B66]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#B08A58]">
                                      +{order.items.length - 1} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900 lg:px-5 lg:py-4">
                              Rs. {Number(order.totalAmount || order.price || 0).toLocaleString()}
                            </td>

                            {/* Payment Status Column */}
                            <td className="whitespace-nowrap px-4 py-3.5 lg:px-5 lg:py-4">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                                  isEasypaisa
                                    ? isVerified
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                      : 'border-amber-200 bg-amber-50 text-amber-700'
                                    : 'border-slate-200 bg-slate-100 text-slate-700'
                                }`}
                              >
                                {isEasypaisa
                                  ? isVerified
                                    ? 'Easypaisa • Verified'
                                    : 'Easypaisa • Unverified'
                                  : 'COD'}
                              </span>
                            </td>

                            {/* Order Status Column */}
                            <td className="whitespace-nowrap px-4 py-3.5 lg:px-5 lg:py-4">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                                  isCompleted
                                    ? 'border-emerald-100 bg-emerald-50 text-emerald-600'
                                    : needsVerification
                                    ? 'border-amber-100 bg-amber-50 text-amber-600'
                                    : 'border-sky-100 bg-sky-50 text-sky-700'
                                }`}
                              >
                                {needsVerification
                                  ? 'Awaiting Slip'
                                  : order.orderStatus || order.status || 'Pending'}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3.5 text-sm text-slate-500 lg:px-5 lg:py-4">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })
                                : 'N/A'}
                            </td>

                            {/* Action Buttons */}
                            <td className="whitespace-nowrap px-4 py-3.5 text-right lg:px-5 lg:py-4">
                              <div className="inline-flex items-center gap-2">
                                {needsVerification ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isActionLoading}
                                      onClick={(e) => handleVerifyPayment(e, orderId)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-amber-400 disabled:opacity-50"
                                    >
                                      {isActionLoading ? '...' : 'Verify Slip'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isActionLoading}
                                      onClick={(e) => handleDeleteOrder(e, orderId)}
                                      className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : !isCompleted ? (
                                  <button
                                    type="button"
                                    disabled={isActionLoading}
                                    onClick={(e) => handleCompleteOrder(e, orderId)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {isActionLoading ? 'Updating...' : 'Complete'}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isActionLoading}
                                    onClick={(e) => handleDeleteOrder(e, orderId)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50"
                                  >
                                    {isActionLoading ? 'Deleting...' : 'Delete'}
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="px-3 py-3.5 text-right lg:px-4 lg:py-4">
                              <svg
                                className={`inline-block h-5 w-5 text-slate-400 transition-transform duration-300 ease-in-out ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </td>
                          </tr>

                          {/* EXPANDABLE DETAILS ROW */}
                          <tr>
                            <td colSpan={9} className="border-none p-0">
                              <div
                                className={`grid transition-all duration-300 ease-in-out ${
                                  isExpanded
                                    ? 'grid-rows-[1fr] opacity-100'
                                    : 'grid-rows-[0fr] opacity-0'
                                }`}
                              >
                                <div className="overflow-hidden bg-[#F8F9FA] shadow-inner">
                                  <div className="border-l-4 border-[#C49B66] p-5 lg:p-8">
                                    <div className="mb-6 flex flex-col gap-6 md:flex-row md:gap-12 lg:mb-8 lg:gap-16">
                                      <div className="flex-1">
                                        <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 lg:mb-3">
                                          Shipping Destination
                                        </h4>
                                        <p className="mb-1 font-medium text-slate-800">
                                          {customerName}
                                        </p>
                                        <p className="max-w-sm text-sm leading-relaxed text-slate-600">
                                          {fullAddress}
                                        </p>
                                      </div>

                                      <div className="flex-1">
                                        <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 lg:mb-3">
                                          Customer Contact
                                        </h4>
                                        <div className="space-y-2 text-sm">
                                          <p className="flex items-start gap-2 break-all text-slate-600">
                                            <span className="w-12 shrink-0 font-medium text-slate-800">
                                              Email:
                                            </span>
                                            {email}
                                          </p>
                                          <p className="flex items-center gap-2 text-slate-600">
                                            <span className="w-12 shrink-0 font-medium text-slate-800">
                                              Phone:
                                            </span>
                                            {phone}
                                          </p>
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <h4 className="mb-3 border-t border-slate-200 pt-5 text-[11px] font-bold uppercase tracking-wider text-slate-400 lg:pt-6">
                                        Items in this order
                                      </h4>
                                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
                                        {order.items?.map((item, index) => {
                                          const itemProductData = item.productId;
                                          const itemImgUrl = getImageUrl(item);

                                          return (
                                            <div
                                              key={index}
                                              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:gap-4"
                                            >
                                              {itemImgUrl ? (
                                                <img
                                                  src={itemImgUrl}
                                                  alt="product"
                                                  className="h-12 w-12 shrink-0 rounded-lg border border-slate-100 object-cover"
                                                  onError={(e) => (e.target.style.display = 'none')}
                                                />
                                              ) : (
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 text-[10px] text-slate-400">
                                                  Img
                                                </div>
                                              )}
                                              <div className="min-w-0 flex-1 flex flex-col">
                                                <span className="truncate text-sm font-semibold text-slate-900">
                                                  {itemProductData?.productName || 'Unknown Watch'}
                                                </span>
                                                <div className="mt-1 flex items-center justify-between">
                                                  <span className="text-xs font-medium text-slate-500">
                                                    Qty: {item.quantity || 1}
                                                  </span>
                                                  <span className="text-xs font-bold text-[#C49B66]">
                                                    Rs.{' '}
                                                    {Number(
                                                      item.price || itemProductData?.price || 0
                                                    ).toLocaleString()}
                                                  </span>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RecentOrders;