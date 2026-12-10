// Validates required fields when creating or updating an order
const validateOrder = (req, res, next) => {
  const {
    pickupAddress,
    deliveryAddress,
    parcelWeight,
    receiverName,
    receiverPhone
  } = req.body;

  if (
    !pickupAddress ||
    !deliveryAddress ||
    !parcelWeight ||
    !receiverName ||
    !receiverPhone
  ) {
    return res.status(400).json({
      message:
        'All fields are required: pickupAddress, deliveryAddress, parcelWeight, receiverName, receiverPhone'
    });
  }

  if (isNaN(Number(parcelWeight)) || Number(parcelWeight) <= 0) {
    return res.status(400).json({
      message: 'parcelWeight must be a positive number'
    });
  }

  next();
};

module.exports = validateOrder;

