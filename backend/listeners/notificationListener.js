const parcelEvents = require('../events/parcelEvents');

const NOTIFICATION_DELAY_MS = 2000;
let listenerRegistered = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Simulates an asynchronous SMS notification for a booked parcel.
 * Errors are caught locally so listener failures never crash the server.
 */
const handleParcelBooked = async (payload) => {
  try {
    const { trackingId, destinationCity, email } = payload || {};
    if (!trackingId || !destinationCity || !email) {
      throw new Error('Missing trackingId, destinationCity, or email in parcel-booked event');
    }

    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] trackingId=${trackingId} destination=${destinationCity} email=${email}`
    );

    await sleep(NOTIFICATION_DELAY_MS);

    console.log(
      `[NOTIFY] done  [${new Date().toISOString()}] SMS notification sent for trackingId=${trackingId} to ${email}`
    );
  } catch (error) {
    console.error(
      `[NOTIFY] error [${new Date().toISOString()}] ${error.message}`
    );
  }
};

/**
 * Registers parcel notification listeners once when the server starts.
 */
const registerNotificationListener = () => {
  if (listenerRegistered) {
    return;
  }

  parcelEvents.on('parcel-booked', (payload) => {
    void handleParcelBooked(payload);
  });

  parcelEvents.on('error', (error) => {
    console.error(
      `[NOTIFY] emitter error [${new Date().toISOString()}] ${error.message}`
    );
  });

  listenerRegistered = true;
};

module.exports = { registerNotificationListener, handleParcelBooked };
