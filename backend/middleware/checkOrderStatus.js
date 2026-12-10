const { loadData, STAGES } = require('../data/store');

// Blocks updates if order is Delivered/Cancelled or if a stage is skipped
const checkOrderStatus = (req, res, next) => {
  const data = loadData();
  const order = data.orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (order.status === 'Delivered' || order.status === 'Cancelled') {
    return res.status(400).json({
      message: `Cannot update order. Order is already ${order.status}.`
    });
  }

  const currentIndex = STAGES.indexOf(order.status);
  const expectedNextStage = STAGES[currentIndex + 1];

  // If the client sends a target status/nextStage, verify it does not skip a stage
  const requestedStage = req.body.nextStage || req.body.status;
  if (requestedStage && requestedStage !== expectedNextStage) {
    return res.status(400).json({
      message: `Cannot skip stages. Current stage is "${order.status}". Next stage must be "${expectedNextStage}".`
    });
  }

  req.order = order;
  req.nextStage = expectedNextStage;
  next();
};

module.exports = checkOrderStatus;

