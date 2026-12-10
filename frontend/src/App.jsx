import { useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState(getStoredUser);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="navbar-brand" style={{ background: 'none', border: 'none', padding: 0 }}>
          Courier Management System
        </Link>
        <div className="navbar-links">
          <Link to="/">Home</Link>
          {user ? (
            <>
              <Link to={user.role === 'Admin' ? '/admin' : '/dashboard'}>
                {user.role === 'Admin' ? 'Admin Panel' : 'Dashboard'}
              </Link>
              <span className="user-badge">
                {user.name} ({user.role})
              </span>
              <button type="button" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Home user={user} />} />
        <Route path="/login" element={<Login onLogin={setUser} />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={user ? <CustomerDashboard /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/track/:id"
          element={user ? <TrackOrder /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/admin"
          element={
            user?.role === 'Admin' ? <AdminDashboard /> : <Navigate to="/login" replace />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
