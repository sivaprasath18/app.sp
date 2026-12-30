const express = require('express');
const db = require('../db');
const { optionalAuth } = require('../middleware/auth');
const { isEmail, cleanText } = require('../middleware/validate');

const router = express.Router();

// POST /api/contact
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const name = cleanText(req.body.name || req.user?.full_name, 120);
    const email = cleanText(req.body.email || req.user?.email, 160).toLowerCase();
    const msgType = ['contact', 'feedback', 'correction', 'suggestion'].includes(req.body.msg_type)
      ? req.body.msg_type
      : 'feedback';
    const subject = cleanText(req.body.subject, 200);
    const message = cleanText(req.body.message, 3000);
    const rating = req.body.rating ? Math.min(5, Math.max(1, Number(req.body.rating))) : null;

    if (name.length < 2) return res.status(400).json({ error: 'Please provide your name.' });
    if (!isEmail(email)) return res.status(400).json({ error: 'Please provide a valid email address.' });
    if (subject.length < 3) return res.status(400).json({ error: 'Please enter a subject.' });
    if (message.length < 10) return res.status(400).json({ error: 'Please write a message of at least 10 characters.' });

    const ins = await db.run(
      `INSERT INTO contact_messages (user_id, name, email, msg_type, subject, message, rating)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user?.id || null, name, email, msgType, subject, message, rating]
    );

    res.status(201).json({
      id: ins.insertId,
      message: 'Thank you! Your message has been received and our team will review it shortly.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
