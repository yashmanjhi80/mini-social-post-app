const User = require('../models/User');
const { verifyToken } = require('../utils/token');

async function readUserFromHeader(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;

  const payload = verifyToken(header.slice(7));
  return User.findById(payload.sub);
}

async function requireAuth(req, res, next) {
  try {
    const user = await readUserFromHeader(req);
    if (!user) return res.status(401).json({ message: 'Please log in to continue' });
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Your session has expired. Please log in again' });
  }
}

// Used by the public feed: guests can read it, logged-in users also get likedByMe.
async function optionalAuth(req, _res, next) {
  try {
    req.user = await readUserFromHeader(req);
  } catch (error) {
    req.user = null;
  }
  return next();
}

module.exports = { requireAuth, optionalAuth };
