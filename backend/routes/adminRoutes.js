const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const checkOrderStatus = require('../middleware/checkOrderStatus');
const checkStageTime = require('../middleware/checkStageTime');
const {
  getAllOrders,
  updateOrderStatus,
  getStats
} = require('../controllers/adminController');

// All admin routes require authentication and Admin role
router.use(auth, isAdmin);

router.get('/orders', getAllOrders);
router.patch('/orders/:id/status', checkOrderStatus, checkStageTime, updateOrderStatus);
router.get('/stats', getStats);

module.exports = router;

