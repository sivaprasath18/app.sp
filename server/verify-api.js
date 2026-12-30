const assert = require('assert');
const http = require('http');
const db = require('./src/db');
const { seedDatabase } = require('./src/seed');
const app = require('./src/index');

async function req(baseUrl, path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const ct = res.headers.get('content-type') || '';
  let body;
  if (ct.includes('application/pdf')) {
    body = Buffer.from(await res.arrayBuffer());
  } else if (ct.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }
  return { status: res.status, body, ct };
}

(async () => {
  await db.initDb();
  await seedDatabase();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const results = [];

  const check = async (name, fn) => {
    await fn();
    results.push(`PASS: ${name}`);
    console.log(`PASS: ${name}`);
  };

  let testToken = '';
  let adminToken = '';
  let testEmail = `verify_${Date.now()}@photora.in`;
  let certId = null;
  let certCode = '';
  let testMsgId = null;

  try {
    await check('GET /api/health', async () => {
      const r = await req(base, '/api/health');
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.body.status, 'ok');
    });

    await check('GET /api/content/overview', async () => {
      const r = await req(base, '/api/content/overview');
      assert.strictEqual(r.status, 200);
      assert(r.body.lessons >= 12);
      assert(r.body.quiz_questions >= 36);
      assert(r.body.scenarios >= 18);
      assert(r.body.flashcards >= 20);
      assert(r.body.resources >= 6);
    });

    await check('GET /api/content/lessons & legal-references & search', async () => {
      const l = await req(base, '/api/content/lessons?category=awareness');
      assert.strictEqual(l.status, 200);
      assert(l.body.lessons.length >= 6);
      const lr = await req(base, '/api/content/legal-references');
      assert.strictEqual(lr.status, 200);
      assert(lr.body.references.length >= 14);
      const s = await req(base, '/api/content/search?q=Puttaswamy');
      assert.strictEqual(s.status, 200);
      assert(s.body.legal_references.length >= 1);
    });

    await check('POST /api/auth/register & login & me', async () => {
      const reg = await req(base, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ full_name: 'Test Learner', email: testEmail, password: 'Password123', city: 'Chennai' }),
      });
      assert.strictEqual(reg.status, 201);
      assert(reg.body.token);
      testToken = reg.body.token;

      const me = await req(base, '/api/auth/me', { headers: { Authorization: `Bearer ${testToken}` } });
      assert.strictEqual(me.status, 200);
      assert.strictEqual(me.body.user.email, testEmail);
    });

    await check('POST forgot-password & reset-password', async () => {
      const fp = await req(base, '/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: testEmail }),
      });
      assert.strictEqual(fp.status, 200);
      assert(fp.body.demo_reset_code);

      const rp = await req(base, '/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: testEmail, reset_code: fp.body.demo_reset_code, new_password: 'NewPassword123' }),
      });
      assert.strictEqual(rp.status, 200);

      const login = await req(base, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: testEmail, password: 'NewPassword123' }),
      });
      assert.strictEqual(login.status, 200);
      testToken = login.body.token;
    });

    await check('Complete 4 lessons + bookmark + flashcards', async () => {
      const lessons = (await req(base, '/api/content/lessons')).body.lessons.slice(0, 4);
      for (const l of lessons) {
        const t = await req(base, '/api/learning/progress/toggle', {
          method: 'POST',
          headers: { Authorization: `Bearer ${testToken}` },
          body: JSON.stringify({ lesson_id: l.id }),
        });
        assert.strictEqual(t.status, 200);
        assert.strictEqual(t.body.completed, true);
      }

      const bm = await req(base, '/api/learning/bookmarks/toggle', {
        method: 'POST',
        headers: { Authorization: `Bearer ${testToken}` },
        body: JSON.stringify({ item_type: 'lesson', item_id: lessons[0].id, title: lessons[0].title }),
      });
      assert.strictEqual(bm.status, 200);
      assert.strictEqual(bm.body.bookmarked, true);

      const cards = (await req(base, '/api/learning/flashcards')).body.flashcards;
      const fm = await req(base, `/api/learning/flashcards/${cards[0].id}/mastery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${testToken}` },
        body: JSON.stringify({ status: 'mastered' }),
      });
      assert.strictEqual(fm.status, 200);
    });

    await check('Submit Quiz with 100% score & Scenario answer', async () => {
      const qRows = await db.query('SELECT id, correct_index FROM quiz_questions LIMIT 5');
      const sub = await req(base, '/api/learning/quiz/submit', {
        method: 'POST',
        headers: { Authorization: `Bearer ${testToken}` },
        body: JSON.stringify({
          mode: 'exam',
          difficulty: 'mixed',
          duration_seconds: 120,
          answers: qRows.map((q) => ({ question_id: q.id, selected_index: q.correct_index })),
        }),
      });
      assert.strictEqual(sub.status, 200);
      assert.strictEqual(sub.body.score_percent, 100);
      assert.strictEqual(sub.body.passed, true);

      const sc = await db.get('SELECT id, best_option_index FROM scenarios LIMIT 1');
      const sa = await req(base, `/api/learning/scenarios/${sc.id}/answer`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${testToken}` },
        body: JSON.stringify({ selected_index: sc.best_option_index }),
      });
      assert.strictEqual(sa.status, 200);
      assert.strictEqual(sa.body.is_correct, true);
    });

    await check('GET Dashboard metrics & achievements', async () => {
      const d = await req(base, '/api/learning/dashboard', { headers: { Authorization: `Bearer ${testToken}` } });
      assert.strictEqual(d.status, 200);
      assert.strictEqual(d.body.stats.lessons_completed, 4);
      assert.strictEqual(d.body.stats.certificate_eligible, true);
      assert(d.body.achievements.length >= 3);
    });

    await check('Download Resource PDF returns valid PDF binary', async () => {
      const resList = (await req(base, '/api/content/resources')).body.resources;
      const pdf = await req(base, `/api/content/resources/${resList[0].id}/download`);
      assert.strictEqual(pdf.status, 200);
      assert(pdf.ct.includes('application/pdf'));
      assert.strictEqual(pdf.body.subarray(0, 5).toString(), '%PDF-');
    });

    await check('Issue, Download & Publicly Verify Certificate PDF', async () => {
      const iss = await req(base, '/api/learning/certificates/issue', {
        method: 'POST',
        headers: { Authorization: `Bearer ${testToken}` },
      });
      assert.strictEqual(iss.status, 201);
      certId = iss.body.certificate.id;
      certCode = iss.body.certificate.certificate_code;

      const pdf = await req(base, `/api/learning/certificates/${certId}/download`, {
        headers: { Authorization: `Bearer ${testToken}` },
      });
      assert.strictEqual(pdf.status, 200);
      assert.strictEqual(pdf.body.subarray(0, 5).toString(), '%PDF-');

      const ver = await req(base, `/api/learning/certificates/verify/${certCode}`);
      assert.strictEqual(ver.status, 200);
      assert.strictEqual(ver.body.valid, true);
    });

    await check('Contact submission works', async () => {
      const c = await req(base, '/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test Citizen',
          email: 'citizen@example.com',
          msg_type: 'feedback',
          subject: 'Smoke test feedback',
          message: 'This is a verification feedback message for PHOTORA.',
          rating: 5,
        }),
      });
      assert.strictEqual(c.status, 201);
      testMsgId = c.body.id;
    });

    await check('RBAC rejects normal user from /api/admin/analytics (403)', async () => {
      const r = await req(base, '/api/admin/analytics', { headers: { Authorization: `Bearer ${testToken}` } });
      assert.strictEqual(r.status, 403);
    });

    await check('Admin login & analytics succeed (200)', async () => {
      const l = await req(base, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@photora.in', password: 'Admin@123' }),
      });
      assert.strictEqual(l.status, 200);
      adminToken = l.body.token;
      const an = await req(base, '/api/admin/analytics', { headers: { Authorization: `Bearer ${adminToken}` } });
      assert.strictEqual(an.status, 200);
      assert(an.body.totals.users >= 2);
      assert(an.body.totals.lessons >= 12);
    });

    console.log(`\nALL ${results.length} API CHECKS PASSED!`);
  } finally {
    // Cleanup temporary verification records
    await db.run('DELETE FROM users WHERE email = ?', [testEmail]);
    if (testMsgId) await db.run('DELETE FROM contact_messages WHERE id = ?', [testMsgId]);
    await db.run('UPDATE resources SET download_count = 0');
    server.close();
  }
})();
