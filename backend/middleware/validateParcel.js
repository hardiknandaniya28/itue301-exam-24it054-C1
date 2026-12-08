const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const VALID_SERVICE_TYPES = ['standard', 'express'];

/**
 * Validates incoming parcel booking payload before controller execution.
 */
const validateParcel = (req, _res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType, charge } = req.body || {};
  const details = {};

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    details.originHubId = 'Valid originHubId is required';
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    details.destinationCity = 'destinationCity is required';
  }

  const parsedWeight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || Number.isNaN(parsedWeight)) {
    details.weightKg = 'weightKg must be a valid number';
  } else if (parsedWeight < 0.1 || parsedWeight > 30) {
    details.weightKg = 'weightKg must be between 0.1 and 30';
  }

  if (!serviceType || !VALID_SERVICE_TYPES.includes(serviceType)) {
    details.serviceType = 'serviceType must be either standard or express';
  }

  if (charge !== undefined) {
    const parsedCharge = Number(charge);
    if (Number.isNaN(parsedCharge) || parsedCharge < 0) {
      details.charge = 'charge must be a non-negative number';
    }
  }

  if (Object.keys(details).length > 0) {
    return next(new AppError(400, 'Parcel validation failed', 'VALIDATION_ERROR', details));
  }

  return next();
};

module.exports = validateParcel;
