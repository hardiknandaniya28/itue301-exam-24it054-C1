const crypto = require('crypto');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const PARCEL_STATUSES = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const ALLOWED_STATUS_TRANSITIONS = {
  booked: ['in-transit', 'cancelled'],
  'in-transit': ['out-for-delivery', 'cancelled'],
  'out-for-delivery': ['delivered'],
  delivered: [],
  cancelled: [],
};

const calculateCharge = (weightKg, serviceType) => {
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Number(((50 + 20 * weightKg) * multiplier).toFixed(2));
};

const generateTrackingId = () =>
  `SP-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

/**
 * POST /api/v1/parcels
 * Books a new parcel for the authenticated customer.
 */
const createParcel = asyncHandler(async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType, trackingId } =
    req.body;

  const [originHub, customer] = await Promise.all([
    Hub.findById(originHubId),
    Customer.findById(req.user.id).select('email').lean(),
  ]);

  if (!originHub) {
    throw new AppError(404, 'Origin hub not found', 'HUB_NOT_FOUND');
  }

  if (!originHub.isOperational) {
    throw new AppError(
      400,
      'Selected origin hub is currently not operational',
      'HUB_NOT_OPERATIONAL'
    );
  }

  const parsedWeight = Number(weightKg);
  const resolvedCharge = calculateCharge(parsedWeight, serviceType);

  const parcel = await Parcel.create({
    trackingId:
      typeof trackingId === 'string' && trackingId.trim()
        ? trackingId.trim()
        : generateTrackingId(),
    customerId: req.user.id,
    originHubId,
    destinationCity: destinationCity.trim(),
    weightKg: parsedWeight,
    serviceType,
    charge: resolvedCharge,
    status: 'booked',
  });

  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer?.email || 'unknown',
  });

  return res.status(201).json({
    success: true,
    data: parcel,
  });
});

/**
 * GET /api/v1/parcels/my
 * Lists parcels belonging to the authenticated user, newest first.
 */
const getMyParcels = asyncHandler(async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .populate('originHubId', 'name city pincode isOperational')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    count: parcels.length,
    data: parcels,
  });
});

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Cancels a parcel if owned by the authenticated user.
 */
const cancelParcel = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid parcel ID', 'VALIDATION_ERROR');
  }

  const parcel = await Parcel.findById(id);
  if (!parcel) {
    throw new AppError(404, 'Parcel not found', 'PARCEL_NOT_FOUND');
  }

  if (parcel.customerId.toString() !== req.user.id) {
    throw new AppError(
      403,
      'You are not authorized to cancel this parcel',
      'FORBIDDEN'
    );
  }

  if (!ALLOWED_STATUS_TRANSITIONS[parcel.status]?.includes('cancelled')) {
    throw new AppError(
      400,
      `Cannot cancel a parcel in '${parcel.status}' status`,
      'INVALID_PARCEL_STATE'
    );
  }

  parcel.status = 'cancelled';
  await parcel.save();

  return res.status(200).json({
    success: true,
    data: parcel,
  });
});

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint to update a parcel's delivery status.
 */
const updateParcelStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid parcel ID', 'VALIDATION_ERROR');
  }

  if (!status || !PARCEL_STATUSES.includes(status)) {
    throw new AppError(
      400,
      `status must be one of: ${PARCEL_STATUSES.join(', ')}`,
      'VALIDATION_ERROR',
      { status: `Invalid status value` }
    );
  }

  const parcel = await Parcel.findById(id);
  if (!parcel) {
    throw new AppError(404, 'Parcel not found', 'PARCEL_NOT_FOUND');
  }

  const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[parcel.status] || [];
  if (!allowedNextStatuses.includes(status)) {
    throw new AppError(
      400,
      `Invalid status transition from '${parcel.status}' to '${status}'`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  parcel.status = status;
  await parcel.save();

  return res.status(200).json({
    success: true,
    data: parcel,
  });
});

/**
 * GET /api/v1/parcels
 * Agent-only endpoint to list all parcels for operational management.
 */
const getAllParcels = asyncHandler(async (_req, res) => {
  const parcels = await Parcel.find()
    .populate('customerId', 'name email')
    .populate('originHubId', 'name city pincode isOperational')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    count: parcels.length,
    data: parcels,
  });
});

module.exports = {
  createParcel,
  getAllParcels,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
