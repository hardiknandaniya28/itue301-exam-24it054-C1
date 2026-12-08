const NodeCache = require('node-cache');

const CACHE_TTL_SECONDS = 60;

/**
 * Shared node-cache instance with a 60-second TTL.
 */
const cache = new NodeCache({
  stdTTL: CACHE_TTL_SECONDS,
  checkperiod: 120,
  useClones: true,
});

const CACHE_KEYS = {
  HUBS_ALL: 'hubs:all',
};

module.exports = { cache, CACHE_KEYS, CACHE_TTL_SECONDS };
