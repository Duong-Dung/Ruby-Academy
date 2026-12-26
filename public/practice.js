import {practiceSets, samplePapers} from './practice-bank.js';

const skills = ['Nghe', 'Đọc', 'Nói', 'Viết'];
const targets = {starters:'Từ hoặc câu ngắn', movers:'2–3 câu', flyers:'3–5 câu', ket:'25–35 từ', pet:'Khoảng 100 từ'};
const levelNames = {starters:'Starters', movers:'Movers', flyers:'Flyers', ket:'KET', pet:'PET'};
const empty = () => ({step:0, answers:[], writing:'', spoken:false, submitted:false});
export function scores(set, draft) {
    const matches = set.items.map((q,i) => Number(q.answer === draft.answers[i]));
    return [matches[0]+matches[1]+matches[2], matches[3]+matches[4]];
}
export function createPractice({esc, icon, modal, render, toast, account}) {
    let mode = 'sets', active, draft, recording, replay, limit, micPending = false;
    const key = id => 'ruby-practice-v1:' + account() + ':' + id;
    const link = (href, label) => '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' ↗</a>';
    const read = id => {
        try {
            const d = JSON.parse(localStorage.getItem(key(id)));
            if (Array.isArray(d?.answers) && typeof d.writing === 'string' && skills[d.step]) return d;
        } catch {}
        return empty();
    };
    function save() {
        try { localStorage.setItem(key(active.id), JSON.stringify(draft)) }
        catch { toast('Thiết bị không lưu được bản nháp. Hãy tải bài trước khi đóng.') }
    }
    function card(set) {
        const d = read(set.id);
        const [l,r] = scores(set,d);
        const started = d.answers.some(Number.isInteger) || d.spoken || d.writing || d.step;
        const state = d.submitted ? 'Nghe ' + l + '/3 · Đọc ' + r + '/2' : started ? 'Đang làm · ' + skills[d.step] : 'Nghe · Đọc · Nói · Viết';
        return '<article class="panel prep-card ' + set.level + '"><div class="row"><span class="badge">' +
            levelNames[set.level] + ' · Đề 0' + set.id.split('-')[1] + '</span>' +
            (d.submitted ? '<span class="badge done">Đã nộp</span>' : '') +
            '</div><h3>' + esc(set.title) + '</h3><p>' + state + '</p><button class="blue-button" data-pack="' + set.id + '">' +
            (d.submitted ? 'Xem kết quả' : started ? 'Tiếp tục' : 'Bắt đầu') + icon('arrow') + '</button></article>';
    }
    function paper(p) {
        const mp3 = p.audio?.endsWith('.mp3');
        const audio = !p.audio ? '' : (mp3 ? '<audio controls preload="none" aria-label="Nghe ' + levelNames[p.level] + ' ' + p.title + '" src="' + esc(p.audio) + '"></audio>' : '') +
            link(p.audio, mp3 ? 'Mở MP3' : 'Tải bài nghe · ZIP');
        return '<article class="panel prep-paper"><span class="badge">' + levelNames[p.level] + '</span><h3>' + p.title +
            '</h3><div class="prep-links">' + p.links.map(([title,url])=>link(url,title)).join('') + audio + '</div></article>';
    }
    function library(level, original) {
        const keep = x => level === 'all' || level === x.level;
        const sets = practiceSets.filter(keep), papers = samplePapers.filter(keep);
        const tabs = [['sets','Luyện 4 kỹ năng · '+sets.length],['papers','Đề mẫu Cambridge · '+papers.length],['class','Trắc nghiệm & đề lớp']];
        const controls = '<div class="prep-tabs">' + tabs.map(([id,name]) => '<button data-prep-mode="' + id +
            '" aria-pressed="' + (mode===id) + '">' + name + '</button>').join('') + '</div>';
        if (mode === 'class') return controls + original;
        if (mode === 'papers') return controls +
            '<section class="section"><div class="section-heading"><div><h2>Đề mẫu chính thức</h2><p>Mở đề và đáp án trên Cambridge English. Với đề giấy, tải và giải nén tệp ZIP để lấy tài liệu. Nếu PDF mở ở đầu tập, hãy nhập số trang ghi trên nút.</p></div></div>' +
            '<div class="prep-grid papers">' + papers.map(paper).join('') + '</div></section>';
        return controls + '<section class="section"><div class="section-heading"><div><h2>Đề ngắn theo chủ đề</h2>' +
            '<p>3 câu nghe, 2 câu đọc, 1 bài nói và 1 bài viết. Ruby Academy chấm phần nghe và đọc. Bản nháp và kết quả chỉ lưu trên trình duyệt này.</p></div></div>' +
            '<div class="prep-grid">' + sets.map(card).join('') + '</div><p class="muted">Bài tự luyện của Ruby Academy dùng câu và giọng đọc từ ' +
            link('https://tatoeba.org/en/downloads','Tatoeba') + '. Xem tác giả và lời thoại sau khi nộp bài.</p></section>';
    }
    function stopMic() {
        clearTimeout(limit);
        if (recording?.state === 'recording') recording.stop();
        recording?.stream.getTracks().forEach(t => t.stop());
        recording = null;
    }
    function cleanup() {
        if (!active) return;
        active = null;
        stopMic();
        if (replay) URL.revokeObjectURL(replay);
        replay = null;
        micPending = false;
    }
    function credit(q) {
        const text = link('https://tatoeba.org/en/sentences/show/' + q.id, 'Tatoeba #' + q.id + ' · ' + q.author) +
            ' · ' + link(q.license ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/2.0/fr/',q.license || 'CC BY 2.0 FR');
        const audio = q.speaker ? ' · Giọng đọc ' + link('https://tatoeba.org/user/profile/' + encodeURIComponent(q.speaker),q.speaker) +
            ' · ' + link('https://creativecommons.org/licenses/' + (q.audioLicense.includes('SA') ? 'by-sa' : 'by') + '/4.0/',q.audioLicense) : '';
        return '<small class="prep-credit">' + text + audio + '</small>';
    }
    function question(q,i) {
        const review = draft.submitted;
        const selected = draft.answers[i];
        const sound = q.speaker ? '<audio preload="none" controls src="/audio/tatoeba-' + q.id + '.mp3" aria-label="Nghe câu ' + (i+1) + '"></audio>' : '';
        const passage = q.speaker && !review ? '' : '<blockquote lang="en">' + esc(q.text) + '</blockquote>';
        const body = q.options.map((answer,j) => {
            const mark = !review ? '' : j === q.answer ? ' ✓ Đúng' : selected === j ? ' ✗ Đã chọn' : '';
            return '<label class="' + (review && j===q.answer ? 'right' : review && j===selected ? 'wrong' : '') +
                '"><input type="radio" name="prep-' + i + '" data-choice="' + i + '" value="' + j + '" ' +
                (selected === j ? 'checked ' : '') + (review ? 'disabled' : '') + '><span>' + esc(answer) + mark + '</span></label>';
        }).join('');
        return '<fieldset class="prep-question"><legend>' + (i+1) + '. ' + esc(q.prompt) + '</legend>' + sound + passage + body +
            (review ? credit(q) : '') + '</fieldset>';
    }
    function speaking() {
        return '<div class="prep-task"><h3>Nói theo chủ đề</h3><blockquote lang="en">' + esc(active.speak) +
            '</blockquote><p>Trả lời thành tiếng. Nghe lại và kiểm tra xem em đã trả lời đủ ý, phát âm rõ và ngắt câu tự nhiên chưa.</p>' +
            '<div class="row"><button class="secondary" data-prep="mic">Ghi âm</button><span role="status" id="mic-state"></span></div>' +
            '<div id="prep-replay"></div><p class="muted">Ghi âm tùy chọn, tối đa 2 phút. Bản thu chỉ nằm trong bộ nhớ và sẽ mất khi đóng đề. Hãy tải về nếu muốn gửi giáo viên.</p>' +
            '<label><input type="checkbox" id="prep-spoken" ' + (draft.spoken ? 'checked' : '') + '> Em đã luyện nói và tự kiểm tra</label></div>';
    }
    const countWords = () => (draft.writing.match(/[a-z]+(?:['’-][a-z]+)*/gi) || []).length;
    function writing() {
        return '<div class="prep-task"><h3>Viết · ' + targets[active.level] + '</h3><blockquote lang="en">' + esc(active.write) +
            '</blockquote><label for="prep-text">Bài viết bằng tiếng Anh</label><textarea id="prep-text" lang="en" maxlength="6000" rows="8" placeholder="Write here…">' +
            esc(draft.writing) + '</textarea><small id="prep-count">' + countWords() + ' từ</small>' +
            '<p>Đọc lại đề, kiểm tra các ý cần có, thì của động từ, chữ hoa và dấu câu.</p></div>';
    }
    const button = (id,title,style='secondary') => '<button class="' + style + '" data-prep="' + id + '">' + title + '</button>';
    function results() {
        const [l,r] = scores(active,draft);
        return '<div class="prep-result"><strong>Nghe ' + l + '/3</strong><strong>Đọc ' + r + '/2</strong></div>' +
            '<p>Phần nói và viết tự đánh giá hoặc nhờ giáo viên nhận xét. Kết quả luyện tập chỉ lưu trên trình duyệt này.</p>' +
            '<div class="row">' + button('download','Tải bài viết') + button('reset','Làm lại') + '</div>' +
            '<h3>Đối chiếu câu trả lời</h3>' + active.items.map(question).join('') +
            '<h3>Nói · ' + (draft.spoken ? 'Đã luyện' : 'Chưa xác nhận') + '</h3><p lang="en">' + esc(active.speak) +
            '</p><div id="prep-replay"></div><h3>Viết · ' + countWords() + ' từ</h3><p lang="en">' + esc(active.write) +
            '</p><blockquote lang="en">' + esc(draft.writing) + '</blockquote>' + button('download','Tải bài viết');
    }
    function showReplay() {
        const slot = document.getElementById('prep-replay');
        if (!slot || !replay) return;
        const audio = document.createElement('audio'), a = document.createElement('a');
        audio.controls = true;
        audio.src = a.href = replay;
        a.download = active.id + '-speaking.' + replayExtension;
        a.textContent = 'Tải bản thu';
        slot.replaceChildren(audio,a);
    }
    function show() {
        const n = draft.step;
        const tabs = skills.map((name,i) => '<button aria-pressed="' + (i===n) + '" data-prep="' + i + '">' + (i+1) + '. ' + name + '</button>').join('');
        const content = draft.submitted ? results() :
            '<div class="prep-steps">' + tabs + '</div>' +
            (n===0 ? '<p>Nghe từng đoạn và chọn một đáp án. Em có thể nghe lại.</p>' + active.items.slice(0,3).map(question).join('') :
             n===1 ? '<p>Đọc từng đoạn và chọn câu trả lời phù hợp nhất.</p>' + active.items.slice(3).map((q,i)=>question(q,i+3)).join('') :
             n===2 ? speaking() : writing()) +
            '<div class="prep-actions">' + (n ? button(String(n-1),'Quay lại') : '') +
            (n===3 ? button('submit','Nộp bài','blue-button') : button(String(n+1),'Tiếp · '+skills[n+1],'blue-button')) + '</div>';
        modal(levelNames[active.level] + ' · ' + active.title, '<div class="prep-work">' + content + '</div>');
        showReplay();
        if (replay && !draft.submitted && n===2) document.querySelector('[data-prep="mic"]').textContent = 'Ghi lại';
    }
    let replayExtension;
    async function record() {
        if (recording) { stopMic(); return }
        if (micPending) return;
        const session = draft;
        const mic = document.querySelector('[data-prep="mic"]');
        const status = document.querySelector('#mic-state');
        micPending = true;
        let stream;
        try {
            status.textContent = 'Chờ quyền dùng mic…';
            if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw new Error();
            stream = await navigator.mediaDevices.getUserMedia({audio:true});
            if (draft!==session || !mic.isConnected) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            const rec = new MediaRecorder(stream);
            const parts = [];
            rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) };
            rec.onstop = () => {
                if (recording === rec) stopMic();
                if (!active || draft!==session || !parts.length) return;
                if (replay) URL.revokeObjectURL(replay);
                const type = rec.mimeType || parts[0].type;
                replayExtension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
                replay = URL.createObjectURL(new Blob(parts,{type}));
                mic.textContent = 'Ghi lại';
                status.textContent = 'Đã ghi xong';
                showReplay();
            };
            rec.onerror = () => { if (recording === rec) stopMic(); status.textContent = 'Không ghi được. Em có thể tự nói.' };
            rec.start();
            recording = rec;
            mic.textContent = 'Dừng ghi';
            status.textContent = 'Đang ghi âm…';
            limit = setTimeout(stopMic,120000);
        } catch {
            stream?.getTracks().forEach(track => track.stop());
            status.textContent = 'Chưa dùng được mic. Em vẫn có thể luyện nói trực tiếp.';
        } finally { if (session === draft) micPending = false }
    }
    function next(n) {
        if (recording || micPending) return toast('Hãy hoàn tất ghi âm trước khi chuyển phần.');
        draft.step = n;
        save();
        show();
    }
    function submit() {
        const missing = active.items.findIndex((q,i) => !Number.isInteger(draft.answers[i]));
        if (missing >= 0) {
            next(missing<3 ? 0 : 1);
            document.querySelector('[data-choice="' + missing + '"]').focus();
            return toast('Em chưa trả lời câu ' + (missing+1) + '.');
        }
        if (!draft.spoken) { next(2); return toast('Hãy luyện nói và đánh dấu xác nhận.') }
        if (!countWords()) { document.querySelector('#prep-text').focus(); return toast('Em cần viết câu trả lời bằng tiếng Anh.') }
        draft.submitted = true;
        save();
        show();
    }
    function download() {
        const file = new Blob([active.title, '\n\n', active.write, '\n\n', draft.writing], {type:'text/plain;charset=utf-8'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = active.id + '-writing.txt';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    function click(b) {
        const {prepMode,pack,prep} = b.dataset;
        if (prepMode) { mode = prepMode; render(); return true }
        if (pack) {
            active = practiceSets.find(s=>s.id===pack);
            draft = read(pack);
            show();
            return true;
        }
        if (prep==null || !active) return false;
        if (prep==='mic') record();
        else if (prep==='submit') submit();
        else if (prep==='reset') {
            if (confirm('Làm lại sẽ thay bản nháp, bản thu và kết quả cũ trên thiết bị này. Tiếp tục?')) {
                const set = active;
                cleanup();
                active = set;
                draft = empty();
                next(0);
            }
        } else if (prep==='download') download();
        else if (/^[0-3]$/.test(prep)) next(Number(prep));
        return true;
    }
    document.addEventListener('input',({target:t})=>{
        if (!active || draft.submitted) return;
        if (t.id==='prep-text') {
            draft.writing = t.value;
            document.querySelector('#prep-count').textContent = countWords() + ' từ';
        } else if (t.id==='prep-spoken') draft.spoken = t.checked;
        else if (t.dataset.choice!==undefined) draft.answers[Number(t.dataset.choice)] = Number(t.value);
        else return;
        save();
    });
    window.addEventListener('pagehide',stopMic);
    document.addEventListener('play',e=>{
        if (e.target.matches?.('.prep-work audio,.prep-paper audio')) {
            document.querySelectorAll('.prep-work audio,.prep-paper audio').forEach(a=>{ if (e.target!==a) a.pause() });
        }
    },true);
    return {library,click,cleanup, current:()=>active?.id};
}
