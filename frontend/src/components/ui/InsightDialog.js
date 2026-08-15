import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const InsightDialogContext = createContext();

export const useDialog = () => {
  const context = useContext(InsightDialogContext);
  if (!context) {
    throw new Error('useDialog must be used within an InsightDialogProvider');
  }
  return context;
};

export const InsightDialogProvider = ({ children }) => {
  const [dialogs, setDialogs] = useState([]);

  // Base function to show a dialog
  const showDialog = useCallback((options) => {
    return new Promise((resolve) => {
      const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
      const dialog = {
        id,
        ...options,
        resolve: (val) => {
          setDialogs((prev) => prev.filter((d) => d.id !== id));
          resolve(val);
        },
      };
      setDialogs((prev) => [...prev, dialog]);
    });
  }, []);

  const showConfirm = useCallback((options) => {
    return showDialog({
      type: 'confirm',
      primaryLabel: 'Confirm',
      secondaryLabel: 'Cancel',
      ...options,
    });
  }, [showDialog]);

  const showDanger = useCallback((options) => {
    return showDialog({
      type: 'danger',
      primaryLabel: 'Delete',
      secondaryLabel: 'Cancel',
      ...options,
    });
  }, [showDialog]);

  const showSuccess = useCallback((options) => {
    return showDialog({
      type: 'success',
      primaryLabel: 'OK',
      ...options,
    });
  }, [showDialog]);

  const showWarning = useCallback((options) => {
    return showDialog({
      type: 'warning',
      primaryLabel: 'OK',
      ...options,
    });
  }, [showDialog]);

  const showError = useCallback((options) => {
    return showDialog({
      type: 'error',
      primaryLabel: 'Close',
      ...options,
    });
  }, [showDialog]);

  const showInfo = useCallback((options) => {
    return showDialog({
      type: 'info',
      primaryLabel: 'OK',
      ...options,
    });
  }, [showDialog]);

  const showPrompt = useCallback((options) => {
    return showDialog({
      type: 'prompt',
      primaryLabel: 'Submit',
      secondaryLabel: 'Cancel',
      inputType: 'text', // text, textarea, email, number, password, select
      options: [], // for select
      defaultValue: '',
      ...options,
    });
  }, [showDialog]);

  const showLoading = useCallback((options) => {
    let dialogId = null;
    const p = new Promise((resolve) => {
        const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
        dialogId = id;
        const dialog = {
          id,
          type: 'loading',
          ...options,
          resolve: () => {
            setDialogs((prev) => prev.filter((d) => d.id !== id));
            resolve();
          },
        };
        setDialogs((prev) => [...prev, dialog]);
    });
    
    // Return a close function so the caller can manually close the loading dialog
    return {
        promise: p,
        close: () => {
             setDialogs((prev) => {
                 const d = prev.find(x => x.id === dialogId);
                 if (d) d.resolve();
                 return prev.filter(x => x.id !== dialogId);
             });
        }
    };
  }, []);


  return (
    <InsightDialogContext.Provider
      value={{
        showDialog,
        showConfirm,
        showDanger,
        showSuccess,
        showWarning,
        showError,
        showInfo,
        showPrompt,
        showLoading
      }}
    >
      {children}
      {dialogs.map((dialog) => (
        <InsightDialogRenderer key={dialog.id} dialog={dialog} />
      ))}
    </InsightDialogContext.Provider>
  );
};

// Internal Component to render the dialog based on its type
const InsightDialogRenderer = ({ dialog }) => {
  const [inputValue, setInputValue] = useState(dialog.defaultValue || '');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Focus trapping and ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
         if (dialog.type !== 'loading') {
             dialog.resolve(dialog.type === 'prompt' ? null : false);
         }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [dialog]);

  const getIcon = () => {
    if (dialog.icon) return dialog.icon;
    switch (dialog.type) {
      case 'success': return <i className="fa-solid fa-circle-check fa-3x" style={{ color: '#10B981' }}></i>;
      case 'error':
      case 'danger': return <i className="fa-solid fa-triangle-exclamation fa-3x" style={{ color: '#EF4444' }}></i>;
      case 'warning': return <i className="fa-solid fa-circle-exclamation fa-3x" style={{ color: '#F59E0B' }}></i>;
      case 'info':
      case 'confirm':
      case 'prompt': return <i className="fa-solid fa-circle-info fa-3x" style={{ color: '#3B82F6' }}></i>;
      default: return null;
    }
  };

  const getIconBg = () => {
      switch (dialog.type) {
          case 'success': return 'rgba(16,185,129,0.1)';
          case 'error':
          case 'danger': return 'rgba(239,68,68,0.1)';
          case 'warning': return 'rgba(245,158,11,0.1)';
          default: return 'rgba(59,130,246,0.1)';
      }
  }

  const handlePrimaryClick = async () => {
    if (dialog.type === 'prompt') {
      if (dialog.inputType === 'email') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!inputValue || !emailRegex.test(inputValue)) {
              setError("Please enter a valid email address.");
              return;
          }
      }
      setIsSubmitting(true);
      // Optional async validation hook
      if (dialog.onValidate) {
          try {
              const isValid = await dialog.onValidate(inputValue);
              if (isValid !== true) {
                  setError(typeof isValid === 'string' ? isValid : "Validation failed");
                  setIsSubmitting(false);
                  return;
              }
          } catch (e) {
              setError(e.message || "Validation failed");
              setIsSubmitting(false);
              return;
          }
      }
      dialog.resolve(inputValue);
    } else {
      setIsSubmitting(true);
      dialog.resolve(true);
    }
  };

  const handleSecondaryClick = () => {
    dialog.resolve(dialog.type === 'prompt' ? null : false);
  };

  const handleBackdropClick = (e) => {
      if (e.target.id === `dialog-backdrop-${dialog.id}`) {
          if (dialog.closeOnBackdrop !== false && dialog.type !== 'loading') {
              handleSecondaryClick();
          }
      }
  };

  return (
    <div 
        id={`dialog-backdrop-${dialog.id}`}
        className="modal show d-block if-dialog-backdrop" 
        style={{ backgroundColor: 'rgba(31, 20, 8, 0.55)', backdropFilter: 'blur(8px)', zIndex: 1060 }}
        onClick={handleBackdropClick}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ animation: 'ifDialogIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <div className="modal-content border-0 shadow-lg if-dialog" style={{ borderRadius: '24px', overflow: 'hidden' }}>
          
          {dialog.type === 'loading' ? (
              <div className="modal-body p-5 text-center">
                  <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }} role="status">
                      <span className="visually-hidden">Loading...</span>
                  </div>
                  <h4 className="fw-bold mb-0">{dialog.title || 'Processing...'}</h4>
                  {dialog.description && <p className="text-muted mt-2 mb-0">{dialog.description}</p>}
              </div>
          ) : (
             <>
                <div className="modal-body p-4 text-center">
                    <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-4" style={{ width: '80px', height: '80px', background: getIconBg() }}>
                        {getIcon()}
                    </div>
                    <h4 className="fw-bold mb-2 text-dark">{dialog.title}</h4>
                    {dialog.description && <p className="text-muted mb-0">{dialog.description}</p>}
                    
                    {dialog.body && <div className="mt-3 text-start">{dialog.body}</div>}

                    {dialog.type === 'prompt' && (
                        <div className="mt-4 text-start">
                            {dialog.label && <label className="form-label small fw-bold text-dark">{dialog.label}</label>}
                            {dialog.inputType === 'textarea' ? (
                                <textarea 
                                    className={`form-control form-control-lg bg-light border-0 ${error ? 'is-invalid' : ''}`} 
                                    rows="3"
                                    value={inputValue}
                                    onChange={(e) => { setInputValue(e.target.value); setError(''); }}
                                    placeholder={dialog.placeholder}
                                    autoFocus
                                />
                            ) : dialog.inputType === 'select' ? (
                                <select
                                    className={`form-select form-select-lg bg-light border-0 ${error ? 'is-invalid' : ''}`}
                                    value={inputValue}
                                    onChange={(e) => { setInputValue(e.target.value); setError(''); }}
                                    autoFocus
                                >
                                    <option value="" disabled>{dialog.placeholder || '-- Select --'}</option>
                                    {dialog.options?.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <input 
                                    type={dialog.inputType || 'text'}
                                    className={`form-control form-control-lg bg-light border-0 ${error ? 'is-invalid' : ''}`} 
                                    value={inputValue}
                                    onChange={(e) => { setInputValue(e.target.value); setError(''); }}
                                    placeholder={dialog.placeholder}
                                    autoFocus
                                />
                            )}
                            {error && <div className="invalid-feedback d-block">{error}</div>}
                        </div>
                    )}
                </div>

                <div className="modal-footer border-0 px-4 pb-4 pt-0 d-flex justify-content-center gap-3 bg-transparent">
                    {(dialog.type === 'confirm' || dialog.type === 'danger' || dialog.type === 'prompt' || dialog.secondaryBtn) && (
                        <button 
                            type="button" 
                            className="btn btn-light rounded-pill fw-semibold px-4 py-2 flex-grow-1" 
                            onClick={handleSecondaryClick}
                            disabled={isSubmitting}
                        >
                            {dialog.secondaryLabel || 'Cancel'}
                        </button>
                    )}
                    <button 
                        type="button" 
                        className={`btn rounded-pill fw-semibold px-4 py-2 shadow-sm flex-grow-1 ${dialog.type === 'danger' ? 'btn-danger' : 'btn-primary'}`} 
                        onClick={handlePrimaryClick}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? <span className="spinner-border spinner-border-sm"></span> : (dialog.primaryLabel || 'OK')}
                    </button>
                </div>
             </>
          )}

        </div>
      </div>
    </div>
  );
};
