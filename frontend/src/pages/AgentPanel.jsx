import { useCallback, useEffect, useState } from 'react';
import {
  fetchAllParcels,
  fetchHubs,
  getErrorMessage,
  updateHubOperation,
  updateParcelStatusById,
} from '../services/api';

const ALLOWED_STATUS_TRANSITIONS = {
  booked: ['in-transit', 'cancelled'],
  'in-transit': ['out-for-delivery', 'cancelled'],
  'out-for-delivery': ['delivered'],
  delivered: [],
  cancelled: [],
};

const AgentPanel = () => {
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [statusDrafts, setStatusDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPanelData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hubsRes, parcelsRes] = await Promise.all([
        fetchHubs(),
        fetchAllParcels(),
      ]);
      const hubList = hubsRes.data || [];
      const parcelList = parcelsRes.data || [];

      setHubs(hubList);
      setParcels(parcelList);
      setStatusDrafts(
        parcelList.reduce((acc, p) => {
          acc[p._id] = p.status;
          return acc;
        }, {})
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load agent panel data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPanelData();
  }, [loadPanelData]);

  const handleToggleHub = async (hub) => {
    setError('');
    setNotice('');
    setBusyId(hub._id);
    try {
      const res = await updateHubOperation(hub._id, !hub.isOperational);
      const updatedHub = res.data;
      setHubs((prev) =>
        prev.map((item) => (item._id === hub._id ? updatedHub : item))
      );
      setNotice(
        `${updatedHub.name} marked as ${
          updatedHub.isOperational ? 'Operational' : 'Non-Operational'
        }.`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update hub status'));
    } finally {
      setBusyId('');
    }
  };

  const handleStatusUpdate = async (parcelId) => {
    const nextStatus = statusDrafts[parcelId];
    if (!nextStatus) return;

    setError('');
    setNotice('');
    setBusyId(parcelId);
    try {
      const res = await updateParcelStatusById(parcelId, nextStatus);
      const updatedParcel = res.data;
      setParcels((prev) =>
        prev.map((item) =>
          item._id === parcelId
            ? { ...item, status: updatedParcel.status }
            : item
        )
      );
      setNotice(
        `Parcel ${updatedParcel.trackingId} updated to "${updatedParcel.status}".`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update parcel status'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p className="muted-text">
            Manage hub operational availability and update live parcel delivery
            statuses.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={loadPanelData}
          disabled={loading}
        >
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="card empty-state">Loading hubs and parcels...</div>
      ) : (
        <div className="agent-sections">
          <section className="card">
            <h2 className="section-title">Courier Hubs ({hubs.length})</h2>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hub Name</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td>{hub.pincode}</td>
                      <td>
                        <span
                          className={`badge ${
                            hub.isOperational
                              ? 'status-delivered'
                              : 'status-cancelled'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Non-Operational'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            hub.isOperational ? 'btn-danger' : 'btn-primary'
                          }`}
                          disabled={busyId === hub._id}
                          onClick={() => handleToggleHub(hub)}
                        >
                          {busyId === hub._id
                            ? 'Updating...'
                            : hub.isOperational
                              ? 'Set Non-Operational'
                              : 'Set Operational'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2 className="section-title">All Parcels ({parcels.length})</h2>
            {parcels.length === 0 ? (
              <p className="muted-text">No parcels found in the system.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Customer</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Charge</th>
                      <th>Current Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => (
                      <tr key={parcel._id}>
                        <td>
                          <strong>{parcel.trackingId}</strong>
                        </td>
                        <td>
                          {parcel.customerId?.name || 'Customer'}
                          {parcel.customerId?.email && (
                            <div className="subtext">
                              {parcel.customerId.email}
                            </div>
                          )}
                        </td>
                        <td>{parcel.destinationCity}</td>
                        <td>
                          {parcel.serviceType === 'express' ? (
                            <span className="badge badge-express">EXPRESS</span>
                          ) : (
                            'Standard'
                          )}
                        </td>
                        <td>₹{Number(parcel.charge).toFixed(2)}</td>
                        <td>
                          <span className={`badge status-badge status-${parcel.status}`}>
                            {parcel.status}
                          </span>
                        </td>
                        <td>
                          <div className="inline-controls">
                            {(() => {
                              const nextOptions =
                                ALLOWED_STATUS_TRANSITIONS[parcel.status] || [];
                              const selectableOptions = [
                                parcel.status,
                                ...nextOptions,
                              ];
                              return (
                                <>
                                  <select
                                    aria-label={`Status for ${parcel.trackingId}`}
                                    value={statusDrafts[parcel._id] || parcel.status}
                                    disabled={nextOptions.length === 0}
                                    onChange={(e) =>
                                      setStatusDrafts((prev) => ({
                                        ...prev,
                                        [parcel._id]: e.target.value,
                                      }))
                                    }
                                  >
                                    {selectableOptions.map((statusOption) => (
                                      <option key={statusOption} value={statusOption}>
                                        {statusOption}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={
                                      busyId === parcel._id ||
                                      nextOptions.length === 0 ||
                                      (statusDrafts[parcel._id] || parcel.status) ===
                                        parcel.status
                                    }
                                    onClick={() => handleStatusUpdate(parcel._id)}
                                  >
                                    {busyId === parcel._id ? 'Saving...' : 'Update'}
                                  </button>
                                </>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
};

export default AgentPanel;
