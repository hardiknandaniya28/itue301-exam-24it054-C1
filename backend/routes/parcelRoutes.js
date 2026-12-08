const express = require('express');
const {
  createParcel,
  getAllParcels,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const { authGuard, authorize } = require('../middleware/auth');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.get('/', authGuard, authorize('agent'), getAllParcels);
router.post('/', authGuard, validateParcel, createParcel);
router.get('/my', authGuard, getMyParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
