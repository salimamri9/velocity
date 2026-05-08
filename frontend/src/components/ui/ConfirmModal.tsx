import React, { useEffect, useCallback } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}) => {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const variantColors = {
    danger: { bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', btnBg: '#ef4444' },
    warning: { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', btnBg: '#f59e0b' },
    info: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', btnBg: '#3b82f6' },
  };

  const colors = variantColors[variant];

  return (
    <>
      <div className="confirm-modal-overlay" onClick={onClose} />
      <div className="confirm-modal">
        <button className="confirm-modal-close" onClick={onClose}>
          <X size={18} />
        </button>
        <div className="confirm-modal-icon" style={{ background: colors.bg, color: colors.color }}>
          <AlertTriangle size={24} />
        </div>
        <h3 className="confirm-modal-title">{title}</h3>
        <p className="confirm-modal-message">{message}</p>
        <div className="confirm-modal-actions">
          <button className="confirm-modal-cancel" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </button>
          <button
            className="confirm-modal-confirm"
            onClick={onConfirm}
            disabled={isLoading}
            style={{ background: colors.btnBg }}
          >
            {isLoading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
      <style>{`
        .confirm-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(4px);
          z-index: 9999;
          animation: fadeIn 0.2s ease;
        }

        .confirm-modal {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: linear-gradient(145deg, rgba(30, 32, 45, 0.98), rgba(25, 27, 38, 0.98));
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 32px;
          width: 90%;
          max-width: 420px;
          z-index: 10000;
          text-align: center;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          animation: modalSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: translate(-50%, -48%) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }

        .confirm-modal-close {
          position: absolute;
          top: 16px;
          right: 16px;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.4);
          cursor: pointer;
          padding: 4px;
          border-radius: 6px;
          transition: all 0.2s ease;
        }

        .confirm-modal-close:hover {
          color: rgba(255, 255, 255, 0.8);
          background: rgba(255, 255, 255, 0.1);
        }

        .confirm-modal-icon {
          width: 56px;
          height: 56px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
        }

        .confirm-modal-title {
          font-size: 18px;
          font-weight: 600;
          color: #ffffff;
          margin: 0 0 8px;
        }

        .confirm-modal-message {
          font-size: 14px;
          color: rgba(255, 255, 255, 0.6);
          line-height: 1.5;
          margin: 0 0 24px;
        }

        .confirm-modal-actions {
          display: flex;
          gap: 12px;
        }

        .confirm-modal-cancel,
        .confirm-modal-confirm {
          flex: 1;
          padding: 12px 20px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .confirm-modal-cancel {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.8);
        }

        .confirm-modal-cancel:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.12);
        }

        .confirm-modal-confirm {
          border: none;
          color: #ffffff;
        }

        .confirm-modal-confirm:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        .confirm-modal-confirm:disabled,
        .confirm-modal-cancel:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </>
  );
};

export default ConfirmModal;
