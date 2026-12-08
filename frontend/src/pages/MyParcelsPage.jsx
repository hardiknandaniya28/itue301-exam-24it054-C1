import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import {
  cancelParcelById,
  fetchMyParcels,
  getErrorMessage,
} from '../services/api';

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const MyParcelsPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchMyParcels();
      setParcels(res.data || []);
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
        navigate('/login', { replace: true });
        return;
      }
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    let active = true;

    const initFetch = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchMyParcels();
        if (active) {
          setParcels(res.data || []);
        }
      } catch (err) {
        if (!active) return;
        if (err?.response?.status === 401) {
          logout();
          navigate('/login', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initFetch();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  const handleCancel = async (trackingId) => {
    setError('');
    setActionMessage('');

    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) {
      setError(`Parcel ${trackingId} not found`);
      return;
    }

    setCancelling(true);
    try {
      const res = await cancelParcelById(target._id);
      const updated = res.data;
      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId
            ? { ...parcel, ...updated, originHubId: parcel.originHubId }
            : parcel
        )
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
        navigate('/login', { replace: true });
        return;
      }
      setError(getErrorMessage(err, `Failed to cancel parcel ${trackingId}`));
    } finally {
      setCancelling(false);
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="muted-text">
            Track your shipments and cancel parcels that are still booked.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadParcels}
            disabled={loading || cancelling}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link className="btn btn-primary" to="/book">
            + Book Parcel
          </Link>
        </div>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {STATUS_FILTERS.map((statusOption) => (
          <button
            key={statusOption}
            type="button"
            className={`filter-btn ${
              statusFilter === statusOption ? 'filter-btn-active' : ''
            }`}
            onClick={() => setStatusFilter(statusOption)}
          >
            {statusOption}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {cancelling && (
        <div className="alert loading-indicator" role="status">
          Updating parcel cancellation...
        </div>
      )}

      {loading ? (
        <div className="card loading-indicator" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading your parcels...
        </div>
      ) : parcels.length === 0 ? (
        <div className="card empty-state">
          <h3>No parcels booked yet</h3>
          <p className="muted-text">
            Book your first shipment to start tracking it here.
          </p>
          <Link className="btn btn-primary" to="/book">
            Book a Parcel
          </Link>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <h3>No parcels with status &ldquo;{statusFilter}&rdquo;</h3>
          <p className="muted-text">
            Try selecting another status filter above.
          </p>
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default MyParcelsPage;
