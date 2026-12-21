const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { signToken } = require('../utils/token');

const router = express.Router();

function authResponse(res, status, user) {
  return res.status(status).json({ token: signToken(user), user: user.toPublicJSON() });
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const username = String(req.body.username || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: 'Name, username, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      const field = existing.email === email ? 'Email' : 'Username';
      return res.status(409).json({ message: `${field} is already registered` });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, username, email, passwordHash });
    return authResponse(res, 201, user);
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return authResponse(res, 200, user);
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
});

// Toggle follow for the Follow button shown on each post card.
router.post('/follow/:username', requireAuth, async (req, res, next) => {
  try {
    const username = String(req.params.username || '').trim().toLowerCase();
    if (username === req.user.username) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }
    const target = await User.findOne({ username });
    if (!target) return res.status(404).json({ message: 'User not found' });

    const index = req.user.following.findIndex((item) => item.username === username);
    if (index >= 0) req.user.following.splice(index, 1);
    else req.user.following.push({ user: target._id, username: target.username });

    await req.user.save();
    return res.json({ user: req.user.toPublicJSON(), following: index < 0 });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
