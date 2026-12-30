const express = require('express');
const db = require('../db');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { generateCertificateCode } = require('../utils/crypto');
const { streamCertificatePdf } = require('../pdf-generator');
const { toPositiveInt, cleanText } = require('../middleware/validate');

const router = express.Router();

async function logHistory(userId, type, title, details) {
  await db.run(
    'INSERT INTO learning_history (user_id, activity_type, activity_title, details) VALUES (?, ?, ?, ?)',
    [userId, type, title, details || null]
  );
}

async function grantBadge(userId, key, title, description) {
  const existing = await db.get('SELECT id FROM achievements WHERE user_id = ? AND badge_key = ?', [userId, key]);
  if (!existing) {
    await db.run(
      'INSERT INTO achievements (user_id, badge_key, badge_title, badge_description) VALUES (?, ?, ?, ?)',
      [userId, key, title, description]
    );
  }
}

async function checkAndGrantAchievements(userId) {
  const lessonsDone = await db.get('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ? AND completed = 1', [userId]);
  const totalLessons = await db.get('SELECT COUNT(*) AS c FROM lessons WHERE is_published = 1');
  const quizzes = await db.get('SELECT COUNT(*) AS c, MAX(score_percent) AS best FROM quiz_attempts WHERE user_id = ?', [userId]);
  const examsPassed = await db.get("SELECT COUNT(*) AS c FROM quiz_attempts WHERE user_id = ? AND mode = 'exam' AND passed = 1", [userId]);
  const scenariosDone = await db.get('SELECT COUNT(*) AS c FROM scenario_attempts WHERE user_id = ?', [userId]);
  const masteredCards = await db.get("SELECT COUNT(*) AS c FROM flashcard_mastery WHERE user_id = ? AND status = 'mastered'", [userId]);

  if (lessonsDone.c >= 1) {
    await grantBadge(userId, 'first_lesson', 'First Step', 'Completed your first public photography awareness lesson.');
  }
  if (lessonsDone.c >= 5) {
    await grantBadge(userId, 'legal_explorer', 'Legal Explorer', 'Completed 5 or more educational modules.');
  }
  if (totalLessons.c > 0 && lessonsDone.c >= totalLessons.c) {
    await grantBadge(userId, 'course_scholar', 'Curriculum Scholar', 'Completed every published lesson on PHOTORA.');
  }
  if (quizzes.c >= 1) {
    await grantBadge(userId, 'quiz_starter', 'Quiz Challenger', 'Completed your first interactive legal quiz.');
  }
  if ((quizzes.best || 0) >= 85) {
    await grantBadge(userId, 'high_scorer', 'Sharp Lens', 'Scored 85% or higher on a quiz or examination.');
  }
  if (examsPassed.c >= 1) {
    await grantBadge(userId, 'exam_passer', 'Certified Candidate', 'Passed the timed Practice Examination.');
  }
  if (scenariosDone.c >= 5) {
    await grantBadge(userId, 'field_ethicist', 'Field Ethicist', 'Resolved 5 or more real-life photography scenarios.');
  }
  if (masteredCards.c >= 10) {
    await grantBadge(userId, 'flashcard_pro', 'Memory Master', 'Mastered 10 or more legal awareness flashcards.');
  }
}

// GET /api/learning/dashboard (auth)
router.get('/dashboard', authenticate, async (req, res, next) => {
  try {
    const uid = req.user.id;
    const [
      totalLessonsRow,
      completedLessonsRow,
      totalScenariosRow,
      completedScenariosRow,
      totalCardsRow,
      masteredCardsRow,
      quizStats,
      bookmarksCount,
      achievements,
      history,
      recentAttempts,
      certificates,
    ] = await Promise.all([
      db.get('SELECT COUNT(*) AS c FROM lessons WHERE is_published = 1'),
      db.get('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ? AND completed = 1', [uid]),
      db.get('SELECT COUNT(*) AS c FROM scenarios WHERE is_active = 1'),
      db.get('SELECT COUNT(*) AS c FROM scenario_attempts WHERE user_id = ?', [uid]),
      db.get('SELECT COUNT(*) AS c FROM flashcards WHERE is_active = 1'),
      db.get("SELECT COUNT(*) AS c FROM flashcard_mastery WHERE user_id = ? AND status = 'mastered'", [uid]),
      db.get('SELECT COUNT(*) AS attempts, AVG(score_percent) AS avg_score, MAX(score_percent) AS best_score FROM quiz_attempts WHERE user_id = ?', [uid]),
      db.get('SELECT COUNT(*) AS c FROM bookmarks WHERE user_id = ?', [uid]),
      db.query('SELECT badge_key, badge_title, badge_description, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC', [uid]),
      db.query('SELECT id, activity_type, activity_title, details, created_at FROM learning_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 15', [uid]),
      db.query('SELECT id, mode, difficulty, total_questions, correct_answers, score_percent, duration_seconds, passed, created_at FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [uid]),
      db.query('SELECT id, certificate_code, course_title, score_percent, lessons_completed, issued_at FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', [uid]),
    ]);

    const lessonsPct = totalLessonsRow.c > 0 ? Math.round((completedLessonsRow.c / totalLessonsRow.c) * 100) : 0;
    const scenariosPct = totalScenariosRow.c > 0 ? Math.round((completedScenariosRow.c / totalScenariosRow.c) * 100) : 0;
    const cardsPct = totalCardsRow.c > 0 ? Math.round((masteredCardsRow.c / totalCardsRow.c) * 100) : 0;
    const overallPct = Math.round(lessonsPct * 0.5 + scenariosPct * 0.25 + cardsPct * 0.25);

    const bestExam = await db.get("SELECT MAX(score_percent) AS best FROM quiz_attempts WHERE user_id = ? AND mode = 'exam'", [uid]);

    res.json({
      stats: {
        lessons_completed: completedLessonsRow.c,
        total_lessons: totalLessonsRow.c,
        lessons_percent: lessonsPct,
        scenarios_completed: completedScenariosRow.c,
        total_scenarios: totalScenariosRow.c,
        scenarios_percent: scenariosPct,
        flashcards_mastered: masteredCardsRow.c,
        total_flashcards: totalCardsRow.c,
        flashcards_percent: cardsPct,
        overall_percent: overallPct,
        quiz_attempts: quizStats.attempts || 0,
        avg_quiz_score: Number((quizStats.avg_score || 0).toFixed(1)),
        best_quiz_score: Number((quizStats.best_score || 0).toFixed(1)),
        best_exam_score: Number((bestExam?.best || 0).toFixed(1)),
        bookmarks_count: bookmarksCount.c,
        certificates_count: certificates.length,
        certificate_eligible: completedLessonsRow.c >= Math.min(4, totalLessonsRow.c) && (quizStats.best_score || 0) >= 60,
      },
      achievements,
      history,
      recent_attempts: recentAttempts,
      certificates,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/progress/toggle
router.post('/progress/toggle', authenticate, async (req, res, next) => {
  try {
    const lessonId = toPositiveInt(req.body.lesson_id);
    if (!lessonId) return res.status(400).json({ error: 'Valid lesson_id is required.' });

    const lesson = await db.get('SELECT id, title FROM lessons WHERE id = ? AND is_published = 1', [lessonId]);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found.' });

    const existing = await db.get('SELECT id, completed FROM user_progress WHERE user_id = ? AND lesson_id = ?', [req.user.id, lessonId]);
    let completed = true;

    if (existing) {
      completed = !existing.completed;
      await db.run('UPDATE user_progress SET completed = ?, completed_at = ? WHERE id = ?', [completed ? 1 : 0, db.nowIso(), existing.id]);
    } else {
      await db.run('INSERT INTO user_progress (user_id, lesson_id, completed) VALUES (?, ?, 1)', [req.user.id, lessonId]);
    }

    if (completed) {
      await logHistory(req.user.id, 'lesson', `Completed: ${lesson.title}`, 'Lesson marked complete');
      await checkAndGrantAchievements(req.user.id);
    }

    res.json({ lesson_id: lessonId, completed, message: completed ? 'Lesson marked as completed!' : 'Lesson marked as incomplete.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/bookmarks
router.get('/bookmarks', authenticate, async (req, res, next) => {
  try {
    const bookmarks = await db.query(
      'SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ bookmarks });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/bookmarks/toggle
router.post('/bookmarks/toggle', authenticate, async (req, res, next) => {
  try {
    const itemType = cleanText(req.body.item_type, 40);
    const itemId = toPositiveInt(req.body.item_id);
    const title = cleanText(req.body.title, 220);
    const note = cleanText(req.body.note, 300);

    if (!['lesson', 'legal_reference', 'resource', 'scenario'].includes(itemType) || !itemId || !title) {
      return res.status(400).json({ error: 'Valid item_type, item_id, and title are required.' });
    }

    const existing = await db.get(
      'SELECT id FROM bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?',
      [req.user.id, itemType, itemId]
    );

    if (existing) {
      await db.run('DELETE FROM bookmarks WHERE id = ?', [existing.id]);
      return res.json({ bookmarked: false, message: 'Removed from bookmarks.' });
    }

    await db.run(
      'INSERT INTO bookmarks (user_id, item_type, item_id, title, note) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, itemType, itemId, title, note || null]
    );
    res.json({ bookmarked: true, message: 'Saved to your bookmarks.' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/learning/bookmarks/:id
router.delete('/bookmarks/:id', authenticate, async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid bookmark ID.' });
    await db.run('DELETE FROM bookmarks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ message: 'Bookmark deleted.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/quiz-questions
router.get('/quiz-questions', async (req, res, next) => {
  try {
    const { difficulty, category, limit } = req.query;
    let sql = 'SELECT id, question, options_json, difficulty, category, legal_ref FROM quiz_questions WHERE is_active = 1';
    const params = [];

    if (difficulty && difficulty !== 'all' && difficulty !== 'mixed') {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }

    const rows = await db.query(sql, params);
    // Shuffle using Fisher-Yates
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }

    const max = limit ? Math.min(Number(limit) || 15, rows.length) : rows.length;
    const questions = rows.slice(0, max).map((r) => ({
      id: r.id,
      question: r.question,
      options: db.safeJsonParse(r.options_json, []),
      difficulty: r.difficulty,
      category: r.category,
      legal_ref: r.legal_ref,
    }));

    res.json({ questions, total_available: rows.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/quiz/submit
router.post('/quiz/submit', optionalAuth, async (req, res, next) => {
  try {
    const mode = req.body.mode === 'exam' ? 'exam' : 'quiz';
    const difficulty = cleanText(req.body.difficulty || 'mixed', 40);
    const durationSeconds = Math.max(0, Number(req.body.duration_seconds) || 0);
    const submitted = Array.isArray(req.body.answers) ? req.body.answers : [];

    if (submitted.length === 0) {
      return res.status(400).json({ error: 'Please answer at least one question before submitting.' });
    }

    const ids = submitted.map((a) => Number(a.question_id)).filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) return res.status(400).json({ error: 'No valid question IDs provided.' });

    const placeholders = ids.map(() => '?').join(',');
    const dbQuestions = await db.query(
      `SELECT id, question, options_json, correct_index, explanation, difficulty, category, legal_ref FROM quiz_questions WHERE id IN (${placeholders})`,
      ids
    );
    const qMap = new Map(dbQuestions.map((q) => [q.id, q]));

    let correctCount = 0;
    const review = submitted
      .map((ans) => {
        const q = qMap.get(Number(ans.question_id));
        if (!q) return null;
        const selected = Number(ans.selected_index);
        const isCorrect = selected === q.correct_index;
        if (isCorrect) correctCount++;
        return {
          question_id: q.id,
          question: q.question,
          options: db.safeJsonParse(q.options_json, []),
          selected_index: Number.isInteger(selected) ? selected : -1,
          correct_index: q.correct_index,
          is_correct: isCorrect,
          explanation: q.explanation,
          legal_ref: q.legal_ref,
          difficulty: q.difficulty,
          category: q.category,
        };
      })
      .filter(Boolean);

    const total = review.length;
    const scorePercent = total > 0 ? Number(((correctCount / total) * 100).toFixed(1)) : 0;
    const passed = scorePercent >= (mode === 'exam' ? 60 : 50);

    let attemptId = null;
    if (req.user) {
      const ins = await db.run(
        `INSERT INTO quiz_attempts (user_id, mode, difficulty, total_questions, correct_answers, score_percent, duration_seconds, passed, answers_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, mode, difficulty, total, correctCount, scorePercent, durationSeconds, passed ? 1 : 0, JSON.stringify(review)]
      );
      attemptId = ins.insertId;
      await logHistory(
        req.user.id,
        mode,
        mode === 'exam' ? 'Completed Practice Examination' : `Completed ${difficulty} Quiz`,
        `Scored ${correctCount}/${total} (${scorePercent}%)`
      );
      await checkAndGrantAchievements(req.user.id);
    }

    res.json({
      attempt_id: attemptId,
      mode,
      difficulty,
      total_questions: total,
      correct_answers: correctCount,
      score_percent: scorePercent,
      duration_seconds: durationSeconds,
      passed,
      saved: !!req.user,
      review,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/quiz/history
router.get('/quiz/history', authenticate, async (req, res, next) => {
  try {
    const attempts = await db.query(
      'SELECT id, mode, difficulty, total_questions, correct_answers, score_percent, duration_seconds, passed, created_at FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 30',
      [req.user.id]
    );
    res.json({ attempts });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/scenarios
router.get('/scenarios', optionalAuth, async (req, res, next) => {
  try {
    const { location_type, difficulty } = req.query;
    let sql = 'SELECT * FROM scenarios WHERE is_active = 1';
    const params = [];

    if (location_type && location_type !== 'all') {
      sql += ' AND location_type = ?';
      params.push(location_type);
    }
    if (difficulty && difficulty !== 'all') {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    sql += ' ORDER BY id ASC';

    const rows = await db.query(sql, params);
    let attemptsMap = new Map();
    let bookmarkedIds = new Set();

    if (req.user) {
      const atts = await db.query('SELECT scenario_id, selected_index, is_correct FROM scenario_attempts WHERE user_id = ?', [req.user.id]);
      attemptsMap = new Map(atts.map((a) => [a.scenario_id, a]));
      const bms = await db.query("SELECT item_id FROM bookmarks WHERE user_id = ? AND item_type = 'scenario'", [req.user.id]);
      bookmarkedIds = new Set(bms.map((b) => b.item_id));
    }

    const scenarios = rows.map((r) => {
      const prev = attemptsMap.get(r.id);
      return {
        id: r.id,
        title: r.title,
        location_type: r.location_type,
        difficulty: r.difficulty,
        situation: r.situation,
        question: r.question,
        options: db.safeJsonParse(r.options_json, []),
        applicable_laws: r.applicable_laws,
        is_bookmarked: bookmarkedIds.has(r.id),
        user_attempt: prev
          ? {
              selected_index: prev.selected_index,
              is_correct: !!prev.is_correct,
              best_option_index: r.best_option_index,
              legal_analysis: r.legal_analysis,
              recommended_action: r.recommended_action,
            }
          : null,
      };
    });

    res.json({ scenarios });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/scenarios/:id/answer
router.post('/scenarios/:id/answer', optionalAuth, async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const selectedIndex = Number(req.body.selected_index);
    if (!id || !Number.isInteger(selectedIndex)) {
      return res.status(400).json({ error: 'Valid scenario ID and option index are required.' });
    }

    const scenario = await db.get('SELECT * FROM scenarios WHERE id = ? AND is_active = 1', [id]);
    if (!scenario) return res.status(404).json({ error: 'Scenario not found.' });

    const isCorrect = selectedIndex === scenario.best_option_index;

    if (req.user) {
      const existing = await db.get(
        'SELECT id FROM scenario_attempts WHERE user_id = ? AND scenario_id = ?',
        [req.user.id, id]
      );
      if (existing) {
        await db.run(
          'UPDATE scenario_attempts SET selected_index = ?, is_correct = ?, attempted_at = ? WHERE id = ?',
          [selectedIndex, isCorrect ? 1 : 0, db.nowIso(), existing.id]
        );
      } else {
        await db.run(
          'INSERT INTO scenario_attempts (user_id, scenario_id, selected_index, is_correct) VALUES (?, ?, ?, ?)',
          [req.user.id, id, selectedIndex, isCorrect ? 1 : 0]
        );
        await logHistory(req.user.id, 'scenario', `Solved: ${scenario.title}`, isCorrect ? 'Best legal response chosen' : 'Reviewed legal analysis');
      }
      await checkAndGrantAchievements(req.user.id);
    }

    res.json({
      scenario_id: id,
      selected_index: selectedIndex,
      best_option_index: scenario.best_option_index,
      is_correct: isCorrect,
      legal_analysis: scenario.legal_analysis,
      applicable_laws: scenario.applicable_laws,
      recommended_action: scenario.recommended_action,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/flashcards
router.get('/flashcards', optionalAuth, async (req, res, next) => {
  try {
    const { category } = req.query;
    let sql = 'SELECT * FROM flashcards WHERE is_active = 1';
    const params = [];
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    sql += ' ORDER BY sort_order ASC, id ASC';

    const rows = await db.query(sql, params);
    let masteryMap = new Map();
    if (req.user) {
      const mRows = await db.query('SELECT flashcard_id, status FROM flashcard_mastery WHERE user_id = ?', [req.user.id]);
      masteryMap = new Map(mRows.map((m) => [m.flashcard_id, m.status]));
    }

    res.json({
      flashcards: rows.map((r) => ({
        ...r,
        status: masteryMap.get(r.id) || 'new',
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/flashcards/:id/mastery
router.post('/flashcards/:id/mastery', authenticate, async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const status = req.body.status === 'mastered' ? 'mastered' : 'learning';
    if (!id) return res.status(400).json({ error: 'Invalid flashcard ID.' });

    const existing = await db.get('SELECT id FROM flashcard_mastery WHERE user_id = ? AND flashcard_id = ?', [req.user.id, id]);
    if (existing) {
      await db.run('UPDATE flashcard_mastery SET status = ?, updated_at = ? WHERE id = ?', [status, db.nowIso(), existing.id]);
    } else {
      await db.run('INSERT INTO flashcard_mastery (user_id, flashcard_id, status) VALUES (?, ?, ?)', [req.user.id, id, status]);
    }

    if (status === 'mastered') {
      await checkAndGrantAchievements(req.user.id);
    }
    res.json({ flashcard_id: id, status });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/certificates
router.get('/certificates', authenticate, async (req, res, next) => {
  try {
    const certificates = await db.query(
      'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC',
      [req.user.id]
    );
    const lessonsDone = await db.get('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ? AND completed = 1', [req.user.id]);
    const totalLessons = await db.get('SELECT COUNT(*) AS c FROM lessons WHERE is_published = 1');
    const bestScore = await db.get('SELECT MAX(score_percent) AS best FROM quiz_attempts WHERE user_id = ?', [req.user.id]);
    const minLessons = Math.min(4, totalLessons.c || 4);
    const eligible = lessonsDone.c >= minLessons && (bestScore.best || 0) >= 60;

    res.json({
      certificates,
      eligibility: {
        eligible,
        lessons_completed: lessonsDone.c,
        lessons_required: minLessons,
        best_score: Number((bestScore.best || 0).toFixed(1)),
        score_required: 60,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/learning/certificates/issue
router.post('/certificates/issue', authenticate, async (req, res, next) => {
  try {
    const lessonsDone = await db.get('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ? AND completed = 1', [req.user.id]);
    const totalLessons = await db.get('SELECT COUNT(*) AS c FROM lessons WHERE is_published = 1');
    const bestScore = await db.get('SELECT MAX(score_percent) AS best FROM quiz_attempts WHERE user_id = ?', [req.user.id]);
    const minLessons = Math.min(4, totalLessons.c || 4);

    if (lessonsDone.c < minLessons) {
      return res.status(400).json({ error: `Complete at least ${minLessons} lessons first (${lessonsDone.c} completed).` });
    }
    if ((bestScore.best || 0) < 60) {
      return res.status(400).json({ error: 'Score at least 60% in any quiz or practice exam to unlock your certificate.' });
    }

    const existing = await db.get('SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC LIMIT 1', [req.user.id]);
    if (existing) {
      return res.json({ message: 'Your certificate is ready to download.', certificate: existing });
    }

    const code = generateCertificateCode();
    const courseTitle = 'Public Photography Awareness & Indian Legal Framework';
    const ins = await db.run(
      `INSERT INTO certificates (user_id, certificate_code, course_title, recipient_name, score_percent, lessons_completed)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, code, courseTitle, req.user.full_name, Number((bestScore.best || 0).toFixed(1)), lessonsDone.c]
    );

    await grantBadge(req.user.id, 'certified_citizen', 'PHOTORA Certified', 'Earned the official Public Photography Awareness completion certificate.');
    await logHistory(req.user.id, 'certificate', 'Certificate Issued', `Certificate ID: ${code}`);

    const certificate = await db.get('SELECT * FROM certificates WHERE id = ?', [ins.insertId]);
    res.status(201).json({ message: 'Congratulations! Your certificate has been issued.', certificate });
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/certificates/:id/download
router.get('/certificates/:id/download', authenticate, async (req, res, next) => {
  try {
    const id = toPositiveInt(req.params.id);
    const cert = await db.get('SELECT * FROM certificates WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
    streamCertificatePdf(res, cert);
  } catch (err) {
    next(err);
  }
});

// GET /api/learning/certificates/verify/:code (public verification)
router.get('/certificates/verify/:code', async (req, res, next) => {
  try {
    const code = cleanText(req.params.code, 40).toUpperCase();
    const cert = await db.get(
      'SELECT certificate_code, recipient_name, course_title, score_percent, lessons_completed, issued_at FROM certificates WHERE certificate_code = ?',
      [code]
    );
    if (!cert) return res.status(404).json({ valid: false, error: 'Certificate code not found.' });
    res.json({ valid: true, certificate: cert });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
