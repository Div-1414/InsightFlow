import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import CompanySidebar from './CompanySidebar';
import CompanyNavbar from './CompanyNavbar';
import AppFooter from './AppFooter';
import SkeletonLoader from './SkeletonLoader';

const STORAGE_KEY = 'insightflow_sidebar_collapsed';

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

  .pf-layout-root {
    display: flex;
    height: 100vh;
    overflow: hidden;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .pf-layout-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #FFFCF5;
    position: relative;
    min-width: 0;
    transition: margin-left 0.4s cubic-bezier(0.16,1,0.3,1);
  }

  /* Subtle ambient grid overlay on main content */
  .pf-layout-main::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(184,115,51,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(184,115,51,0.03) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
    z-index: 0;
  }

  .pf-layout-scroll {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 28px 28px 20px;
    position: relative;
    z-index: 1;
    scrollbar-width: thin;
    scrollbar-color: rgba(184,115,51,0.2) transparent;
  }
  .pf-layout-scroll::-webkit-scrollbar { width: 5px; }
  .pf-layout-scroll::-webkit-scrollbar-track { background: transparent; }
  .pf-layout-scroll::-webkit-scrollbar-thumb { background: rgba(184,115,51,0.2); border-radius: 4px; }

  /* Dark mode overrides */
  [data-bs-theme="dark"] .pf-layout-main {
    background: #0F0900;
  }
  [data-bs-theme="dark"] .pf-layout-main::before {
    background-image:
      linear-gradient(rgba(212,160,23,0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.04) 1px, transparent 1px);
  }
  
  @media (max-width: 991px) {
    .pf-mobile-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 999;
      animation: overlayFadeIn 0.25s ease;
    }
    @keyframes overlayFadeIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    .pf-sidebar {
      position: fixed; z-index: 1000; left: -260px;
      transition: left 0.35s cubic-bezier(0.16,1,0.3,1);
    }
    .pf-sidebar.mobile-open { left: 0; }
  }
`;

const CompanyLayout = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch { return false; }
  });

  // Persist collapse state
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, String(isCollapsed)); } catch {}
  }, [isCollapsed]);

  // Close mobile drawer on resize if screen becomes large
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 992) setIsMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ESC key closes mobile drawer
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && isMobileOpen) setIsMobileOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isMobileOpen]);

  // Prevent background scrolling when mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobileOpen]);

  const toggleMobileSidebar = () => setIsMobileOpen(!isMobileOpen);
  const toggleCollapse = useCallback(() => setIsCollapsed(prev => !prev), []);

  return (
    <div className="pf-layout-root">
      <style>{styles}</style>
      
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="pf-mobile-overlay d-lg-none" 
          onClick={() => setIsMobileOpen(false)}
          role="button"
          aria-label="Close navigation"
          tabIndex={-1}
        />
      )}

      <CompanySidebar 
        isMobileOpen={isMobileOpen} 
        setIsMobileOpen={setIsMobileOpen}
        isCollapsed={isCollapsed}
        toggleCollapse={toggleCollapse}
      />

      <div className="pf-layout-main">
        <CompanyNavbar toggleMobileSidebar={toggleMobileSidebar} />
        
        <main className="pf-layout-scroll" role="main">
          <Suspense fallback={<SkeletonLoader count={6} />}>
            <Outlet />
          </Suspense>
        </main>
        
        <AppFooter />
      </div>
    </div>
  );
};

export default CompanyLayout;
