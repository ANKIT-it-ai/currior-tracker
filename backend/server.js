require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { loadData, saveData } = require('./data/store');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Built-in & third-party middleware
app.use(cors());
app.use(express.json());
app.use(logger);

const adminReady = seedAdmin();

// Ensure default Admin exists before handling serverless requests
app.use(async (req, res, next) => {
  await adminReady;
  next();
});

// 2. Routes
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Courier Management System API is running' });
});

// 3. Error handler (must be last)
app.use(errorHandler);

// Create default Admin user if not already present
async function seedAdmin() {
  const data = loadData();
  const adminEmail = 'admin@courier.com';
  const existingAdmin = data.users.find((u) => u.email === adminEmail);

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    data.users.push({
      id: 'admin-1',
      name: 'Admin User',
      email: adminEmail,
      password: hashedPassword,
      role: 'Admin'
    });
    saveData(data);
    console.log('Default Admin created -> Email: admin@courier.com | Password: admin123');
  }
}

if (require.main === module) {
  adminReady.then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;

