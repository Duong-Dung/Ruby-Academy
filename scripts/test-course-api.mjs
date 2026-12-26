import assert from 'node:assert/strict';
import {retiredLesson} from '../catalog.mjs';

export async function testCourseApi(call, cookie) {
    const catalog = (await call('catalog')).body;
    assert.equal(catalog.lessons.filter(l => l.builtIn).length, 36);
    assert.ok(!catalog.files.some(f => f.lesson_id === retiredLesson));
    assert.ok(!catalog.lessons.some(l => l.id === retiredLesson));
    assert.equal((await call('complete', {id:retiredLesson}, cookie)).status, 400);
    const lesson = catalog.lessons.find(l => l.grade === 9);
    const answers = JSON.parse(lesson.content).slides.at(-1).questions.map(q => q.correct);
    const id = lesson.id;
    assert.equal((await call('complete', {id}, cookie)).status, 400);
    assert.equal((await call('complete', {id, answers:[-1, -1]}, cookie)).status, 400);
    for (let i = 0; i < 2; i++) {
        const result = await call('complete', {id, answers}, cookie);
        assert.equal(result.status, 200);
        assert.equal(result.body.user.points, 10);
        assert.equal(result.body.user.completions.filter(c => c.item === 'lesson:' + id).length, 1);
    }
}
