const jwt = require('jsonwebtoken');

// Verifies the JWT token from the Authorization header
const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Testing fallback: allow requests without an Authorization header
    req.user = {
      id: '1796810899490',
      email: 'ankit@test.com',
      role: 'Customer',
      name: 'Ankit'
    };
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, role, name }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

module.exports = auth;

