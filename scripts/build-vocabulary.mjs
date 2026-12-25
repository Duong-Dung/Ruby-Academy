#!/usr/bin/env node
/**
 * Enrich seed vocabulary from Free Dictionary API and export Ruby Academy JSON/CSV.
 * Usage: node scripts/build-vocabulary.mjs [--input=data/vocabulary-seed.csv] [--format=both]
 * Optional translation: set OPENAI_API_KEY or GEMINI_API_KEY. Progress is cached in data/.vocabulary-cache.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const values = (name) => args.filter((arg) => arg.startsWith(`--${name}=`)).map((arg) => arg.slice(name.length + 3));
const option = (name, fallback) => values(name).at(-1) ?? fallback;
const flag = (name) => args.includes(`--${name}`);
const inputFiles = values('input');
const sourceUrls = values('source');
const inputPaths = inputFiles.length ? inputFiles.map((p) => resolve(ROOT, p)) : [resolve(ROOT, 'data/vocabulary-seed.csv')];
const outputPath = resolve(ROOT, option('output', 'data/vocabulary.json'));
const defaultCsvPath = outputPath.toLowerCase().endsWith('.json') ? `${outputPath.slice(0, -5)}.csv` : resolve(ROOT, 'data/vocabulary.csv');
const csvPath = resolve(ROOT, option('csv-output', defaultCsvPath));
const cachePath = resolve(ROOT, option('cache', 'data/.vocabulary-cache.json'));
const format = option('format', 'both').toLowerCase();
const rateMs = Math.max(0, Number(option('rate-ms', '350')) || 0);
const limit = Math.max(0, Number(option('limit', '0')) || 0);
const levels = {
  primary: { label: 'Tiểu học', cefr: 'Lớp 1–5', rank: 0 },
  starters: { label: 'Starters', cefr: 'Pre A1', rank: 1 },
  movers: { label: 'Movers', cefr: 'A1', rank: 2 },
  secondary: { label: 'THCS', cefr: 'Lớp 6–9', rank: 3 },
  flyers: { label: 'Flyers', cefr: 'A2', rank: 4 },
  ket: { label: 'KET', cefr: 'A2 Key', rank: 5 },
  pet: { label: 'PET', cefr: 'B1 Preliminary', rank: 6 },
};
const levelAliases = new Map(Object.entries(levels).flatMap(([id, data]) => [
  [id, id], [data.label.toLowerCase(), id], [data.cefr.toLowerCase(), id],
]));
const topics = [
  ['School', '🏫', /school|class|teacher|student|book|pencil|lesson|study|homework|exam|learn|classroom|desk|board/],
  ['Family', '👨‍👩‍👧', /family|mother|father|sister|brother|parent|grand|cousin|aunt|uncle|baby|home/],
  ['Animals', '🐾', /animal|cat|dog|bird|fish|horse|farm|wild|pet|zoo|lion|elephant|rabbit/],
  ['Food', '🍎', /food|fruit|apple|bread|rice|meal|eat|drink|water|milk|cake|vegetable|cook/],
  ['Travel', '🧳', /travel|trip|train|bus|plane|airport|station|hotel|visit|journey|map|ticket/],
  ['Daily Life', '🏡', /daily|morning|evening|sleep|wash|wear|clean|work|play|walk|room|house|day/],
];
const wait = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
const clean = (value) => String(value ?? '').trim();
const slug = (value) => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const normalizeLevel = (value) => levelAliases.get(clean(value).toLowerCase()) || 'starters';
const csvEscape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === ',') { row.push(cell); cell = ''; }
    else if (!quoted && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function parseSeedText(text, filename) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  if (!rows.length) return [];
  const first = rows[0].map((cell) => clean(cell).toLowerCase());
  const hasHeader = first.some((cell) => ['word', 'vocabulary', 'english'].includes(cell));
  if (hasHeader) {
    const headers = first;
    return rows.slice(1).map((cells) => Object.fromEntries(headers.map((key, i) => [key, clean(cells[i])])));
  }
  const defaultLevel = option('level', 'starters');
  return rows.map((cells) => {
    if (extname(filename).toLowerCase() === '.txt' && cells.length === 1) {
      const [word, level = defaultLevel, topic = '', emoji = ''] = clean(cells[0]).split(/\s*[|;\t]\s*/);
      return { word, level, topic, emoji };
    }
    const [word, level = defaultLevel, topic = '', emoji = '', meaningVi = '', exampleEn = '', exampleVi = ''] = cells;
    return { word: clean(word), level: clean(level), topic: clean(topic), emoji: clean(emoji), meaningVi: clean(meaningVi), exampleEn: clean(exampleEn), exampleVi: clean(exampleVi) };
  });
}

async function loadSeeds() {
  const all = [];
  for (const path of inputPaths) {
    try { all.push(...parseSeedText(await readFile(path, 'utf8'), path)); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  for (const url of sourceUrls) {
    const response = await fetch(url, { headers: { accept: 'text/plain,text/csv,*/*', 'user-agent': 'RubyAcademy vocabulary importer' } });
    if (!response.ok) throw new Error(`Seed source ${url} returned HTTP ${response.status}`);
    all.push(...parseSeedText(await response.text(), new URL(url).pathname));
  }
  if (!all.length) throw new Error(`No seed words found. Add a CSV/TXT at ${inputPaths.join(', ')} or pass --input=PATH / --source=URL.`);
  const deduped = new Map();
  for (const raw of all) {
    const word = clean(raw.word || raw.vocabulary || raw.english || raw[0]).toLowerCase();
    if (!/^[a-z][a-z '-]{0,58}$/.test(word)) continue;
    const level = normalizeLevel(raw.level || raw.levelid || option('level', 'starters'));
    const candidate = {
      word, level, topic: clean(raw.topic), emoji: clean(raw.emoji),
      meaningVi: clean(raw.meaningvi || raw.meaning_vi || raw.meaning),
      type: clean(raw.type || raw.partofspeech || raw.part_of_speech),
      definitionEn: clean(raw.definitionen || raw.definition_en),
      exampleEn: clean(raw.exampleen || raw.example_en), exampleVi: clean(raw.examplevi || raw.example_vi),
    };
    const previous = deduped.get(word);
    if (!previous || levels[level].rank < levels[previous.level].rank) {
      if (previous) for (const key of ['topic', 'emoji', 'type', 'definitionEn', 'meaningVi', 'exampleEn', 'exampleVi']) if (!candidate[key]) candidate[key] = previous[key];
      deduped.set(word, candidate);
    }
    else for (const key of ['topic', 'emoji', 'meaningVi', 'exampleEn', 'exampleVi']) if (!previous[key] && candidate[key]) previous[key] = candidate[key];
  }
  const result = [...deduped.values()].sort((a, b) => levels[a.level].rank - levels[b.level].rank || a.word.localeCompare(b.word));
  return limit ? result.slice(0, limit) : result;
}

async function readCache() {
  try { return JSON.parse(await readFile(cachePath, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return { dictionary: {}, translation: {} }; throw error; }
}
async function saveCache(cache) {
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}

async function requestJson(url, options = {}, attempts = 4) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt + 1 < attempts) await wait(500 * (2 ** attempt));
    }
  }
  throw lastError;
}

function partOfSpeech(tag) {
  const value = clean(tag).toLowerCase();
  if (/^(n\.|v\.|adj\.|adv\.|prep\.|pron\.|conj\.|interj\.)$/.test(value)) return value;
  return ({ noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.', preposition: 'prep.', pronoun: 'pron.', conjunction: 'conj.', interjection: 'interj.' })[value] || 'other';
}
function chooseDictionaryEntry(payload) {
  if (!Array.isArray(payload) || !payload.length) return {};
  const phonetics = payload.flatMap((entry) => entry.phonetics || []);
  const regionRank = (audio) => /(?:^|[/_.-])(?:uk|gb)(?:[/_.-]|$)|en_uk|british/i.test(audio || '') ? 0 : /us|en_us|american/i.test(audio || '') ? 2 : 1;
  const withAudio = phonetics.filter((item) => item.audio).sort((a, b) => regionRank(a.audio) - regionRank(b.audio));
  const ipaItems = phonetics.filter((item) => item.text).sort((a, b) => regionRank(a.audio) - regionRank(b.audio));
  const selected = withAudio[0] || ipaItems[0] || {};
  let audioUrl = selected.audio || withAudio[0]?.audio || '';
  if (audioUrl.startsWith('//')) audioUrl = `https:${audioUrl}`;
  const senses = payload.flatMap((entry) => (entry.meanings || []).flatMap((meaning) => (meaning.definitions || []).map((definition) => ({
    type: partOfSpeech(meaning.partOfSpeech), definition: clean(definition.definition), example: clean(definition.example),
  }))));
  const sense = senses.find((item) => item.example) || senses.find((item) => item.definition) || {};
  const type = payload.flatMap((entry) => entry.meanings || []).map((meaning) => partOfSpeech(meaning.partOfSpeech)).find(Boolean) || sense.type || 'other';
  return {
    ipa: selected.text || ipaItems[0]?.text || '', audioUrl, audioSourceUrl: selected.sourceUrl || '',
    audioLicense: selected.license?.name || '', dictionarySourceUrl: payload[0]?.sourceUrls?.[0] || '',
    dictionaryLicense: payload[0]?.license?.name || '', dictionaryLicenseUrl: payload[0]?.license?.url || '',
    type, definitionEn: sense.definition || '', exampleEn: sense.example || '',
  };
}

function inferTopic(row, definition = '') {
  if (row.topic) {
    const aliases = { school: 'School', 'trường học': 'School', family: 'Family', 'gia đình': 'Family', animals: 'Animals', animal: 'Animals', 'động vật': 'Animals', food: 'Food', 'đồ ăn': 'Food', travel: 'Travel', 'du lịch': 'Travel', 'daily life': 'Daily Life', 'đời sống': 'Daily Life' };
    const normalized = aliases[row.topic.toLowerCase()];
    if (normalized) return normalized;
  }
  const haystack = `${row.word} ${definition}`.toLowerCase();
  return topics.find(([, , pattern]) => pattern.test(haystack))?.[0] || 'Daily Life';
}

async function translateBatch(rows, provider, apiKey) {
  if (provider === 'libretranslate') {
    const endpoint = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate';
    const output = [];
    for (const row of rows) {
      const translate = async (text) => {
        if (!text) return '';
        const body = { q: text, source: 'en', target: 'vi', format: 'text' };
        if (apiKey) body.api_key = apiKey;
        const result = await requestJson(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        return clean(result?.translatedText);
      };
      output.push({ word: row.word, meaningVi: await translate(row.word), exampleVi: await translate(row.exampleEn) });
      if (rateMs) await wait(rateMs);
    }
    return output;
  }
  const model = provider === 'openai' ? option('openai-model', process.env.OPENAI_MODEL || 'gpt-4o-mini') : option('gemini-model', process.env.GEMINI_MODEL || 'gemini-2.0-flash');
  const tasks = rows.map(({ word, definitionEn, exampleEn }) => ({ word, definitionEn, exampleEn }));
  const prompt = `Translate these English vocabulary definitions and example sentences for Vietnamese primary and lower-secondary students. Keep meanings short and natural. Return only a JSON array with objects {word,meaningVi,exampleVi}; preserve each word and translate the provided example faithfully. Data: ${JSON.stringify(tasks)}`;
  let payload;
  if (provider === 'openai') {
    payload = await requestJson('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model, temperature: 0.2, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: 'Return JSON only, with a top-level "items" array.' },
        { role: 'user', content: prompt.replace('Return only a JSON array', 'Return only an object with an "items" array') },
      ] }),
    });
    const content = payload?.choices?.[0]?.message?.content || '{}';
    try { const parsed = JSON.parse(content); return Array.isArray(parsed) ? parsed : parsed.items || []; }
    catch { throw new Error('OpenAI translation response was not valid JSON.'); }
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  payload = await requestJson(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }, contents: [{ role: 'user', parts: [{ text: prompt }] }],
  }) });
  const content = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '{}';
  try { const parsed = JSON.parse(content); return Array.isArray(parsed) ? parsed : parsed.items || []; }
  catch { throw new Error('Gemini translation response was not valid JSON.'); }
}

async function enrich(seeds, cache) {
  const enriched = [];
  for (let index = 0; index < seeds.length; index++) {
    const seed = seeds[index];
    let dictionary = cache.dictionary[seed.word];
    if (!dictionary && !flag('offline')) {
      try {
        const payload = await requestJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(seed.word)}`, { headers: { accept: 'application/json', 'user-agent': 'RubyAcademy Vocabulary Builder/1.0' } });
        dictionary = chooseDictionaryEntry(payload);
        cache.dictionary[seed.word] = dictionary;
        await saveCache(cache);
      } catch (error) { console.warn(`Dictionary lookup failed for ${seed.word}: ${error.message}`); }
      if (index + 1 < seeds.length && rateMs) await wait(rateMs);
    }
    dictionary ||= {};
    const level = levels[seed.level];
    const type = partOfSpeech(dictionary.type || seed.type || 'n.');
    const definitionEn = clean(dictionary.definitionEn) || clean(seed.definitionEn) || `${seed.word} is an English vocabulary word.`;
    const exampleEn = clean(seed.exampleEn) || clean(dictionary.exampleEn) || `I use the word ${seed.word} in a sentence.`;
    const metadata = topics.find(([topic]) => topic === seed.topic);
    enriched.push({
      id: `${slug(seed.word)}-${seed.level}`, word: seed.word, ipa: clean(dictionary.ipa), audioUrl: clean(dictionary.audioUrl),
      audioSourceUrl: clean(dictionary.audioSourceUrl), audioLicense: clean(dictionary.audioLicense),
      dictionarySourceUrl: clean(dictionary.dictionarySourceUrl), dictionaryLicense: clean(dictionary.dictionaryLicense),
      dictionaryLicenseUrl: clean(dictionary.dictionaryLicenseUrl), type,
      meaningVi: clean(seed.meaningVi), definitionEn, exampleEn, exampleVi: clean(seed.exampleVi),
      level: seed.level, cefr: level.cefr, topic: inferTopic(seed, definitionEn), emoji: clean(seed.emoji) || metadata?.[1] || topics.find(([topic]) => topic === inferTopic(seed, definitionEn))?.[1] || '📘',
    });
  }
  const provider = option('translator', process.env.OPENAI_API_KEY ? 'openai' : process.env.GEMINI_API_KEY ? 'gemini' : process.env.LIBRETRANSLATE_URL ? 'libretranslate' : 'none').toLowerCase();
  if (provider !== 'none' && !flag('offline')) {
    const apiKey = provider === 'openai' ? process.env.OPENAI_API_KEY : provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.LIBRETRANSLATE_API_KEY;
    if (provider !== 'libretranslate' && !apiKey) throw new Error(`${provider.toUpperCase()} translation selected, but its API key is missing from the environment.`);
    if (provider === 'libretranslate' && !process.env.LIBRETRANSLATE_URL) console.warn('Using the public LibreTranslate endpoint; availability and rate limits depend on that service.');
    const needsTranslation = enriched.filter((row) => flag('translate') || !row.meaningVi || !row.exampleVi);
    for (let start = 0; start < needsTranslation.length; start += 25) {
      const batch = needsTranslation.slice(start, start + 25);
      const missing = batch.filter((row) => !cache.translation[row.word]);
      if (missing.length) {
        const translated = await translateBatch(missing, provider, apiKey);
        for (const item of translated) if (item?.word) cache.translation[String(item.word).toLowerCase()] = { meaningVi: clean(item.meaningVi), exampleVi: clean(item.exampleVi) };
        await saveCache(cache);
      }
      for (const row of batch) {
        const translated = cache.translation[row.word];
        if (translated) {
          if (flag('translate') || !row.meaningVi) row.meaningVi = translated.meaningVi || row.meaningVi;
          if (flag('translate') || !row.exampleVi) row.exampleVi = translated.exampleVi || row.exampleVi;
        }
      }
      if (start + 25 < needsTranslation.length) await wait(250);
    }
  }
  return enriched;
}

async function main() {
  if (!['json', 'csv', 'both'].includes(format)) throw new Error('--format must be json, csv or both.');
  const seeds = await loadSeeds();
  const cache = await readCache();
  console.log(`Prepared ${seeds.length} unique words. Dictionary cache: ${Object.keys(cache.dictionary).length}; translation cache: ${Object.keys(cache.translation).length}.`);
  const baseRows = await enrich(seeds, cache);
  let curriculumRows = [];
  try { curriculumRows = JSON.parse(await readFile(resolve(ROOT, 'data/curriculum-vocabulary.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const rows = [...baseRows, ...(Array.isArray(curriculumRows) ? curriculumRows : [])];
  if (format === 'json' || format === 'both') {
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(rows, null, 2)}\n`, 'utf8');
    console.log(`Wrote ${rows.length} words to ${outputPath}`);
    if (outputPath === resolve(ROOT, 'data/vocabulary.json')) {
      const modulePath = resolve(ROOT, 'data/vocabulary.generated.mjs');
      await writeFile(modulePath, `// Generated by scripts/build-vocabulary.mjs.\nexport const generatedVocabulary = ${JSON.stringify(rows, null, 2)};\n`, 'utf8');
      console.log(`Updated app vocabulary module at ${modulePath}`);
    }
  }
  if (format === 'csv' || format === 'both') {
    await mkdir(dirname(csvPath), { recursive: true });
    const headers = ['id', 'word', 'ipa', 'audioUrl', 'audioSourceUrl', 'audioLicense', 'dictionarySourceUrl', 'dictionaryLicense', 'dictionaryLicenseUrl', 'type', 'meaningVi', 'definitionEn', 'exampleEn', 'exampleVi', 'level', 'cefr', 'grade', 'topic', 'emoji', 'source', 'sourceUrl', 'sourceLicense'];
    const csv = [headers.join(','), ...rows.map((row) => headers.map((key) => csvEscape(row[key])).join(','))].join('\r\n');
    await writeFile(csvPath, `${csv}\r\n`, 'utf8');
    console.log(`Wrote ${rows.length} words to ${csvPath}`);
  }
  await saveCache(cache);
}

main().catch((error) => { console.error(`Vocabulary build failed: ${error.message}`); process.exitCode = 1; });
