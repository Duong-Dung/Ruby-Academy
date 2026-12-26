import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatedVocabulary } from '../data/vocabulary.generated.mjs';
import { levels, publicCatalog, lessons, retiredLesson, validLessonAnswers } from '../catalog.mjs';
import { samples, searchKey, wordQuizData } from '../public/learning.js';

assert.equal(searchKey('  Quyển SÁCH '), 'quyen sach');
assert.equal(searchKey('Động vật'), 'dong vat');
assert.equal(searchKey('Đồ ăn'.normalize('NFD')), 'do an');

for (const level of levels) {
    const sample = samples[level.id];
    assert.ok(sample.hint && sample.options[sample.answer], level.id);
    assert.equal(new Set(sample.options).size, sample.options.length);
}

const words = publicCatalog().vocabulary;
assert.deepEqual(generatedVocabulary, JSON.parse(readFileSync(new URL('../data/vocabulary.json', import.meta.url),'utf8')));
const normalizeSentence = s => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
for (const card of words) {
    for (const key of ['word','type','meaningVi','exampleEn','exampleVi']) {
        assert.ok(card[key]?.trim(), card.id + ' missing ' + key);
    }
    const key = normalizeSentence(card.word);
    const forms = [key, key+'s', key+'es', key+'d', key+'ed', key+'ing'];
    if (key.endsWith('e')) forms.push(key.slice(0,-1)+'ing');
    if (key.endsWith('y')) forms.push(key.slice(0,-1)+'ies', key.slice(0,-1)+'ied');
    const sentence = ' ' + normalizeSentence(card.exampleEn) + ' ';
    assert.ok(forms.some(form => sentence.includes(' '+form+' ')), card.id + ' — ' + card.exampleEn);
    assert.doesNotMatch(card.exampleEn, /^I (learned the word|know the number) /i);
    assert.doesNotMatch(card.exampleVi, /^Hôm nay tôi đã học (được )?từ /i);
}
for (const card of generatedVocabulary) {
    const c = card.exampleCredit;
    assert.ok(c?.source, card.id);
    if (c.source === 'Tatoeba') {
        assert.ok(Number.isInteger(c.id) && c.author, card.id);
        assert.ok(c.translation === 'local' || (Number.isInteger(c.viId) && c.viAuthor), card.id);
    }
}
console.log('PASS: bilingual examples and headwords on ' + words.length + ' cards');
for (const [word, type, meaning] of [
    ['store','n.','cửa hàng'], ['battery','n.','pin'], ['pass','v.','thi đỗ, vượt qua'],
    ['change','n.','tiền thừa, tiền trả lại'], ['fifth','num.','thứ năm'],
    ['disagree','v.','không đồng ý'], ['desert','n.','sa mạc'], ['park','n.','công viên'],
    ['screen','n.','màn hình'], ['nurse','n.','y tá'], ['pet','n.','thú cưng'],
    ['instrument','n.','nhạc cụ'], ['tent','n.','lều'], ['like','v.','thích'],
    ['sweater','n.','áo len'], ['blow','v.','thổi'], ['van','n.','xe tải']
]) {
    const card = words.find(x => x.word === word);
    assert.equal(card.type, type, word);
    assert.equal(card.meaningVi, meaning, word);
    const [q] = wordQuizData([card], words);
    assert.equal(q.choices[q.correct], meaning, word);
}
assert.ok(words.find(x => x.word === 'disagree').exampleVi.includes('không đồng ý'));
assert.match(words.find(x => x.word === 'July').exampleVi, /tháng bảy/i);
assert.match(words.find(x => x.word === 'change').exampleVi, /tiền thừa/i);
assert.ok(!words.find(x => x.word === 'date').exampleVi.includes('chà là'));
assert.ok(!words.some(x => /^I learned the word .+ today\.$/.test(x.exampleEn)));
assert.ok(!words.some(x => /^The word .+ is used in English\.$/.test(x.definitionEn)));
console.log('PASS: contextual Vietnamese senses, word types, flashcard data and quiz answers');
assert.equal(lessons.length, 36);
assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
for (let grade = 1; grade <= 9; grade++) {
    const group = lessons.filter(l => l.grade === grade);
    assert.deepEqual(group.map(l => l.unit), [1, 2, 3, 4]);
    for (const lesson of group) {
        assert.ok(levels.some(l => l.id === lesson.level));
        assert.equal(new URL(lesson.resource.url).hostname, 'www.teachingenglish.org.uk');
        const { slides } = JSON.parse(lesson.content);
        assert.deepEqual(slides.map(s => s.type), ['intro','terms','model','dialogue','task','quiz']);
        assert.equal(slides[1].terms.length, 3);
        assert.ok(slides[1].terms.every(pair => pair.length === 2 && pair.every(Boolean)));
        assert.ok(slides[2].translation && slides[2].model && slides[2].tip);
        assert.equal(slides[3].lines.length, 2);
        const questions = slides.at(-1).questions;
        assert.equal(questions.length, 2);
        for (const q of questions) {
            assert.equal(new Set(q.options).size, 3);
            assert.ok(q.question && q.explanation && q.options[q.correct]);
        }
        assert.ok(validLessonAnswers(lesson, questions.map(q => q.correct)));
        assert.ok(!validLessonAnswers(lesson, questions.map(q => (q.correct + 1) % 3)));
    }
}
const visible = publicCatalog([{id:retiredLesson,title:'test'},{id:'other',title:'test'}]).lessons;
assert.ok(!visible.some(l => l.id === retiredLesson));
assert.ok(visible.some(l => l.id === 'other'));
console.log('PASS: 36 lessons, 216 slides, 72 quiz questions and targeted retirement');
const quiz = wordQuizData(words, words);
assert.equal(quiz.length, 10);
assert.equal(new Set(quiz.map(item => item.word.word.toLowerCase())).size, 10);
for (const { word, choices, correct } of quiz) {
    assert.equal(choices[correct], word.meaningVi);
    assert.equal(new Set(choices.map(choice => choice.trim().toLowerCase())).size, 4);
}

const book = { word: 'book', meaningVi: 'quyển sách', type: 'noun' };
const pool = [
    book, { ...book, word: 'Book', meaningVi: 'đặt trước' },
    { ...book, word: 'copy', meaningVi: ' QUYỂN SÁCH ' },
    { word: 'cat', meaningVi: 'con mèo', type: 'n.' }
];
const [question] = wordQuizData([book], pool);
assert.deepEqual(question.choices.sort(), ['con mèo', 'quyển sách']);
assert.deepEqual(wordQuizData([book], [book]), []);
console.log('PASS: Vietnamese search, level samples and vocabulary quizzes');
