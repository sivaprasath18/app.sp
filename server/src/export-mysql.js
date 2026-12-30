const fs = require('fs');
const path = require('path');
const { lessons, legalReferences, resources, faqs, announcements } = require('./seed-data-content');
const { quizQuestions, scenarios, flashcards } = require('./seed-data-interactive');

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
  return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
}

const lines = [
  '-- =============================================================================',
  '-- PHOTORA – Public Photography Awareness Platform (MySQL Seed Data)',
  '-- Run after database/schema.sql',
  '-- =============================================================================',
  'USE photora_db;',
  '',
];

lessons.forEach((l, i) => {
  lines.push(
    `INSERT IGNORE INTO lessons (slug, title, category, subcategory, difficulty, reading_time_min, summary, content, key_takeaways, legal_basis, icon_name, sort_order, is_published) VALUES (${sqlStr(l.slug)}, ${sqlStr(l.title)}, ${sqlStr(l.category)}, ${sqlStr(l.subcategory)}, ${sqlStr(l.difficulty)}, ${l.reading_time_min}, ${sqlStr(l.summary)}, ${sqlStr(l.content)}, ${sqlStr(l.key_takeaways)}, ${sqlStr(l.legal_basis)}, ${sqlStr(l.icon_name)}, ${i + 1}, 1);`
  );
});
lines.push('');

legalReferences.forEach((r) => {
  lines.push(
    `INSERT INTO legal_references (title, ref_type, citation, year, category, summary, relevance_to_photography, source_name, source_url, verified_date, is_active) VALUES (${sqlStr(r.title)}, ${sqlStr(r.ref_type)}, ${sqlStr(r.citation)}, ${r.year}, ${sqlStr(r.category)}, ${sqlStr(r.summary)}, ${sqlStr(r.relevance_to_photography)}, ${sqlStr(r.source_name)}, ${sqlStr(r.source_url)}, ${sqlStr(r.verified_date)}, 1);`
  );
});
lines.push('');

quizQuestions.forEach((q) => {
  lines.push(
    `INSERT INTO quiz_questions (question, options_json, correct_index, explanation, difficulty, category, legal_ref, is_active) VALUES (${sqlStr(q.question)}, ${sqlStr(q.options)}, ${q.correct_index}, ${sqlStr(q.explanation)}, ${sqlStr(q.difficulty)}, ${sqlStr(q.category)}, ${sqlStr(q.legal_ref)}, 1);`
  );
});
lines.push('');

scenarios.forEach((s) => {
  lines.push(
    `INSERT INTO scenarios (title, location_type, difficulty, situation, question, options_json, best_option_index, legal_analysis, applicable_laws, recommended_action, is_active) VALUES (${sqlStr(s.title)}, ${sqlStr(s.location_type)}, ${sqlStr(s.difficulty)}, ${sqlStr(s.situation)}, ${sqlStr(s.question)}, ${sqlStr(s.options)}, ${s.best_option_index}, ${sqlStr(s.legal_analysis)}, ${sqlStr(s.applicable_laws)}, ${sqlStr(s.recommended_action)}, 1);`
  );
});
lines.push('');

flashcards.forEach((f, i) => {
  lines.push(
    `INSERT INTO flashcards (front_term, back_definition, category, legal_citation, difficulty, sort_order, is_active) VALUES (${sqlStr(f.front_term)}, ${sqlStr(f.back_definition)}, ${sqlStr(f.category)}, ${sqlStr(f.legal_citation)}, ${sqlStr(f.difficulty)}, ${i + 1}, 1);`
  );
});
lines.push('');

resources.forEach((r) => {
  lines.push(
    `INSERT IGNORE INTO resources (slug, title, description, category, page_count, file_label, sections_json, download_count, is_active) VALUES (${sqlStr(r.slug)}, ${sqlStr(r.title)}, ${sqlStr(r.description)}, ${sqlStr(r.category)}, ${r.page_count}, ${sqlStr(r.file_label)}, ${sqlStr(r.sections)}, 0, 1);`
  );
});
lines.push('');

faqs.forEach((f) => {
  lines.push(
    `INSERT INTO faqs (question, answer, category, sort_order, is_active) VALUES (${sqlStr(f.question)}, ${sqlStr(f.answer)}, ${sqlStr(f.category)}, ${f.sort_order}, 1);`
  );
});
lines.push('');

announcements.forEach((a) => {
  lines.push(
    `INSERT INTO announcements (title, message, severity, is_active) VALUES (${sqlStr(a.title)}, ${sqlStr(a.message)}, ${sqlStr(a.severity)}, 1);`
  );
});

const outPath = path.resolve(__dirname, '../../database/seed.sql');
fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`Exported MySQL seed data to ${outPath}`);
