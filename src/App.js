import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.css';
import './App.css';
import './admin.css';
import './rtl.css';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { FavoritesProvider } from './context/FavoritesContext';
import NavBar from "./components/NavBar";
import CartDrawer from './components/CartDrawer';
import RequireAuth from './components/RequireAuth';
import Footer from './components/Footer';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import { ADMIN_ROLES } from './config/roles';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminComingSoon from './pages/admin/AdminComingSoon';
import AdminMenu from './pages/admin/AdminMenu';
import AdminProductForm from './pages/admin/AdminProductForm';
import CategoryManager from './pages/admin/CategoryManager';
import AdminOrders from './pages/admin/AdminOrders';
import AdminOrderDetails from './pages/admin/AdminOrderDetails';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminCustomerDetails from './pages/admin/AdminCustomerDetails';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminSettings from './pages/admin/AdminSettings';
import { faTicket, faStar } from '@fortawesome/free-solid-svg-icons';
import AuthChoice from './pages/AuthChoice';
// Importing pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import OffersPage from './pages/OffersPage';
import MenuPage from './pages/MenuPage';
import ContactPage from './pages/ContactPage';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Account from './pages/Account';
import OverviewPage from './pages/account/OverviewPage';
import ProfilePage from './pages/account/ProfilePage';
import SecurityPage from './pages/account/SecurityPage';
import PaymentsPage from './pages/account/PaymentsPage';
import AddressesPage from './pages/account/AddressesPage';
import OrdersSection from './pages/account/OrdersSection';
import FavoritesSection from './pages/account/FavoritesSection';
import SettingsPage from './pages/account/SettingsPage';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import Addresses from './pages/Addresses';
import Favorites from './pages/Favorites';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmation from './pages/OrderConfirmation';
import NotFound from './pages/NotFound';

// Public chrome (navbar, cart drawer, footer) is hidden inside the admin area
// so the dashboard stays clean and focused.
function PublicTopChrome({ isScrolled }) {
  const location = useLocation();
  const hidden = location.pathname.startsWith('/admin');

  if (hidden) return null;

  return (
    <>
      <NavBar isScrolled={isScrolled} />
      <CartDrawer />
    </>
  );
}

function PublicBottomChrome({ showMoveToTop, onMoveToTop }) {
  const location = useLocation();
  const { t } = useTranslation();
  const hidden = location.pathname.startsWith('/admin');

  if (hidden) return null;

  return (
    <>
      {showMoveToTop && (
        <button
          id="moveToTopBtn"
          title={t('nav.moveToTop.title')}
          aria-label={t('nav.moveToTop.title')}
          onClick={onMoveToTop}
        >
          {t('nav.moveToTop.label')}
        </button>
      )}
      <Footer />
    </>
  );
}

function App() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showMoveToTop, setShowMoveToTop] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    // The storefront has a sticky nav and a back-to-top button; both appear
    // once the page has scrolled past the hero. A fixed threshold keeps this
    // working on every page without depending on a hero element's height.
    const isPastHero = () => window.pageYOffset > 120;

    const handleScroll = () => {
      const scrolled = isPastHero();
      setIsScrolled(scrolled);
      setShowMoveToTop(scrolled);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AuthProvider>
      <ToastProvider>
        <FavoritesProvider>
          <CartProvider>
            <Router>
              <PublicTopChrome isScrolled={isScrolled} />
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/offers" element={<OffersPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<AuthChoice />} />
                <Route path="/login/customer" element={<Login />}/>
                <Route path="/register/customer"element={<Register />}/>
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/account" element={
                  <RequireAuth title={t('common.guard.manageProfile')}>
                    <Account />
                  </RequireAuth>
                }>
                  <Route index element={<OverviewPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="security" element={<SecurityPage />} />
                  <Route path="payments" element={<PaymentsPage />} />
                  <Route path="addresses" element={<AddressesPage />} />
                  <Route path="orders" element={<OrdersSection />} />
                  <Route path="favorites" element={<FavoritesSection />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="/orders" element={
                  <RequireAuth title={t('common.guard.viewOrders')}>
                    <Orders />
                  </RequireAuth>
                } />
                {/* A single order opens for its owner (signed in) or for the
                    guest who placed it, through the tracking token issued at
                    checkout. The page resolves which credential applies and
                    shows a sign-in prompt when it has neither, so it is not
                    wrapped in RequireAuth. */}
                <Route path="/orders/:id" element={<OrderDetails />} />
                <Route path="/addresses" element={
                  <RequireAuth title={t('common.guard.manageAddresses')}>
                    <Addresses />
                  </RequireAuth>
                } />
                <Route path="/favorites" element={
                  <RequireAuth title={t('common.guard.viewFavorites')}>
                    <Favorites />
                  </RequireAuth>
                } />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-confirmation" element={<OrderConfirmation />} />

                {/* Admin login stays outside the guarded /admin route so the
                    existing owner/admin can sign in when signed out. There is
                    no public owner/admin registration route: owner access is
                    provisioned by the restaurant owner, never self-service. */}
                <Route path="/admin/login" element={<Login adminMode />} />

                <Route
                  path="/admin"
                  element={
                    <RoleProtectedRoute roles={ADMIN_ROLES}>
                      <AdminLayout />
                    </RoleProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="orders/:id" element={<AdminOrderDetails />} />
                  <Route path="menu" element={<AdminMenu />} />
                  <Route path="menu/new" element={<AdminProductForm />} />
                  <Route path="menu/categories" element={<CategoryManager />} />
                  <Route path="menu/:id/edit" element={<AdminProductForm />} />
                  <Route path="customers" element={<AdminCustomers />} />
                  <Route path="customers/:id" element={<AdminCustomerDetails />} />
                  <Route
                    path="coupons"
                    element={
                      <AdminComingSoon
                        icon={faTicket}
                        title={t('common.comingSoon.couponsTitle')}
                        description={t('common.comingSoon.couponsDescription')}
                      />
                    }
                  />
                  <Route
                    path="reviews"
                    element={
                      <AdminComingSoon
                        icon={faStar}
                        title={t('common.comingSoon.reviewsTitle')}
                        description={t('common.comingSoon.reviewsDescription')}
                      />
                    }
                  />
                  <Route path="analytics" element={<AdminAnalytics />} />
                  <Route path="settings" element={<AdminSettings />} />
                </Route>

                {/* Catch-all: an unknown URL gets an explanation and a way
                    back instead of an empty page. */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              <PublicBottomChrome
                showMoveToTop={showMoveToTop}
                onMoveToTop={scrollToTop}
              />
            </Router>
          </CartProvider>
        </FavoritesProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
