import { Link } from 'react-router-dom';

function Home({ user }) {
  return (
    <div className="container hero">
      <h2>Courier Management System</h2>
      <p>
        Book parcels, edit or cancel pending shipments, and track deliveries in real time across 5 stages.
      </p>
      <div className="btn-row" style={{ justifyContent: 'center', marginTop: '20px' }}>
        {user ? (
          <Link to={user.role === 'Admin' ? '/admin' : '/dashboard'}>
            <button type="button">
              Go to {user.role === 'Admin' ? 'Admin Dashboard' : 'My Dashboard'}
            </button>
          </Link>
        ) : (
          <>
            <Link to="/login">
              <button type="button">Login</button>
            </Link>
            <Link to="/register">
              <button type="button" className="btn-secondary">
                Register
              </button>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default Home;
