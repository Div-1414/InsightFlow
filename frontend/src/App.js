import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { InsightDialogProvider } from './components/ui/InsightDialog';


import ProtectedRoute from './components/ProtectedRoute';
import PlatformLayout from './components/PlatformLayout';
import CompanyLayout from './components/CompanyLayout';
import PlatformLogin from './pages/PlatformLogin';
import CompanyLogin from './pages/CompanyLogin';
import BlockedPage from './pages/BlockedPage';
import ForbiddenPage from './pages/ForbiddenPage';
import NotFoundPage from './pages/NotFoundPage';
import UpgradeRequired from './pages/UpgradeRequired';
import FeatureRoute from './components/FeatureRoute';
import CompanySuspended from './pages/CompanySuspended';
import Error500 from './pages/Error500';
import LandingPage from './pages/landing/LandingPage';
import OurServices from './pages/landing/OurServices';
import AboutPage from './pages/landing/AboutPage';
import ContactPage from './pages/landing/ContactPage';
import PricingPage from './pages/landing/PricingPage';
import './App.css';

// ── Platform Owner pages (lazy-loaded for code splitting) ─────────────────────
const PlatformOwnerDashboard = lazy(() => import('./pages/PlatformOwnerDashboard'));
const CompanyManagement = lazy(() => import('./pages/CompanyManagement'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const PricingManagement = lazy(() => import('./pages/PricingManagement'));
const SubscriptionManagement = lazy(() => import('./pages/SubscriptionManagement'));
const PaymentManagement = lazy(() => import('./pages/PaymentManagement'));
const RevenueDashboard = lazy(() => import('./pages/RevenueDashboard'));
const UpgradeRequests = lazy(() => import('./pages/UpgradeRequests'));
const TrialRequests = lazy(() => import('./pages/TrialRequests'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Reports = lazy(() => import('./pages/Reports'));
const PlatformReports = lazy(() => import('./pages/PlatformReports'));
const Settings = lazy(() => import('./pages/Settings'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AuditLogs = lazy(() => import('./pages/AuditLogs'));
const EmailLogs = lazy(() => import('./pages/EmailLogs'));
const PlatformTickets = lazy(() => import('./pages/PlatformTickets'));
const PlatformSeatManagement = lazy(() => import('./pages/PlatformSeatManagement'));
const PlatformInquiries = lazy(() => import('./pages/PlatformInquiries'));
const CompanyTickets = lazy(() => import('./pages/CompanyTickets'));
const TicketDetail = lazy(() => import('./pages/TicketDetail'));

// ── Company pages (lazy-loaded) ───────────────────────────────────────────────
const CompanyDashboard = lazy(() => import('./pages/CompanyDashboard'));
const InventoryDashboard = lazy(() => import('./pages/InventoryDashboard'));
const TreasuryDashboard = lazy(() => import('./pages/TreasuryDashboard'));
const SuiteTreasuryDashboard = lazy(() => import('./pages/SuiteTreasuryDashboard'));
const Products = lazy(() => import('./pages/Products'));
const Suppliers = lazy(() => import('./pages/Suppliers'));
const StockMovements = lazy(() => import('./pages/StockMovements'));
const AnalyticsDashboard = lazy(() => import('./pages/AnalyticsDashboard'));
const BusinessAdvisor = lazy(() => import('./pages/BusinessAdvisor'));
const AdvisorGuide    = lazy(() => import('./pages/AdvisorGuide'));    // Sprint 19.3
const Datasets = lazy(() => import('./pages/Datasets'));
const Forecasts = lazy(() => import('./pages/Forecasts'));
const CompanySubscription = lazy(() => import('./pages/CompanySubscription'));
const CompanyBranding = lazy(() => import('./pages/CompanyBranding'));
const Categories = lazy(() => import('./pages/Categories'));
const Purchases = lazy(() => import('./pages/Purchases'));
const Warehouses = lazy(() => import('./pages/Warehouses'));
const WarehouseTransfers = lazy(() => import('./pages/WarehouseTransfers'));
const Customers = lazy(() => import('./pages/Customers'));
const Sales = lazy(() => import('./pages/Sales'));
const SalesDashboard = lazy(() => import('./pages/SalesDashboard'));
const InvoiceView = lazy(() => import('./pages/InvoiceView'));
const Announcements = lazy(() => import('./pages/Announcements'));
const PlatformAnnouncements = lazy(() => import('./pages/PlatformAnnouncements'));

const Spinner = () => (
  <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

const withSuspense = (Component) => (
  <Suspense fallback={<Spinner />}>
    <Component />
  </Suspense>
);

function App() {
  return (
    <AuthProvider>

      <InsightDialogProvider>
        <NotificationProvider>
          <ThemeProvider>
            <Router>
              <Suspense fallback={<Spinner />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/services" element={<OurServices />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/platform/login" element={<PlatformLogin />} />
                  <Route path="/company/login" element={<CompanyLogin />} />
                  <Route path="/login" element={<Navigate to="/company/login" replace />} />

                  {/* ── ERROR PAGES ─────────────────────────────────────── */}
                  <Route path="/blocked" element={<BlockedPage />} />
                  <Route path="/forbidden" element={<ForbiddenPage />} />
                  <Route path="/upgrade-required" element={<UpgradeRequired />} />
                  <Route path="/company-suspended" element={<CompanySuspended />} />
                  <Route path="/error" element={<Error500 />} />

                  {/* ── PLATFORM OWNER ROUTES ───────────────────────────── */}
                  <Route path="/platform" element={
                    <ProtectedRoute allowedRoles={['platform_owner']}>
                      <PlatformLayout />
                    </ProtectedRoute>
                  }>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard"        element={withSuspense(PlatformOwnerDashboard)} />
                    <Route path="companies"        element={withSuspense(CompanyManagement)} />
                    <Route path="users"            element={withSuspense(UserManagement)} />
                    <Route path="subscriptions"    element={withSuspense(SubscriptionManagement)} />
                    <Route path="pricing"          element={withSuspense(PricingManagement)} />
                    <Route path="upgrade-requests" element={withSuspense(UpgradeRequests)} />
                    <Route path="trial-requests"   element={withSuspense(TrialRequests)} />
                    <Route path="payments"         element={withSuspense(PaymentManagement)} />
                    <Route path="revenue"          element={withSuspense(RevenueDashboard)} />
                    <Route path="notifications"    element={withSuspense(Notifications)} />
                    <Route path="announcements"    element={withSuspense(PlatformAnnouncements)} />
                    <Route path="email-logs"       element={withSuspense(EmailLogs)} />
                    <Route path="audit-logs"       element={withSuspense(AuditLogs)} />
                    <Route path="seat-requests"    element={withSuspense(PlatformSeatManagement)} />
                    <Route path="support-tickets"  element={withSuspense(PlatformTickets)} />
                    <Route path="support-tickets/:id"  element={withSuspense(TicketDetail)} />
                    <Route path="inquiries"        element={withSuspense(PlatformInquiries)} />
                    <Route path="reports"          element={withSuspense(PlatformReports)} />
                    <Route path="settings"         element={withSuspense(Settings)} />
                    <Route path="profile"          element={withSuspense(ProfilePage)} />
                  </Route>

                  {/* ── COMPANY ROUTES ──────────────────────────────────── */}
                  <Route path="/company" element={
                    <ProtectedRoute allowedRoles={['company_admin', 'company_employee']}>
                      <CompanyLayout />
                    </ProtectedRoute>
                  }>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard"      element={withSuspense(CompanyDashboard)} />
                    
                    {/* Inventory Module */}
                    <Route element={<FeatureRoute requiredFeature="inventory" />}>
                      <Route path="inventory"      element={withSuspense(InventoryDashboard)} />
                      <Route path="categories"     element={withSuspense(Categories)} />
                      <Route path="products"       element={withSuspense(Products)} />
                      <Route path="suppliers"      element={withSuspense(Suppliers)} />
                      <Route path="purchases"      element={withSuspense(Purchases)} />
                      <Route path="warehouses"          element={withSuspense(Warehouses)} />
                      <Route path="warehouse-transfers" element={withSuspense(WarehouseTransfers)} />
                      <Route path="stock-movements"      element={withSuspense(StockMovements)} />
                    </Route>

                    {/* Basic Business Treasury (InsightFlow Core Only) */}
                    <Route element={<FeatureRoute requiredFeature="inventory_treasury" />}>
                      <Route path="treasury"       element={withSuspense(TreasuryDashboard)} />
                    </Route>

                    {/* Business Suite Treasury (InsightFlow Business Suite Only) */}
                    <Route element={<FeatureRoute requiredFeature="suite_treasury" />}>
                      <Route path="suite-treasury" element={withSuspense(SuiteTreasuryDashboard)} />
                    </Route>

                    {/* AI Business Advisor — Sprint 19.3: guide shares the same access gate */}
                    <Route element={<FeatureRoute requiredFeature="business_advisor" />}>
                      <Route path="advisor"       element={withSuspense(BusinessAdvisor)} />
                      <Route path="advisor-guide" element={withSuspense(AdvisorGuide)} />
                    </Route>

                    {/* Analytics Module */}
                    <Route element={<FeatureRoute requiredFeature="analytics" />}>
                      <Route path="analytics"      element={withSuspense(AnalyticsDashboard)} />
                      <Route path="datasets"       element={withSuspense(Datasets)} />
                      <Route path="forecasts"      element={withSuspense(Forecasts)} />
                    </Route>

                    {/* Reports Module */}
                    <Route element={<FeatureRoute requiredFeature="reports" />}>
                      <Route path="reports"        element={withSuspense(Reports)} />
                    </Route>

                    {/* Sales Module */}
                    <Route element={<FeatureRoute requiredFeature="inventory" />}>
                      <Route path="sales-dashboard" element={withSuspense(SalesDashboard)} />
                      <Route path="customers"       element={withSuspense(Customers)} />
                      <Route path="sales"           element={withSuspense(Sales)} />
                      <Route path="sales/:id/invoice" element={withSuspense(InvoiceView)} />
                    </Route>

                    <Route path="notifications"  element={withSuspense(Notifications)} />
                    <Route path="announcements"  element={withSuspense(Announcements)} />
                    <Route path="users"          element={withSuspense(UserManagement)} />
                    <Route path="audit-logs"     element={withSuspense(AuditLogs)} />
                    <Route path="branding"       element={withSuspense(CompanyBranding)} />
                    <Route path="settings"       element={withSuspense(Settings)} />
                    <Route path="profile"        element={withSuspense(ProfilePage)} />
                    <Route path="subscription"   element={withSuspense(CompanySubscription)} />
                    <Route path="support-tickets"  element={withSuspense(CompanyTickets)} />
                    <Route path="support-tickets/:id"  element={withSuspense(TicketDetail)} />
                  </Route>

                  {/* ── CATCH ALL ───────────────────────────────────────── */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </Router>
            <ToastContainer 
                position="top-right" 
                autoClose={3000} 
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="colored"
            />
          </ThemeProvider>
        </NotificationProvider>
      </InsightDialogProvider>
    </AuthProvider>
  );
}

export default App;
