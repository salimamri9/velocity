import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTEXT
// ─────────────────────────────────────────────────────────────────────────────
const ToastContext = createContext<ToastContextType | null>(null);

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

// ─────────────────────────────────────────────────────────────────────────────
// INDIVIDUAL TOAST COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const ToastItem: React.FC<{ toast: Toast; onRemove: () => void }> = ({ toast, onRemove }) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const duration = toast.duration || 4000;
    const exitTimer = setTimeout(() => setIsExiting(true), duration - 300);
    const removeTimer = setTimeout(onRemove, duration);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [toast.duration, onRemove]);

  const icons = {
    success: <CheckCircle size={20} />,
    error: <AlertCircle size={20} />,
    warning: <AlertTriangle size={20} />,
    info: <Info size={20} />,
  };

  return (
    <div className={`toast-item toast-${toast.type} ${isExiting ? 'toast-exit' : ''}`}>
      <div className="toast-icon">{icons[toast.type]}</div>
      <div className="toast-content">
        <div className="toast-title">{toast.title}</div>
        {toast.message && <div className="toast-message">{toast.message}</div>}
      </div>
      <button className="toast-close" onClick={() => { setIsExiting(true); setTimeout(onRemove, 300); }}>
        <X size={16} />
      </button>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER
// ─────────────────────────────────────────────────────────────────────────────
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((title: string, message?: string) => {
    addToast({ type: 'success', title, message });
  }, [addToast]);

  const error = useCallback((title: string, message?: string) => {
    addToast({ type: 'error', title, message, duration: 6000 });
  }, [addToast]);

  const warning = useCallback((title: string, message?: string) => {
    addToast({ type: 'warning', title, message, duration: 5000 });
  }, [addToast]);

  const info = useCallback((title: string, message?: string) => {
    addToast({ type: 'info', title, message });
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, warning, info }}>
      {children}
      <div className="toast-container">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={() => removeToast(toast.id)} />
        ))}
      </div>
      <style>{`
        .toast-container {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 10000;
          display: flex;
          flex-direction: column;
          gap: 12px;
          pointer-events: none;
        }

        .toast-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px 20px;
          min-width: 320px;
          max-width: 450px;
          background: linear-gradient(145deg, rgba(30, 32, 45, 0.98), rgba(25, 27, 38, 0.98));
          border-radius: 12px;
          box-shadow: 
            0 8px 32px rgba(0, 0, 0, 0.4),
            0 2px 8px rgba(0, 0, 0, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          pointer-events: auto;
          animation: toastSlideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          transform-origin: top right;
        }

        .toast-exit {
          animation: toastSlideOut 0.3s cubic-bezier(0.4, 0, 1, 1) forwards;
        }

        @keyframes toastSlideIn {
          from {
            opacity: 0;
            transform: translateX(100%) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes toastSlideOut {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(100%) scale(0.9);
          }
        }

        .toast-icon {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
        }

        .toast-success .toast-icon {
          background: rgba(52, 211, 153, 0.15);
          color: #34d399;
        }

        .toast-error .toast-icon {
          background: rgba(248, 113, 113, 0.15);
          color: #f87171;
        }

        .toast-warning .toast-icon {
          background: rgba(251, 191, 36, 0.15);
          color: #fbbf24;
        }

        .toast-info .toast-icon {
          background: rgba(96, 165, 250, 0.15);
          color: #60a5fa;
        }

        .toast-content {
          flex: 1;
          min-width: 0;
        }

        .toast-title {
          font-weight: 600;
          font-size: 14px;
          color: #ffffff;
          margin-bottom: 2px;
        }

        .toast-message {
          font-size: 13px;
          color: rgba(255, 255, 255, 0.65);
          line-height: 1.4;
        }

        .toast-close {
          flex-shrink: 0;
          background: none;
          border: none;
          padding: 4px;
          color: rgba(255, 255, 255, 0.4);
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
        }

        .toast-close:hover {
          color: rgba(255, 255, 255, 0.8);
          background: rgba(255, 255, 255, 0.1);
        }

        /* Progress bar */
        .toast-item::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          height: 3px;
          border-radius: 0 0 12px 12px;
          animation: toastProgress 4s linear forwards;
        }

        .toast-success::after {
          background: linear-gradient(90deg, #34d399, #10b981);
        }

        .toast-error::after {
          background: linear-gradient(90deg, #f87171, #ef4444);
        }

        .toast-warning::after {
          background: linear-gradient(90deg, #fbbf24, #f59e0b);
        }

        .toast-info::after {
          background: linear-gradient(90deg, #60a5fa, #3b82f6);
        }

        @keyframes toastProgress {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }

        /* Mobile */
        @media (max-width: 480px) {
          .toast-container {
            top: auto;
            bottom: 20px;
            right: 12px;
            left: 12px;
          }

          .toast-item {
            min-width: 0;
            width: 100%;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
