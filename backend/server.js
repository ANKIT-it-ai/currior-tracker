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

const seedReady = seedDemoUsers();

// Ensure default demo accounts exist before handling serverless requests
app.use(async (req, res, next) => {
  await seedReady;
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

// Create default demo users if not already present
async function seedDemoUsers() {
  const data = loadData();
  const demoUsers = [
    {
      id: 'admin-1',
      name: 'Admin User',
      email: 'admin@courier.com',
      passwordPlain: 'admin123',
      role: 'Admin'
    },
    {
      id: 'customer-1',
      name: 'Ankit',
      email: 'ankit@test.com',
      passwordPlain: 'ankit@test.com',
      role: 'Customer'
    }
  ];

  let modified = false;
  for (const demo of demoUsers) {
    const existing = data.users.find(
      (u) => u.email.toLowerCase() === demo.email.toLowerCase()
    );
    if (!existing) {
      const hashedPassword = await bcrypt.hash(demo.passwordPlain, 10);
      data.users.push({
        id: demo.id,
        name: demo.name,
        email: demo.email,
        password: hashedPassword,
        role: demo.role
      });
      modified = true;
      console.log(`Default ${demo.role} created -> Email: ${demo.email} | Password: ${demo.passwordPlain}`);
    }
  }

  if (modified) {
    saveData(data);
  }
}

if (require.main === module) {
  seedReady.then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;

