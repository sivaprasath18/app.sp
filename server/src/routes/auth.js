const express = require('express');
const db = require('../db');
const { hashPassword, verifyPassword, generateToken, getInitials } = require('../utils/crypto');
const { signToken, authenticate } = require('../middleware/auth');
const { isEmail, cleanText } = require('../middleware/validate');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const fullName = cleanText(req.body.full_name, 120);
    const email = cleanText(req.body.email, 160).toLowerCase();
    const password = String(req.body.password || '');
    const city = cleanText(req.body.city, 100);
    const occupation = cleanText(req.body.occupation, 100);

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const initials = getInitials(fullName);
    const result = await db.run(
      `INSERT INTO users (full_name, email, password_hash, role, city, occupation, avatar_initials)
       VALUES (?, ?, ?, 'user', ?, ?, ?)`,
      [fullName, email, passwordHash, city || null, occupation || null, initials]
    );

    await db.run(
      `INSERT INTO achievements (user_id, badge_key, badge_title, badge_description)
       VALUES (?, 'welcome', 'Conscious Observer', 'Joined PHOTORA to learn responsible public photography under Indian law.')`,
      [result.insertId]
    );
    await db.run(
      `INSERT INTO learning_history (user_id, activity_type, activity_title, details)
       VALUES (?, 'account', 'Joined PHOTORA', 'Created a new learner account')`,
      [result.insertId]
    );

    const user = await db.get(
      'SELECT id, full_name, email, role, bio, city, occupation, avatar_initials, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    const token = signToken(user);
    res.status(201).json({ message: 'Account created successfully.', token, user });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const email = cleanText(req.body.email, 160).toLowerCase();
    const password = String(req.body.password || '');

    if (!isEmail(email) || !password) {
      return res.status(400).json({ error: 'Please enter a valid email and password.' });
    }

    const userRow = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!userRow.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated. Contact the administrator.' });
    }

    const user = {
      id: userRow.id,
      full_name: userRow.full_name,
      email: userRow.email,
      role: userRow.role,
      bio: userRow.bio,
      city: userRow.city,
      occupation: userRow.occupation,
      avatar_initials: userRow.avatar_initials,
      created_at: userRow.created_at,
    };
    const token = signToken(user);
    res.json({ message: 'Welcome back!', token, user });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = cleanText(req.body.email, 160).toLowerCase();
    if (!isEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid registered email address.' });
    }

    const user = await db.get('SELECT id, full_name FROM users WHERE email = ?', [email]);
    if (!user) {
      // Return generic success to avoid leaking user emails
      return res.json({
        message: 'If an account matches this email, a password reset code has been generated.',
      });
    }

    const resetToken = generateToken(6).toUpperCase();
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    await db.run(
      'UPDATE users SET reset_token = ?, reset_token_expires = ?, updated_at = ? WHERE id = ?',
      [resetToken, expires, db.nowIso(), user.id]
    );

    // Since this is a local educational demo without an SMTP mail server, return the demo reset code clearly.
    res.json({
      message: 'A password reset code has been generated (valid for 30 minutes).',
      demo_reset_code: resetToken,
      note: 'In production, this code is emailed securely via SMTP. Use it below to reset your password now.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res, next) => {
  try {
    const email = cleanText(req.body.email, 160).toLowerCase();
    const resetCode = cleanText(req.body.reset_code, 64).toUpperCase();
    const newPassword = String(req.body.new_password || '');

    if (!isEmail(email) || !resetCode) {
      return res.status(400).json({ error: 'Email and reset code are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const user = await db.get('SELECT id, reset_token, reset_token_expires FROM users WHERE email = ?', [email]);
    if (!user || !user.reset_token || user.reset_token !== resetCode) {
      return res.status(400).json({ error: 'Invalid reset code or email address.' });
    }

    if (user.reset_token_expires && user.reset_token_expires < db.nowIso()) {
      return res.status(400).json({ error: 'This reset code has expired. Please request a new one.' });
    }

    const newHash = hashPassword(newPassword);
    await db.run(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL, updated_at = ? WHERE id = ?',
      [newHash, db.nowIso(), user.id]
    );

    res.json({ message: 'Password updated successfully. You can now log in with your new password.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    res.json({ user: req.user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const fullName = cleanText(req.body.full_name, 120);
    const bio = cleanText(req.body.bio, 500);
    const city = cleanText(req.body.city, 100);
    const occupation = cleanText(req.body.occupation, 100);

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }

    await db.run(
      'UPDATE users SET full_name = ?, bio = ?, city = ?, occupation = ?, avatar_initials = ?, updated_at = ? WHERE id = ?',
      [fullName, bio || null, city || null, occupation || null, getInitials(fullName), db.nowIso(), req.user.id]
    );

    const user = await db.get(
      'SELECT id, full_name, email, role, bio, city, occupation, avatar_initials, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ message: 'Profile updated successfully.', user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authenticate, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.current_password || '');
    const newPassword = String(req.body.new_password || '');

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const row = await db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    await db.run(
      'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
      [hashPassword(newPassword), db.nowIso(), req.user.id]
    );
    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
