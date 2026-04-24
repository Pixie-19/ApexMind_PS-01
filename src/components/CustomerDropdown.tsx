import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Customer, getRecentCustomers, searchCustomers } from '../utils/customerManager';
import '../css/styles.css';

interface CustomerDropdownProps {
  onSelect: (customer: Customer) => void;
  currentValue?: string; // Current buyer name to show in button
}

export const CustomerDropdown: React.FC<CustomerDropdownProps> = ({ onSelect, currentValue }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Customer[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load recent customers on mount
  useEffect(() => {
    setSuggestions(getRecentCustomers(10));
  }, []);

  // Update suggestions based on search
  useEffect(() => {
    if (searchQuery.trim()) {
      setSuggestions(searchCustomers(searchQuery));
    } else {
      setSuggestions(getRecentCustomers(10));
    }
  }, [searchQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleSelect = (customer: Customer) => {
    onSelect(customer);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div ref={dropdownRef} className="customer-dropdown-wrapper">
      <button
        type="button"
        className="customer-dropdown-trigger"
        onClick={() => setIsOpen(!isOpen)}
        title="Load a saved customer"
      >
        <span className="customer-dropdown-label">
          {currentValue && currentValue !== '' ? `Load: ${currentValue}` : 'Load customer'}
        </span>
        <ChevronDown size={16} className={`customer-dropdown-chevron ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <div className="customer-dropdown-menu">
          <input
            type="text"
            className="customer-dropdown-search"
            placeholder="Search by name, GSTIN, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />

          <div className="customer-dropdown-list">
            {suggestions.length === 0 ? (
              <div className="customer-dropdown-empty">
                {searchQuery ? 'No matching customers' : 'No saved customers yet'}
              </div>
            ) : (
              suggestions.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  className="customer-dropdown-item"
                  onClick={() => handleSelect(customer)}
                >
                  <div className="customer-dropdown-item-name">{customer.name}</div>
                  <div className="customer-dropdown-item-meta">
                    {customer.gstin && <span>{customer.gstin}</span>}
                    {customer.email && <span>{customer.email}</span>}
                  </div>
                  {customer.totalInvoices > 0 && (
                    <div className="customer-dropdown-item-stats">
                      {customer.totalInvoices} invoices
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
