import React, { useEffect, useState } from 'react';
import { Trash2, Edit2, TrendingUp, FileText, IndianRupee } from 'lucide-react';
import { Customer, getCustomers, deleteCustomer, updateCustomer } from '../utils/customerManager';
import { Invoice } from '../types/invoice';
import '../css/styles.css';

interface CustomerDashboardProps {
  customers: Customer[];
  invoices: Invoice[];
  onSelectCustomer: (customer: Customer) => void;
  onEditCustomer?: (customer: Customer) => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  customers,
  invoices,
  onSelectCustomer,
  onEditCustomer,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatedCustomers, setUpdatedCustomers] = useState<Customer[]>(customers);

  useEffect(() => {
    setUpdatedCustomers(customers);
  }, [customers]);

  const handleDelete = (id: string) => {
    if (deleteCustomer(id)) {
      setUpdatedCustomers(updatedCustomers.filter(c => c.id !== id));
      setConfirmDeleteId(null);
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return date.toLocaleDateString('en-IN');
  };

  if (updatedCustomers.length === 0) {
    return (
      <div className="customer-empty-state">
        <div className="customer-empty-icon">👥</div>
        <h2>No saved customers yet</h2>
        <p>Save invoices to automatically build your customer database</p>
        <p className="customer-empty-hint">
          Each unique buyer will be saved as a reusable customer preset
        </p>
      </div>
    );
  }

  return (
    <div className="customer-dashboard">
      <div className="customer-dashboard-header">
        <h2>Your Customers ({updatedCustomers.length})</h2>
        <div className="customer-dashboard-stats">
          <div className="customer-stat">
            <FileText size={18} />
            <span>{invoices.length} invoices</span>
          </div>
          <div className="customer-stat">
            <IndianRupee size={18} />
            <span>₹{(invoices.reduce((sum, inv) => sum + inv.summary.grand_total, 0) / 100000).toFixed(1)}L total</span>
          </div>
        </div>
      </div>

      <div className="customer-grid">
        {updatedCustomers.map((customer) => (
          <div key={customer.id} className="customer-card">
            <div className="customer-card-header">
              <div>
                <h3>{customer.name}</h3>
                {customer.gstin && <p className="customer-card-gstin">{customer.gstin}</p>}
              </div>
              <button
                type="button"
                className="customer-card-close"
                onClick={() => setConfirmDeleteId(customer.id)}
                title="Delete customer"
              >
                ✕
              </button>
            </div>

            {confirmDeleteId === customer.id ? (
              <div className="customer-card-confirm-delete">
                <p>Delete "{customer.name}"?</p>
                <div className="customer-card-confirm-buttons">
                  <button
                    type="button"
                    className="btn-confirm-delete"
                    onClick={() => handleDelete(customer.id)}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="btn-cancel-delete"
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="customer-card-contact">
                  {customer.email && (
                    <div>
                      <span className="label">Email</span>
                      <span>{customer.email}</span>
                    </div>
                  )}
                  {customer.phone && (
                    <div>
                      <span className="label">Phone</span>
                      <span>{customer.phone}</span>
                    </div>
                  )}
                </div>

                <div className="customer-card-stats">
                  <div className="stat">
                    <FileText size={16} />
                    <div>
                      <span className="stat-value">{customer.totalInvoices}</span>
                      <span className="stat-label">Invoices</span>
                    </div>
                  </div>
                  <div className="stat">
                    <TrendingUp size={16} />
                    <div>
                      <span className="stat-value">{formatCurrency(customer.totalRevenue)}</span>
                      <span className="stat-label">Revenue</span>
                    </div>
                  </div>
                </div>

                <div className="customer-card-footer">
                  <span className="last-used">Last: {formatDate(customer.lastUsed)}</span>
                  <div className="customer-card-actions">
                    {onEditCustomer && (
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => onEditCustomer(customer)}
                        title="Edit customer"
                      >
                        <Edit2 size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-action"
                      onClick={() => onSelectCustomer(customer)}
                    >
                      Load
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
