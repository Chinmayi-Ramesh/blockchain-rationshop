import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { collection, query, where, getDocs, updateDoc, doc, orderBy, onSnapshot } from 'firebase/firestore';

const GovDashboard = () => {
  const [searchEmail, setSearchEmail] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'pending', 'completed'
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, totalAmount: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/gov/login');
    }
  }, [navigate]);

  const calculateUserStats = (orders) => {
    let pending = 0;
    let completed = 0;
    let totalAmount = 0;

    orders.forEach(order => {
      if (order.status === 'pending') pending++;
      if (order.status === 'completed') {
        completed++;
        const orderTotal = order.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        totalAmount += Math.round(orderTotal * 0.9);
      }
    });

    setStats({ 
      total: orders.length, 
      pending, 
      completed, 
      totalAmount 
    });
  };

  const handleSearchUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSelectedUser(null);
    setUserOrders([]);
    setActiveTab('all');

    try {
      const usersQuery = query(
        collection(db, 'users'),
        where('email', '==', searchEmail.trim())
      );
      
      const usersSnapshot = await getDocs(usersQuery);
      
      if (usersSnapshot.empty) {
        alert('No user found with this email address');
        setLoading(false);
        return;
      }

      const userData = usersSnapshot.docs[0].data();
      const userId = usersSnapshot.docs[0].id;
      setSelectedUser({ id: userId, ...userData });

      // Set up real-time listener for this user's orders
      setupOrdersListener(userId);
      setLoading(false);
    } catch (error) {
      console.error('Error searching user:', error);
      alert('Error searching for user. Please try again.');
      setLoading(false);
    }
  };

  const setupOrdersListener = (userId) => {
    // Clean up previous listener if exists
    if (window.ordersUnsubscribe) {
      window.ordersUnsubscribe();
    }

    const ordersQuery = query(
      collection(db, 'carts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    // Set up real-time listener
    window.ordersUnsubscribe = onSnapshot(ordersQuery, (querySnapshot) => {
      const orders = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setUserOrders(orders);
      calculateUserStats(orders);
    }, (error) => {
      console.error('Error in orders listener:', error);
    });
  };

  const handleLogout = async () => {
    // Clean up listener on logout
    if (window.ordersUnsubscribe) {
      window.ordersUnsubscribe();
    }
    
    try {
      await signOut(auth);
      navigate('/gov/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Cleanup listener on component unmount
  useEffect(() => {
    return () => {
      if (window.ordersUnsubscribe) {
        window.ordersUnsubscribe();
      }
    };
  }, []);

  const getFilteredOrders = () => {
    if (activeTab === 'all') return userOrders;
    if (activeTab === 'pending') return userOrders.filter(o => o.status === 'pending');
    if (activeTab === 'completed') return userOrders.filter(o => o.status === 'completed');
    return userOrders;
  };

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.navContent}>
          <div style={styles.navLeft}>
            <span style={styles.navIcon}>🏛️</span>
            <h1 style={styles.navTitle}>Government Portal</h1>
          </div>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      </nav>

      <div style={styles.content}>
        {/* Search Section - Always Visible */}
        <div style={styles.searchSection}>
          <h2 style={styles.sectionTitle}>🔍 Search User by Email</h2>
          <p style={styles.searchSubtitle}>
            Enter a user's email to view their profile and complete order history
          </p>
          <form onSubmit={handleSearchUser} style={styles.searchForm}>
            <input
              type="email"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              placeholder="Enter user email address (e.g., user@example.com)"
              style={styles.searchInput}
              required
            />
            <button 
              type="submit" 
              style={loading ? {...styles.searchButton, ...styles.buttonDisabled} : styles.searchButton}
              disabled={loading}
            >
              {loading ? 'Searching...' : '🔍 Search User'}
            </button>
          </form>
        </div>

        {/* User Details and Orders - Show only after search */}
        {selectedUser ? (
          <>
            {/* User Statistics Cards */}
            <div style={styles.statsContainer}>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>📊</div>
                <div style={styles.statContent}>
                  <div style={styles.statValue}>{stats.total}</div>
                  <div style={styles.statLabel}>Total Orders</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>⏳</div>
                <div style={styles.statContent}>
                  <div style={styles.statValue}>{stats.pending}</div>
                  <div style={styles.statLabel}>Pending Orders</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>✅</div>
                <div style={styles.statContent}>
                  <div style={styles.statValue}>{stats.completed}</div>
                  <div style={styles.statLabel}>Completed Orders</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>💰</div>
                <div style={styles.statContent}>
                  <div style={styles.statValue}>₹{stats.totalAmount.toLocaleString()}</div>
                  <div style={styles.statLabel}>Total Revenue</div>
                </div>
              </div>
            </div>

            {/* User Profile Card */}
            <div style={styles.userInfo}>
              <div style={styles.userInfoHeader}>
                <h3 style={styles.userInfoTitle}>👤 User Information</h3>
                <div style={styles.realtimeBadge}>
                  <span style={styles.realtimeDot}></span>
                  Live Updates
                </div>
              </div>
              <div style={styles.userDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Name:</span>
                  <span style={styles.detailValue}>{selectedUser.name}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Email:</span>
                  <span style={styles.detailValue}>{selectedUser.email}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Phone:</span>
                  <span style={styles.detailValue}>{selectedUser.phone}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Address:</span>
                  <span style={styles.detailValue}>{selectedUser.address}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Member Since:</span>
                  <span style={styles.detailValue}>
                    {new Date(selectedUser.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Order History Section with Tabs */}
            <div style={styles.ordersSection}>
              <h3 style={styles.ordersSectionTitle}>📋 Order History</h3>
              
              {/* Order Filter Tabs */}
              <div style={styles.orderTabs}>
                <button
                  onClick={() => setActiveTab('all')}
                  style={activeTab === 'all' ? {...styles.orderTab, ...styles.activeOrderTab} : styles.orderTab}
                >
                  All Orders ({stats.total})
                </button>
                <button
                  onClick={() => setActiveTab('pending')}
                  style={activeTab === 'pending' ? {...styles.orderTab, ...styles.activeOrderTab} : styles.orderTab}
                >
                  ⏳ Pending ({stats.pending})
                </button>
                <button
                  onClick={() => setActiveTab('completed')}
                  style={activeTab === 'completed' ? {...styles.orderTab, ...styles.activeOrderTab} : styles.orderTab}
                >
                  ✅ Completed ({stats.completed})
                </button>
              </div>

              {/* Orders List */}
              <div style={styles.ordersList}>
                {getFilteredOrders().length === 0 ? (
                  <div style={styles.noOrders}>
                    <div style={styles.emptyIcon}>📦</div>
                    <p style={styles.emptyText}>
                      {activeTab === 'all' && 'This user has no orders yet.'}
                      {activeTab === 'pending' && 'No pending orders for this user.'}
                      {activeTab === 'completed' && 'No completed orders for this user.'}
                    </p>
                  </div>
                ) : (
                  getFilteredOrders().map(order => (
                    <OrderCard 
                      key={order.id} 
                      order={order}
                      showUserEmail={false}
                    />
                  ))
                )}
              </div>
            </div>
          </>
        ) : (
          // Empty State - No user selected
          <div style={styles.emptySearch}>
            <div style={styles.emptySearchIcon}>🔍</div>
            <h3 style={styles.emptySearchTitle}>Search for a User</h3>
            <p style={styles.emptySearchText}>
              Enter a user's email address above to view their complete profile and order history.
            </p>
            <div style={styles.emptySearchFeatures}>
              <div style={styles.feature}>
                <span style={styles.featureIcon}>👤</span>
                <span style={styles.featureText}>View user profile details</span>
              </div>
              <div style={styles.feature}>
                <span style={styles.featureIcon}>📊</span>
                <span style={styles.featureText}>See order statistics</span>
              </div>
              <div style={styles.feature}>
                <span style={styles.featureIcon}>📋</span>
                <span style={styles.featureText}>Access complete order history</span>
              </div>
              <div style={styles.feature}>
                <span style={styles.featureIcon}>⚙️</span>
                <span style={styles.featureText}>Process pending orders</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const OrderCard = ({ order, onUpdate, showUserEmail }) => {
  const [processing, setProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [paymentType, setPaymentType] = useState('');

  const totalAmount = order.items.reduce(
    (sum, item) => sum + (item.quantity * item.price), 
    0
  );
  const subsidyAmount = Math.round(totalAmount * 0.1);
  const finalAmount = Math.round(totalAmount * 0.9);

  const handleProcessOrder = () => {
    setShowPaymentModal(true);
  };

  const handlePaymentSelection = () => {
    if (!paymentType) {
      alert('Please select a payment type');
      return;
    }
    setShowPaymentModal(false);
    setShowConfirmModal(true);
  };

  const handleConfirmOrder = async () => {
    setProcessing(true);
    try {
      await updateDoc(doc(db, 'carts', order.id), {
        status: 'completed',
        paymentType: paymentType,
        processedAt: new Date().toISOString(),
        processedBy: auth.currentUser.email
      });
      
      setShowConfirmModal(false);
      setPaymentType('');
      
      // Show success notification
      showSuccessNotification('✅ Order completed successfully! User will see the update immediately.');
      
      // Real-time listener will automatically update the UI
      // No need to manually call onUpdate
    } catch (error) {
      console.error('Error processing order:', error);
      alert('Error processing order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const showSuccessNotification = (message) => {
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

  const getStatusStyle = (status) => {
    const statusStyles = {
      pending: { backgroundColor: '#fef3c7', color: '#92400e', text: 'Pending Review', icon: '⏳' },
      completed: { backgroundColor: '#d1fae5', color: '#065f46', text: 'Completed', icon: '✅' }
    };
    return statusStyles[status] || statusStyles.pending;
  };

  const statusInfo = getStatusStyle(order.status);

  return (
    <div style={styles.orderCard}>
      <div style={styles.orderHeader}>
        <div>
          <h4 style={styles.orderTitle}>
            Order #{order.id.substring(0, 8).toUpperCase()}
          </h4>
          {showUserEmail && (
            <p style={styles.orderEmail}>
              👤 {order.userEmail}
            </p>
          )}
          <p style={styles.orderDate}>
            📅 {new Date(order.createdAt).toLocaleString('en-IN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
        <div style={{
          ...styles.statusBadge,
          backgroundColor: statusInfo.backgroundColor,
          color: statusInfo.color
        }}>
          {statusInfo.icon} {statusInfo.text}
        </div>
      </div>

      <div style={styles.itemsList}>
        <div style={styles.itemsHeader}>
          <span style={styles.itemsTitle}>Order Items</span>
          <span style={styles.itemsCount}>{order.items.length} items</span>
        </div>
        {order.items.map((item, index) => (
          <div key={index} style={styles.item}>
            <span style={styles.itemEmoji}>{item.image}</span>
            <div style={styles.itemInfo}>
              <div style={styles.itemName}>{item.name}</div>
              <div style={styles.itemDetails}>
                {item.quantity} {item.unit} × ₹{item.price} = ₹{item.quantity * item.price}
              </div>
            </div>
            <div style={styles.itemPrice}>₹{item.quantity * item.price}</div>
          </div>
        ))}
      </div>

      <div style={styles.orderSummary}>
        <div style={styles.summaryRow}>
          <span>Subtotal:</span>
          <span>₹{totalAmount}</span>
        </div>
        <div style={styles.summaryRow}>
          <span>Government Subsidy (10%):</span>
          <span style={{color: '#10b981'}}>-₹{subsidyAmount}</span>
        </div>
        <div style={styles.summaryTotal}>
          <span>Final Amount:</span>
          <span>₹{finalAmount}</span>
        </div>
      </div>

      <div style={styles.orderFooter}>
        {order.status === 'pending' && (
          <button onClick={handleProcessOrder} style={styles.processButton}>
            ▶️ Process Order
          </button>
        )}
        {order.paymentType && (
          <div style={styles.paymentBadge}>
            {order.paymentType === 'Cash' ? '💵' : '💳'} Payment: <strong>{order.paymentType}</strong>
          </div>
        )}
        {order.processedAt && (
          <div style={styles.processedInfo}>
            ✅ Processed on {new Date(order.processedAt).toLocaleString('en-IN', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        )}
      </div>

      {/* Payment Selection Modal */}
      {showPaymentModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Select Payment Method</h3>
              <button 
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentType('');
                }} 
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <p style={styles.modalText}>
              How will the customer pay for this order?
            </p>
            
            <div style={styles.paymentOptions}>
              <label 
                style={paymentType === 'Cash' ? {...styles.radioLabel, ...styles.radioLabelSelected} : styles.radioLabel}
                onClick={() => setPaymentType('Cash')}
              >
                <input
                  type="radio"
                  value="Cash"
                  checked={paymentType === 'Cash'}
                  onChange={(e) => setPaymentType(e.target.value)}
                  style={styles.radio}
                />
                <div style={styles.radioContent}>
                  <span style={styles.radioIcon}>💵</span>
                  <div>
                    <div style={styles.radioTitle}>Cash Payment</div>
                    <div style={styles.radioSubtitle}>Customer will pay in cash at collection</div>
                  </div>
                </div>
              </label>
              
              <label 
                style={paymentType === 'Online' ? {...styles.radioLabel, ...styles.radioLabelSelected} : styles.radioLabel}
                onClick={() => setPaymentType('Online')}
              >
                <input
                  type="radio"
                  value="Online"
                  checked={paymentType === 'Online'}
                  onChange={(e) => setPaymentType(e.target.value)}
                  style={styles.radio}
                />
                <div style={styles.radioContent}>
                  <span style={styles.radioIcon}>💳</span>
                  <div>
                    <div style={styles.radioTitle}>Online Payment</div>
                    <div style={styles.radioSubtitle}>UPI, Card, or Net Banking</div>
                  </div>
                </div>
              </label>
            </div>

            <div style={styles.modalButtons}>
              <button 
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentType('');
                }} 
                style={styles.cancelButton}
              >
                Cancel
              </button>
              <button 
                onClick={handlePaymentSelection} 
                style={paymentType ? styles.nextButton : {...styles.nextButton, ...styles.buttonDisabled}}
                disabled={!paymentType}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Confirm Order Processing</h3>
            </div>
            
            <div style={styles.confirmDetails}>
              <div style={styles.confirmIcon}>⚠️</div>
              <p style={styles.confirmText}>
                Please confirm that you want to process this order:
              </p>
              
              <div style={styles.confirmInfo}>
                <div style={styles.confirmRow}>
                  <span>Order ID:</span>
                  <strong>#{order.id.substring(0, 8).toUpperCase()}</strong>
                </div>
                <div style={styles.confirmRow}>
                  <span>Customer:</span>
                  <strong>{order.userEmail}</strong>
                </div>
                <div style={styles.confirmRow}>
                  <span>Total Amount:</span>
                  <strong style={{color: '#1e3c72'}}>₹{finalAmount}</strong>
                </div>
                <div style={styles.confirmRow}>
                  <span>Payment Method:</span>
                  <strong>{paymentType === 'Cash' ? '💵 Cash' : '💳 Online'}</strong>
                </div>
              </div>

              <p style={styles.warningText}>
                ⚠️ This action cannot be undone. The order status will be changed to "Completed" 
                and the customer will be notified.
              </p>
            </div>

            <div style={styles.modalButtons}>
              <button 
                onClick={() => setShowConfirmModal(false)} 
                style={styles.cancelButton}
                disabled={processing}
              >
                Go Back
              </button>
              <button 
                onClick={handleConfirmOrder} 
                style={processing ? {...styles.confirmButton, ...styles.buttonDisabled} : styles.confirmButton}
                disabled={processing}
              >
                {processing ? 'Processing...' : '✓ Confirm & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5'
  },
  navbar: {
    backgroundColor: '#1e3c72',
    color: 'white',
    padding: '20px 0',
    boxShadow: '0 2px 10px rgba(0,0,0,0.2)'
  },
  navContent: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  navLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  navIcon: {
    fontSize: '32px'
  },
  navTitle: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700'
  },
  logoutButton: {
    padding: '10px 20px',
    backgroundColor: '#ff4757',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.3s'
  },
  content: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '30px 20px'
  },
  searchSection: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    marginBottom: '30px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  sectionTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '10px'
  },
  searchSubtitle: {
    fontSize: '15px',
    color: '#666',
    marginBottom: '20px'
  },
  searchForm: {
    display: 'flex',
    gap: '15px',
    flexWrap: 'wrap'
  },
  searchInput: {
    flex: 1,
    minWidth: '250px',
    padding: '14px 20px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.3s'
  },
  searchButton: {
    padding: '14px 30px',
    backgroundColor: '#1e3c72',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  buttonDisabled: {
    backgroundColor: '#a0a0a0',
    cursor: 'not-allowed'
  },
  emptySearch: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '60px 40px',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  emptySearchIcon: {
    fontSize: '80px',
    marginBottom: '20px'
  },
  emptySearchTitle: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '10px'
  },
  emptySearchText: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '40px',
    lineHeight: '1.6'
  },
  emptySearchFeatures: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginTop: '30px'
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '15px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px'
  },
  featureIcon: {
    fontSize: '28px'
  },
  featureText: {
    fontSize: '14px',
    color: '#555',
    fontWeight: '500'
  },
  statsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    transition: 'transform 0.2s, box-shadow 0.2s'
  },
  statIcon: {
    fontSize: '48px',
    lineHeight: '1'
  },
  statContent: {
    flex: 1
  },
  statValue: {
    fontSize: '32px',
    fontWeight: '700',
    color: '#1e3c72',
    marginBottom: '5px'
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
    fontWeight: '500'
  },
  userInfo: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    marginBottom: '30px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  userInfoHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '2px solid #f0f0f0'
  },
  userInfoTitle: {
    fontSize: '20px',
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
    animation: 'pulse 2s infinite'
  },
  userDetails: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '15px'
  },
  detailRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start'
  },
  detailLabel: {
    fontWeight: '600',
    color: '#666',
    minWidth: '120px',
    flexShrink: 0
  },
  detailValue: {
    color: '#333',
    fontWeight: '500'
  },
  ordersSection: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  ordersSectionTitle: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '20px'
  },
  orderTabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '25px',
    borderBottom: '2px solid #e0e0e0',
    flexWrap: 'wrap'
  },
  orderTab: {
    padding: '12px 24px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '600',
    color: '#666',
    transition: 'all 0.3s'
  },
  activeOrderTab: {
    color: '#1e3c72',
    borderBottom: '3px solid #1e3c72'
  },
  ordersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  noOrders: {
    padding: '60px 40px',
    textAlign: 'center',
    color: '#666',
    fontSize: '16px'
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  emptyText: {
    fontSize: '16px',
    color: '#666',
    margin: 0
  },
  orderCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '12px',
    padding: '25px',
    border: '1px solid #e5e7eb',
    transition: 'box-shadow 0.3s'
  },
  orderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px',
    paddingBottom: '20px',
    borderBottom: '2px solid #e5e7eb'
  },
  orderTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#333',
    margin: '0 0 8px 0'
  },
  orderEmail: {
    fontSize: '14px',
    color: '#1e3c72',
    margin: '0 0 5px 0',
    fontWeight: '600'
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
    fontWeight: '600',
    whiteSpace: 'nowrap'
  },
  itemsList: {
    marginBottom: '20px'
  },
  itemsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '15px',
    paddingBottom: '10px',
    borderBottom: '1px solid #e5e7eb'
  },
  itemsTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  itemsCount: {
    fontSize: '14px',
    color: '#666'
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    padding: '15px',
    backgroundColor: 'white',
    borderRadius: '8px',
    marginBottom: '10px',
    border: '1px solid #e5e7eb'
  },
  itemEmoji: {
    fontSize: '28px',
    marginRight: '15px'
  },
  itemInfo: {
    flex: 1
  },
  itemName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px'
  },
  itemDetails: {
    fontSize: '14px',
    color: '#666'
  },
  itemPrice: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#1e3c72'
  },
  orderSummary: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '1px solid #e5e7eb'
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px',
    fontSize: '15px',
    color: '#666'
  },
  summaryTotal: {
    display: 'flex',
    justifyContent: 'space-between',
    paddingTop: '15px',
    marginTop: '10px',
    borderTop: '2px solid #e0e0e0',
    fontSize: '18px',
    fontWeight: '700',
    color: '#1e3c72'
  },
  orderFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '15px',
    paddingTop: '20px',
    borderTop: '2px solid #e5e7eb'
  },
  processButton: {
    padding: '12px 25px',
    backgroundColor: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  paymentBadge: {
    padding: '8px 16px',
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600'
  },
  processedInfo: {
    fontSize: '13px',
    color: '#059669',
    fontWeight: '500'
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    width: '100%',
    maxWidth: '500px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  modalTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#333',
    margin: 0
  },
  closeButton: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: '#f0f0f0',
    color: '#666',
    fontSize: '20px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.3s'
  },
  modalText: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '25px',
    lineHeight: '1.5'
  },
  paymentOptions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    marginBottom: '25px'
  },
  radioLabel: {
    display: 'flex',
    alignItems: 'flex-start',
    padding: '15px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s'
  },
  radioLabelSelected: {
    borderColor: '#1e3c72',
    backgroundColor: '#f0f4ff'
  },
  radio: {
    marginRight: '12px',
    marginTop: '2px',
    width: '20px',
    height: '20px',
    cursor: 'pointer'
  },
  radioContent: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start'
  },
  radioIcon: {
    fontSize: '28px'
  },
  radioTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px'
  },
  radioSubtitle: {
    fontSize: '14px',
    color: '#666'
  },
  confirmDetails: {
    marginBottom: '25px'
  },
  confirmIcon: {
    fontSize: '48px',
    textAlign: 'center',
    marginBottom: '20px'
  },
  confirmText: {
    fontSize: '16px',
    color: '#333',
    marginBottom: '20px',
    textAlign: 'center'
  },
  confirmInfo: {
    backgroundColor: '#f9fafb',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px'
  },
  confirmRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '12px',
    fontSize: '15px',
    color: '#666'
  },
  warningText: {
    fontSize: '14px',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    padding: '12px',
    borderRadius: '6px',
    border: '1px solid #fecaca',
    lineHeight: '1.5',
    margin: 0
  },
  modalButtons: {
    display: 'flex',
    gap: '15px'
  },
  cancelButton: {
    flex: 1,
    padding: '14px',
    backgroundColor: '#f0f0f0',
    color: '#333',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  nextButton: {
    flex: 1,
    padding: '14px',
    backgroundColor: '#1e3c72',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  confirmButton: {
    flex: 1,
    padding: '14px',
    backgroundColor: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  }
};

export default GovDashboard;
