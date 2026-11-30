import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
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
  return (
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
      </Route>
    </Routes>
  );
}

export default App;