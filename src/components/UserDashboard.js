import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';

const UserDashboard = () => {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [products] = useState([
    { id: 1, name: 'Rice (Premium)', price: 30, unit: 'kg', category: 'Grains', image: '🍚' },
    { id: 2, name: 'Wheat Flour', price: 25, unit: 'kg', category: 'Grains', image: '🌾' },
    { id: 3, name: 'Sugar', price: 40, unit: 'kg', category: 'Provisions', image: '🍬' },
    { id: 4, name: 'Cooking Oil', price: 120, unit: 'liter', category: 'Provisions', image: '🛢️' },
    { id: 5, name: 'Dal (Toor)', price: 85, unit: 'kg', category: 'Pulses', image: '🫘' },
    { id: 6, name: 'Dal (Moong)', price: 95, unit: 'kg', category: 'Pulses', image: '🫘' },
    { id: 7, name: 'Salt', price: 20, unit: 'kg', category: 'Provisions', image: '🧂' },
    { id: 8, name: 'Tea Powder', price: 150, unit: 'kg', category: 'Beverages', image: '🍵' },
    { id: 9, name: 'Jaggery', price: 50, unit: 'kg', category: 'Sweeteners', image: '🍯' },
    { id: 10, name: 'Red Chilli Powder', price: 200, unit: 'kg', category: 'Spices', image: '🌶️' },
    { id: 11, name: 'Turmeric Powder', price: 180, unit: 'kg', category: 'Spices', image: '✨' },
    { id: 12, name: 'Coriander Powder', price: 160, unit: 'kg', category: 'Spices', image: '🌿' }
  ]);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setUser({ uid: currentUser.uid, email: currentUser.email, ...userDoc.data() });
        }
      } else {
        navigate('/user/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/user/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const addToCart = (product, quantity) => {
    if (quantity <= 0) return;
    
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      setCart(cart.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity }]);
    }
  };

  const proceedToCart = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty. Please add items first.');
      return;
    }

    // Save cart to Firestore before proceeding
    setLoading(true);
    try {
      const cartData = {
        userId: user.uid,
        userEmail: user.email,
        userName: user.name,
        items: cart,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'carts'), cartData);
      
      // Clear cart after successful save
      setCart([]);
      
      // Navigate to cart page
      navigate('/user/cart');
    } catch (error) {
      console.error('Error saving cart:', error);
      alert('Error processing your cart. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const groupedProducts = products.reduce((acc, product) => {
    if (!acc[product.category]) {
      acc[product.category] = [];
    }
    acc[product.category].push(product);
    return acc;
  }, {});

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.navContent}>
          <h1 style={styles.navTitle}>Government Ration Shop</h1>
          <div style={styles.navButtons}>
            <span style={styles.userName}>Welcome, {user?.name || user?.email}</span>
            <button onClick={() => navigate('/user/history')} style={styles.navButton}>
              Order History
            </button>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={styles.mainSection}>
          <h2 style={styles.sectionTitle}>Available Products</h2>
          
          {Object.entries(groupedProducts).map(([category, items]) => (
            <div key={category} style={styles.categorySection}>
              <h3 style={styles.categoryTitle}>{category}</h3>
              <div style={styles.productsGrid}>
                {items.map(product => (
                  <ProductCard 
                    key={product.id} 
                    product={product} 
                    addToCart={addToCart}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={styles.cartSidebar}>
          <h3 style={styles.cartTitle}>
            Shopping Cart ({cart.reduce((sum, item) => sum + item.quantity, 0)} items)
          </h3>
          
          <div style={styles.cartItems}>
            {cart.length === 0 ? (
              <p style={styles.emptyCart}>Your cart is empty</p>
            ) : (
              cart.map(item => (
                <div key={item.id} style={styles.cartItem}>
                  <div style={styles.cartItemInfo}>
                    <span style={styles.cartItemEmoji}>{item.image}</span>
                    <div>
                      <div style={styles.cartItemName}>{item.name}</div>
                      <div style={styles.cartItemDetails}>
                        {item.quantity} {item.unit} × ₹{item.price}
                      </div>
                    </div>
                  </div>
                  <div style={styles.cartItemPrice}>
                    ₹{item.quantity * item.price}
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <>
              <div style={styles.cartTotal}>
                <span style={styles.totalLabel}>Total Amount:</span>
                <span style={styles.totalAmount}>
                  ₹{cart.reduce((sum, item) => sum + (item.quantity * item.price), 0)}
                </span>
              </div>
              <button onClick={proceedToCart} style={styles.checkoutButton} disabled={loading}>
                {loading ? 'Processing...' : 'Proceed to Checkout'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const ProductCard = ({ product, addToCart }) => {
  const [quantity, setQuantity] = useState(1);

  const handleAdd = () => {
    addToCart(product, quantity);
    setQuantity(1);
  };

  return (
    <div style={styles.productCard}>
      <div style={styles.productEmoji}>{product.image}</div>
      <h4 style={styles.productName}>{product.name}</h4>
      <p style={styles.productPrice}>₹{product.price} / {product.unit}</p>
      
      <div style={styles.quantitySection}>
        <label style={styles.quantityLabel}>Quantity ({product.unit}):</label>
        <input
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
          style={styles.quantityInput}
        />
      </div>
      
      <button onClick={handleAdd} style={styles.addButton}>
        Add to Cart
      </button>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5'
  },
  navbar: {
    backgroundColor: '#667eea',
    color: 'white',
    padding: '20px 0',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
  },
  navContent: {
    maxWidth: '1400px',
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
    gap: '15px',
    alignItems: 'center'
  },
  userName: {
    fontSize: '14px',
    fontWeight: '500'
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
    maxWidth: '1400px',
    margin: '30px auto',
    padding: '0 20px',
    display: 'flex',
    gap: '30px'
  },
  mainSection: {
    flex: 1
  },
  sectionTitle: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '30px'
  },
  categorySection: {
    marginBottom: '40px'
  },
  categoryTitle: {
    fontSize: '22px',
    fontWeight: '600',
    color: '#667eea',
    marginBottom: '20px',
    paddingBottom: '10px',
    borderBottom: '3px solid #667eea'
  },
  productsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
    gap: '20px'
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s, box-shadow 0.2s'
  },
  productEmoji: {
    fontSize: '48px',
    textAlign: 'center',
    marginBottom: '15px'
  },
  productName: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
    margin: '0 0 10px 0',
    textAlign: 'center'
  },
  productPrice: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#667eea',
    textAlign: 'center',
    margin: '0 0 20px 0'
  },
  quantitySection: {
    marginBottom: '15px'
  },
  quantityLabel: {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#666',
    marginBottom: '8px'
  },
  quantityInput: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '15px',
    boxSizing: 'border-box'
  },
  addButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  cartSidebar: {
    width: '350px',
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    height: 'fit-content',
    position: 'sticky',
    top: '20px'
  },
  cartTitle: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#333',
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '2px solid #f0f0f0'
  },
  cartItems: {
    maxHeight: '400px',
    overflowY: 'auto',
    marginBottom: '20px'
  },
  emptyCart: {
    textAlign: 'center',
    color: '#999',
    padding: '30px 0',
    fontSize: '14px'
  },
  cartItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '15px 0',
    borderBottom: '1px solid #f0f0f0'
  },
  cartItemInfo: {
    display: 'flex',
    gap: '12px',
    flex: 1
  },
  cartItemEmoji: {
    fontSize: '28px'
  },
  cartItemName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '4px'
  },
  cartItemDetails: {
    fontSize: '12px',
    color: '#666'
  },
  cartItemPrice: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#667eea'
  },
  cartTotal: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '20px 0',
    borderTop: '2px solid #f0f0f0',
    marginTop: '10px'
  },
  totalLabel: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#333'
  },
  totalAmount: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#667eea'
  },
  checkoutButton: {
    width: '100%',
    padding: '15px',
    backgroundColor: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '15px'
  }
};

export default UserDashboard;