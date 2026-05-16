require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const extraRoutes = require('./routes/extra');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/notes', noteRoutes);
app.use('/', extraRoutes);

app.get('/', (req, res) => {
  res.send('AI Notes API is running');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
