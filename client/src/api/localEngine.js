import seedBundle from '../data/seedBundle.json';
import { generateResourcePdfBlob, generateCertificatePdfBlob } from './localPdf';

const DB_KEY = 'photora_offline_db_v1';

function nowIso() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function initials(name = '') {
  const p = String(name).trim().split(/\s+/).filter(Boolean);
  if (!p.length) return 'PH';
  return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function simpleHash(pw) {
  return btoa(unescape(encodeURIComponent(`photora:${pw}`)));
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupt cache
  }
  const initial = {
    users: [
      {
        id: 1,
        full_name: 'PHOTORA Administrator',
        email: 'admin@photora.in',
        password_hash: simpleHash('Admin@123'),
        role: 'admin',
        city: 'New Delhi',
        occupation: 'Platform Legal Educator',
        bio: 'Curates verified Indian legal awareness resources for PHOTORA.',
        avatar_initials: 'PA',
        is_active: 1,
        created_at: '2026-12-29 10:00:00',
      },
      {
        id: 2,
        full_name: 'Aarav Sharma',
        email: 'aarav@photora.in',
        password_hash: simpleHash('Learner@123'),
        role: 'user',
        city: 'Bengaluru',
        occupation: 'Final-Year Student & Street Photographer',
        bio: 'Exploring responsible urban photography and Indian digital privacy law.',
        avatar_initials: 'AS',
        is_active: 1,
        created_at: '2026-12-29 10:05:00',
      },
    ],
    lessons: seedBundle.lessons,
    legalReferences: seedBundle.legalReferences,
    quizQuestions: seedBundle.quizQuestions,
    scenarios: seedBundle.scenarios,
    flashcards: seedBundle.flashcards,
    resources: seedBundle.resources,
    faqs: seedBundle.faqs,
    announcements: seedBundle.announcements,
    userProgress: [],
    bookmarks: [],
    quizAttempts: [],
    scenarioAttempts: [],
    flashcardMastery: [],
    certificates: [],
    achievements: [
      {
        user_id: 2,
        badge_key: 'welcome',
        badge_title: 'Conscious Observer',
        badge_description: 'Joined PHOTORA to learn responsible public photography under Indian law.',
        unlocked_at: '2026-12-29 10:05:00',
      },
    ],
    learningHistory: [],
    contactMessages: [
      {
        id: 1,
        name: 'Meera Iyer',
        email: 'meera.iyer@example.com',
        msg_type: 'feedback',
        subject: 'Great BNS 2023 comparison!',
        message: 'Thank you for including both BNS 2023 and erstwhile IPC numbers in every module.',
        rating: 5,
        status: 'open',
        created_at: '2026-12-29 11:00:00',
      },
    ],
  };
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function sanitizeUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role,
    bio: u.bio || null,
    city: u.city || null,
    occupation: u.occupation || null,
    avatar_initials: u.avatar_initials || initials(u.full_name),
    is_active: u.is_active,
    created_at: u.created_at,
  };
}

function makeToken(userId) {
  return `local.${userId}.${Date.now()}`;
}

function getCurrentUser(db, token) {
  if (!token || !token.startsWith('local.')) return null;
  const id = Number(token.split('.')[1]);
  return db.users.find((u) => u.id === id && u.is_active) || null;
}

function grantBadge(db, userId, key, title, description) {
  if (!db.achievements.some((a) => a.user_id === userId && a.badge_key === key)) {
    db.achievements.unshift({ user_id: userId, badge_key: key, badge_title: title, badge_description: description, unlocked_at: nowIso() });
  }
}

function checkAchievements(db, userId) {
  const doneLessons = db.userProgress.filter((p) => p.user_id === userId && p.completed).length;
  const userAttempts = db.quizAttempts.filter((a) => a.user_id === userId);
  const best = userAttempts.reduce((m, a) => Math.max(m, a.score_percent), 0);
  const doneScenarios = db.scenarioAttempts.filter((a) => a.user_id === userId).length;
  const mastered = db.flashcardMastery.filter((m) => m.user_id === userId && m.status === 'mastered').length;

  if (doneLessons >= 1) grantBadge(db, userId, 'first_lesson', 'First Step', 'Completed your first public photography awareness lesson.');
  if (doneLessons >= 5) grantBadge(db, userId, 'legal_explorer', 'Legal Explorer', 'Completed 5 or more educational modules.');
  if (doneLessons >= db.lessons.length) grantBadge(db, userId, 'course_scholar', 'Curriculum Scholar', 'Completed every published lesson on PHOTORA.');
  if (userAttempts.length >= 1) grantBadge(db, userId, 'quiz_starter', 'Quiz Challenger', 'Completed your first interactive legal quiz.');
  if (best >= 85) grantBadge(db, userId, 'high_scorer', 'Sharp Lens', 'Scored 85% or higher on a quiz or examination.');
  if (userAttempts.some((a) => a.mode === 'exam' && a.passed)) grantBadge(db, userId, 'exam_passer', 'Certified Candidate', 'Passed the timed Practice Examination.');
  if (doneScenarios >= 5) grantBadge(db, userId, 'field_ethicist', 'Field Ethicist', 'Resolved 5 or more real-life photography scenarios.');
  if (mastered >= 10) grantBadge(db, userId, 'flashcard_pro', 'Memory Master', 'Mastered 10 or more legal awareness flashcards.');
}

function fail(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

function nextId(arr) {
  return arr.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0) + 1;
}

export async function localApiFetch(fullPath, options = {}, token = null) {
  const [pathname, queryString] = fullPath.split('?');
  const qs = new URLSearchParams(queryString || '');
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};
  const db = loadDb();
  const user = getCurrentUser(db, token);

  const requireAuth = () => {
    if (!user) fail('Authentication required. Please log in.', 401);
  };
  const requireAdmin = () => {
    requireAuth();
    if (user.role !== 'admin') fail('Administrator privileges required.', 403);
  };

  // --- HEALTH ---
  if (pathname === '/api/health') {
    return { status: 'ok', service: 'PHOTORA Mobile Offline Engine', database: 'local-storage' };
  }

  // --- AUTH ---
  if (pathname === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.full_name || '').trim();
    const pw = String(body.password || '');
    if (name.length < 2) fail('Please enter your full name.');
    if (!email.includes('@')) fail('Please provide a valid email address.');
    if (pw.length < 6) fail('Password must be at least 6 characters.');
    if (db.users.some((u) => u.email === email)) fail('An account with this email already exists.', 409);

    const newUser = {
      id: nextId(db.users),
      full_name: name,
      email,
      password_hash: simpleHash(pw),
      role: 'user',
      city: body.city || null,
      occupation: body.occupation || null,
      bio: null,
      avatar_initials: initials(name),
      is_active: 1,
      created_at: nowIso(),
    };
    db.users.push(newUser);
    grantBadge(db, newUser.id, 'welcome', 'Conscious Observer', 'Joined PHOTORA to learn responsible public photography under Indian law.');
    db.learningHistory.unshift({ id: nextId(db.learningHistory), user_id: newUser.id, activity_type: 'account', activity_title: 'Joined PHOTORA', details: 'Created a new learner account', created_at: nowIso() });
    saveDb(db);
    return { message: 'Account created successfully.', token: makeToken(newUser.id), user: sanitizeUser(newUser) };
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const pw = String(body.password || '');
    const u = db.users.find((x) => x.email === email);
    if (!u || u.password_hash !== simpleHash(pw)) fail('Invalid email or password.', 401);
    if (!u.is_active) fail('This account has been deactivated.', 403);
    return { message: 'Welcome back!', token: makeToken(u.id), user: sanitizeUser(u) };
  }

  if (pathname === '/api/auth/forgot-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const u = db.users.find((x) => x.email === email);
    if (!u) return { message: 'If an account matches this email, a reset code has been generated.' };
    const code = Math.random().toString(16).slice(2, 10).toUpperCase();
    u.reset_token = code;
    saveDb(db);
    return { message: 'A password reset code has been generated.', demo_reset_code: code };
  }

  if (pathname === '/api/auth/reset-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const u = db.users.find((x) => x.email === email);
    if (!u || !u.reset_token || u.reset_token !== String(body.reset_code || '').toUpperCase()) {
      fail('Invalid reset code or email address.');
    }
    if (String(body.new_password || '').length < 6) fail('New password must be at least 6 characters.');
    u.password_hash = simpleHash(body.new_password);
    u.reset_token = null;
    saveDb(db);
    return { message: 'Password updated successfully.' };
  }

  if (pathname === '/api/auth/me') {
    requireAuth();
    return { user: sanitizeUser(user) };
  }

  if (pathname === '/api/auth/profile' && method === 'PUT') {
    requireAuth();
    user.full_name = String(body.full_name || user.full_name).trim();
    user.city = body.city || null;
    user.occupation = body.occupation || null;
    user.bio = body.bio || null;
    user.avatar_initials = initials(user.full_name);
    saveDb(db);
    return { message: 'Profile updated successfully.', user: sanitizeUser(user) };
  }

  if (pathname === '/api/auth/change-password' && method === 'PUT') {
    requireAuth();
    if (user.password_hash !== simpleHash(body.current_password)) fail('Current password is incorrect.');
    if (String(body.new_password || '').length < 6) fail('New password must be at least 6 characters.');
    user.password_hash = simpleHash(body.new_password);
    saveDb(db);
    return { message: 'Password changed successfully.' };
  }

  // --- CONTENT ---
  if (pathname === '/api/content/overview') {
    return {
      lessons: db.lessons.filter((l) => l.is_published).length,
      legal_references: db.legalReferences.filter((r) => r.is_active).length,
      quiz_questions: db.quizQuestions.filter((q) => q.is_active).length,
      scenarios: db.scenarios.filter((s) => s.is_active).length,
      flashcards: db.flashcards.filter((f) => f.is_active).length,
      resources: db.resources.filter((r) => r.is_active).length,
    };
  }

  if (pathname === '/api/content/lessons') {
    const cat = qs.get('category');
    const doneSet = new Set(user ? db.userProgress.filter((p) => p.user_id === user.id && p.completed).map((p) => p.lesson_id) : []);
    const bmSet = new Set(user ? db.bookmarks.filter((b) => b.user_id === user.id && b.item_type === 'lesson').map((b) => b.item_id) : []);
    const list = db.lessons
      .filter((l) => l.is_published && (!cat || cat === 'all' || l.category === cat))
      .map((l) => ({ ...l, is_completed: doneSet.has(l.id), is_bookmarked: bmSet.has(l.id) }));
    return { lessons: list };
  }

  if (pathname === '/api/content/legal-references') {
    const rt = qs.get('ref_type');
    const cat = qs.get('category');
    const q = (qs.get('q') || '').toLowerCase();
    const bmSet = new Set(user ? db.bookmarks.filter((b) => b.user_id === user.id && b.item_type === 'legal_reference').map((b) => b.item_id) : []);
    const list = db.legalReferences
      .filter((r) => r.is_active)
      .filter((r) => !rt || rt === 'all' || r.ref_type === rt)
      .filter((r) => !cat || cat === 'all' || r.category === cat)
      .filter((r) => !q || `${r.title} ${r.citation} ${r.summary} ${r.relevance_to_photography}`.toLowerCase().includes(q))
      .map((r) => ({ ...r, is_bookmarked: bmSet.has(r.id) }));
    return { references: list };
  }

  if (pathname === '/api/content/resources') {
    const bmSet = new Set(user ? db.bookmarks.filter((b) => b.user_id === user.id && b.item_type === 'resource').map((b) => b.item_id) : []);
    return { resources: db.resources.filter((r) => r.is_active).map((r) => ({ ...r, is_bookmarked: bmSet.has(r.id) })) };
  }

  if (pathname === '/api/content/faqs') {
    return { faqs: db.faqs.filter((f) => f.is_active) };
  }

  if (pathname === '/api/content/announcements') {
    return { announcements: db.announcements.filter((a) => a.is_active) };
  }

  if (pathname === '/api/content/search') {
    const q = (qs.get('q') || '').trim().toLowerCase();
    const type = qs.get('type') || 'all';
    if (!q) {
      return {
        lessons: [], legal_references: [], scenarios: [], resources: [], faqs: [],
        suggestions: ['Article 21 privacy', 'railway station photography', 'BNS Section 77 voyeurism', 'consent in public', 'children photography POCSO', 'shopping mall rules', 'DPDP Act 2023', 'drone rules'],
      };
    }
    const match = (str) => String(str || '').toLowerCase().includes(q);
    return {
      lessons: type === 'all' || type === 'lessons' ? db.lessons.filter((l) => l.is_published && match(`${l.title} ${l.summary} ${l.content} ${l.legal_basis}`)) : [],
      legal_references: type === 'all' || type === 'legal' ? db.legalReferences.filter((r) => r.is_active && match(`${r.title} ${r.citation} ${r.summary}`)) : [],
      scenarios: type === 'all' || type === 'scenarios' ? db.scenarios.filter((s) => s.is_active && match(`${s.title} ${s.situation} ${s.location_type} ${s.applicable_laws}`)) : [],
      resources: type === 'all' || type === 'resources' ? db.resources.filter((r) => r.is_active && match(`${r.title} ${r.description} ${r.category}`)) : [],
      faqs: type === 'all' || type === 'faqs' ? db.faqs.filter((f) => f.is_active && match(`${f.question} ${f.answer}`)) : [],
      suggestions: [],
    };
  }

  // --- LEARNING ---
  if (pathname === '/api/learning/dashboard') {
    requireAuth();
    const totalLessons = db.lessons.length;
    const lessonsDone = db.userProgress.filter((p) => p.user_id === user.id && p.completed).length;
    const totalScenarios = db.scenarios.length;
    const scDone = db.scenarioAttempts.filter((a) => a.user_id === user.id).length;
    const totalCards = db.flashcards.length;
    const mastered = db.flashcardMastery.filter((m) => m.user_id === user.id && m.status === 'mastered').length;
    const attempts = db.quizAttempts.filter((a) => a.user_id === user.id);
    const bestScore = attempts.reduce((m, a) => Math.max(m, a.score_percent), 0);
    const avgScore = attempts.length ? Number((attempts.reduce((s, a) => s + a.score_percent, 0) / attempts.length).toFixed(1)) : 0;
    const bestExam = attempts.filter((a) => a.mode === 'exam').reduce((m, a) => Math.max(m, a.score_percent), 0);
    const certs = db.certificates.filter((c) => c.user_id === user.id);
    const lPct = totalLessons ? Math.round((lessonsDone / totalLessons) * 100) : 0;
    const sPct = totalScenarios ? Math.round((scDone / totalScenarios) * 100) : 0;
    const cPct = totalCards ? Math.round((mastered / totalCards) * 100) : 0;

    return {
      stats: {
        lessons_completed: lessonsDone, total_lessons: totalLessons, lessons_percent: lPct,
        scenarios_completed: scDone, total_scenarios: totalScenarios, scenarios_percent: sPct,
        flashcards_mastered: mastered, total_flashcards: totalCards, flashcards_percent: cPct,
        overall_percent: Math.round(lPct * 0.5 + sPct * 0.25 + cPct * 0.25),
        quiz_attempts: attempts.length, avg_quiz_score: avgScore, best_quiz_score: bestScore, best_exam_score: bestExam,
        bookmarks_count: db.bookmarks.filter((b) => b.user_id === user.id).length,
        certificates_count: certs.length,
        certificate_eligible: lessonsDone >= Math.min(4, totalLessons) && bestScore >= 60,
      },
      achievements: db.achievements.filter((a) => a.user_id === user.id),
      history: db.learningHistory.filter((h) => h.user_id === user.id).slice(0, 15),
      recent_attempts: attempts.slice(0, 10),
      certificates: certs,
    };
  }

  if (pathname === '/api/learning/progress/toggle' && method === 'POST') {
    requireAuth();
    const lid = Number(body.lesson_id);
    const lesson = db.lessons.find((l) => l.id === lid);
    if (!lesson) fail('Lesson not found.', 404);
    const existing = db.userProgress.find((p) => p.user_id === user.id && p.lesson_id === lid);
    let completed = true;
    if (existing) {
      existing.completed = existing.completed ? 0 : 1;
      completed = !!existing.completed;
    } else {
      db.userProgress.push({ user_id: user.id, lesson_id: lid, completed: 1, completed_at: nowIso() });
    }
    if (completed) {
      db.learningHistory.unshift({ id: nextId(db.learningHistory), user_id: user.id, activity_type: 'lesson', activity_title: `Completed: ${lesson.title}`, details: 'Lesson marked complete', created_at: nowIso() });
      checkAchievements(db, user.id);
    }
    saveDb(db);
    return { lesson_id: lid, completed, message: completed ? 'Lesson marked as completed!' : 'Lesson marked as incomplete.' };
  }

  if (pathname === '/api/learning/bookmarks' && method === 'GET') {
    requireAuth();
    return { bookmarks: db.bookmarks.filter((b) => b.user_id === user.id) };
  }

  if (pathname === '/api/learning/bookmarks/toggle' && method === 'POST') {
    requireAuth();
    const idx = db.bookmarks.findIndex((b) => b.user_id === user.id && b.item_type === body.item_type && b.item_id === Number(body.item_id));
    if (idx >= 0) {
      db.bookmarks.splice(idx, 1);
      saveDb(db);
      return { bookmarked: false, message: 'Removed from bookmarks.' };
    }
    db.bookmarks.unshift({ id: nextId(db.bookmarks), user_id: user.id, item_type: body.item_type, item_id: Number(body.item_id), title: body.title, note: body.note || '', created_at: nowIso() });
    saveDb(db);
    return { bookmarked: true, message: 'Saved to your bookmarks.' };
  }

  if (pathname.startsWith('/api/learning/bookmarks/') && method === 'DELETE') {
    requireAuth();
    const bid = Number(pathname.split('/').pop());
    db.bookmarks = db.bookmarks.filter((b) => !(b.id === bid && b.user_id === user.id));
    saveDb(db);
    return { message: 'Bookmark deleted.' };
  }

  if (pathname === '/api/learning/quiz-questions') {
    const diff = qs.get('difficulty');
    const limit = Number(qs.get('limit')) || 15;
    const filtered = db.quizQuestions.filter((q) => q.is_active && (!diff || diff === 'all' || diff === 'mixed' || q.difficulty === diff));
    const pool = [...filtered].sort(() => Math.random() - 0.5).slice(0, limit);
    return {
      questions: pool.map(({ correct_index: _c, explanation: _e, ...rest }) => rest),
      total_available: filtered.length,
    };
  }

  if (pathname === '/api/learning/quiz/submit' && method === 'POST') {
    const answers = Array.isArray(body.answers) ? body.answers : [];
    let correct = 0;
    const review = answers.map((a) => {
      const q = db.quizQuestions.find((x) => x.id === Number(a.question_id));
      if (!q) return null;
      const sel = Number(a.selected_index);
      const isOk = sel === q.correct_index;
      if (isOk) correct++;
      return { question_id: q.id, question: q.question, options: q.options, selected_index: sel, correct_index: q.correct_index, is_correct: isOk, explanation: q.explanation, legal_ref: q.legal_ref, difficulty: q.difficulty, category: q.category };
    }).filter(Boolean);
    const total = review.length;
    const score = total ? Number(((correct / total) * 100).toFixed(1)) : 0;
    const mode = body.mode === 'exam' ? 'exam' : 'quiz';
    const passed = score >= (mode === 'exam' ? 60 : 50);

    if (user) {
      db.quizAttempts.unshift({ id: nextId(db.quizAttempts), user_id: user.id, mode, difficulty: body.difficulty || 'mixed', total_questions: total, correct_answers: correct, score_percent: score, duration_seconds: Number(body.duration_seconds) || 0, passed: passed ? 1 : 0, created_at: nowIso() });
      db.learningHistory.unshift({ id: nextId(db.learningHistory), user_id: user.id, activity_type: mode, activity_title: mode === 'exam' ? 'Completed Practice Examination' : `Completed ${body.difficulty || 'mixed'} Quiz`, details: `Scored ${correct}/${total} (${score}%)`, created_at: nowIso() });
      checkAchievements(db, user.id);
      saveDb(db);
    }
    return { mode, difficulty: body.difficulty || 'mixed', total_questions: total, correct_answers: correct, score_percent: score, duration_seconds: Number(body.duration_seconds) || 0, passed, saved: !!user, review };
  }

  if (pathname === '/api/learning/quiz/history') {
    requireAuth();
    return { attempts: db.quizAttempts.filter((a) => a.user_id === user.id) };
  }

  if (pathname === '/api/learning/scenarios') {
    const loc = qs.get('location_type');
    const bmSet = new Set(user ? db.bookmarks.filter((b) => b.user_id === user.id && b.item_type === 'scenario').map((b) => b.item_id) : []);
    const list = db.scenarios
      .filter((s) => s.is_active && (!loc || loc === 'all' || s.location_type === loc))
      .map((s) => {
        const prev = user ? db.scenarioAttempts.find((a) => a.user_id === user.id && a.scenario_id === s.id) : null;
        return {
          id: s.id, title: s.title, location_type: s.location_type, difficulty: s.difficulty, situation: s.situation, question: s.question, options: s.options, applicable_laws: s.applicable_laws, is_bookmarked: bmSet.has(s.id),
          user_attempt: prev ? { selected_index: prev.selected_index, is_correct: !!prev.is_correct, best_option_index: s.best_option_index, legal_analysis: s.legal_analysis, recommended_action: s.recommended_action } : null,
        };
      });
    return { scenarios: list };
  }

  if (/^\/api\/learning\/scenarios\/\d+\/answer$/.test(pathname) && method === 'POST') {
    const sid = Number(pathname.split('/')[4]);
    const s = db.scenarios.find((x) => x.id === sid);
    if (!s) fail('Scenario not found.', 404);
    const sel = Number(body.selected_index);
    const ok = sel === s.best_option_index;
    if (user) {
      const existing = db.scenarioAttempts.find((a) => a.user_id === user.id && a.scenario_id === sid);
      if (existing) { existing.selected_index = sel; existing.is_correct = ok ? 1 : 0; }
      else {
        db.scenarioAttempts.push({ user_id: user.id, scenario_id: sid, selected_index: sel, is_correct: ok ? 1 : 0 });
        db.learningHistory.unshift({ id: nextId(db.learningHistory), user_id: user.id, activity_type: 'scenario', activity_title: `Solved: ${s.title}`, details: ok ? 'Best legal response chosen' : 'Reviewed legal analysis', created_at: nowIso() });
      }
      checkAchievements(db, user.id);
      saveDb(db);
    }
    return { scenario_id: sid, selected_index: sel, best_option_index: s.best_option_index, is_correct: ok, legal_analysis: s.legal_analysis, applicable_laws: s.applicable_laws, recommended_action: s.recommended_action };
  }

  if (pathname === '/api/learning/flashcards') {
    const cat = qs.get('category');
    return {
      flashcards: db.flashcards
        .filter((f) => f.is_active && (!cat || cat === 'all' || f.category === cat))
        .map((f) => {
          const m = user ? db.flashcardMastery.find((x) => x.user_id === user.id && x.flashcard_id === f.id) : null;
          return { ...f, status: m ? m.status : 'new' };
        }),
    };
  }

  if (/^\/api\/learning\/flashcards\/\d+\/mastery$/.test(pathname) && method === 'POST') {
    requireAuth();
    const fid = Number(pathname.split('/')[4]);
    const status = body.status === 'mastered' ? 'mastered' : 'learning';
    const ex = db.flashcardMastery.find((m) => m.user_id === user.id && m.flashcard_id === fid);
    if (ex) ex.status = status;
    else db.flashcardMastery.push({ user_id: user.id, flashcard_id: fid, status });
    if (status === 'mastered') checkAchievements(db, user.id);
    saveDb(db);
    return { flashcard_id: fid, status };
  }

  if (pathname === '/api/learning/certificates' && method === 'GET') {
    requireAuth();
    const done = db.userProgress.filter((p) => p.user_id === user.id && p.completed).length;
    const reqL = Math.min(4, db.lessons.length || 4);
    const best = db.quizAttempts.filter((a) => a.user_id === user.id).reduce((m, a) => Math.max(m, a.score_percent), 0);
    return {
      certificates: db.certificates.filter((c) => c.user_id === user.id),
      eligibility: { eligible: done >= reqL && best >= 60, lessons_completed: done, lessons_required: reqL, best_score: best, score_required: 60 },
    };
  }

  if (pathname === '/api/learning/certificates/issue' && method === 'POST') {
    requireAuth();
    const done = db.userProgress.filter((p) => p.user_id === user.id && p.completed).length;
    const reqL = Math.min(4, db.lessons.length || 4);
    const best = db.quizAttempts.filter((a) => a.user_id === user.id).reduce((m, a) => Math.max(m, a.score_percent), 0);
    if (done < reqL) fail(`Complete at least ${reqL} lessons first.`);
    if (best < 60) fail('Score at least 60% in a quiz or practice exam first.');
    const existing = db.certificates.find((c) => c.user_id === user.id);
    if (existing) return { message: 'Your certificate is ready to download.', certificate: existing };
    const cert = {
      id: nextId(db.certificates),
      user_id: user.id,
      certificate_code: `PHOTORA-${new Date().getFullYear()}-${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
      course_title: 'Public Photography Awareness & Indian Legal Framework',
      recipient_name: user.full_name,
      score_percent: best,
      lessons_completed: done,
      issued_at: nowIso(),
    };
    db.certificates.unshift(cert);
    grantBadge(db, user.id, 'certified_citizen', 'PHOTORA Certified', 'Earned the official Public Photography Awareness completion certificate.');
    saveDb(db);
    return { message: 'Congratulations! Your certificate has been issued.', certificate: cert };
  }

  if (pathname.startsWith('/api/learning/certificates/verify/')) {
    const code = decodeURIComponent(pathname.split('/').pop()).toUpperCase();
    const cert = db.certificates.find((c) => c.certificate_code === code);
    if (!cert) fail('Certificate code not found.', 404);
    return { valid: true, certificate: cert };
  }

  // --- CONTACT ---
  if (pathname === '/api/contact' && method === 'POST') {
    db.contactMessages.unshift({
      id: nextId(db.contactMessages),
      name: body.name, email: body.email, msg_type: body.msg_type || 'feedback',
      subject: body.subject, message: body.message, rating: body.rating || 5, status: 'open', created_at: nowIso(),
    });
    saveDb(db);
    return { message: 'Thank you! Your message has been saved.' };
  }

  // --- ADMIN ---
  if (pathname.startsWith('/api/admin/')) {
    requireAdmin();
    if (pathname === '/api/admin/analytics') {
      const catMap = {};
      db.lessons.forEach((l) => { catMap[l.category] = (catMap[l.category] || 0) + 1; });
      const diffMap = {};
      db.quizQuestions.forEach((q) => { diffMap[q.difficulty] = (diffMap[q.difficulty] || 0) + 1; });
      const avgScore = db.quizAttempts.length ? Number((db.quizAttempts.reduce((s, a) => s + a.score_percent, 0) / db.quizAttempts.length).toFixed(1)) : 0;
      return {
        totals: {
          users: db.users.length, lessons: db.lessons.length, legal_references: db.legalReferences.length,
          quiz_questions: db.quizQuestions.length, scenarios: db.scenarios.length, resources: db.resources.length,
          pdf_downloads: db.resources.reduce((s, r) => s + (r.download_count || 0), 0),
          quiz_attempts: db.quizAttempts.length, avg_quiz_score: avgScore,
          open_feedback: db.contactMessages.filter((m) => m.status === 'open').length,
          certificates_issued: db.certificates.length,
        },
        category_breakdown: Object.entries(catMap).map(([category, count]) => ({ category, count })),
        difficulty_breakdown: Object.entries(diffMap).map(([difficulty, count]) => ({ difficulty, count })),
        recent_users: db.users.map(sanitizeUser),
        recent_attempts: [],
        top_lessons: [],
        db_client: 'offline-mobile',
      };
    }
    if (pathname === '/api/admin/users' && method === 'GET') {
      return {
        users: db.users.map((u) => ({
          ...sanitizeUser(u),
          lessons_done: db.userProgress.filter((p) => p.user_id === u.id && p.completed).length,
          quiz_count: db.quizAttempts.filter((a) => a.user_id === u.id).length,
        })),
      };
    }
    if (pathname.startsWith('/api/admin/users/') && method === 'PUT') {
      const uid = Number(pathname.split('/').pop());
      const u = db.users.find((x) => x.id === uid);
      if (u && uid !== user.id) { u.role = body.role === 'admin' ? 'admin' : 'user'; u.is_active = body.is_active ? 1 : 0; saveDb(db); }
      return { message: 'User updated.' };
    }
    if (pathname === '/api/admin/lessons' && method === 'GET') return { lessons: db.lessons };
    if (pathname === '/api/admin/lessons' && method === 'POST') {
      const id = nextId(db.lessons);
      db.lessons.push({ id, slug: `lesson-${id}`, ...body, reading_time_min: 5, key_takeaways: [], is_published: 1 });
      saveDb(db);
      return { id, message: 'Lesson created.' };
    }
    if (pathname.startsWith('/api/admin/lessons/') && method === 'DELETE') {
      db.lessons = db.lessons.filter((l) => l.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Lesson deleted.' };
    }
    if (pathname === '/api/admin/legal-references' && method === 'GET') return { references: db.legalReferences };
    if (pathname === '/api/admin/legal-references' && method === 'POST') {
      const id = nextId(db.legalReferences);
      db.legalReferences.unshift({ id, ...body, relevance_to_photography: body.summary, verified_date: nowIso().slice(0, 10), is_active: 1 });
      saveDb(db);
      return { id, message: 'Reference added.' };
    }
    if (pathname.startsWith('/api/admin/legal-references/') && method === 'DELETE') {
      db.legalReferences = db.legalReferences.filter((r) => r.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Reference deleted.' };
    }
    if (pathname === '/api/admin/quiz-questions' && method === 'GET') return { questions: db.quizQuestions };
    if (pathname === '/api/admin/quiz-questions' && method === 'POST') {
      const id = nextId(db.quizQuestions);
      db.quizQuestions.unshift({ id, ...body, is_active: 1 });
      saveDb(db);
      return { id, message: 'Quiz question added.' };
    }
    if (pathname.startsWith('/api/admin/quiz-questions/') && method === 'DELETE') {
      db.quizQuestions = db.quizQuestions.filter((q) => q.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Quiz question deleted.' };
    }
    if (pathname === '/api/admin/resources' && method === 'GET') return { resources: db.resources };
    if (pathname === '/api/admin/resources' && method === 'POST') {
      const id = nextId(db.resources);
      db.resources.unshift({ id, slug: `guide-${id}`, title: body.title, description: body.description, category: body.category, page_count: 1, download_count: 0, sections: [{ heading: body.title, body: body.body, points: [] }], is_active: 1 });
      saveDb(db);
      return { id, message: 'Resource created.' };
    }
    if (pathname.startsWith('/api/admin/resources/') && method === 'DELETE') {
      db.resources = db.resources.filter((r) => r.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Resource deleted.' };
    }
    if (pathname === '/api/admin/messages' && method === 'GET') return { messages: db.contactMessages };
    if (pathname.startsWith('/api/admin/messages/') && method === 'PUT') {
      const m = db.contactMessages.find((x) => x.id === Number(pathname.split('/').pop()));
      if (m) m.status = body.status;
      saveDb(db);
      return { message: 'Status updated.' };
    }
    if (pathname.startsWith('/api/admin/messages/') && method === 'DELETE') {
      db.contactMessages = db.contactMessages.filter((x) => x.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Message deleted.' };
    }
    if (pathname === '/api/admin/announcements' && method === 'GET') return { announcements: db.announcements };
    if (pathname === '/api/admin/announcements' && method === 'POST') {
      const id = nextId(db.announcements);
      db.announcements.unshift({ id, ...body, is_active: 1, created_at: nowIso() });
      saveDb(db);
      return { id, message: 'Announcement published.' };
    }
    if (pathname.startsWith('/api/admin/announcements/') && method === 'DELETE') {
      db.announcements = db.announcements.filter((x) => x.id !== Number(pathname.split('/').pop()));
      saveDb(db);
      return { message: 'Announcement deleted.' };
    }
  }

  fail(`Offline endpoint not found: ${pathname}`, 404);
}

export function localDownloadPdf(fullPath) {
  const db = loadDb();
  const resMatch = fullPath.match(/^\/api\/content\/resources\/(\d+)\/download$/);
  if (resMatch) {
    const r = db.resources.find((x) => x.id === Number(resMatch[1]));
    if (!r) fail('Resource not found.', 404);
    r.download_count = (r.download_count || 0) + 1;
    saveDb(db);
    return { blob: generateResourcePdfBlob(r), filename: `${r.slug || 'photora-guide'}.pdf` };
  }
  const certMatch = fullPath.match(/^\/api\/learning\/certificates\/(\d+)\/download$/);
  if (certMatch) {
    const c = db.certificates.find((x) => x.id === Number(certMatch[1]));
    if (!c) fail('Certificate not found.', 404);
    return { blob: generateCertificatePdfBlob(c), filename: `${c.certificate_code}.pdf` };
  }
  fail('PDF endpoint not found.', 404);
}
