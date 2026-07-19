import { Routes, Route, Navigate } from 'react-router-dom';
import type { ReactElement } from 'react';
import { AdminAuthProvider, useAdminAuth } from './AdminAuthContext';
import AdminLayout from './components/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Orders from './pages/Orders';
import OrderTracking from './pages/OrderTracking';
import Customers from './pages/Customers';
import { ToastProvider } from './components/Toast';
import PromoCodes from './pages/PromoCodes';
import BundleOffers from './pages/BundleOffers';
import HomepageEditor from './pages/HomepageEditor';
import FAQManager from './pages/FAQManager';
import SiteSettings from './pages/SiteSettings';
import LoyaltySettings from './pages/LoyaltySettings';
import MediaLibrary from './pages/MediaLibrary';

function ProtectedRoute({ children }: { children: ReactElement }) {
  const { session, isAdmin, loading } = useAdminAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-zinc-500 font-mono text-sm">
        Checking session...
      </div>
    );
  }
  if (!session || !isAdmin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function AdminApp() {
  return (
    <ToastProvider>
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="products"        element={<Products />} />
          <Route path="categories"      element={<Categories />} />
          <Route path="orders"          element={<Orders />} />
          <Route path="tracking"        element={<OrderTracking />} />
          <Route path="customers"       element={<Customers />} />
          <Route path="promo-codes"     element={<PromoCodes />} />
          <Route path="bundle-offers"   element={<BundleOffers />} />
          <Route path="homepage"        element={<HomepageEditor />} />
          <Route path="faqs"            element={<FAQManager />} />
          <Route path="site-settings"   element={<SiteSettings />} />
          <Route path="loyalty"         element={<LoyaltySettings />} />
          <Route path="media"           element={<MediaLibrary />} />
          <Route path="*"               element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
    </ToastProvider>
  );
}
