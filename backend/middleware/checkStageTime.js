// Blocks moving to the next stage until STAGE_DELAY_MINUTES have passed
const checkStageTime = (req, res, next) => {
  const order = req.order;
  const delayMinutes = Number(process.env.STAGE_DELAY_MINUTES || 2);
  const delayMs = delayMinutes * 60 * 1000;

  const lastUpdated = new Date(order.statusUpdatedAt).getTime();
  const now = Date.now();
  const elapsed = now - lastUpdated;

  if (elapsed < delayMs) {
    const remainingSeconds = Math.ceil((delayMs - elapsed) / 1000);
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;

    return res.status(400).json({
      message: `Too early to move to the next stage. Please wait ${mins}m ${secs}s.`,
      timeRemainingSeconds: remainingSeconds
    });
  }

  next();
};

module.exports = checkStageTime;

