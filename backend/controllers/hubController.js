const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const { cache, CACHE_KEYS, CACHE_TTL_SECONDS } = require('../config/cache');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/v1/hubs
 * Lists all courier hubs (caches unfiltered responses under 'hubs:all' for 60s).
 */
const getHubs = asyncHandler(async (req, res) => {
  const hasFilter =
    req.query.isOperational === 'true' || req.query.isOperational === 'false';

  if (!hasFilter) {
    const cachedHubs = cache.get(CACHE_KEYS.HUBS_ALL);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(CACHE_KEYS.HUBS_ALL, hubs, CACHE_TTL_SECONDS);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: hubs.length,
      data: hubs,
    });
  }

  const filter = { isOperational: req.query.isOperational === 'true' };
  const hubs = await Hub.find(filter).sort({ name: 1 }).lean();
  res.set('X-Cache', 'MISS');

  return res.status(200).json({
    success: true,
    count: hubs.length,
    data: hubs,
  });
});

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update a hub's operational status and invalidate 'hubs:all'.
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

  cache.del(CACHE_KEYS.HUBS_ALL);

  return res.status(200).json({
    success: true,
    data: hub,
  });
});

module.exports = { getHubs, updateHubOperationStatus };
