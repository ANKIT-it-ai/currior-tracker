import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';

function TrackOrder() {
  const { id } = useParams();
  const [tracking, setTracking] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState('');

  const fetchTracking = async () => {
    setError('');
    try {
      const { data } = await api.get(`/orders/${id}/track`);
      setTracking(data);
      setSecondsLeft(data.timeRemainingSeconds || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tracking info');
    }
  };

  useEffect(() => {
    fetchTracking();
  }, [id]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="container">
      <h2>Live Order Tracking — #{id}</h2>
      {error && <div className="error">{error}</div>}

      {tracking && (
        <div className="card">
          <p>
            <strong>Current Stage:</strong>{' '}
            <span
              className={`status-badge ${
                tracking.currentStage === 'Cancelled'
                  ? 'cancelled'
                  : tracking.currentStage === 'Delivered'
                  ? 'delivered'
                  : ''
              }`}
            >
              {tracking.currentStage}
            </span>
          </p>
          {tracking.nextStage && (
            <p>
              <strong>Next Stage:</strong> {tracking.nextStage}
            </p>
          )}
          <p>
            <strong>Last Updated:</strong> {new Date(tracking.statusUpdatedAt).toLocaleString()}
          </p>
          {tracking.currentStage !== 'Delivered' && tracking.currentStage !== 'Cancelled' && (
            <p>
              <strong>Next Stage Unlock:</strong>{' '}
              {secondsLeft > 0 ? `Ready in ${formatTime(secondsLeft)}` : 'Ready now'}
            </p>
          )}

          <div className="stages">
            {(Array.isArray(tracking.stages) ? tracking.stages : []).map((stage, idx, arr) => {
              const currentIdx = arr.indexOf(tracking.currentStage);
              const cls =
                idx < currentIdx
                  ? 'stage-pill done'
                  : idx === currentIdx
                  ? 'stage-pill active'
                  : 'stage-pill';
              return (
                <span key={stage} className={cls}>
                  {idx + 1}. {stage}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="btn-row">
        <button type="button" onClick={fetchTracking}>
          Refresh Tracking
        </button>
        <Link to="/dashboard">
          <button type="button" className="btn-outline">
            Back to Dashboard
          </button>
        </Link>
      </div>
    </div>
  );
}

export default TrackOrder;

