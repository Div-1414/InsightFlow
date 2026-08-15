import React from 'react';
import { useTheme } from '../context/ThemeContext';

const AppFooter = () => {
  const { darkMode } = useTheme();

  return (
    <footer className={`py-3 px-4 text-center ${darkMode ? 'bg-dark text-white-50 border-top border-secondary' : 'bg-white text-muted border-top'}`} style={{ fontSize: '0.8rem' }}>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <span className="fw-bold">InsightFlow</span> v1.0.0 &nbsp;|&nbsp; © 2024 InsightFlow Technologies. All rights reserved.
        </div>
        <div className="d-flex gap-3">
          <a href="#" className={`text-decoration-none ${darkMode ? 'text-white-50' : 'text-muted'}`}>Support</a>
          <a href="#" className={`text-decoration-none ${darkMode ? 'text-white-50' : 'text-muted'}`}>Privacy</a>
          <a href="#" className={`text-decoration-none ${darkMode ? 'text-white-50' : 'text-muted'}`}>Terms</a>
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
