const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const validateOrder = require('../middleware/validateOrder');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  trackOrder,
  updateOrder,
  cancelOrder
} = require('../controllers/orderController');

// All order routes require authentication
router.use(auth);

router.post('/', validateOrder, createOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);
router.get('/:id/track', trackOrder);
router.put('/:id', validateOrder, updateOrder);
router.delete('/:id', cancelOrder);

module.exports = router;

