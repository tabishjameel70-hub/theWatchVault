import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import axios from 'axios';

const NAV_ITEMS = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/admin/inventory', label: 'Inventory', icon: '📦' },
    { to: '/admin/recent-orders', label: 'Recent Orders', icon: '🛍️' },
    { to: '/admin/admin-page', label: 'Admins', icon: '🛡️' },
];

export default function ChangePassword() {
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [email, setEmail] = useState('');
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const getAuthConfig = () => {
        const token = localStorage.getItem('adminToken');
        if (!token) return null;
        return {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        };
    };

    const fetchAdminData = async () => {
        const config = getAuthConfig();
        if (!config) {
            setError('Authentication token is missing. Please log in.');
            return;
        }

        try {
            setLoading(true);
            setError('');
            const response = await axios.get(
                `${import.meta.env.VITE_API_URL}/api/admin-page`,
                config
            );
            const rawData = response.data?.data || response.data;
            const admin = Array.isArray(rawData) ? rawData[0] : rawData;

            if (admin?.email) {
                setEmail(admin.email);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load admin details.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdminData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (newPassword.length < 6) {
            setError('New password must be at least 6 characters long.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('New passwords do not match.');
            return;
        }

        const config = getAuthConfig();
        if (!config) {
            setError('Authentication token is missing. Please log in.');
            return;
        }

        try {
            setSubmitting(true);
            // Data goes 2nd, config (headers) goes 3rd
            await axios.put(
                `${import.meta.env.VITE_API_URL}/api/change-password`,
                { oldPassword, newPassword },
                config
            );
            setSuccess('Admin password updated successfully.');
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update password.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        navigate('/admin/login');
    };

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
                                Admin Security
                            </h2>
                            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                                Update administrator password credentials.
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

                    {/* Form Section */}
                    <section className="flex-1 px-4 py-6 sm:px-6 md:px-8 lg:px-10 lg:py-7">
                        <div className="max-w-lg rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
                            <div className="mb-5">
                                <p className="text-xs uppercase tracking-[0.16em] text-[#B08A58]">
                                    Credentials
                                </p>
                                <h3 className="mt-1 font-serif text-lg font-bold text-gray-900 sm:text-xl">
                                    Change Password
                                </h3>
                                <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                                    Verify your current password to set a new one.
                                </p>
                            </div>

                            {error && (
                                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 sm:text-sm">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs text-green-700 sm:text-sm">
                                    {success}
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label
                                        htmlFor="email"
                                        className="mb-1.5 block text-xs font-medium text-gray-600"
                                    >
                                        Admin Email
                                    </label>
                                    <input
                                        id="email"
                                        name="email"
                                        value={email}
                                        readOnly
                                        type="email"
                                        placeholder="admin@theanaswatchco.shop"
                                        className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-base text-gray-500 outline-none sm:text-sm"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="oldPassword"
                                        className="mb-1.5 block text-xs font-medium text-gray-600"
                                    >
                                        Current Password *
                                    </label>
                                    <input
                                        id="oldPassword"
                                        name="oldPassword"
                                        value={oldPassword}
                                        onChange={(e) => setOldPassword(e.target.value)}
                                        disabled={loading || submitting}
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        required
                                        className="w-full rounded-lg border border-gray-200 p-2.5 text-base outline-none transition focus:border-[#C49B66] focus:ring-2 focus:ring-[#C49B66]/15 disabled:bg-gray-50 sm:text-sm"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="newPassword"
                                        className="mb-1.5 block text-xs font-medium text-gray-600"
                                    >
                                        New Password *
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="newPassword"
                                            name="newPassword"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            disabled={loading || submitting}
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="••••••••"
                                            required
                                            className="w-full rounded-lg border border-gray-200 p-2.5 pr-16 text-base outline-none transition focus:border-[#C49B66] focus:ring-2 focus:ring-[#C49B66]/15 disabled:bg-gray-50 sm:text-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            className="absolute inset-y-0 right-3 flex items-center text-xs font-medium text-gray-500 hover:text-gray-800"
                                        >
                                            {showPassword ? 'Hide' : 'Show'}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="confirmPassword"
                                        className="mb-1.5 block text-xs font-medium text-gray-600"
                                    >
                                        Confirm New Password *
                                    </label>
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        disabled={loading || submitting}
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        required
                                        className="w-full rounded-lg border border-gray-200 p-2.5 text-base outline-none transition focus:border-[#C49B66] focus:ring-2 focus:ring-[#C49B66]/15 disabled:bg-gray-50 sm:text-sm"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading || submitting}
                                    className="mt-2 min-h-[44px] w-full rounded-lg bg-[#C49B66] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B08A58] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {submitting ? 'Updating...' : 'Change Password'}
                                </button>
                            </form>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}