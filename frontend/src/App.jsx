import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import './App.css';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FeaturedCollection from './components/FeaturedCollection';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';
import AdminInventory from './components/AdminInventory';
import AdminProductEdit from './components/AdminProductEdit';
import ProductDetails from './components/Productdetails';
import Checkout from './components/checkout';
import Footer from './components/Footer';
import OrderSuccess from './components/Ordersuccess';
import RecentOrders from './components/Recentorders';
import Contact from './components/contact';
import Login from './components/Login';
import Signup from './components/sigin';
import Shopcollection from './components/Shopcollection';
import AdminPage from './components/adminpage';
import ChangePassword from './components/changePassword';

const FirstVisitSplash = ({ onFinish }) => {
  const [visible, setVisible] = useState(() => {
    return !sessionStorage.getItem('watchVaultVisited');
  });
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) {
      onFinish?.();
      return;
    }

    document.body.style.overflow = 'hidden';

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 1500);

    const removeTimer = setTimeout(() => {
      sessionStorage.setItem('watchVaultVisited', 'true');
      document.body.style.overflow = '';
      setVisible(false);
      onFinish?.();
    }, 2250);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
      document.body.style.overflow = '';
    };
  }, [visible, onFinish]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#1C2020] px-6 text-center transition-all duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
        exiting ? '-translate-y-full opacity-95' : 'translate-y-0 opacity-100'
      }`}
    >
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#C49B66] animate-fade-up">
        Horology &amp; Heritage
      </p>

      <h1 className="font-serif text-3xl font-semibold uppercase text-white sm:text-5xl animate-logo-reveal">
        The Watch Vault
      </h1>

      <div className="mt-5 h-[1.5px] w-28 bg-gradient-to-r from-transparent via-[#C49B66] to-transparent animate-gold-line" />
    </div>
  );
};

const ProtectedAdminRoute = () => {
  const token = localStorage.getItem('adminToken');
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('adminToken');
      return <Navigate to="/admin/login" replace />;
    }
  } catch {
    localStorage.removeItem('adminToken');
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
};

function App() {
  const location = useLocation();
  const lenisRef = useRef(null);
  const [splashFinished, setSplashFinished] = useState(() =>
    Boolean(sessionStorage.getItem('watchVaultVisited'))
  );

  const isAdminRoute = location.pathname.startsWith('/admin');

  // Initialize Lenis smooth scroll on storefront routes only
  useEffect(() => {
    if (isAdminRoute) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;

    if (!splashFinished) {
      lenis.stop();
    }

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdminRoute]);

  // Unlock Lenis once the intro splash finishes
  useEffect(() => {
    if (splashFinished && lenisRef.current) {
      lenisRef.current.start();
    }
  }, [splashFinished]);

  // Reset scroll position cleanly on route change
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  return (
    <>
      <FirstVisitSplash onFinish={() => setSplashFinished(true)} />

      <div key={location.pathname} className="animate-page-enter">
        <Routes>
          {/* Customer Storefront Routes */}
          <Route
            path="/"
            element={
              <>
                <Navbar />
                <Hero />
                <FeaturedCollection />
                <Footer />
              </>
            }
          />
          <Route path="/shop-collection" element={<Shopcollection />} />
          <Route path="/product-details/:id" element={<ProductDetails />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Public Admin Login Route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/inventory" element={<AdminInventory />} />
            <Route path="/admin/products/:id" element={<AdminProductEdit />} />
            <Route path="/admin/recent-orders" element={<RecentOrders />} />
            <Route path="/admin/admin-page" element={<AdminPage />} />
            <Route path="/admin/changepassword" element={<ChangePassword />} />
          </Route>
        </Routes>
      </div>
    </>
  );
}

export default App;