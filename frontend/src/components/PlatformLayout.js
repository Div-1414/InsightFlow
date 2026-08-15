import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import PlatformSidebar from './PlatformSidebar';
import PlatformNavbar from './PlatformNavbar';
import AppFooter from './AppFooter';
import SkeletonLoader from './SkeletonLoader';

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
    /* Warm cream background matching landing page */
    background: #FFFCF5;
    position: relative;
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
`;

const PlatformLayout = () => {
  return (
    <div className="pf-layout-root">
      <style>{styles}</style>
      <PlatformSidebar />
      <div className="pf-layout-main">
        <PlatformNavbar />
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

export default PlatformLayout;
