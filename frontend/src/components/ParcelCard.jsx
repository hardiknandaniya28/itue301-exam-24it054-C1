const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) => {
  const statusClass = `status-badge status-${status}`;
  const statusLabel = STATUS_LABELS[status] || status;

  return (
    <article className="card parcel-card">
      <div className="parcel-card-header">
        <div className="parcel-id-group">
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="badge badge-express">EXPRESS</span>
          )}
          <span className={`badge ${statusClass}`}>{statusLabel}</span>
        </div>
      </div>

      <dl className="parcel-details">
        <div>
          <dt>Destination</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{Number(weightKg).toFixed(1)} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd>₹{Number(charge).toFixed(2)}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel?.(trackingId)}
          >
            Cancel Parcel
          </button>
        </div>
      )}
    </article>
  );
};

export default ParcelCard;
