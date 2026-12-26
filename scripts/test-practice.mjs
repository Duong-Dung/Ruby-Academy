import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {practiceSets,samplePapers} from '../public/practice-bank.js';
import {scores} from '../public/practice.js';
import {levels} from '../catalog.mjs';

const seen = new Set();
assert.equal(new Set(practiceSets.map(s=>s.id)).size,practiceSets.length);
for (const {id} of levels) {
    const sets = practiceSets.filter(set=>set.level===id);
    const samples = samplePapers.filter(p=>p.level===id);
    assert.ok(sets.length>=5 && samples.length>=2,id);
    for (const set of sets) {
        assert.ok(set.title && set.speak && set.write, set.id);
        assert.equal(set.items.length,5);
        for (const [index,q] of set.items.entries()) {
            assert.ok(!seen.has(q.id) && Number.isInteger(q.id) && q.author && q.text && q.prompt, set.id);
            seen.add(q.id);
            assert.equal(q.options.length,3);
            assert.equal(new Set(q.options).size,3);
            assert.ok(q.options[q.answer] && Number.isInteger(q.answer));
            assert.equal(Boolean(q.speaker),index<3);
            if (q.speaker) {
                assert.ok(q.audioId && ['CC BY 4.0','CC BY-SA 4.0'].includes(q.audioLicense));
                const bytes = readFileSync(new URL('../public/audio/tatoeba-'+q.id+'.mp3',import.meta.url));
                assert.ok(bytes.length>3000 && (bytes.subarray(0,3).toString()==='ID3' || bytes[0]===255),q.text);
            }
        }
        assert.deepEqual(scores(set,{answers:set.items.map(q=>q.answer)}),[3,2]);
        assert.deepEqual(scores(set,{answers:[]}),[0,0]);
        assert.deepEqual(scores(set,{answers:set.items.map((q,i)=>i<3?q.answer:(q.answer+1)%3)}),[3,0]);
    }
    for (const sample of samples) {
        const labels = sample.links.map(([name])=>name.toLowerCase());
        for (const skill of ['nghe','nói','đọc','viết','đáp án']) assert.ok(labels.some(x=>x.includes(skill)),id);
        for (const url of [...sample.links.map(([,url])=>url),sample.audio].filter(Boolean)) {
            assert.match(url,/^https:\/\/(www\.cambridgeenglish\.org|ceq\.inspera\.com)\//);
        }
        if (['starters','movers','flyers'].includes(id)) {
            assert.match(sample.audio,/\.(mp3|zip)$/);
            assert.ok(sample.links.every(([,url])=>/\.pdf#page=\d+$/.test(url)));
        }
    }
}
console.log('PASS: ' + practiceSets.length + ' four-skill sets, ' + seen.size + ' distinct passages and ' + samplePapers.length + ' official samples');
