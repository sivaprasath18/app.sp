const db = require('./db');
const { hashPassword, getInitials } = require('./utils/crypto');
const { lessons, legalReferences, resources, faqs, announcements } = require('./seed-data-content');
const { quizQuestions, scenarios, flashcards } = require('./seed-data-interactive');

async function seedDatabase() {
  // 1. Default Admin & Demo Learner accounts (idempotent)
  const existingAdmin = await db.get('SELECT id FROM users WHERE email = ?', ['admin@photora.in']);
  if (!existingAdmin) {
    const adminHash = hashPassword('Admin@123');
    await db.run(
      `INSERT INTO users (full_name, email, password_hash, role, city, occupation, bio, avatar_initials)
       VALUES (?, ?, ?, 'admin', ?, ?, ?, ?)`,
      [
        'PHOTORA Administrator',
        'admin@photora.in',
        adminHash,
        'New Delhi',
        'Platform Legal Educator',
        'Curates verified Indian legal awareness resources, quizzes, and community feedback for PHOTORA.',
        'PA',
      ]
    );
    console.log('[Seed] Created default admin account: admin@photora.in / Admin@123');
  }

  const existingDemo = await db.get('SELECT id FROM users WHERE email = ?', ['aarav@photora.in']);
  if (!existingDemo) {
    const demoHash = hashPassword('Learner@123');
    const ins = await db.run(
      `INSERT INTO users (full_name, email, password_hash, role, city, occupation, bio, avatar_initials)
       VALUES (?, ?, ?, 'user', ?, ?, ?, ?)`,
      [
        'Aarav Sharma',
        'aarav@photora.in',
        demoHash,
        'Bengaluru',
        'Final-Year Computer Science Student & Street Photographer',
        'Exploring responsible urban photography and Indian digital privacy law.',
        getInitials('Aarav Sharma'),
      ]
    );
    await db.run(
      `INSERT INTO achievements (user_id, badge_key, badge_title, badge_description)
       VALUES (?, 'welcome', 'Conscious Observer', 'Joined PHOTORA to learn responsible public photography under Indian law.')`,
      [ins.insertId]
    );
    console.log('[Seed] Created demo learner account: aarav@photora.in / Learner@123');
  }

  // 2. Lessons
  const lessonCount = await db.get('SELECT COUNT(*) AS c FROM lessons');
  if (lessonCount.c === 0) {
    for (let i = 0; i < lessons.length; i++) {
      const l = lessons[i];
      await db.run(
        `INSERT INTO lessons (slug, title, category, subcategory, difficulty, reading_time_min, summary, content, key_takeaways, legal_basis, icon_name, sort_order, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          l.slug,
          l.title,
          l.category,
          l.subcategory,
          l.difficulty,
          l.reading_time_min,
          l.summary,
          l.content,
          JSON.stringify(l.key_takeaways),
          l.legal_basis,
          l.icon_name,
          i + 1,
        ]
      );
    }
    console.log(`[Seed] Inserted ${lessons.length} educational lessons.`);
  }

  // 3. Legal References
  const refCount = await db.get('SELECT COUNT(*) AS c FROM legal_references');
  if (refCount.c === 0) {
    for (const r of legalReferences) {
      await db.run(
        `INSERT INTO legal_references (title, ref_type, citation, year, category, summary, relevance_to_photography, source_name, source_url, verified_date, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [r.title, r.ref_type, r.citation, r.year, r.category, r.summary, r.relevance_to_photography, r.source_name, r.source_url, r.verified_date]
      );
    }
    console.log(`[Seed] Inserted ${legalReferences.length} verified legal references.`);
  }

  // 4. Quiz Questions (36)
  const qCount = await db.get('SELECT COUNT(*) AS c FROM quiz_questions');
  if (qCount.c === 0) {
    for (const q of quizQuestions) {
      await db.run(
        `INSERT INTO quiz_questions (question, options_json, correct_index, explanation, difficulty, category, legal_ref, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [q.question, JSON.stringify(q.options), q.correct_index, q.explanation, q.difficulty, q.category, q.legal_ref]
      );
    }
    console.log(`[Seed] Inserted ${quizQuestions.length} quiz questions.`);
  }

  // 5. Scenarios (18)
  const scCount = await db.get('SELECT COUNT(*) AS c FROM scenarios');
  if (scCount.c === 0) {
    for (const s of scenarios) {
      await db.run(
        `INSERT INTO scenarios (title, location_type, difficulty, situation, question, options_json, best_option_index, legal_analysis, applicable_laws, recommended_action, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [s.title, s.location_type, s.difficulty, s.situation, s.question, JSON.stringify(s.options), s.best_option_index, s.legal_analysis, s.applicable_laws, s.recommended_action]
      );
    }
    console.log(`[Seed] Inserted ${scenarios.length} photography scenarios.`);
  }

  // 6. Flashcards (20)
  const fcCount = await db.get('SELECT COUNT(*) AS c FROM flashcards');
  if (fcCount.c === 0) {
    for (let i = 0; i < flashcards.length; i++) {
      const f = flashcards[i];
      await db.run(
        `INSERT INTO flashcards (front_term, back_definition, category, legal_citation, difficulty, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [f.front_term, f.back_definition, f.category, f.legal_citation, f.difficulty, i + 1]
      );
    }
    console.log(`[Seed] Inserted ${flashcards.length} learning flashcards.`);
  }

  // 7. Resources (PDFs)
  const resCount = await db.get('SELECT COUNT(*) AS c FROM resources');
  if (resCount.c === 0) {
    for (const res of resources) {
      await db.run(
        `INSERT INTO resources (slug, title, description, category, page_count, file_label, sections_json, download_count, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1)`,
        [res.slug, res.title, res.description, res.category, res.page_count, res.file_label, JSON.stringify(res.sections)]
      );
    }
    console.log(`[Seed] Inserted ${resources.length} downloadable PDF resources.`);
  }

  // 8. FAQs
  const faqCount = await db.get('SELECT COUNT(*) AS c FROM faqs');
  if (faqCount.c === 0) {
    for (const f of faqs) {
      await db.run(
        'INSERT INTO faqs (question, answer, category, sort_order, is_active) VALUES (?, ?, ?, ?, 1)',
        [f.question, f.answer, f.category, f.sort_order]
      );
    }
    console.log(`[Seed] Inserted ${faqs.length} FAQs.`);
  }

  // 9. Announcements
  const annCount = await db.get('SELECT COUNT(*) AS c FROM announcements');
  if (annCount.c === 0) {
    for (const a of announcements) {
      await db.run(
        'INSERT INTO announcements (title, message, severity, is_active) VALUES (?, ?, ?, 1)',
        [a.title, a.message, a.severity]
      );
    }
    console.log(`[Seed] Inserted ${announcements.length} announcements.`);
  }

  // 10. Sample contact message for admin inbox demo
  const msgCount = await db.get('SELECT COUNT(*) AS c FROM contact_messages');
  if (msgCount.c === 0) {
    await db.run(
      `INSERT INTO contact_messages (name, email, msg_type, subject, message, rating, status)
       VALUES ('Meera Iyer', 'meera.iyer@example.com', 'feedback', 'Great BNS 2023 comparison!', 'Thank you for updating the voyeurism and stalking modules with both BNS 2023 and erstwhile IPC numbers. It made our college workshop crystal clear.', 5, 'open')`
    );
  }
}

if (require.main === module) {
  db.initDb()
    .then(() => seedDatabase())
    .then(() => {
      console.log('[Seed] Database seeding complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
