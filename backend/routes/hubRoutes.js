const express = require('express');
const { getHubs, updateHubOperationStatus } = require('../controllers/hubController');
const { authGuard, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), updateHubOperationStatus);

module.exports = router;
