import React from 'react';

const SkeletonLoader = ({ count = 4 }) => {
  return (
    <div className="row g-3">
      {Array.from({ length: count }).map((_, i) => (
        <div className="col-md-6 col-lg-4 col-xl-3" key={i}>
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '16px' }}>
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="rounded-circle me-3" style={{ width: '48px', height: '48px', background: '#e2e8f0' }}></div>
                <div className="w-75">
                  <div className="bg-secondary bg-opacity-25 rounded mb-2" style={{ height: '12px', width: '60%' }}></div>
                  <div className="bg-secondary bg-opacity-25 rounded" style={{ height: '24px', width: '40%' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkeletonLoader;
