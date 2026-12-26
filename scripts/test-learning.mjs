import assert from 'node:assert/strict';
import { levels, publicCatalog } from '../catalog.mjs';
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
