import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/user/login');
      return;
    }

    // Real-time listener for orders
    const q = query(
      collection(db, 'carts'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    
    let isFirstLoad = true;
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const ordersData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Show notification on updates (not on first load)
      if (!isFirstLoad) {
        const completedOrders = ordersData.filter(o => o.status === 'completed');
        if (completedOrders.length > orders.filter(o => o.status === 'completed').length) {
          showNotification('✅ Order status updated! An order has been completed.');
        }
      }
      
      setOrders(ordersData);
      setLoading(false);
      isFirstLoad = false;
    }, (error) => {
      console.error('Error fetching orders:', error);
      setLoading(false);
    });

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, [navigate]);

  const showNotification = (message) => {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      padding: 20px 30px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4);
      z-index: 10000;
      font-weight: 600;
      font-size: 16px;
      animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notification.remove(), 300);
    }, 4000);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/user/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const getStatusStyle = (status) => {
    const styles = {
      pending: { backgroundColor: '#fff3cd', color: '#856404', text: 'Pending Review' },
      approved: { backgroundColor: '#d4edda', color: '#155724', text: 'Approved' },
      completed: { backgroundColor: '#d1ecf1', color: '#0c5460', text: 'Completed' },
      rejected: { backgroundColor: '#f8d7da', color: '#721c24', text: 'Rejected' }
    };
    return styles[status] || styles.pending;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loading}>Loading your order history...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.navContent}>
          <h1 style={styles.navTitle}>Government Ration Shop</h1>
          <div style={styles.navButtons}>
            <button onClick={() => navigate('/user/dashboard')} style={styles.navButton}>
              Shop Now
            </button>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={styles.pageHeader}>
          <h2 style={styles.pageTitle}>Order History</h2>
          <div style={styles.realtimeBadge}>
            <span style={styles.realtimeDot}></span>
            Live Updates
          </div>
        </div>
        
        {orders.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyEmoji}>📦</div>
            <h3 style={styles.emptyTitle}>No Orders Yet</h3>
            <p style={styles.emptyText}>
              You haven't placed any orders. Start shopping to see your orders here.
            </p>
            <button onClick={() => navigate('/user/dashboard')} style={styles.shopButton}>
              Start Shopping
            </button>
          </div>
        ) : (
          <div style={styles.ordersContainer}>
            {orders.map(order => {
              const totalAmount = order.items.reduce(
                (sum, item) => sum + (item.quantity * item.price), 
                0
              );
              const statusInfo = getStatusStyle(order.status);

              return (
                <div key={order.id} style={styles.orderCard}>
                  <div style={styles.orderHeader}>
                    <div>
                      <h3 style={styles.orderTitle}>
                        Order #{order.id.substring(0, 8).toUpperCase()}
                      </h3>
                      <p style={styles.orderDate}>{formatDate(order.createdAt)}</p>
                    </div>
                    <div style={{
                      ...styles.statusBadge,
                      backgroundColor: statusInfo.backgroundColor,
                      color: statusInfo.color
                    }}>
                      {statusInfo.text}
                    </div>
                  </div>

                  <div style={styles.orderItems}>
                    {order.items.map((item, index) => (
                      <div key={index} style={styles.orderItem}>
                        <span style={styles.orderItemEmoji}>{item.image}</span>
                        <div style={styles.orderItemInfo}>
                          <div style={styles.orderItemName}>{item.name}</div>
                          <div style={styles.orderItemDetails}>
                            {item.quantity} {item.unit} × ₹{item.price}
                          </div>
                        </div>
                        <div style={styles.orderItemPrice}>
                          ₹{item.quantity * item.price}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={styles.orderFooter}>
                    <div style={styles.orderTotal}>
                      <span style={styles.totalLabel}>Total:</span>
                      <span style={styles.totalAmount}>₹{Math.round(totalAmount * 0.9)}</span>
                    </div>
                    {order.paymentType && (
                      <div style={styles.paymentInfo}>
                        Payment: <strong>{order.paymentType}</strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5'
  },
  loadingContainer: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5'
  },
  loading: {
    fontSize: '20px',
    color: '#666',
    fontWeight: '600'
  },
  navbar: {
    backgroundColor: '#667eea',
    color: 'white',
    padding: '20px 0',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
  },
  navContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  navTitle: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700'
  },
  navButtons: {
    display: 'flex',
    gap: '15px'
  },
  navButton: {
    padding: '10px 20px',
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600'
  },
  logoutButton: {
    padding: '10px 20px',
    backgroundColor: '#ff4757',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600'
  },
  content: {
    maxWidth: '1000px',
    margin: '40px auto',
    padding: '0 20px'
  },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
    flexWrap: 'wrap',
    gap: '15px'
  },
  pageTitle: {
    fontSize: '32px',
    fontWeight: '700',
    color: '#333',
    margin: 0
  },
  realtimeBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600'
  },
  realtimeDot: {
    width: '8px',
    height: '8px',
    backgroundColor: '#22c55e',
    borderRadius: '50%',
    boxShadow: '0 0 8px rgba(34, 197, 94, 0.6)',
    animation: 'pulse 2s infinite'
  },
  emptyState: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '60px 40px',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  emptyEmoji: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  emptyTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '10px'
  },
  emptyText: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '30px'
  },
  shopButton: {
    padding: '15px 40px',
    backgroundColor: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  ordersContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  orderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px',
    paddingBottom: '20px',
    borderBottom: '2px solid #f0f0f0'
  },
  orderTitle: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#333',
    margin: '0 0 8px 0'
  },
  orderDate: {
    fontSize: '14px',
    color: '#666',
    margin: 0
  },
  statusBadge: {
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '14px',
    fontWeight: '600'
  },
  orderItems: {
    marginBottom: '20px'
  },
  orderItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '15px',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    marginBottom: '10px'
  },
  orderItemEmoji: {
    fontSize: '28px',
    marginRight: '15px'
  },
  orderItemInfo: {
    flex: 1
  },
  orderItemName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px'
  },
  orderItemDetails: {
    fontSize: '14px',
    color: '#666'
  },
  orderItemPrice: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#667eea'
  },
  orderFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '20px',
    borderTop: '2px solid #f0f0f0'
  },
  orderTotal: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  totalLabel: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#666'
  },
  totalAmount: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#667eea'
  },
  paymentInfo: {
    fontSize: '14px',
    color: '#666'
  }
};

export default OrderHistory;