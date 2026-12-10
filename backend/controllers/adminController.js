const { loadData, saveData, STAGES } = require('../data/store');

// GET /api/admin/orders - Admin gets all orders
const getAllOrders = (req, res) => {
  const data = loadData();
  res.status(200).json({ orders: data.orders });
};

// PATCH /api/admin/orders/:id/status - Admin moves order to the next stage
const updateOrderStatus = (req, res) => {
  const data = loadData();
  const index = data.orders.findIndex((o) => o.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: 'Order not found' });
  }

  data.orders[index].status = req.nextStage;
  data.orders[index].statusUpdatedAt = new Date().toISOString();
  saveData(data);

  res.status(200).json({
    message: `Order moved to "${req.nextStage}"`,
    order: data.orders[index]
  });
};

// GET /api/admin/stats - Admin sees order count per stage
const getStats = (req, res) => {
  const data = loadData();
  const stats = {};

  STAGES.forEach((stage) => {
    stats[stage] = 0;
  });
  stats.Cancelled = 0;

  data.orders.forEach((order) => {
    if (stats[order.status] !== undefined) {
      stats[order.status] += 1;
    }
  });

  res.status(200).json({
    totalOrders: data.orders.length,
    stats
  });
};

module.exports = {
  getAllOrders,
  updateOrderStatus,
  getStats
};

