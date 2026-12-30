const express = require('express');
const db = require('../db');
const { optionalAuth } = require('../middleware/auth');
const { streamResourcePdf } = require('../pdf-generator');

const router = express.Router();

// GET /api/content/overview - Public summary stats for landing page
router.get('/overview', async (req, res, next) => {
  try {
    const [lessons, refs, quizzes, scenarios, cards, resources] = await Promise.all([
      db.get('SELECT COUNT(*) AS count FROM lessons WHERE is_published = 1'),
      db.get('SELECT COUNT(*) AS count FROM legal_references WHERE is_active = 1'),
      db.get('SELECT COUNT(*) AS count FROM quiz_questions WHERE is_active = 1'),
      db.get('SELECT COUNT(*) AS count FROM scenarios WHERE is_active = 1'),
      db.get('SELECT COUNT(*) AS count FROM flashcards WHERE is_active = 1'),
      db.get('SELECT COUNT(*) AS count FROM resources WHERE is_active = 1'),
    ]);
    res.json({
      lessons: lessons.count,
      legal_references: refs.count,
      quiz_questions: quizzes.count,
      scenarios: scenarios.count,
      flashcards: cards.count,
      resources: resources.count,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/lessons
router.get('/lessons', optionalAuth, async (req, res, next) => {
  try {
    const { category, difficulty, q } = req.query;
    let sql = 'SELECT * FROM lessons WHERE is_published = 1';
    const params = [];

    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (difficulty && difficulty !== 'all') {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (q) {
      sql += ' AND (title LIKE ? OR summary LIKE ? OR content LIKE ? OR legal_basis LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY sort_order ASC, id ASC';

    const rows = await db.query(sql, params);
    let completedIds = new Set();
    let bookmarkedIds = new Set();

    if (req.user) {
      const prog = await db.query('SELECT lesson_id FROM user_progress WHERE user_id = ? AND completed = 1', [req.user.id]);
      completedIds = new Set(prog.map((p) => p.lesson_id));
      const bms = await db.query(
        "SELECT item_id FROM bookmarks WHERE user_id = ? AND item_type = 'lesson'",
        [req.user.id]
      );
      bookmarkedIds = new Set(bms.map((b) => b.item_id));
    }

    const lessons = rows.map((row) => ({
      ...row,
      key_takeaways: db.safeJsonParse(row.key_takeaways, []),
      is_completed: completedIds.has(row.id),
      is_bookmarked: bookmarkedIds.has(row.id),
    }));

    res.json({ lessons });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/lessons/:slugOrId
router.get('/lessons/:slugOrId', optionalAuth, async (req, res, next) => {
  try {
    const param = req.params.slugOrId;
    const isId = /^\d+$/.test(param);
    const row = await db.get(
      isId ? 'SELECT * FROM lessons WHERE id = ? AND is_published = 1' : 'SELECT * FROM lessons WHERE slug = ? AND is_published = 1',
      [param]
    );
    if (!row) return res.status(404).json({ error: 'Lesson not found.' });

    let isCompleted = false;
    let isBookmarked = false;
    if (req.user) {
      const p = await db.get('SELECT completed FROM user_progress WHERE user_id = ? AND lesson_id = ?', [req.user.id, row.id]);
      isCompleted = !!p?.completed;
      const b = await db.get("SELECT id FROM bookmarks WHERE user_id = ? AND item_type = 'lesson' AND item_id = ?", [req.user.id, row.id]);
      isBookmarked = !!b;
    }

    res.json({
      lesson: {
        ...row,
        key_takeaways: db.safeJsonParse(row.key_takeaways, []),
        is_completed: isCompleted,
        is_bookmarked: isBookmarked,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/legal-references
router.get('/legal-references', optionalAuth, async (req, res, next) => {
  try {
    const { ref_type, category, q } = req.query;
    let sql = 'SELECT * FROM legal_references WHERE is_active = 1';
    const params = [];

    if (ref_type && ref_type !== 'all') {
      sql += ' AND ref_type = ?';
      params.push(ref_type);
    }
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (q) {
      sql += ' AND (title LIKE ? OR citation LIKE ? OR summary LIKE ? OR relevance_to_photography LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY year DESC, id ASC';

    const rows = await db.query(sql, params);
    let bookmarkedIds = new Set();
    if (req.user) {
      const bms = await db.query(
        "SELECT item_id FROM bookmarks WHERE user_id = ? AND item_type = 'legal_reference'",
        [req.user.id]
      );
      bookmarkedIds = new Set(bms.map((b) => b.item_id));
    }

    res.json({
      references: rows.map((r) => ({ ...r, is_bookmarked: bookmarkedIds.has(r.id) })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/resources
router.get('/resources', optionalAuth, async (req, res, next) => {
  try {
    const rows = await db.query('SELECT * FROM resources WHERE is_active = 1 ORDER BY id ASC');
    let bookmarkedIds = new Set();
    if (req.user) {
      const bms = await db.query(
        "SELECT item_id FROM bookmarks WHERE user_id = ? AND item_type = 'resource'",
        [req.user.id]
      );
      bookmarkedIds = new Set(bms.map((b) => b.item_id));
    }

    res.json({
      resources: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        category: r.category,
        page_count: r.page_count,
        file_label: r.file_label,
        download_count: r.download_count,
        sections: db.safeJsonParse(r.sections_json, []),
        is_bookmarked: bookmarkedIds.has(r.id),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/resources/:id/download
router.get('/resources/:id/download', async (req, res, next) => {
  try {
    const row = await db.get('SELECT * FROM resources WHERE id = ? AND is_active = 1', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'PDF resource not found.' });

    await db.run('UPDATE resources SET download_count = download_count + 1 WHERE id = ?', [row.id]);
    streamResourcePdf(res, {
      ...row,
      sections: db.safeJsonParse(row.sections_json, []),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/faqs
router.get('/faqs', async (req, res, next) => {
  try {
    const faqs = await db.query('SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order ASC, id ASC');
    res.json({ faqs });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/announcements
router.get('/announcements', async (req, res, next) => {
  try {
    const announcements = await db.query(
      'SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 5'
    );
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

// GET /api/content/search?q=...&type=all|lessons|legal|scenarios|resources|faqs
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const type = String(req.query.type || 'all');
    const like = `%${q}%`;

    const results = {
      lessons: [],
      legal_references: [],
      scenarios: [],
      resources: [],
      faqs: [],
      suggestions: [],
    };

    if (q.length === 0) {
      results.suggestions = [
        'Article 21 privacy',
        'railway station photography',
        'BNS Section 77 voyeurism',
        'consent in public',
        'children photography POCSO',
        'shopping mall rules',
        'DPDP Act 2023',
        'drone rules',
      ];
      return res.json(results);
    }

    if (type === 'all' || type === 'lessons') {
      results.lessons = await db.query(
        'SELECT id, slug, title, category, difficulty, summary, legal_basis FROM lessons WHERE is_published = 1 AND (title LIKE ? OR summary LIKE ? OR content LIKE ? OR legal_basis LIKE ?) LIMIT 20',
        [like, like, like, like]
      );
    }
    if (type === 'all' || type === 'legal') {
      results.legal_references = await db.query(
        'SELECT id, title, ref_type, citation, year, category, summary, source_url FROM legal_references WHERE is_active = 1 AND (title LIKE ? OR citation LIKE ? OR summary LIKE ? OR relevance_to_photography LIKE ?) LIMIT 20',
        [like, like, like, like]
      );
    }
    if (type === 'all' || type === 'scenarios') {
      results.scenarios = await db.query(
        'SELECT id, title, location_type, difficulty, situation, applicable_laws FROM scenarios WHERE is_active = 1 AND (title LIKE ? OR situation LIKE ? OR location_type LIKE ? OR applicable_laws LIKE ?) LIMIT 20',
        [like, like, like, like]
      );
    }
    if (type === 'all' || type === 'resources') {
      results.resources = await db.query(
        'SELECT id, slug, title, description, category, page_count FROM resources WHERE is_active = 1 AND (title LIKE ? OR description LIKE ? OR category LIKE ?) LIMIT 10',
        [like, like, like]
      );
    }
    if (type === 'all' || type === 'faqs') {
      results.faqs = await db.query(
        'SELECT id, question, answer, category FROM faqs WHERE is_active = 1 AND (question LIKE ? OR answer LIKE ?) LIMIT 10',
        [like, like]
      );
    }

    res.json(results);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
