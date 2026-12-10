import { useEffect, useState } from 'react';
import api from '../services/api';

const STAGES = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'];

function computeStats(orderList) {
  const counts = {};
  STAGES.forEach((s) => {
    counts[s] = 0;
  });
  orderList.forEach((order) => {
    if (counts[order.status] !== undefined) {
      counts[order.status] += 1;
    }
  });
  return counts;
}

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(() => computeStats([]));
  const [totalOrders, setTotalOrders] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const ordersRes = await api.get('/admin/orders');
      const fetchedOrders = Array.isArray(ordersRes.data?.orders) ? ordersRes.data.orders : [];
      setOrders(fetchedOrders);
      setStats(computeStats(fetchedOrders));
      setTotalOrders(fetchedOrders.length);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdvanceStage = async (orderId) => {
    setError('');
    setSuccess('');
    try {
      const { data } = await api.patch(`/admin/orders/${orderId}/status`, {});
      setSuccess(data.message || 'Order stage updated');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update stage');
    }
  };

  return (
    <div className="container">
      <h2>Admin Dashboard</h2>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="stats-grid">
        <div className="stat-box">
          <strong>{totalOrders}</strong>
          <span>Total Orders</span>
        </div>
        {Object.entries(stats).map(([stage, count]) => (
          <div key={stage} className="stat-box">
            <strong>{count}</strong>
            <span>{stage}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0 }}>All Orders</h3>
        <button type="button" className="btn-outline" onClick={loadData}>
          Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <p>No orders in the system yet.</p>
      ) : (
        orders
          .slice()
          .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
          .map((order) => (
            <div key={order.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>
                  Order #{order.id} — {order.customerName}
                </strong>
                <span
                  className={`status-badge ${
                    order.status === 'Cancelled'
                      ? 'cancelled'
                      : order.status === 'Delivered'
                      ? 'delivered'
                      : ''
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <p style={{ margin: '8px 0 4px' }}>
                <strong>Route:</strong> {order.pickupAddress} → {order.deliveryAddress}
              </p>
              <p style={{ margin: '4px 0' }}>
                <strong>Receiver:</strong> {order.receiverName} ({order.receiverPhone}) |{' '}
                <strong>Weight:</strong> {order.parcelWeight} kg
              </p>

              {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                <div className="btn-row">
                  <button type="button" onClick={() => handleAdvanceStage(order.id)}>
                    Advance to Next Stage
                  </button>
                </div>
              )}
            </div>
          ))
      )}
    </div>
  );
}

export default AdminDashboard;

