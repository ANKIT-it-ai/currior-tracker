import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const EMPTY_FORM = {
  pickupAddress: '',
  deliveryAddress: '',
  parcelWeight: '',
  receiverName: '',
  receiverPhone: ''
};

function getCustomerCacheKey() {
  try {
    const u = JSON.parse(sessionStorage.getItem('user') || 'null');
    return u?.id ? `customer_orders_cache_${u.id}` : 'customer_orders_cache';
  } catch {
    return 'customer_orders_cache';
  }
}

function getCustomerHiddenKey() {
  try {
    const u = JSON.parse(sessionStorage.getItem('user') || 'null');
    return u?.id ? `customer_hidden_order_ids_${u.id}` : 'customer_hidden_order_ids';
  } catch {
    return 'customer_hidden_order_ids';
  }
}

function readHiddenIds() {
  try {
    const raw = localStorage.getItem(getCustomerHiddenKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readCachedOrders() {
  try {
    const raw = localStorage.getItem(getCustomerCacheKey());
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

function CustomerDashboard() {
  const [orders, setOrders] = useState(() => readCachedOrders());
  const [hiddenIds, setHiddenIds] = useState(() => readHiddenIds());
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders');
      const fetched = Array.isArray(data?.orders) ? data.orders : [];
      const merged = mergeOrders(readCachedOrders(), fetched);
      try {
        localStorage.setItem(getCustomerCacheKey(), JSON.stringify(merged));
      } catch {}
      setOrders(merged);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const payload = { ...form, parcelWeight: Number(form.parcelWeight) };
      if (editingId) {
        const { data } = await api.put(`/orders/${editingId}`, payload);
        setSuccess(data.message || 'Order updated successfully');
        setEditingId(null);
      } else {
        const { data } = await api.post('/orders', payload);
        setSuccess(data.message || 'Order placed successfully');
      }
      setForm(EMPTY_FORM);
      await fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (order) => {
    setEditingId(order.id);
    setForm({
      pickupAddress: order.pickupAddress,
      deliveryAddress: order.deliveryAddress,
      parcelWeight: order.parcelWeight,
      receiverName: order.receiverName,
      receiverPhone: order.receiverPhone
    });
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelOrder = async (id) => {
    if (cancellingId === id) return;
    setError('');
    setSuccess('');
    setCancellingId(id);
    try {
      const { data } = await api.delete(`/orders/${id}`);
      setSuccess(data.message || 'Order cancelled successfully');
      await fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  const handleClearHistory = () => {
    const idsToHide = orders.map((o) => o.id);
    if (idsToHide.length === 0) return;
    setHiddenIds((prev) => {
      const next = Array.from(new Set([...prev, ...idsToHide]));
      try {
        localStorage.setItem(getCustomerHiddenKey(), JSON.stringify(next));
        localStorage.removeItem(getCustomerCacheKey());
      } catch {}
      return next;
    });
    setOrders([]);
    setSuccess('Order history cleared from display (backend data unchanged).');
  };

  const visibleOrders = orders.filter((o) => !hiddenIds.includes(o.id));

  return (
    <div className="container">
      <h2>{editingId ? `Edit Order #${editingId}` : 'Place a New Courier Order'}</h2>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="pickup">Pickup Address</label>
        <input
          id="pickup"
          placeholder="MG Road, Bengaluru"
          value={form.pickupAddress}
          onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
          required
        />

        <label htmlFor="delivery">Delivery Address</label>
        <input
          id="delivery"
          placeholder="Anna Nagar, Chennai"
          value={form.deliveryAddress}
          onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
          required
        />

        <label htmlFor="weight">Parcel Weight (kg)</label>
        <input
          id="weight"
          type="number"
          step="0.1"
          min="0.1"
          placeholder="2.5"
          value={form.parcelWeight}
          onChange={(e) => setForm({ ...form, parcelWeight: e.target.value })}
          required
        />

        <label htmlFor="rname">Receiver Name</label>
        <input
          id="rname"
          placeholder="Ravi"
          value={form.receiverName}
          onChange={(e) => setForm({ ...form, receiverName: e.target.value })}
          required
        />

        <label htmlFor="rphone">Receiver Phone</label>
        <input
          id="rphone"
          placeholder="9876543210"
          value={form.receiverPhone}
          onChange={(e) => setForm({ ...form, receiverPhone: e.target.value })}
          required
        />

        <div className="btn-row">
          <button type="submit" disabled={loading}>
            {loading ? 'Saving...' : editingId ? 'Update Order' : 'Place Order'}
          </button>
          {editingId && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <hr style={{ margin: '28px 0', border: 'none', borderTop: '1px solid #ddd6fe' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>My Orders ({visibleOrders.length})</h3>
        <button
          type="button"
          className="btn-danger"
          disabled={visibleOrders.length === 0}
          onClick={handleClearHistory}
        >
          Clear Order History
        </button>
      </div>
      {visibleOrders.length === 0 ? (
        <p>No orders yet. Place your first parcel order above!</p>
      ) : (
        visibleOrders
          .slice()
          .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
          .map((order) => (
            <div key={order.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Order #{order.id}</strong>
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
                <strong>From:</strong> {order.pickupAddress} → <strong>To:</strong> {order.deliveryAddress}
              </p>
              <p style={{ margin: '4px 0' }}>
                <strong>Receiver:</strong> {order.receiverName} ({order.receiverPhone}) |{' '}
                <strong>Weight:</strong> {order.parcelWeight} kg
              </p>
              <div className="btn-row">
                <Link to={`/track/${order.id}`}>
                  <button type="button" className="btn-secondary">
                    Track Order
                  </button>
                </Link>
                {order.status === 'Placed' && (
                  <>
                    <button type="button" className="btn-outline" onClick={() => handleEdit(order)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                    >
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
      )}
    </div>
  );
}

export default CustomerDashboard;

