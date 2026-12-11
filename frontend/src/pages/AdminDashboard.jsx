import { useEffect, useState } from 'react';
import api from '../services/api';

const STAGES = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'];
const ADMIN_CACHE_KEY = 'admin_orders_cache';
const ADMIN_DONE_KEY = 'admin_done_order_ids';
const ADMIN_HIDDEN_KEY = 'admin_hidden_order_ids';

function readIdList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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
  const [hiddenIds, setHiddenIds] = useState(() => readIdList(ADMIN_HIDDEN_KEY));
  const [orders, setOrders] = useState(() => readCachedOrders());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [advancingId, setAdvancingId] = useState(null);
  const [doneIds, setDoneIds] = useState(() => readIdList(ADMIN_DONE_KEY));
  const [showDoneDialog, setShowDoneDialog] = useState(false);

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

  const handleMarkDone = (orderId) => {
    setDoneIds((prev) => {
      if (prev.includes(orderId)) return prev;
      const next = [...prev, orderId];
      try {
        localStorage.setItem(ADMIN_DONE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleRestoreOrder = (orderId) => {
    setDoneIds((prev) => {
      const next = prev.filter((id) => id !== orderId);
      try {
        localStorage.setItem(ADMIN_DONE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleClearHistory = () => {
    const idsToHide = orders.map((o) => o.id);
    if (idsToHide.length === 0) return;
    setHiddenIds((prev) => {
      const next = Array.from(new Set([...prev, ...idsToHide]));
      try {
        localStorage.setItem(ADMIN_HIDDEN_KEY, JSON.stringify(next));
        localStorage.removeItem(ADMIN_CACHE_KEY);
      } catch {}
      return next;
    });
    setOrders([]);
    setSuccess('Order history cleared from display (backend data unchanged).');
  };

  const visibleOrders = orders.filter((o) => !hiddenIds.includes(o.id));
  const stats = computeStats(visibleOrders);
  const totalOrders = visibleOrders.length;
  const activeOrders = visibleOrders.filter((o) => !doneIds.includes(o.id));
  const doneOrders = visibleOrders.filter((o) => doneIds.includes(o.id));

  return (
    <>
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

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>All Orders ({activeOrders.length})</h3>
        <div className="btn-row" style={{ marginTop: 0 }}>
          <button type="button" className="btn-secondary" onClick={() => setShowDoneDialog(true)}>
            Done Orders ({doneOrders.length})
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={visibleOrders.length === 0}
            onClick={handleClearHistory}
          >
            Clear Order History
          </button>
          <button type="button" className="btn-outline" onClick={loadData}>
            Refresh
          </button>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <p>No active orders in All Orders.</p>
      ) : (
        activeOrders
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

              <div className="btn-row">
                {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                  <button
                    type="button"
                    disabled={advancingId === order.id}
                    onClick={() => handleAdvanceStage(order.id)}
                  >
                    {advancingId === order.id ? 'Updating...' : 'Advance to Next Stage'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleMarkDone(order.id)}
                >
                  Done
                </button>
              </div>
            </div>
          ))
      )}
      </div>

      {showDoneDialog && (
        <div className="modal-backdrop" onClick={() => setShowDoneDialog(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0 }}>Done Orders ({doneOrders.length})</h3>
              <button type="button" className="btn-outline" onClick={() => setShowDoneDialog(false)}>
                Go Back
              </button>
            </div>
            {doneOrders.length === 0 ? (
              <p>No orders marked as done yet.</p>
            ) : (
              doneOrders.map((order) => (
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
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => handleRestoreOrder(order.id)}
                    >
                      Move Back to All Orders
                    </button>
                  </div>
                </div>
              ))
            )}
            <div className="btn-row" style={{ marginTop: '14px' }}>
              <button type="button" onClick={() => setShowDoneDialog(false)}>
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminDashboard;

