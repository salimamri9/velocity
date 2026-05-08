import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
}

const Select: React.FC<SelectProps> = ({ value, onChange, options, placeholder = 'Select...', className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(o => o.value === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <style>{`
        .neo-select {
          position: relative;
          min-width: 150px;
          font-family: 'DM Sans', sans-serif;
        }

        .neo-select-trigger {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 14px;
          background: linear-gradient(145deg, #ffffff 0%, #f8f7f5 100%);
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04), 
                      inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }

        .neo-select-trigger:hover {
          background: linear-gradient(145deg, #ffffff 0%, #ffffff 100%);
          border-color: rgba(224, 122, 95, 0.3);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08),
                      inset 0 1px 0 rgba(255, 255, 255, 1);
          transform: translateY(-1px);
        }

        .neo-select-trigger.open {
          border-color: #e07a5f;
          box-shadow: 0 4px 20px rgba(224, 122, 95, 0.15),
                      0 0 0 3px rgba(224, 122, 95, 0.1);
        }

        .neo-select-value {
          font-size: 13px;
          font-weight: 500;
          color: #1a1a2e;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .neo-select-value.placeholder {
          color: #9a948c;
        }

        .neo-select-icon {
          color: #6b6572;
          transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          flex-shrink: 0;
        }

        .neo-select-trigger.open .neo-select-icon {
          transform: rotate(180deg);
          color: #e07a5f;
        }

        .neo-select-dropdown {
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          right: 0;
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 14px;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.12),
                      0 4px 12px rgba(0, 0, 0, 0.08);
          z-index: 1000;
          overflow: hidden;
          opacity: 0;
          visibility: hidden;
          transform: translateY(-8px) scale(0.96);
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .neo-select-dropdown.open {
          opacity: 1;
          visibility: visible;
          transform: translateY(0) scale(1);
        }

        .neo-select-options {
          max-height: 240px;
          overflow-y: auto;
          padding: 6px;
        }

        .neo-select-options::-webkit-scrollbar {
          width: 6px;
        }

        .neo-select-options::-webkit-scrollbar-track {
          background: transparent;
        }

        .neo-select-options::-webkit-scrollbar-thumb {
          background: #d5cdc4;
          border-radius: 3px;
        }

        .neo-select-option {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px;
          font-size: 13px;
          color: #1a1a2e;
          cursor: pointer;
          border-radius: 8px;
          transition: all 0.15s ease;
        }

        .neo-select-option:hover {
          background: linear-gradient(135deg, #faf9f7 0%, #f5f3f0 100%);
        }

        .neo-select-option.selected {
          background: linear-gradient(135deg, rgba(224, 122, 95, 0.1) 0%, rgba(224, 122, 95, 0.05) 100%);
          color: #e07a5f;
          font-weight: 600;
        }

        .neo-select-option.selected:hover {
          background: linear-gradient(135deg, rgba(224, 122, 95, 0.15) 0%, rgba(224, 122, 95, 0.08) 100%);
        }

        .neo-select-check {
          color: #e07a5f;
          opacity: 0;
          transform: scale(0.5);
          transition: all 0.2s ease;
        }

        .neo-select-option.selected .neo-select-check {
          opacity: 1;
          transform: scale(1);
        }
      `}</style>
      <div ref={ref} className={`neo-select ${className}`}>
        <div 
          className={`neo-select-trigger ${isOpen ? 'open' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className={`neo-select-value ${!selectedOption ? 'placeholder' : ''}`}>
            {selectedOption?.label || placeholder}
          </span>
          <ChevronDown size={16} className="neo-select-icon" />
        </div>
        <div className={`neo-select-dropdown ${isOpen ? 'open' : ''}`}>
          <div className="neo-select-options">
            {options.map((option) => (
              <div
                key={option.value}
                className={`neo-select-option ${value === option.value ? 'selected' : ''}`}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                <Check size={14} className="neo-select-check" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default Select;
