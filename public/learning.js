// Public sample questions are independent of the scored practice tests.
export const samples = {
    starters: {
        question: 'Which animal says “meow”?',
        options: ['A dog', 'A cat', 'A duck'], answer: 1,
        hint: '“A cat” là con mèo. Trong tiếng Anh, tiếng mèo kêu là “meow”.'
    },
    movers: {
        question: 'My friends ___ football every Sunday.',
        options: ['plays', 'playing', 'play'], answer: 2,
        hint: '“My friends” là chủ ngữ số nhiều nên ta dùng “play” ở thì hiện tại đơn.'
    },
    flyers: {
        question: 'We ___ to the zoo last Saturday.',
        options: ['went', 'go', 'are going'], answer: 0,
        hint: '“Last Saturday” chỉ quá khứ. Dạng quá khứ của “go” là “went”.'
    },
    ket: {
        question: '“Could I borrow your pencil?”',
        options: ['It’s ten o’clock.', 'Sure, here you are.', 'Yes, I did.'], answer: 1,
        hint: 'Khi đồng ý cho bạn mượn bút, em có thể nói “Sure, here you are.” (Được chứ, của bạn đây.)'
    },
    pet: {
        question: 'I’ve lived in this town ___ I was six.',
        options: ['since', 'for', 'during'], answer: 0,
        hint: '“Since” dùng với thời điểm bắt đầu, còn “for” dùng với một khoảng thời gian.'
    }
};

function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

const key = value => value.trim().toLowerCase().normalize('NFC');
const typeLabel = type => ({
    noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.', preposition: 'prep.'
})[type] || type;

export function wordQuizData(words, source) {
    const questions = [];
    const seen = new Set();
    for (const word of shuffled(words)) {
        const term = key(word.word);
        if (seen.has(term)) continue;
        seen.add(term);
        // Prefer words of the same part of speech, even for a small filtered set.
        const meanings = new Set([key(word.meaningVi)]);
        const choices = [word.meaningVi];
        const pool = shuffled(source);
        for (const sameType of [true, false]) {
            for (const other of pool) {
                if (choices.length === 4) break;
                if ((typeLabel(other.type) === typeLabel(word.type)) !== sameType || key(other.word) === term) continue;
                const meaning = key(other.meaningVi);
                if (!meaning || meanings.has(meaning)) continue;
                meanings.add(meaning);
                choices.push(other.meaningVi);
            }
        }
        if (choices.length < 2) continue;
        const options = shuffled(choices);
        questions.push({ word, choices: options, correct: options.indexOf(word.meaningVi) });
        if (questions.length === 10) break;
    }
    return questions;
}

export function searchKey(value) {
    return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}
