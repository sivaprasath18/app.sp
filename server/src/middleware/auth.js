const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : req.query.token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await db.get(
      'SELECT id, full_name, email, role, bio, city, occupation, avatar_initials, is_active, created_at FROM users WHERE id = ?',
      [payload.id]
    );
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account not found or has been deactivated.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
  }
}

async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const payload = jwt.verify(token, config.jwtSecret);
      const user = await db.get(
        'SELECT id, full_name, email, role, avatar_initials, is_active FROM users WHERE id = ?',
        [payload.id]
      );
      if (user && user.is_active) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  next();
}

module.exports = {
  signToken,
  authenticate,
  optionalAuth,
  requireAdmin,
};
