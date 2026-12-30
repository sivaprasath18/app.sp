const fs = require('fs');
const path = require('path');
const { lessons, legalReferences, resources, faqs, announcements } = require('./seed-data-content');
const { quizQuestions, scenarios, flashcards } = require('./seed-data-interactive');

const bundle = {
  lessons: lessons.map((l, i) => ({ id: i + 1, ...l, is_published: 1, sort_order: i + 1 })),
  legalReferences: legalReferences.map((r, i) => ({ id: i + 1, ...r, is_active: 1 })),
  quizQuestions: quizQuestions.map((q, i) => ({ id: i + 1, ...q, is_active: 1 })),
  scenarios: scenarios.map((s, i) => ({ id: i + 1, ...s, is_active: 1 })),
  flashcards: flashcards.map((f, i) => ({ id: i + 1, ...f, sort_order: i + 1, is_active: 1 })),
  resources: resources.map((r, i) => ({ id: i + 1, ...r, download_count: 0, is_active: 1 })),
  faqs: faqs.map((f, i) => ({ id: i + 1, ...f, is_active: 1 })),
  announcements: announcements.map((a, i) => ({ id: i + 1, ...a, is_active: 1, created_at: '2026-12-29 10:00:00' })),
};

const outDir = path.resolve(__dirname, '../../client/src/data');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'seedBundle.json');
fs.writeFileSync(outFile, JSON.stringify(bundle), 'utf8');
console.log(`Exported offline seed bundle (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB) -> ${outFile}`);
