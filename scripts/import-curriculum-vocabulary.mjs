#!/usr/bin/env node
/** Import open EnglishCue topic vocabulary into grade- and Cambridge-specific Ruby sets. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const sourceUrl = 'https://englishcue.app/datasets/english-vocabulary-by-topic.json';
const outputPath = resolve(root, 'data/vocabulary.json');
const curriculumPath = resolve(root, 'data/curriculum-vocabulary.json');
const modulePath = resolve(root, 'data/vocabulary.generated.mjs');
const cachePath = resolve(root, 'data/.curriculum-translation-cache.json');
const categories = [
  ['Animals and pets', '🐾'], ['Books and reading', '📚'], ['Childhood and memories', '🧸'],
  ['Cities and hometowns', '🏙️'], ['Culture and traditions', '🎎'], ['Daily routines', '🕒'],
  ['School and education', '🏫'], ['Nature and the environment', '🌱'], ['Family', '👨‍👩‍👧'],
  ['Clothes and fashion', '👕'], ['Food and drink', '🍎'], ['Friends and friendship', '🫶'],
  ['Health and the body', '💚'], ['Hobbies and free time', '🎨'], ['Holidays and celebrations', '🎉'],
  ['Home and housing', '🏡'], ['Shopping', '🛍️'], ['Sports and exercise', '⚽'],
  ['Technology and the internet', '💻'], ['The future and plans', '🚀'], ['Travel and holidays', '🧳'],
  ['Weather and seasons', '🌦️'], ['Work and jobs', '🧑‍💼'], ['Money and banking', '💰'],
  ['Movies and TV', '🎬'], ['Music', '🎵'], ['News and media', '📰'], ['Social media', '📱'],
];
const childTopics = categories.slice(0, 18).filter(([name]) => !['Cities and hometowns', 'Culture and traditions', 'Technology and the internet', 'Work and jobs', 'Money and banking', 'Movies and TV', 'News and media', 'Social media'].includes(name));
const targets = [
  ...[1, 2, 3, 4, 5].map((grade) => ({ level: 'primary', grade, count: 100, cefr: `Grade ${grade}`, allowed: grade <= 3 ? ['A1'] : grade === 4 ? ['A1', 'A2'] : ['A2'], maxWordLength: [8, 10, 12, 16, 24][grade - 1], topics: childTopics })),
  ...[6, 7, 8, 9].map((grade) => ({ level: 'secondary', grade, count: 100, cefr: `Grade ${grade}`, allowed: grade === 6 ? ['A1', 'A2'] : grade === 7 ? ['A2'] : grade === 8 ? ['A2', 'B1'] : ['B1'], maxWordLength: 60, topics: categories })),
  { level: 'starters', count: 100, cefr: 'Pre A1', allowed: ['A1'], maxWordLength: 12, topics: childTopics },
  { level: 'movers', count: 100, cefr: 'A1', allowed: ['A1'], maxWordLength: 24, topics: childTopics },
  { level: 'flyers', count: 100, cefr: 'A2', allowed: ['A2'], maxWordLength: 60, topics: childTopics },
  { level: 'ket', count: 100, cefr: 'A2 Key', allowed: ['A2'], maxWordLength: 60, topics: categories },
  { level: 'pet', count: 100, cefr: 'B1 Preliminary', allowed: ['B1'], maxWordLength: 60, topics: categories },
];
const wait = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
const slug = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const typeMap = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.', preposition: 'prep.', pronoun: 'pron.', conjunction: 'conj.' };

async function json(url, options = {}, retries = 4) {
  let last;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) { last = error; if (attempt + 1 < retries) await wait(500 * (2 ** attempt)); }
  }
  throw last;
}

function selectBalanced(source, target, offset) {
  const allowedTopics = new Set(target.topics.map(([topic]) => topic));
  const candidates = source.filter((row) => target.allowed.includes(row.level) && allowedTopics.has(row.topic) && /^[a-z][a-z '-]{0,59}$/i.test(row.word) && row.word.length <= target.maxWordLength && (target.grade !== 1 || ['noun', 'verb', 'adjective'].includes(row.part_of_speech)));
  const byTopic = new Map(target.topics.map(([topic]) => [topic, candidates.filter((row) => row.topic === topic)]));
  for (const list of byTopic.values()) list.sort((a, b) => a.word.localeCompare(b.word));
  const selected = [], seen = new Set(), pointers = new Map([...byTopic.keys()].map((topic) => [topic, offset % Math.max(1, byTopic.get(topic).length)]));
  while (selected.length < target.count) {
    let added = false;
    for (const [topic] of target.topics) {
      const list = byTopic.get(topic);
      if (!list.length) continue;
      for (let i = 0; i < list.length; i++) {
        const index = (pointers.get(topic) + i) % list.length;
        const row = list[index], key = row.word.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key); selected.push(row); pointers.set(topic, (index + 1) % list.length); added = true; break;
      }
      if (selected.length === target.count) break;
    }
    if (!added) break;
  }
  if (selected.length < target.count) throw new Error(`Only ${selected.length} eligible words found for ${target.level}${target.grade ? ` grade ${target.grade}` : ''}; wanted ${target.count}.`);
  return selected;
}

async function readCache() {
  try { return JSON.parse(await readFile(cachePath, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}
async function saveCache(cache) { await writeFile(cachePath, JSON.stringify(cache, null, 2), 'utf8'); }

async function translateRow(row) {
  const query = new URL('https://translate.googleapis.com/translate_a/single');
  for (const [key, value] of Object.entries({ client: 'gtx', sl: 'en', tl: 'vi', dt: 't', q: `${row.meaning}\n${row.example}` })) query.searchParams.set(key, value);
  const result = await json(query.href, { headers: { accept: 'application/json', 'user-agent': 'RubyAcademy curriculum vocabulary importer' } });
  const translated = (result?.[0] || []).map((part) => part?.[0] || '').join('');
  const [meaningVi = '', exampleVi = ''] = translated.split(/\r?\n/);
  return { meaningVi: meaningVi.trim(), exampleVi: exampleVi.trim() };
}

async function main() {
  const source = await json(sourceUrl, { headers: { accept: 'application/json' } });
  const sourceRows = Array.isArray(source.data) ? source.data : [];
  if (!sourceRows.length) throw new Error('EnglishCue returned no vocabulary data.');
  const cache = await readCache();
  const selected = targets.flatMap((target, index) => selectBalanced(sourceRows, target, index * 3).map((row) => ({ ...row, target })));
  const translationRows = [...new Map(selected.map((row) => [`${row.word}|${row.meaning}|${row.example}`, row])).values()];
  const pending = translationRows.filter((row) => !cache[`${row.word}|${row.meaning}|${row.example}`]);
  console.log(`Downloaded ${sourceRows.length} open entries. Creating ${selected.length} curriculum cards (${targets.length} sets × ${targets[0].count}); translating ${pending.length} unique examples.`);
  let next = 0, complete = 0;
  const worker = async () => {
    while (true) {
      const index = next++;
      if (index >= pending.length) return;
      const row = pending[index], key = `${row.word}|${row.meaning}|${row.example}`;
      try { cache[key] = await translateRow(row); }
      catch (error) { cache[key] = { meaningVi: row.meaning, exampleVi: '', translationFailed: error.message }; }
      complete++;
      if (complete % 25 === 0 || complete === pending.length) {
        await saveCache(cache);
        console.log(`Translated ${complete}/${pending.length}.`);
      }
      await wait(180);
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));

  const output = selected.map((row) => {
    const target = row.target, translation = cache[`${row.word}|${row.meaning}|${row.example}`] || {};
    const topicEmoji = categories.find(([name]) => name === row.topic)?.[1] || '📘';
    const gradeLabel = target.grade ? `grade-${target.grade}` : target.level;
    return {
      id: `${slug(row.word)}-${gradeLabel}`, word: row.word, ipa: '', audioUrl: '', type: typeMap[row.part_of_speech] || 'other',
      meaningVi: translation.meaningVi || row.meaning, definitionEn: row.meaning, exampleEn: row.example,
      exampleVi: translation.exampleVi || '', level: target.level, levels: [target.level], cefr: target.cefr, grade: target.grade || null,
      grades: target.grade ? [`Lớp ${target.grade}`] : [],
      topic: row.topic, emoji: topicEmoji, imageUrl: null,
      gradeGroup: target.grade ? (target.grade <= 5 ? 'Tiểu học' : 'THCS') : ['starters', 'movers'].includes(target.level) ? 'Tiểu học' : 'THCS',
      source: 'EnglishCue', sourceUrl: row.url || sourceUrl, sourceLicense: 'CC BY 4.0',
    };
  });
  const current = JSON.parse(await readFile(outputPath, 'utf8'));
  const base = current.filter((row) => row.source !== 'EnglishCue');
  const merged = [...base, ...output];
  await mkdir(resolve(root, 'data'), { recursive: true });
  await writeFile(curriculumPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  await writeFile(outputPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
  await writeFile(modulePath, `// Generated by scripts/import-curriculum-vocabulary.mjs.\nexport const generatedVocabulary = ${JSON.stringify(merged, null, 2)};\n`, 'utf8');
  const headers = ['id', 'word', 'ipa', 'audioUrl', 'type', 'meaningVi', 'definitionEn', 'exampleEn', 'exampleVi', 'level', 'cefr', 'grade', 'topic', 'emoji', 'source', 'sourceUrl', 'sourceLicense'];
  const csv = [headers.join(','), ...merged.map((row) => headers.map((key) => `"${String(row[key] ?? '').replaceAll('"', '""')}"`).join(','))].join('\r\n');
  await writeFile(resolve(root, 'data/vocabulary.csv'), `${csv}\r\n`, 'utf8');
  await writeFile(resolve(root, 'data/vocabulary-attribution.txt'), 'EnglishCue (2026). English vocabulary by topic and level dataset. https://englishcue.app/datasets/english-vocabulary-by-topic. Licensed under CC BY 4.0.\n', 'utf8');
  console.log(`Wrote ${output.length} curriculum words and ${merged.length} total words. Each grade 1–9 and each Cambridge set has ${targets[0].count} cards.`);
}

main().catch((error) => { console.error(`Curriculum import failed: ${error.message}`); process.exitCode = 1; });
