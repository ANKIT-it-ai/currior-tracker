// Stage time delay disabled so admins can advance stages immediately
const checkStageTime = (req, res, next) => {
  next();
};

module.exports = checkStageTime;

