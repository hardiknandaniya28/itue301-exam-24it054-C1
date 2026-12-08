import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createParcel, fetchHubs, getErrorMessage } from '../services/api';

const BookParcelPage = () => {
  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;

    const loadHubs = async () => {
      try {
        const res = await fetchHubs();
        if (!active) return;
        const hubList = res.data || [];
        setHubs(hubList);
        const firstOperational = hubList.find((hub) => hub.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load courier hubs'));
        }
      } finally {
        if (active) {
          setLoadingHubs(false);
        }
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Compute estimated charge during render using the examination formula
  const parsedWeight = Number(weightKg);
  const hasValidWeight =
    !Number.isNaN(parsedWeight) && parsedWeight >= 0.1 && parsedWeight <= 30;
  const estimatedCharge = hasValidWeight
    ? Number(
        (
          (50 + 20 * parsedWeight) *
          (serviceType === 'express' ? 1.5 : 1)
        ).toFixed(2)
      )
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an operational origin hub');
      return;
    }

    if (!hasValidWeight) {
      setError('Weight must be between 0.1 kg and 30 kg');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createParcel({
        originHubId,
        destinationCity: destinationCity.trim(),
        weightKg: parsedWeight,
        serviceType,
        charge: estimatedCharge,
      });
      setBookedParcel(res.data);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to book parcel'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Parcel</h1>
          <p className="muted-text">
            Choose an operational origin hub, parcel weight, and delivery speed.
          </p>
        </div>
        <Link className="btn btn-outline" to="/my-parcels">
          View My Parcels
        </Link>
      </div>

      <div className="booking-layout">
        <div className="card">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {bookedParcel && (
            <div className="alert alert-success" role="status">
              <strong>Parcel booked!</strong> Tracking ID:{' '}
              <code>{bookedParcel.trackingId}</code> (Charge: ₹
              {Number(bookedParcel.charge).toFixed(2)}).{' '}
              <Link to="/my-parcels">Go to My Parcels</Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="originHubId">Origin Hub</label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={loadingHubs}
                required
              >
                <option value="">
                  {loadingHubs ? 'Loading hubs...' : 'Select an origin hub'}
                </option>
                {hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={!hub.isOperational}
                  >
                    {hub.name} — {hub.city} ({hub.pincode})
                    {!hub.isOperational ? ' [Non-Operational]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Mumbai"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg)</label>
                <input
                  id="weightKg"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <small className="helper-text">Allowed range: 0.1 – 30 kg</small>
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service Type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard (1x)</option>
                  <option value="express">Express (1.5x)</option>
                </select>
              </div>
            </div>

            <div className="estimate-box">
              <div>
                <span className="estimate-label">Estimated Charge</span>
                <small className="helper-text">
                  Formula: (50 + 20 × weightKg) ×{' '}
                  {serviceType === 'express' ? '1.5' : '1'}
                </small>
              </div>
              <span className="estimate-amount">
                ₹{estimatedCharge.toFixed(2)}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || loadingHubs}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default BookParcelPage;
