const { loadData, saveData, STAGES } = require('../data/store');

// POST /api/orders - Customer creates a new order (starts at Placed)
const createOrder = (req, res) => {
  const { pickupAddress, deliveryAddress, parcelWeight, receiverName, receiverPhone } = req.body;
  const data = loadData();
  const now = new Date().toISOString();

  const newOrder = {
    id: `${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    userId: req.user.id,
    customerName: req.user.name,
    pickupAddress,
    deliveryAddress,
    parcelWeight: Number(parcelWeight),
    receiverName,
    receiverPhone,
    status: 'Placed',
    statusUpdatedAt: now,
    createdAt: now
  };

  data.orders.push(newOrder);
  saveData(data);

  res.status(201).json({
    message: 'Order placed successfully',
    order: newOrder
  });
};

// GET /api/orders - Customer gets their own orders
const getMyOrders = (req, res) => {
  const data = loadData();
  const orders = data.orders.filter((o) => o.userId === req.user.id);
  res.status(200).json({ orders });
};

// GET /api/orders/:id - Get one order (owner or Admin)
const getOrderById = (req, res) => {
  const data = loadData();
  const order = data.orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (order.userId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  res.status(200).json({ order });
};

// GET /api/orders/:id/track - Live tracking info
const trackOrder = (req, res) => {
  const data = loadData();
  const order = data.orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (order.userId !== req.user.id && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  const delayMinutes = Number(process.env.STAGE_DELAY_MINUTES || 0);
  const delayMs = delayMinutes * 60 * 1000;
  const elapsed = Date.now() - new Date(order.statusUpdatedAt).getTime();

  let timeRemainingSeconds = 0;
  if (order.status !== 'Delivered' && order.status !== 'Cancelled' && elapsed < delayMs) {
    timeRemainingSeconds = Math.ceil((delayMs - elapsed) / 1000);
  }

  const currentIndex = STAGES.indexOf(order.status);
  const nextStage =
    currentIndex >= 0 && currentIndex < STAGES.length - 1 ? STAGES[currentIndex + 1] : null;

  res.status(200).json({
    orderId: order.id,
    currentStage: order.status,
    nextStage,
    statusUpdatedAt: order.statusUpdatedAt,
    timeRemainingSeconds,
    stages: STAGES
  });
};

// PUT /api/orders/:id - Customer edits order (only while status is Placed)
const updateOrder = (req, res) => {
  const data = loadData();
  const index = data.orders.findIndex((o) => o.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const order = data.orders[index];
  if (order.userId !== req.user.id) {
    return res.status(403).json({ message: 'Access denied' });
  }

  if (order.status !== 'Placed') {
    return res.status(400).json({
      message: `Cannot edit order. Order is already ${order.status}.`
    });
  }

  const { pickupAddress, deliveryAddress, parcelWeight, receiverName, receiverPhone } = req.body;
  data.orders[index] = {
    ...order,
    pickupAddress,
    deliveryAddress,
    parcelWeight: Number(parcelWeight),
    receiverName,
    receiverPhone
  };

  saveData(data);
  res.status(200).json({
    message: 'Order updated successfully',
    order: data.orders[index]
  });
};

// DELETE /api/orders/:id - Customer cancels order (only while status is Placed)
const cancelOrder = (req, res) => {
  const data = loadData();
  const index = data.orders.findIndex((o) => o.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const order = data.orders[index];
  if (order.userId !== req.user.id) {
    return res.status(403).json({ message: 'Access denied' });
  }

  if (order.status !== 'Placed') {
    return res.status(400).json({
      message: `Cannot cancel order. Order is already ${order.status}.`
    });
  }

  data.orders[index].status = 'Cancelled';
  data.orders[index].statusUpdatedAt = new Date().toISOString();
  saveData(data);

  res.status(200).json({
    message: 'Order cancelled successfully',
    order: data.orders[index]
  });
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  trackOrder,
  updateOrder,
  cancelOrder
};

