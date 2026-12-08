const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/v1/hubs
 * Lists all courier hubs (optionally filtered by ?isOperational=true|false).
 */
const getHubs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.isOperational === 'true') {
    filter.isOperational = true;
  } else if (req.query.isOperational === 'false') {
    filter.isOperational = false;
  }

  const hubs = await Hub.find(filter).sort({ name: 1 });

  return res.status(200).json({
    success: true,
    count: hubs.length,
    data: hubs,
  });
});

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update a hub's operational status.
 */
const updateHubOperationStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isOperational } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid hub ID', 'VALIDATION_ERROR');
  }

  if (typeof isOperational !== 'boolean') {
    throw new AppError(
      400,
      'isOperational must be provided as a boolean',
      'VALIDATION_ERROR',
      { isOperational: 'isOperational must be true or false' }
    );
  }

  const hub = await Hub.findByIdAndUpdate(
    id,
    { isOperational },
    { new: true, runValidators: true }
  );

  if (!hub) {
    throw new AppError(404, 'Hub not found', 'HUB_NOT_FOUND');
  }

  return res.status(200).json({
    success: true,
    data: hub,
  });
});

module.exports = { getHubs, updateHubOperationStatus };
