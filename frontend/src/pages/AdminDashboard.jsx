import { useEffect, useState } from 'react';
import api from '../services/api';

const STAGES = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'];
const ADMIN_CACHE_KEY = 'admin_orders_cache';

function readCachedOrders() {
  try {
    const raw = localStorage.getItem(ADMIN_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeOrders(cached, fetched) {
  const map = new Map();
  cached.forEach((o) => {
    if (o && o.id) map.set(o.id, o);
  });
  fetched.forEach((o) => {
    if (!o || !o.id) return;
    const prev = map.get(o.id);
    if (!prev || new Date(o.statusUpdatedAt || 0) >= new Date(prev.statusUpdatedAt || 0)) {
      map.set(o.id, o);
    }
  });
  return Array.from(map.values()).sort((a, b) => {
    const diff = new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    return diff !== 0 ? diff : String(a.id).localeCompare(String(b.id));
  });
}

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
  const [orders, setOrders] = useState(() => readCachedOrders());
  const [stats, setStats] = useState(() => computeStats(readCachedOrders()));
  const [totalOrders, setTotalOrders] = useState(() => readCachedOrders().length);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [advancingId, setAdvancingId] = useState(null);

  const loadData = async () => {
    setError('');
    try {
      const ordersRes = await api.get('/admin/orders');
      const fetchedOrders = Array.isArray(ordersRes.data?.orders) ? ordersRes.data.orders : [];
      const merged = mergeOrders(readCachedOrders(), fetchedOrders);
      try {
        localStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(merged));
      } catch {}
      setOrders(merged);
      setStats(computeStats(merged));
      setTotalOrders(merged.length);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdvanceStage = async (orderId) => {
    if (advancingId === orderId) return;
    setError('');
    setSuccess('');
    setAdvancingId(orderId);
    try {
      const { data } = await api.patch(`/admin/orders/${orderId}/status`, {});
      setSuccess(data.message || 'Order stage updated');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update stage');
    } finally {
      setAdvancingId(null);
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
                  <button
                    type="button"
                    disabled={advancingId === order.id}
                    onClick={() => handleAdvanceStage(order.id)}
                  >
                    {advancingId === order.id ? 'Updating...' : 'Advance to Next Stage'}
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

