import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const Cart = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/user/login');
      return;
    }

    try {
      const q = query(
        collection(db, 'carts'),
        where('userId', '==', user.uid),
        where('status', '==', 'pending')
      );
      
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const cartDoc = querySnapshot.docs[0];
        setCart({ id: cartDoc.id, ...cartDoc.data() });
      } else {
        navigate('/user/dashboard');
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/user/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loading}>Loading your cart...</div>
      </div>
    );
  }

  if (!cart) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loading}>No items in cart</div>
      </div>
    );
  }

  const totalAmount = cart.items.reduce(
    (sum, item) => sum + (item.quantity * item.price), 
    0
  );

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.navContent}>
          <h1 style={styles.navTitle}>Government Ration Shop</h1>
          <div style={styles.navButtons}>
            <button onClick={() => navigate('/user/dashboard')} style={styles.navButton}>
              Continue Shopping
            </button>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={styles.cartCard}>
          <h2 style={styles.title}>Your Cart</h2>
          <p style={styles.subtitle}>Review your items before submitting to government office</p>

          <div style={styles.itemsSection}>
            {cart.items.map((item, index) => (
              <div key={index} style={styles.cartItem}>
                <div style={styles.itemLeft}>
                  <span style={styles.itemEmoji}>{item.image}</span>
                  <div>
                    <div style={styles.itemName}>{item.name}</div>
                    <div style={styles.itemDetails}>
                      ₹{item.price} per {item.unit}
                    </div>
                  </div>
                </div>
                <div style={styles.itemRight}>
                  <div style={styles.itemQuantity}>
                    Quantity: {item.quantity} {item.unit}
                  </div>
                  <div style={styles.itemTotal}>
                    ₹{item.quantity * item.price}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={styles.summarySection}>
            <div style={styles.summaryRow}>
              <span style={styles.summaryLabel}>Subtotal:</span>
              <span style={styles.summaryValue}>₹{totalAmount}</span>
            </div>
            <div style={styles.summaryRow}>
              <span style={styles.summaryLabel}>Government Subsidy:</span>
              <span style={{...styles.summaryValue, color: '#10b981'}}>
                -₹{Math.round(totalAmount * 0.1)}
              </span>
            </div>
            <div style={styles.totalRow}>
              <span style={styles.totalLabel}>Total Amount:</span>
              <span style={styles.totalValue}>₹{Math.round(totalAmount * 0.9)}</span>
            </div>
          </div>

          <div style={styles.infoBox}>
            <h3 style={styles.infoTitle}>Next Steps:</h3>
            <p style={styles.infoText}>
              Your order has been submitted to the government ration shop. 
              The government official will review and process your order. 
              You will be able to see the status in your order history.
            </p>
          </div>

          <div style={styles.buttonGroup}>
            <button 
              onClick={() => navigate('/user/dashboard')} 
              style={styles.backButton}
            >
              Add More Items
            </button>
            <button 
              onClick={() => navigate('/user/history')} 
              style={styles.viewHistoryButton}
            >
              View Order History
            </button>
          </div>
        </div>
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
    maxWidth: '900px',
    margin: '40px auto',
    padding: '0 20px'
  },
  cartCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '40px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.1)'
  },
  title: {
    fontSize: '32px',
    fontWeight: '700',
    color: '#333',
    margin: '0 0 10px 0'
  },
  subtitle: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '30px'
  },
  itemsSection: {
    marginBottom: '30px'
  },
  cartItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '20px',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    marginBottom: '15px'
  },
  itemLeft: {
    display: 'flex',
    gap: '15px',
    alignItems: 'center'
  },
  itemEmoji: {
    fontSize: '36px'
  },
  itemName: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '5px'
  },
  itemDetails: {
    fontSize: '14px',
    color: '#666'
  },
  itemRight: {
    textAlign: 'right'
  },
  itemQuantity: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '5px'
  },
  itemTotal: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#667eea'
  },
  summarySection: {
    borderTop: '2px solid #e0e0e0',
    paddingTop: '20px',
    marginTop: '20px'
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '15px'
  },
  summaryLabel: {
    fontSize: '16px',
    color: '#666'
  },
  summaryValue: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    paddingTop: '20px',
    borderTop: '2px solid #e0e0e0',
    marginTop: '15px'
  },
  totalLabel: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#333'
  },
  totalValue: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#667eea'
  },
  infoBox: {
    backgroundColor: '#e8f4fd',
    padding: '20px',
    borderRadius: '8px',
    marginTop: '30px',
    border: '1px solid #b3d9f5'
  },
  infoTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#1a73e8',
    margin: '0 0 10px 0'
  },
  infoText: {
    fontSize: '15px',
    color: '#555',
    lineHeight: '1.6',
    margin: 0
  },
  buttonGroup: {
    display: 'flex',
    gap: '15px',
    marginTop: '30px'
  },
  backButton: {
    flex: 1,
    padding: '15px',
    backgroundColor: '#f0f0f0',
    color: '#333',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  viewHistoryButton: {
    flex: 1,
    padding: '15px',
    backgroundColor: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  }
};

export default Cart;