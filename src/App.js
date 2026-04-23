import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import UserLogin from './components/UserLogin';
import UserRegister from './components/UserRegister';
import UserDashboard from './components/UserDashboard';
import GovLogin from './components/GovLogin';
import GovDashboard from './components/GovDashboard';
import Cart from './components/Cart';
import OrderHistory from './components/OrderHistory';

function App() {
  return (
    <Router>
      <div style={styles.app}>
        <Routes>
          <Route path="/" element={<Navigate to="/user/login" />} />
          <Route path="/user/login" element={<UserLogin />} />
          <Route path="/user/register" element={<UserRegister />} />
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/user/cart" element={<Cart />} />
          <Route path="/user/history" element={<OrderHistory />} />
          <Route path="/gov/login" element={<GovLogin />} />
          <Route path="/gov/dashboard" element={<GovDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

const styles = {
  app: {
    minHeight: '100vh',
    backgroundColor: '#f0f2f5',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
  }
};

export default App;