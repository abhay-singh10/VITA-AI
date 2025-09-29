const express = require('express');
const cors = require('cors');

// Import routes
const adminRoutes = require('./routes/admin');
const recommendationsRoutes = require('./routes/recommendations');
const actionsRoutes = require('./routes/actions');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/admin', adminRoutes);
app.use('/recommendations', recommendationsRoutes);
app.use('/actions', actionsRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ status: "Vita AI Smart Task Manager backend is running 🚀" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;