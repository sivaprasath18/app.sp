const express = require('express');
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { cleanText, isValidUrl, toPositiveInt } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate, requireAdmin);

// GET /api/admin/analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const [
      usersCount,
      lessonsCount,
      legalCount,
      quizzesCount,
      scenariosCount,
      resourcesCount,
      downloadsSum,
      attemptsStats,
      openMessages,
      certsCount,
      categoryBreakdown,
      recentUsers,
      recentAttempts,
      topLessons,
    ] = await Promise.all([
      db.get('SELECT COUNT(*) AS c FROM users'),
      db.get('SELECT COUNT(*) AS c FROM lessons'),
      db.get('SELECT COUNT(*) AS c FROM legal_references'),
      db.get('SELECT COUNT(*) AS c FROM quiz_questions'),
      db.get('SELECT COUNT(*) AS c FROM scenarios'),
      db.get('SELECT COUNT(*) AS c FROM resources'),
      db.get('SELECT COALESCE(SUM(download_count), 0) AS total FROM resources'),
      db.get('SELECT COUNT(*) AS total, COALESCE(AVG(score_percent), 0) AS avg_score FROM quiz_attempts'),
      db.get("SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'open'"),
      db.get('SELECT COUNT(*) AS c FROM certificates'),
      db.query('SELECT category, COUNT(*) AS count FROM lessons GROUP BY category ORDER BY count DESC'),
      db.query('SELECT id, full_name, email, role, city, is_active, created_at FROM users ORDER BY created_at DESC LIMIT 8'),
      db.query(
        `SELECT qa.id, u.full_name, qa.mode, qa.difficulty, qa.score_percent, qa.passed, qa.created_at
         FROM quiz_attempts qa JOIN users u ON u.id = qa.user_id ORDER BY qa.created_at DESC LIMIT 10`
      ),
      db.query(
        `SELECT l.title, l.category, COUNT(up.id) AS completions
         FROM lessons l LEFT JOIN user_progress up ON up.lesson_id = l.id AND up.completed = 1
         GROUP BY l.id ORDER BY completions DESC LIMIT 6`
      ),
    ]);

    const diffBreakdown = await db.query('SELECT difficulty, COUNT(*) AS count FROM quiz_questions GROUP BY difficulty');

    res.json({
      totals: {
        users: usersCount.c,
        lessons: lessonsCount.c,
        legal_references: legalCount.c,
        quiz_questions: quizzesCount.c,
        scenarios: scenariosCount.c,
        resources: resourcesCount.c,
        pdf_downloads: downloadsSum.total,
        quiz_attempts: attemptsStats.total,
        avg_quiz_score: Number(Number(attemptsStats.avg_score || 0).toFixed(1)),
        open_feedback: openMessages.c,
        certificates_issued: certsCount.c,
      },
      category_breakdown: categoryBreakdown,
      difficulty_breakdown: diffBreakdown,
      recent_users: recentUsers,
      recent_attempts: recentAttempts,
      top_lessons: topLessons,
      db_client: db.getClientName(),
    });
  } catch (err) {
    next(err);
  }
});

// ---- USERS ----
router.get('/users', async (req, res, next) => {
  try {
    const users = await db.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.city, u.occupation, u.is_active, u.created_at,
        (SELECT COUNT(*) FROM user_progress up WHERE up.user_id = u.id AND up.completed = 1) AS lessons_done,
        (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.user_id = u.id) AS quiz_count
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.put('/users/:id', async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid user ID.' });
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    const isActive = req.body.is_active ? 1 : 0;
    if (id === req.user.id && (!isActive || role !== 'admin')) {
      return res.status(400).json({ error: 'You cannot deactivate or demote your own admin account.' });
    }
    await db.run('UPDATE users SET role = ?, is_active = ?, updated_at = ? WHERE id = ?', [role, isActive, db.nowIso(), id]);
    res.json({ message: 'User updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// ---- LESSONS ----
router.get('/lessons', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM lessons ORDER BY sort_order ASC, id ASC');
    res.json({ lessons: rows.map((r) => ({ ...r, key_takeaways: db.safeJsonParse(r.key_takeaways, []) })) });
  } catch (err) {
    next(err);
  }
});

router.post('/lessons', async (req, res, next) => {
  try {
    const title = cleanText(req.body.title, 200);
    const category = cleanText(req.body.category, 60);
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : 'beginner';
    const summary = cleanText(req.body.summary, 600);
    const content = cleanText(req.body.content, 15000);
    const legalBasis = cleanText(req.body.legal_basis, 255);
    const readingTime = Math.max(1, Number(req.body.reading_time_min) || 5);
    const takeaways = Array.isArray(req.body.key_takeaways) ? req.body.key_takeaways : [];
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;

    if (!title || !category || !summary || !content) {
      return res.status(400).json({ error: 'Title, category, summary, and content are required.' });
    }

    const ins = await db.run(
      `INSERT INTO lessons (slug, title, category, difficulty, reading_time_min, summary, content, key_takeaways, legal_basis, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [slug, title, category, difficulty, readingTime, summary, content, JSON.stringify(takeaways), legalBasis || null]
    );
    res.status(201).json({ id: ins.insertId, message: 'Lesson created.' });
  } catch (err) {
    next(err);
  }
});

router.put('/lessons/:id', async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const title = cleanText(req.body.title, 200);
    const category = cleanText(req.body.category, 60);
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : 'beginner';
    const summary = cleanText(req.body.summary, 600);
    const content = cleanText(req.body.content, 15000);
    const legalBasis = cleanText(req.body.legal_basis, 255);
    const readingTime = Math.max(1, Number(req.body.reading_time_min) || 5);
    const isPublished = req.body.is_published === undefined ? 1 : req.body.is_published ? 1 : 0;

    if (!id || !title || !summary) return res.status(400).json({ error: 'Valid ID, title, and summary are required.' });
    await db.run(
      `UPDATE lessons SET title = ?, category = ?, difficulty = ?, reading_time_min = ?, summary = ?, content = ?, legal_basis = ?, is_published = ?, updated_at = ?
       WHERE id = ?`,
      [title, category, difficulty, readingTime, summary, content, legalBasis || null, isPublished, db.nowIso(), id]
    );
    res.json({ message: 'Lesson updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/lessons/:id', async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    await db.run('DELETE FROM lessons WHERE id = ?', [id]);
    res.json({ message: 'Lesson deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---- LEGAL REFERENCES ----
router.get('/legal-references', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM legal_references ORDER BY id DESC');
    res.json({ references: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/legal-references', async (req, res, next) => {
  try {
    const title = cleanText(req.body.title, 220);
    const refType = cleanText(req.body.ref_type, 40) || 'Statute';
    const citation = cleanText(req.body.citation, 200);
    const year = Number(req.body.year) || new Date().getFullYear();
    const category = cleanText(req.body.category, 80) || 'Privacy';
    const summary = cleanText(req.body.summary, 2000);
    const relevance = cleanText(req.body.relevance_to_photography, 2000);
    const sourceName = cleanText(req.body.source_name, 160);
    const sourceUrl = cleanText(req.body.source_url, 500);
    const verifiedDate = cleanText(req.body.verified_date, 20) || new Date().toISOString().slice(0, 10);

    if (!title || !citation || !summary || !isValidUrl(sourceUrl)) {
      return res.status(400).json({ error: 'Title, citation, summary, and valid source URL are required.' });
    }
    const ins = await db.run(
      `INSERT INTO legal_references (title, ref_type, citation, year, category, summary, relevance_to_photography, source_name, source_url, verified_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, refType, citation, year, category, summary, relevance || summary, sourceName || 'Official Source', sourceUrl, verifiedDate]
    );
    res.status(201).json({ id: ins.insertId, message: 'Legal reference added.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/legal-references/:id', async (req, res, next) => {
  try {
    await db.run('DELETE FROM legal_references WHERE id = ?', [toPositiveInt(req.params.id)]);
    res.json({ message: 'Legal reference deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---- QUIZ QUESTIONS ----
router.get('/quiz-questions', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM quiz_questions ORDER BY id DESC');
    res.json({ questions: rows.map((r) => ({ ...r, options: db.safeJsonParse(r.options_json, []) })) });
  } catch (err) {
    next(err);
  }
});

router.post('/quiz-questions', async (req, res, next) => {
  try {
    const question = cleanText(req.body.question, 800);
    const options = Array.isArray(req.body.options) ? req.body.options.map((o) => cleanText(String(o), 300)).filter(Boolean) : [];
    const correctIndex = Number(req.body.correct_index);
    const explanation = cleanText(req.body.explanation, 1500);
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : 'beginner';
    const category = cleanText(req.body.category, 80) || 'Public Places';
    const legalRef = cleanText(req.body.legal_ref, 180);

    if (!question || options.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length || !explanation) {
      return res.status(400).json({ error: 'Provide question, at least 2 options, valid correct index, and explanation.' });
    }
    const ins = await db.run(
      `INSERT INTO quiz_questions (question, options_json, correct_index, explanation, difficulty, category, legal_ref)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [question, JSON.stringify(options), correctIndex, explanation, difficulty, category, legalRef || null]
    );
    res.status(201).json({ id: ins.insertId, message: 'Quiz question added.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/quiz-questions/:id', async (req, res, next) => {
  try {
    await db.run('DELETE FROM quiz_questions WHERE id = ?', [toPositiveInt(req.params.id)]);
    res.json({ message: 'Quiz question deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---- FEEDBACK / CONTACT ----
router.get('/messages', async (req, res, next) => {
  try {
    const messages = await db.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.put('/messages/:id', async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const status = ['open', 'reviewed', 'resolved'].includes(req.body.status) ? req.body.status : 'reviewed';
    const notes = cleanText(req.body.admin_notes, 1000);
    await db.run('UPDATE contact_messages SET status = ?, admin_notes = ? WHERE id = ?', [status, notes || null, id]);
    res.json({ message: 'Feedback status updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    await db.run('DELETE FROM contact_messages WHERE id = ?', [toPositiveInt(req.params.id)]);
    res.json({ message: 'Message deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---- ANNOUNCEMENTS ----
router.get('/announcements', async (req, res, next) => {
  try {
    const announcements = await db.query('SELECT * FROM announcements ORDER BY created_at DESC');
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

router.post('/announcements', async (req, res, next) => {
  try {
    const title = cleanText(req.body.title, 200);
    const message = cleanText(req.body.message, 1000);
    const severity = ['info', 'success', 'warning'].includes(req.body.severity) ? req.body.severity : 'info';
    if (!title || !message) return res.status(400).json({ error: 'Title and message are required.' });
    const ins = await db.run(
      'INSERT INTO announcements (title, message, severity, is_active) VALUES (?, ?, ?, 1)',
      [title, message, severity]
    );
    res.status(201).json({ id: ins.insertId, message: 'Announcement published.' });
  } catch (err) {
    next(err);
  }
});

router.put('/announcements/:id', async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const isActive = req.body.is_active ? 1 : 0;
    await db.run('UPDATE announcements SET is_active = ? WHERE id = ?', [isActive, id]);
    res.json({ message: 'Announcement updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/announcements/:id', async (req, res, next) => {
  try {
    await db.run('DELETE FROM announcements WHERE id = ?', [toPositiveInt(req.params.id)]);
    res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---- RESOURCES ----
router.get('/resources', async (req, res, next) => {
  try {
    const rows = await db.query('SELECT id, slug, title, description, category, page_count, download_count, is_active FROM resources ORDER BY id DESC');
    res.json({ resources: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/resources', async (req, res, next) => {
  try {
    const title = cleanText(req.body.title, 200);
    const description = cleanText(req.body.description, 500);
    const category = cleanText(req.body.category, 80) || 'Field Guide';
    const body = cleanText(req.body.body, 4000);
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
    if (!title || !description || !body) return res.status(400).json({ error: 'Title, description, and body are required.' });
    const sections = [{ heading: title, body, points: [] }];
    const ins = await db.run(
      'INSERT INTO resources (slug, title, description, category, page_count, file_label, sections_json) VALUES (?, ?, ?, ?, 1, ?, ?)',
      [slug, title, description, category, `${slug}.pdf`, JSON.stringify(sections)]
    );
    res.status(201).json({ id: ins.insertId, message: 'PDF resource created.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/resources/:id', async (req, res, next) => {
  try {
    await db.run('DELETE FROM resources WHERE id = ?', [toPositiveInt(req.params.id)]);
    res.json({ message: 'Resource deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
