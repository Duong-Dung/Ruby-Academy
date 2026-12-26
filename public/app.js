import {createPractice} from './practice.js';
import {samples, wordQuizData, searchKey} from './learning.js';

const paths = {
    search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    headset: '<path d="M3 15v-3a9 9 0 1 1 18 0v4a5 5 0 0 1-5 5h-4"/><rect x="3" y="11" width="4" height="7" rx="2"/><rect x="17" y="11" width="4" height="7" rx="2"/>',
    person: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-1a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v1"/>',
    lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 15v2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    hide: '<path d="m3 3 18 18M6 7C3 9 2 12 2 12s3.5 7 10 7q3 0 5-1M10 5q1-.2 2 0c6.5 0 10 7 10 7s-.8 2-2 3M10 10a3 3 0 0 0 4 4"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    book: '<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8 14-2 7 6-3 6 3-2-7m-4-9 1 2 2 .4-1.5 1.5.3 2.1-1.8-1-1.8 1 .3-2.1L7 7.4l2-.4Z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
    gift: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8m-7-4v12M12 9c-7 0-7-6-3-6 2 0 3 3 3 6Zm0 0c7 0 7-6 3-6-2 0-3 3-3 6Z"/>',
    flame: '<path d="M13 2c1 5-3 6-2 10 2-1 3-3 3-5 4 3 6 6 6 9a8 8 0 0 1-16 0c0-4 3-8 6-10 0 3 1 4 2 5 2-3 2-6 1-9Z"/>',
    star: '<path d="m12 2 3 6.4 7 .9-5.1 5 1.2 7L12 18l-6.1 3.3 1.2-7L2 9.3l7-.9Z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    list: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
    sprout: '<path d="M12 21v-8M12 14C5 14 3 10 3 5c6 0 9 3 9 9Zm0-3c0-6 3-9 9-9 0 6-3 9-9 9ZM7 21h10"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 6-5 2 3-6Z"/>',
    plane: '<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
    key: '<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-5-5 3-3m0 6 3-3"/>',
    pencil: '<path d="m4 16 12-12 4 4L8 20l-5 1 1-5Zm10-10 4 4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3h.01"/>',
    down: '<path d="m6 9 6 6 6-6"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m0-17a4 4 0 0 1 0 8m3 3a6 6 0 0 1 3 6"/>',
    play: '<path d="m8 4 12 8-12 8Z"/>',
    spark: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 1.1 1.9-2 2-1.9-1.1a7 7 0 0 1-2 .8l-.6 2.2h-3l-.6-2.2a7 7 0 0 1-2-.8l-1.9 1.1-2-2L5.6 15a7 7 0 0 1-.8-2L2.6 12.4v-3l2.2-.6a7 7 0 0 1 .8-2L4.5 4.9l2-2L8.4 4a7 7 0 0 1 2-.8l.6-2.2h3l.6 2.2a7 7 0 0 1 2 .8l1.9-1.1 2 2L19.4 6.8a7 7 0 0 1 .8 2l2.2.6v3l-2.2.6a7 7 0 0 1-.8 2Z"/>'
};
function icon(name, cls = '') { return '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.star) + '</svg>' }
const logo = '<img class="brand-mark" src="/ruby-mark.svg" alt="" width="48" height="48">';
const nav = [['overview', 'home', 'Tổng quan'], ['lessons', 'book', 'Lớp học của tôi'], ['vocabulary', 'list', 'Từ vựng'], ['exams', 'award', 'Kỳ thi Cambridge'], ['practice', 'target', 'Luyện đề'], ['attendance', 'calendar', 'Điểm danh'], ['rewards', 'gift', 'Đổi quà'], ['notifications', 'bell', 'Thông báo'], ['settings', 'settings', 'Cài đặt']];
const labels = Object.fromEntries(nav.map(x => [x[0], x[2]])); labels.manage = 'Quản lý trung tâm';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeExternal = v => { try { const u = new URL(v); return u.protocol === 'https:' ? esc(u.href) : '#' } catch { return '#' } };
const safeAudio = v => /^\/audio\/tatoeba-\d+\.mp3$/.test(String(v || '')) ? esc(v) : safeExternal(v);
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
function offsetDay(n) { let d = new Date(today() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
function demoSeed() { return { name: 'Minh Anh', role: 'demo', points: 45, attendance: [today(), offsetDay(-1), offsetDay(-2)], completions: [{ item: 'lesson:s-hello', score: 1 }, { item: 'lesson:s-colors', score: 1 }], redemptions: [] } }
function loadDemo() { return demoSeed() }
let demo = loadDemo(), user = null, catalog = null, page = 'overview', filter = 'all', authMode = 'login', menuOpen = false, manageData = null, adminUserSearch = '', adminGradeFilter = 'all', adminYearFilter = 'all', activeQuiz = [], activeLessonId = null, activeLessonSlide = 0, activeQuizAnswers = {}, lessonSearch = '', lessonStatusFilter = 'all', vocabMode = 'grid', vocabLevel = 'all', vocabGrade = 'all', vocabTopic = 'all', vocabSearch = '', vocabGridPage = 0, flashQueue = [], flashIndex = 0, flashFlipped = false, flashRetryCounts = {}, wordQuiz = [], wordQuizIndex = 0, wordQuizChoice = null, wordQuizResults = [];
let themeMode = 'light'; try { themeMode = localStorage.getItem('ruby-theme') === 'dark' ? 'dark' : 'light' } catch { }
function applyTheme() { document.documentElement.dataset.theme = themeMode; try { localStorage.setItem('ruby-theme', themeMode) } catch { } }
const current = () => user || demo;
const isAdmin = () => user?.role === 'teacher' || user?.role === 'admin';
function persistDemo() { }
function draftKey(id) { return 'ruby-quiz-draft-v2:' + (user?.id || 'demo') + ':' + id }
function readDraft(id) { try { return JSON.parse(localStorage.getItem(draftKey(id))) || null } catch { return null } }
function saveDraft(form) {
    const id = form.dataset.level, previous = readDraft(id);
    const answers = Object.fromEntries(new FormData(form));
    const draft = { answers, questions: activeQuiz, attemptId: previous?.attemptId && JSON.stringify(previous.questions) === JSON.stringify(activeQuiz) ? previous.attemptId : crypto.randomUUID(), updated: new Date().toISOString() };
    try { localStorage.setItem(draftKey(id), JSON.stringify(draft)); } catch { draft.unsaved = true; }
    return draft;
}
function clearDraft(id) { try { localStorage.removeItem(draftKey(id)) } catch { } }
function streak() { if (user) return user.streak; let set = new Set(demo.attendance), n = 0, i = set.has(today()) ? 0 : -1; while (set.has(offsetDay(i--))) n++; return n }
const has = item => current().completions.some(x => x.item === item);
async function api(path, data) { let r; try { r = await fetch('/api/' + path, data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }) } catch { throw Error('Mất kết nối. Hãy kiểm tra mạng và thử lại.') } let v; try { v = await r.json() } catch { throw Error('Máy chủ đang bận. Vui lòng thử lại.') } if (!r.ok) throw Error(v.error || 'Không thể xử lý yêu cầu.'); return v }
let toastTimer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.style.display = 'none', 3500) }
function celebrateXp(lesson) { const layer = document.createElement('div'); layer.className = 'confetti-layer'; for (let i = 0; i < 32; i++) { const bit = document.createElement('i'); bit.style.left = (Math.random() * 100) + '%'; bit.style.animationDelay = (Math.random() * .5) + 's'; bit.style.setProperty('--confetti-color', ['#d9284f', '#2869d8', '#ffc857', '#3bb890', '#9b7be5'][i % 5]); layer.append(bit) } document.body.append(layer); setTimeout(() => layer.remove(), 2300); modal('Bài giảng hoàn thành!', '<div class="xp-reward"><span>⭐</span><h3>+10 điểm Ruby</h3><p>' + esc(lesson?.title || 'Bạn đã học xong một bài') + '</p><div class="notice">Bạn hiện có <strong>' + Number(user.points) + ' điểm Ruby</strong>. Bạn có thể ôn lại bài bất cứ lúc nào.</div><button class="blue-button" data-action="close">Tuyệt vời!</button></div>') }
function go(p, f = 'all') { if (!user && p !== 'login') return; if (p === 'lessons') {
        classGrade = f === 'all' && !isAdmin() ? profileGrade() : 0;
        lessonSearch = ''; lessonStatusFilter = 'all';
    }
    page = p; filter = f; menuOpen = false; closeModal(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); if (p === 'manage' || (p === 'rewards' && isAdmin() && !manageData)) loadManage() }
function navItem([id, i, label]) { return '<button class="nav-item ' + (page === id ? 'active' : '') + '" data-go="' + id + '" ' + (page === id ? 'aria-current="page"' : '') + '>' + icon(i) + label + '</button>' }
function sidebar() { return '<div class="sidebar-backdrop" data-action="menu"></div><aside class="sidebar"><div class="brand">' + logo + '<div><div class="brand-name">Ruby Academy</div><div class="brand-sub">ENGLISH CENTER</div></div></div><div class="nav-group"><div class="nav-label">KHÔNG GIAN HỌC</div>' + nav.slice(0, 5).map(navItem).join('') + '</div><div class="nav-group"><div class="nav-label">HOẠT ĐỘNG</div>' + nav.slice(5).map(navItem).join('') + (isAdmin() ? navItem(['manage', 'users', 'Quản trị trung tâm']) : '') + '</div><div class="side-bottom"><button class="help-card" data-action="contact"><span class="help-icon">' + icon('help') + '</span><strong>Liên hệ Ruby</strong><span>Thông tin trung tâm và hỗ trợ học viên</span></button></div></aside>' }
function topbar() { let u = current(); let date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date()); return '<header class="topbar"><div class="crumb"><button class="mobile-toggle" data-action="menu" aria-label="Mở menu">' + icon('menu') + '</button><span class="home-icon">' + icon('home') + '</span><strong>' + esc(labels[page]) + '</strong></div><div class="top-actions"><div class="date-label">' + icon('calendar') + esc(date) + '</div><span class="top-divider"></span><div class="profile-wrap"><button class="profile-button" data-action="profile" aria-expanded="' + menuOpen + '"><span class="avatar">' + esc(u.name.split(' ').pop().slice(0, 1).toUpperCase()) + '</span><span><span class="profile-name">' + esc(u.name) + '</span><span class="profile-caption" style="display:block">' + (isAdmin() ? 'Quản trị viên' : 'Học viên') + '</span></span>' + icon('down') + '</button>' + (menuOpen ? '<div class="profile-menu">' + (user ? '<button data-action="password">Đổi mật khẩu</button><button data-action="logout">Đăng xuất</button>' : '<button data-action="login">Đăng nhập</button>') + '</div>' : '') + '</div></div></header>' }
function stat(i, cl, label, value, unit) { return '<div class="stat"><span class="stat-icon ' + cl + '">' + icon(i) + '</span><div><div class="stat-label">' + label + '</div><div class="stat-value">' + value + ' <small>' + unit + '</small></div></div></div>' }
function levelCard(l) { return '<button class="level-card ' + l.color + '" data-level="' + l.id + '"><div class="level-top"><span class="level-icon">' + icon(l.icon) + '</span><span class="cefr">' + esc(l.cefr) + '</span></div><h3>' + esc(l.name) + '</h3><p>' + esc(l.desc) + '</p></button>' }
function heading(title, sub, action = '') { return '<div class="section-heading"><div><h2>' + title + '</h2><p>' + sub + '</p></div>' + action + '</div>' }
function overview() {
    const u = current(), grade = profileGrade();
    const relevant = catalog.lessons.filter(l => inGrade(l, grade));
    const pending = relevant.filter(l => !has('lesson:' + l.id));
    const next = pending.find(l => lessonProgress(l).status === 'progress') || (grade ? pending[0] : null);
    const count = u.completions.filter(x => x.item.startsWith('quiz:') ||
        (x.item.startsWith('lesson:') && catalog.lessons.some(l => l.id === x.item.slice(7)))).length;
    const lessonAction = next
        ? '<button class="primary" data-lesson="' + esc(next.id) + '">' + icon('play') + (lessonProgress(next).status === 'progress' ? ' Học tiếp' : ' Bắt đầu học') + '</button>'
        : '<button class="primary" data-go="lessons">' + icon('book') + (grade ? ' Ôn lại bài học' : ' Chọn lớp học') + '</button>';
    const activity = next
        ? '<button class="panel activity-card" data-lesson="' + esc(next.id) + '"><span class="activity-icon">' + icon('book') + '</span><span><h3>' + esc(next.title) + '</h3><p>' + (next.grade ? 'Lớp ' + next.grade + ' · ' : '') + esc(levelName(next.level)) + '</p></span></button>'
        : '<button class="panel activity-card" data-go="lessons"><span class="activity-icon">' + icon('book') + '</span><span><h3>Lớp học của tôi</h3><p>Chọn bài giảng từ lớp 1 đến lớp 9.</p></span></button>';
    const welcomeTitle = catalog.settings?.overviewTitle || 'Mỗi ngày một bước tiến!', welcomeCopy = catalog.settings?.overviewDescription || 'Không gian học tiếng Anh và luyện thi Cambridge dành cho học sinh tiểu học, THCS.';
    return (isAdmin() ? '<div class="section-heading overview-admin"><span></span><button class="secondary" data-action="edit-overview">Chỉnh sửa tổng quan</button></div>' : '') + '<section class="hero"><div class="hero-copy"><span class="eyebrow">' + icon('spark') + ' RUBY LEARNING HUB</span><h1>' + esc(welcomeTitle) + '</h1><p>' + esc(welcomeCopy) + '</p>' + lessonAction + '</div><img class="hero-art" src="/hero.svg" alt=""></section>' +
        '<div class="stats">' + stat('flame', 'orange', 'Chuỗi học tập', streak(), 'ngày') + stat('star', 'gold', 'Điểm Ruby', u.points, 'điểm') + stat('check', 'indigo', 'Bài đã hoàn thành', count, 'bài') + '</div>' +
        (catalog.announcements?.length ? '<section class="section">' + heading('Thông báo mới', 'Cập nhật từ Ruby Academy.', '<button class="text-button" data-go="notifications">Xem tất cả →</button>') + '<div class="stack">' + catalog.announcements.slice(0, 2).map(n => '<article class="panel notice-card"><strong>' + esc(n.title) + '</strong><p>' + esc(n.body) + '</p></article>').join('') + '</div></section>' : '') +
        '<section class="section">' + heading('Lộ trình Cambridge', 'Chọn cấp độ phù hợp để bắt đầu học và luyện tập.', '<button class="text-button" data-go="exams">Thông tin kỳ thi</button>') + '<div class="levels">' + catalog.levels.map(levelCard).join('') + '</div></section>' +
        '<section class="section">' + heading('Hoạt động học tập', 'Tiếp tục hành trình của bạn.') + '<div class="activity-grid">' + activity + '<button class="panel activity-card" data-go="vocabulary"><span class="activity-icon yellow">' + icon('list') + '</span><span><h3>Học từ vựng</h3><p>Tra nghĩa tiếng Việt, loại từ và ví dụ.</p></span></button></div></section>';
}
function levelName(id) { return [...catalog.levels, ...catalog.programs].find(x => x.id === id)?.name || id }
function partOfSpeechLabel(value) {
    const raw = String(value || '').toLowerCase();
    const extra = {'num.':'số từ','det.':'từ hạn định','interj.':'thán từ','phrase':'cụm từ','prep.':'giới từ','conj.':'liên từ','pron.':'đại từ'};
    if (Object.hasOwn(extra, raw)) return raw + ' · ' + extra[raw];
    if (raw.startsWith('noun') || raw === 'n.') return 'n. · danh từ'; if (raw.startsWith('verb') || raw === 'v.') return 'v. · động từ'; if (raw.startsWith('adjective') || raw === 'adj.') return 'adj. · tính từ'; if (raw.startsWith('adverb') || raw === 'adv.') return 'adv. · trạng từ'; if (raw.startsWith('preposition')) return 'prep. · giới từ'; return value || 'từ vựng' }
function pageHead(title, desc) { return '<div class="page-heading"><h1>' + title + '</h1><p>' + desc + '</p></div>' }
const acceptedLessonFiles = '.pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png,image/webp';
function lessonFiles(id) { return (catalog?.files || []).filter(f => f.lesson_id === id) }
function fileTypeInfo(mime = '', title = '') {
    const m = String(mime).toLowerCase(), t = String(title).toLowerCase();
    if (m === 'application/pdf' || t.endsWith('.pdf')) return { badge: 'PDF', icon: '📄', kind: 'pdf' };
    if (m.includes('presentation') || m.includes('powerpoint') || /\.pptx?$/.test(t)) return { badge: 'PowerPoint', icon: '📊', kind: 'ppt' };
    if (m.includes('word') || /\.docx?$/.test(t)) return { badge: 'Word', icon: '📝', kind: 'word' };
    if (m.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(t)) return { badge: 'Hình ảnh', icon: '🖼️', kind: 'image' };
    return { badge: 'Tài liệu', icon: '📎', kind: 'file' };
}
function lessonTextSlides(l) { try { const data = JSON.parse(l?.content || ''); if (data?.type === 'slides' && Array.isArray(data.slides)) return data.slides.map((slide, i) => { if (!slide || typeof slide !== 'object') return { type: 'text', title: 'Nội dung ' + (i + 1), body: String(slide || '') }; if (slide.type !== 'quiz') return slide; const questions = Array.isArray(slide.questions) ? slide.questions.map(q => Array.isArray(q) ? { question: String(q[0] || ''), options: Array.isArray(q[1]) ? q[1] : [], correct: Number.isInteger(q[2]) ? q[2] : -1, explanation: String(q[3] || '') } : q && typeof q === 'object' ? { ...q, question: String(q.question || ''), options: Array.isArray(q.options) ? q.options : [], correct: Number.isInteger(q.correct) ? q.correct : -1 } : null).filter(Boolean) : []; return { ...slide, questions } }) } catch { } return String(l?.content || '').split(/\\n|\n/).filter(Boolean).map((body, i) => ({ type: 'text', title: i === 0 ? l?.title : 'Nội dung ' + (i + 1), body })) }
function lessonSlides(l) { const text = lessonTextSlides(l); const files = lessonFiles(l?.id).map(f => ({ type: 'file', file: f, title: f.title })); const combined = [...text.filter(s => s.type !== 'quiz'), ...files, ...text.filter(s => s.type === 'quiz')]; return combined.length ? combined : [{ type: 'text', title: l?.title || 'Bài giảng', body: 'Bài giảng chưa có nội dung slide.' }] }
function lessonProgress(l) { if (has('lesson:' + l.id)) return { status: 'completed', percent: 100, furthest: Infinity }; try { const p = JSON.parse(localStorage.getItem('ruby-lesson-progress:' + user.id + ':' + l.id)); if (p?.started) return { status: 'progress', percent: Math.min(94, Math.max(8, Math.round(((p.furthest + 1) / lessonSlides(l).length) * 90))), furthest: p.furthest }; } catch { } return { status: 'new', percent: 0, furthest: -1 } }
function saveLessonProgress(id, index) { try { const key = 'ruby-lesson-progress:' + user.id + ':' + id, old = JSON.parse(localStorage.getItem(key) || '{}'); localStorage.setItem(key, JSON.stringify({ started: true, furthest: Math.max(old.furthest ?? -1, index) })) } catch { } }
function lessonMeta(l) { const slides = lessonSlides(l), files = lessonFiles(l?.id); return { slides, files: files.length, vocab: slides.filter(s => s.type === 'vocabulary').length, minutes: l.minutes || Math.max(3, slides.length * 2) } }
const gradeNumbers = Array.from({ length: 9 }, (_, i) => i + 1);
let classGrade = 0, presenting = false;

function profileGrade() {
    const match = /^Lớp ([1-9])$/.exec(user?.schoolGrade || '');
    return match ? Number(match[1]) : 0;
}

function gradeArt(grade) {
    const col = (grade - 1) % 3, row = Math.floor((grade - 1) / 3);
    return `<div class="grade-art" aria-hidden="true" style="--x:${col * 50}%;--y:${row * 50}%"></div>`;
}

function gradeOptions(grade, allLabel) {
    return '<option value="0">' + allLabel + '</option>' + gradeNumbers.map(g =>
        `<option value="${g}" ${grade === g ? 'selected' : ''}>Lớp ${g}</option>`).join('');
}

function teacherGradeField(grade = classGrade) {
    return `<label class="field">Khối lớp<select name="grade">${gradeOptions(grade, 'Dùng chung theo cấp độ')}</select></label>`;
}

function inGrade(lesson, grade) {
    if (!grade) return true;
    if (lesson.grade) return lesson.grade === grade;
    return lesson.level === (grade <= 5 ? 'primary' : 'secondary') ||
        catalog.lessons.some(l => l.builtIn && l.grade === grade && l.level === lesson.level);
}

function gradeCards() {
    return `<div class="class-covers">${gradeNumbers.map(grade => {
        const group = catalog.lessons.filter(l => l.grade === grade);
        const done = group.filter(l => has('lesson:' + l.id)).length;
        return `<button class="class-cover panel" data-grade-open="${grade}">
            ${gradeArt(grade)}
            <span><strong>Lớp ${grade}</strong><small>${done} / ${group.length} bài đã học</small></span>
            ${icon('arrow')}
        </button>`;
    }).join('')}</div>`;
}

function lessonCard(l) {
    const m = lessonMeta(l), progress = lessonProgress(l);
    const state = progress.status, cta = state === 'completed' ? 'Ôn lại' : state === 'progress' ? 'Học tiếp' : 'Bắt đầu học';
    return `<article class="panel unit-card">
        <div class="unit-title">
            <span class="unit-icon" aria-hidden="true">${esc(l.emoji || '📚')}</span>
            <div>
                <small>${l.grade ? 'Lớp ' + l.grade + ' · ' : ''}${l.builtIn ? 'Bài ' + l.unit : 'Giáo viên'} · ${esc(levelName(l.level))}</small>
                <h3>${esc(l.title)}</h3>
            </div>
        </div>
        <p>${esc(l.description || 'Tài liệu do giáo viên Ruby Academy chuẩn bị.')}</p>
        <div class="unit-meta">${m.slides.length} slide · ${m.minutes} phút${m.files ? ' · ' + m.files + ' tệp' : ''}
            <span>${state === 'completed' ? '✓ Đã học' : state === 'progress' ? progress.percent + '%' : '+10 điểm'}</span>
        </div>
        <div class="lesson-progress"><span style="width:${progress.percent}%"></span></div>
        <button class="blue-button lesson-cta" data-lesson="${esc(l.id)}">${cta} ${icon('arrow')}</button>
        ${isAdmin() && l.builtIn ? '<button class="secondary" data-materials="' + esc(l.id) + '">Quản lý tệp đính kèm</button>' : ''}
        ${isAdmin() && !l.builtIn ? `<div class="row admin-row"><button class="secondary" data-edit-lesson="${esc(l.id)}">Sửa</button><button class="secondary" data-delete-lesson="${esc(l.id)}">Xóa</button></div>` : ''}
    </article>`;
}

function classIntro(grade) {
    const group = catalog.lessons.filter(l => l.grade === grade);
    const sample = group.find(l => l.builtIn);
    const done = group.filter(l => has('lesson:' + l.id)).length;
    const stage = grade <= 5 ? 'Tiểu học' : 'THCS';
    return `<section class="class-intro panel">${gradeArt(grade)}
        <div><button class="back-grades" data-grade-open="0">← Tất cả các lớp</button>
            <h2>${stage} · Lớp ${grade}</h2>
            <p>Đã hoàn thành ${done} trong ${group.length} bài của lớp</p>
            ${isAdmin() && sample?.resource ? `<a href="${safeExternal(sample.resource.url)}" target="_blank" rel="noopener noreferrer">British Council · ${esc(sample.resource.label)} ↗</a>` : ''}
        </div></section>`;
}

function lessonsPage() {
    const query = searchKey(lessonSearch);
    const browsing = !classGrade && filter === 'all' && !query && lessonStatusFilter === 'all';
    const items = catalog.lessons.filter(l => {
        if (browsing) return !l.grade;
        if (!inGrade(l, classGrade)) return false;
        const stage = l.grade && (l.grade <= 5 ? 'primary' : 'secondary');
        if (filter !== 'all' && l.level !== filter && stage !== filter) return false;
        if (lessonStatusFilter !== 'all' && lessonProgress(l).status !== lessonStatusFilter) return false;
        return !query || searchKey([l.title, l.description, levelName(l.level), l.grade ? 'Lớp ' + l.grade : ''].join(' ')).includes(query);
    });
    const levelOptions = [...catalog.programs, ...catalog.levels].map(l =>
        `<option value="${esc(l.id)}" ${filter === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
    const states = [['all', 'Mọi trạng thái'], ['new', 'Chưa học'], ['progress', 'Đang học'], ['completed', 'Đã học']];
    return pageHead('Lớp học của tôi', 'Chọn lớp để học theo chủ đề, nghe câu mẫu và luyện nói.') +
        (isAdmin() ? '<div class="row admin-toolbar"><button class="blue-button" data-action="newlesson">＋ Thêm bài giảng</button><button class="secondary" data-action="newvocab">＋ Thêm từ vựng</button></div>' : '') +
        `<div class="class-tools">
            <label class="lesson-search">${icon('search')}<input data-lesson-search type="search" value="${esc(lessonSearch)}" aria-label="Tìm bài giảng" placeholder="Tìm bài giảng"></label>
            <select data-library="grade" aria-label="Khối lớp">${gradeOptions(classGrade, 'Tất cả lớp')}</select>
            <select data-library="level" aria-label="Cấp độ"><option value="all">Mọi cấp độ</option>${levelOptions}</select>
            <select data-library="status" aria-label="Tiến độ">${states.map(([id, text]) => `<option value="${id}" ${lessonStatusFilter === id ? 'selected' : ''}>${text}</option>`).join('')}</select>
        </div>
        ${classGrade ? classIntro(classGrade) : browsing ? gradeCards() : ''}
        ${browsing && items.length ? '<h2>Bài giảng chung</h2>' : ''}
        ${items.length ? `<div class="unit-grid">${items.map(lessonCard).join('')}</div>` : browsing ? '' :
            '<div class="empty">Không có bài phù hợp. <button class="text-button" data-grade-open="0">Xóa bộ lọc</button></div>'}`;
}

function openGrade(grade) {
    classGrade = grade;
    lessonSearch = '';
    filter = lessonStatusFilter = 'all';
    render();
    window.scrollTo(0, 0);
}

document.addEventListener('change', e => {
    const key = e.target.dataset.library;
    if (!key) return;
    if (key === 'grade') { classGrade = Number(e.target.value); filter = 'all' }
    if (key === 'level') { filter = e.target.value; classGrade = 0 }
    if (key === 'status') lessonStatusFilter = e.target.value;
    render();
    $('[data-library="' + key + '"]')?.focus({preventScroll:true});
});
function examsPage() { return pageHead('Kỳ thi Cambridge', 'Tìm hiểu cấp độ và cấu trúc kỳ thi từ Cambridge English.') + '<div class="stack">' + catalog.levels.map(l => '<article class="panel ' + l.color + '"><div class="row"><span class="level-icon">' + icon(l.icon) + '</span><div><h3 style="margin:0">' + esc(l.name) + '</h3><span class="badge">' + esc(l.cefr) + '</span></div></div><p>' + esc(l.format) + '</p><div class="table-wrap"><table><tbody>' + catalog.examFormats[l.id].map(([skill, detail]) => '<tr><td><strong>' + esc(skill) + '</strong></td><td class="muted">' + esc(detail) + '</td></tr>').join('') + '</tbody></table></div><div class="row" style="margin-top:12px"><button class="blue-button" data-practice-level="' + esc(l.id) + '">Luyện đề ' + esc(l.name) + '</button><a class="exam-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">Đọc thể lệ chính thức</a></div></article>').join('') + '</div><p class="notice">Thông tin tóm tắt theo Cambridge English. Thời lượng có thể khác theo hình thức thi và cách tổ chức. Xem trang Cambridge để biết yêu cầu mới nhất.</p>' }
const practice = createPractice({esc, icon, modal, render, toast, account:()=>user.id});
function practiceAction(id, initial) {
    const draft = readDraft(id);
    const count = Object.keys(draft?.answers || {}).length;
    if (count && draft?.questions?.length) return 'Tiếp tục (' + count + '/' + draft.questions.length + ')';
    return has('quiz:' + id) ? 'Làm lại' : initial;
}
function practicePage() { const levelFilter = catalog.levels.some(l => l.id === filter) ? filter : 'all'; const builtIn = catalog.levels.filter(l => levelFilter === 'all' || l.id === levelFilter); const extraTests = (catalog.tests || []).filter(t => levelFilter === 'all' || t.level === levelFilter); return pageHead('Luyện đề', 'Chọn cấp độ để luyện bốn kỹ năng, làm đề mẫu Cambridge hoặc làm bài giáo viên giao.') + (isAdmin() ? '<div class="row admin-toolbar"><button class="blue-button" data-action="newtest">＋ Tạo đề luyện tập</button></div>' : '') + '<div class="filter-row">' + [['all', 'Tất cả'], ...catalog.levels.map(l => [l.id, l.name])].map(([id, name]) => '<button class="chip ' + (levelFilter === id ? 'selected' : '') + '" data-filter="' + id + '">' + esc(name) + '</button>').join('') + '</div>' + practice.library(levelFilter, '<section class="section">' + heading('Trắc nghiệm theo cấp độ', 'Hoàn thành lần đầu mỗi đề trắc nghiệm để nhận 10 điểm Ruby.') + '<div class="stack">' + builtIn.map(l => '<article class="panel list-card"><div><div class="row"><span class="badge">' + esc(l.cefr) + '</span>' + (has('quiz:' + l.id) ? '<span class="badge done">Đã hoàn thành</span>' : '') + '</div><h3>Bộ luyện ' + esc(l.name) + '</h3><p class="muted">' + (catalog.quizSizes?.[l.id] || 10) + ' câu hỏi · ' + esc(l.desc) + '</p></div><button class="blue-button" data-quiz="' + esc(l.id) + '">' + practiceAction(l.id, 'Bắt đầu') + '</button></article>').join('') + '</div></section><section class="section">' + heading('Bài nghe & Đề của trung tâm', 'Bài nghe Tatoeba và các đề trắc nghiệm do giáo viên biên soạn.') + (extraTests.length ? '<div class="stack">' + extraTests.map(t => '<article class="panel list-card"><div><div class="row"><span class="badge">' + esc(levelName(t.level)) + '</span>' + (t.audioCount ? '<span class="badge">🔊 ' + t.audioCount + ' đoạn nghe</span>' : '') + (has('quiz:' + t.id) ? '<span class="badge done">Đã hoàn thành</span>' : '') + '</div><h3>' + esc(t.title) + '</h3><p class="muted">' + Number(t.size || 0) + ' câu hỏi</p></div><button class="blue-button" data-quiz="' + esc(t.id) + '">' + practiceAction(t.id, 'Làm bài') + '</button></article>').join('') + '</div>' : '<div class="empty">Chưa có đề phù hợp cho cấp độ này.</div>') + '</section>') + attemptHistory() }
function canonicalTopic(value) { const key = String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' '); const aliases = { 'animal': 'Động vật', 'animals': 'Động vật', 'animals and pets': 'Động vật', 'dong vat': 'Động vật', 'school': 'Trường học', 'school and education': 'Trường học', 'books and reading': 'Trường học', 'truong hoc': 'Trường học', 'hoc tap': 'Trường học', 'daily life': 'Sinh hoạt hằng ngày', 'daily routines': 'Sinh hoạt hằng ngày', 'childhood and memories': 'Sinh hoạt hằng ngày', 'cities and hometowns': 'Du lịch', 'travel': 'Du lịch', 'travel and holidays': 'Du lịch', 'clothes': 'Quần áo', 'clothes and fashion': 'Quần áo', 'quan ao': 'Quần áo', 'culture and traditions': 'Giải trí', 'holidays and celebrations': 'Giải trí', 'movies and tv': 'Giải trí', 'music': 'Giải trí', 'entertainment': 'Giải trí', 'cong nghe': 'Công nghệ', 'technology': 'Công nghệ', 'technology and the internet': 'Công nghệ', 'social media': 'Công nghệ', 'news and media': 'Công nghệ', 'people and feelings': 'Cảm xúc', 'cam xuc': 'Cảm xúc', 'family': 'Gia đình', 'family and friends': 'Gia đình', 'friends and friendship': 'Gia đình', 'food': 'Đồ ăn', 'food and drink': 'Đồ ăn', 'do an': 'Đồ ăn', 'body and health': 'Sức khỏe', 'health and the body': 'Sức khỏe', 'health medicine and exercise': 'Sức khỏe', 'hobbies and free time': 'Thể thao & sở thích', 'sports and exercise': 'Thể thao & sở thích', 'sports and leisure': 'Thể thao & sở thích', 'sports and hobbies': 'Thể thao & sở thích', 'home': 'Nhà cửa', 'home and housing': 'Nhà cửa', 'shopping': 'Mua sắm', 'money and banking': 'Mua sắm', 'shopping and money': 'Mua sắm', 'nature': 'Thiên nhiên', 'nature and the environment': 'Thiên nhiên', 'weather and seasons': 'Thiên nhiên', 'the natural world': 'Thiên nhiên', 'work': 'Công việc', 'work and jobs': 'Công việc', 'communication': 'Giao tiếp', 'giao tiep': 'Giao tiếp', 'colors': 'Màu sắc', 'colours': 'Màu sắc', 'mau sac': 'Màu sắc', 'numbers': '\u0053\u1ed1 \u0111\u1ebfm', 'number': '\u0053\u1ed1 \u0111\u1ebfm', 'so dem': '\u0053\u1ed1 \u0111\u1ebfm', 'society': '\u0058\u00e3 h\u1ed9i', 'other': 'Khác', 'khac': 'Khác' }; return aliases[key] || (String(value || '').trim() || 'Khác') }
function normalWord(v) { return { ...v, grades: Array.isArray(v.grades) ? v.grades : v.grade ? ['Lớp ' + v.grade] : [], levels: Array.isArray(v.levels) ? v.levels : [v.level], type: v.partOfSpeech || (v.type && v.type !== 'vocabulary' ? v.type : 'noun'), meaningVi: v.meaningVi || v.meaning || 'Bản dịch tiếng Việt đang được bổ sung', ipa: v.ipa || '', topic: canonicalTopic(v.topic), emoji: v.emoji || '📘', imageUrl: safeExternal(v.imageUrl) === '#' ? '' : safeExternal(v.imageUrl), audioUrl: safeAudio(v.audioUrl) === '#' ? '' : safeAudio(v.audioUrl), memoryTip: v.memoryTip || 'Đọc từ, nghĩa và ví dụ thành tiếng để ghi nhớ.', synonym: v.synonym || '', antonym: v.antonym || '' } }
function wordImageStyle(v) { return v.imageUrl ? ' style="background-image:url(&quot;' + v.imageUrl + '&quot;)"' : '' }
function wordAudioButton(v, textLabel = 'Phát âm') { return v.audioUrl ? '<button class="vocab-audio" data-vocab-audio="' + v.audioUrl + '">🔊 ' + textLabel + '</button>' : '<button class="vocab-audio" data-vocab-speak="' + esc(v.word) + '">🔊 ' + textLabel + '</button>' }
let wordSource, normalizedWords = [];
function allWords() {
    if (wordSource !== catalog?.vocabulary) {
        wordSource = catalog?.vocabulary;
        normalizedWords = (wordSource || [])
            .filter(v => ['word', 'meaningVi', 'level'].every(key => String(v?.[key] ?? '').trim()))
            .map(normalWord);
    }
    return normalizedWords;
}
function matchesGrade(v) {
    return vocabGrade === 'all' || v.grades.includes('Lớp ' + vocabGrade) || String(v.grade || '') === vocabGrade;
}
function filteredWords() { const query = searchKey(vocabSearch); return allWords().filter(v => (vocabLevel === 'all' || v.level === vocabLevel || v.levels.includes(vocabLevel)) && matchesGrade(v) && (vocabTopic === 'all' || v.topic === vocabTopic) && (!query || searchKey([v.word, v.meaningVi, v.definitionEn].join(' ')).includes(query))) }
function wordGrades(v) { return v.grades?.length ? ' · ' + v.grades.join(', ') : v.grade ? ' · Lớp ' + v.grade : '' }
function wordRecord(id) { return (user?.completions || []).find(c => c.item === 'vocab:' + id) || null }
function wordStatus(id) { const row = wordRecord(id); if (!row) return 'new'; const value = Number(row.score) % 10; return value === 2 ? 'mastered' : value === 1 ? 'unsure' : 'again' }
function wordStats() { const rows = (user?.completions || []).filter(c => c.item.startsWith('vocab:')); const mastered = rows.filter(c => Number(c.score) % 10 === 2).length; return { studied: rows.length, mastered, review: rows.length - mastered } }
function modeButtons() { return '<div class="vocab-modes">' + [['grid', '▦', 'Danh sách thẻ'], ['flash', '▣', 'Flashcard'], ['quiz', '✓', 'Kiểm tra nhanh']].map(([id, ic, label]) => '<button class="vocab-mode ' + (vocabMode === id ? 'active' : '') + '" data-vocab-mode="' + id + '"><span>' + ic + '</span>' + label + '</button>').join('') + '</div>' }
function vocabFilters() {
    const levels = [['all', 'Mọi cấp độ'], ...[...catalog.programs, ...catalog.levels].map(l => [l.id, l.name])];
    const base = allWords().filter(v => vocabLevel === 'all' || v.level === vocabLevel || v.levels.includes(vocabLevel));
    const grades = [...new Set(base.flatMap(v => v.grades).map(label => Number(String(label).match(/\d+/)?.[0])).filter(Number.isFinite))].sort((a,b) => a-b);
    const gradeOptions = [['all', 'Mọi lớp'], ...grades.map(g => [String(g), 'Lớp ' + g])];
    const counts = new Map();
    for (const word of base) {
        if (matchesGrade(word)) counts.set(word.topic, (counts.get(word.topic) || 0) + 1);
    }
    const topics = [['all', 'Mọi chủ đề'], ...[...counts.keys()].sort((a,b) => a.localeCompare(b, 'vi')).map(t => [t, t + ' · ' + counts.get(t)])];
    const select = (key, title, options, selected) => `<label>${title}
        <select data-word-filter="${key}">${options.map(([id, text]) =>
            `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>
        </label>`;
    return `<div class="vocab-filter-panel">
        <label class="lesson-search">${icon('search')}<input data-vocab-search type="search" value="${esc(vocabSearch)}" aria-label="Tìm từ hoặc nghĩa tiếng Việt" placeholder="Tìm từ hoặc nghĩa tiếng Việt"></label>
        <div class="word-filters">
            ${select('level', 'Cấp độ', levels, vocabLevel)}
            ${grades.length ? select('grade', 'Lớp', gradeOptions, vocabGrade) : ''}
            ${select('topic', 'Chủ đề', topics, vocabTopic)}
        </div>
    </div>`;
}
function speakText(text, rate = 0.92) { if (!('speechSynthesis' in window)) { toast('Trình duyệt này chưa hỗ trợ phát âm.'); return } window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'en-GB'; utterance.rate = rate; utterance.onerror = e => { if (!['canceled','interrupted'].includes(e.error)) toast('Không phát được giọng đọc. Hãy kiểm tra giọng tiếng Anh trên thiết bị.') }; window.speechSynthesis.speak(utterance) }
function glossCredit(v) {
    const link = safeExternal(v.meaningSourceUrl);
    if (link === '#' || !['English Wiktionary','Wiktionary tiếng Việt','Skypedia'].includes(v.meaningSource)) return '';
    return '<a class="gloss-source" href="' + link + '" target="_blank" rel="noopener noreferrer">' +
        esc(v.meaningSource) + (v.translationEntry && v.translationEntry !== v.word ? ' · ' + esc(v.translationEntry) : '') + ' ↗</a>';
}
function vocabGrid(words) {
    const pageSize = 48, pages = Math.ceil(words.length / pageSize), activePage = Math.max(0, Math.min(vocabGridPage, pages - 1)), visible = words.slice(activePage * pageSize, (activePage + 1) * pageSize);
    if (!words.length) return '<div class="empty">Không tìm thấy từ phù hợp.</div>';
    vocabGridPage = activePage;
    return '<div class="vocabulary-grid">' + visible.map(v => '<article class="panel vocabulary-card"><div class="vocab-card-top"><span class="word-emoji vocab-word-image"' + wordImageStyle(v) + '>' + esc(v.emoji) + '</span><div class="row"><button class="master-star ' + (wordStatus(v.id) === 'mastered' ? 'is-mastered' : '') + '" data-master-word="' + esc(v.id) + '" aria-label="' + (wordStatus(v.id) === 'mastered' ? 'Bỏ đánh dấu đã thuộc' : 'Đánh dấu đã thuộc') + '">★</button>' + (isAdmin() ? '<button class="secondary admin-mini" data-edit-vocab="' + esc(v.id) + '">Sửa</button><button class="secondary admin-mini" data-delete-vocab="' + esc(v.id) + '">Xóa</button>' : '') + '</div></div><span class="badge vocab-level-badge level-' + esc(v.level) + '">' + esc(levelName(v.level)) + (v.grade ? ' · Lớp ' + esc(v.grade) : '') + ' · ' + esc(v.topic) + '</span><h2>' + esc(v.word) + '</h2><div class="vocab-grid-pron"><span>' + esc(v.ipa || 'IPA dùng phát âm trình duyệt') + '</span><span>' + esc(partOfSpeechLabel(v.type)) + '</span></div><p class="vocab-meaning">' + esc(v.meaningVi) + '</p>' + glossCredit(v) + wordAudioButton(v) + '</article>').join('') + '</div><div class="vocab-pagination"><span>Hiển thị ' + (activePage * pageSize + 1) + '–' + Math.min((activePage + 1) * pageSize, words.length) + ' / ' + words.length + ' từ</span><div><button class="secondary" data-vocab-page="prev" ' + (activePage === 0 ? 'disabled' : '') + '>← Trước</button><span>Trang ' + (activePage + 1) + ' / ' + pages + '</span><button class="secondary" data-vocab-page="next" ' + (activePage >= pages - 1 ? 'disabled' : '') + '>Tiếp →</button></div></div>';
}
function exampleCredit(v) {
    const c = v.exampleCredit;
    if (!v.exampleEn || !c) return '';
    const link = (url, label) => '<a href="' + safeExternal(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
    const sentence = (id, author) => link('https://tatoeba.org/en/sentences/show/' + Number(id), '#' + id + ' · ' + author);
    let credit;
    if (c.source === 'Tatoeba') {
        credit = 'Tatoeba ' + sentence(c.id, c.author);
        if (c.viId) credit += ' / ' + sentence(c.viId, c.viAuthor);
        credit += ' · ' + link('https://creativecommons.org/licenses/by/2.0/fr/', 'CC BY 2.0 FR');
    } else if (c.source === 'EnglishCue') {
        credit = link(c.url, 'EnglishCue') + ' · ' + link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
    } else if (c.source === 'Wiktionary' || c.source === 'Skypedia') {
        const url = c.source === 'Skypedia' ? 'https://github.com/skypediacode/english-vietnamese-dictionary' :
            'https://vi.wiktionary.org/wiki/' + encodeURIComponent(c.entry);
        credit = link(url, c.source) + ' · ' + link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0');
    } else {
        credit = 'kho Ruby Academy';
    }
    if (c.adapted) credit += ' · đã chỉnh câu gốc';
    if (c.translation === 'edited') credit += ' · bản dịch đã hiệu đính';
    if (c.translation === 'local') credit += ' · Ruby Academy dịch';
    return '<small class="example-credit">Ví dụ từ ' + credit + '</small>';
}
function flashContext(v) {
    const definition = v.definitionEn ? '<p class="flash-definition">' + esc(v.definitionEn) + '</p>' : '';
    if (!v.exampleEn) return definition;
    return definition + '<div class="vocab-example"><strong>' + esc(v.exampleEn) + '</strong><span>' + esc(v.exampleVi || '') +
        '</span><button class="vocab-audio" data-vocab-speak="' + esc(v.exampleEn) + '">🔊 Nghe câu ví dụ</button></div>';
}
function flashcardView(words) {
    if (!flashQueue.length || flashIndex >= flashQueue.length) return '<div class="flash-complete panel"><span>🎉</span><h2>Đã học xong ' + esc(vocabTopic === 'all' ? 'bộ từ hiện tại' : canonicalTopic(vocabTopic)) + '!</h2><p>Thử bài luyện tập ngắn để kiểm tra những từ vừa học.</p><div class="row"><button class="blue-button" data-vocab-mode="quiz">Luyện tập ngay</button><button class="secondary" data-vocab-mode="flash">Ôn lại flashcard</button></div></div>';
    const v = allWords().find(x => x.id === flashQueue[flashIndex]);
    if (!v) return '<div class="empty">Không có từ trong danh sách.</div>';
    return '<div class="flash-wrap"><div class="flashcard-stage"><div class="flashcard-inner ' + (flashFlipped ? 'is-flipped' : '') + '" data-flip role="button" tabindex="0" aria-label="Lật thẻ từ ' + esc(v.word) + '"><article class="flashcard-face flashcard-front"><div class="flashcard-top"><span class="badge">' + esc(levelName(v.level)) + '</span><span class="flash-topic">' + esc(v.topic) + '</span></div><span class="flash-emoji vocab-word-image"' + wordImageStyle(v) + '>' + esc(v.emoji) + '</span><h2>' + esc(v.word) + '</h2><p class="flash-type">' + esc(partOfSpeechLabel(v.type)) + '</p><div class="flash-ipa">' + esc(v.ipa || 'IPA chưa có; dùng phát âm trình duyệt') + '</div>' + wordAudioButton(v, 'Nghe từ') + '<span class="flip-hint">Bấm thẻ hoặc nhấn Space để lật</span></article><article class="flashcard-face flashcard-back"><span class="slide-word-label">NGHĨA TIẾNG VIỆT</span><h2>' + esc(v.meaningVi) + '</h2>' + flashContext(v) + '<p class="memory-tip">💡 ' + esc(v.memoryTip) + (v.synonym ? ' · Gần nghĩa: ' + esc(v.synonym) : '') + (v.antonym ? ' · Trái nghĩa: ' + esc(v.antonym) : '') + '</p><span class="flip-hint">Bấm thẻ hoặc nhấn Space để xem mặt trước</span></article></div></div>' + exampleCredit(v) + '<div class="flash-progress"><span>Từ ' + (flashIndex + 1) + ' / ' + flashQueue.length + '</span><div class="lesson-progress"><span style="width:' + Math.round((flashIndex / flashQueue.length) * 100) + '%"></span></div></div><div class="flash-ratings"><button class="rate-again" data-rate-word="again">↻ Chưa nhớ</button><button class="rate-unsure" data-rate-word="unsure">? Còn phân vân</button><button class="rate-mastered" data-rate-word="mastered">✓ Đã thuộc · +2 điểm Ruby</button></div></div>';
}
function wordQuizView() { if (!wordQuiz.length) return '<div class="empty">Chưa đủ từ để kiểm tra. Hãy thử đổi bộ lọc.</div>'; if (wordQuizIndex >= wordQuiz.length) { const score = wordQuizResults.filter(Boolean).length; return '<div class="flash-complete panel"><span>🏆</span><h2>Hoàn thành kiểm tra!</h2><p>Bạn trả lời đúng <strong>' + score + ' / ' + wordQuiz.length + '</strong> từ trong ' + esc(vocabTopic === 'all' ? 'bộ từ hiện tại' : canonicalTopic(vocabTopic)) + '.</p><div class="row"><button class="blue-button" data-vocab-mode="quiz">Làm lại</button>' + (score < wordQuiz.length ? '<button class="secondary" data-review-missed>Ôn ' + (wordQuiz.length - score) + ' từ trả lời sai</button>' : '<button class="secondary" data-vocab-mode="flash">Ôn lại từ</button>') + '</div></div>' } const item = wordQuiz[wordQuizIndex], answered = wordQuizChoice !== null; return '<div class="word-quiz-card panel"><div class="flash-progress"><span>Câu ' + (wordQuizIndex + 1) + ' / ' + wordQuiz.length + '</span><div class="lesson-progress"><span style="width:' + Math.round((wordQuizIndex / wordQuiz.length) * 100) + '%"></span></div></div><span class="word-emoji">' + esc(item.word.emoji) + '</span><span class="badge">' + esc(levelName(item.word.level)) + '</span><h2>' + esc(item.word.word) + '</h2><p class="flash-ipa">' + esc(item.word.ipa) + ' · ' + esc(partOfSpeechLabel(item.word.type)) + '</p>' + (item.word.exampleEn ? '<p class="quiz-context" lang="en">' + esc(item.word.exampleEn) + '</p>' + exampleCredit(item.word) : '') + '<p class="quiz-prompt">Chọn nghĩa phù hợp</p><div class="word-quiz-choices">' + item.choices.map((choice, i) => '<button class="quiz-choice ' + (answered && i === item.correct ? 'correct' : answered && i === wordQuizChoice ? 'incorrect' : '') + '" data-word-quiz-answer="' + i + '" ' + (answered ? 'disabled' : '') + '>' + esc(choice) + '</button>').join('') + '</div>' + (answered ? '<p class="quiz-feedback ' + (wordQuizChoice === item.correct ? 'right' : 'try-again') + '">' + (wordQuizChoice === item.correct ? 'Chính xác! ' + esc(item.word.definitionEn) : 'Đáp án: ' + esc(item.word.meaningVi) + '. ' + esc(item.word.definitionEn)) + '</p><button class="blue-button" data-word-quiz-next>' + (wordQuizIndex === wordQuiz.length - 1 ? 'Xem kết quả' : 'Tiếp câu') + ' →</button>' : '') + '</div>' }
function vocabularyPage() { const words = filteredWords(), stats = wordStats(); return pageHead('Từ vựng', 'Học, ôn tập và ghi nhớ từ theo từng lớp, cấp độ Cambridge và chủ đề.') + (isAdmin() ? '<div class="row admin-toolbar"><button class="blue-button" data-action="newvocab">＋ Thêm từ vựng</button></div>' : '') + '<div class="vocab-stats">' + stat('book', 'indigo', 'Đã học', stats.studied, 'từ') + stat('star', 'gold', 'Đã thuộc', stats.mastered, 'từ') + stat('flame', 'orange', 'Cần ôn', stats.review, 'từ') + '</div>' + vocabFilters() + modeButtons() + (vocabMode === 'grid' ? vocabGrid(words) : vocabMode === 'flash' ? flashcardView(words) : wordQuizView()) + '<p class="vocab-attribution">Một phần danh sách được tổng hợp từ <a href="https://englishcue.app/datasets/english-vocabulary-by-topic" target="_blank" rel="noopener noreferrer">EnglishCue</a>, giấy phép CC BY 4.0. Một số ví dụ lấy từ <a href="https://tatoeba.org/en/downloads" target="_blank" rel="noopener noreferrer">Tatoeba</a> (CC BY 2.0 FR). Ruby Academy đã dịch hoặc hiệu đính một số câu. Nghĩa tiếng Việt được chọn từ ví dụ song ngữ, <a href="https://github.com/skypediacode/english-vietnamese-dictionary" target="_blank" rel="noopener noreferrer">Skypedia</a> và <a href="https://vi.wiktionary.org/" target="_blank" rel="noopener noreferrer">Wiktionary</a> qua <a href="https://kaikki.org/viwiktionary/rawdata.html" target="_blank" rel="noopener noreferrer">Kaikki</a> và MediaWiki. Phần trích từ các từ điển được chia sẻ theo <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p>' }
function attendancePage() { let u = current(), done = u.attendance.includes(today()); return pageHead('Điểm danh', 'Ghi nhận ngày học và nhận 5 điểm Ruby mỗi ngày.') + '<div class="panel"><div class="row"><span class="activity-icon yellow">' + icon('calendar') + '</span><div><h3 style="margin:0 0 4px">Điểm danh hôm nay</h3><div class="muted">' + esc(today()) + ' · Chuỗi ' + streak() + ' ngày</div></div></div><div class="modal-actions"><button class="blue-button" data-action="attendance" ' + (done ? 'disabled style="opacity:.6;cursor:default"' : '') + '>' + (done ? 'Đã điểm danh hôm nay' : 'Xác nhận điểm danh') + '</button></div></div><section class="section">' + heading('Lịch sử điểm danh', 'Các ngày bạn đã điểm danh.') + (u.attendance.length ? '<div class="panel">' + u.attendance.map(d => '<div style="padding:10px 0;border-bottom:1px solid #e4eaf4" class="row"><span class="badge done">Có mặt</span>' + esc(d) + '</div>').join('') + '</div>' : '<div class="empty">Chưa có ngày điểm danh.</div>') + '</section>' }
function rewardsPage() { let u = current(); return pageHead('Đổi quà Ruby', 'Bạn có ' + u.points + ' điểm Ruby. Chọn quà và gửi yêu cầu đổi.') + (isAdmin() ? '<div class="row admin-toolbar"><button class="blue-button" data-action="newreward">＋ Thêm quà</button></div>' : '') + '<div class="reward-grid">' + catalog.rewards.map(r => '<article class="panel reward-card"><span class="activity-icon yellow">' + icon(r.icon) + '</span><h3>' + esc(r.name) + '</h3><p>' + r.cost + ' điểm Ruby</p><button class="secondary" data-redeem="' + r.id + '" ' + (u.points < r.cost ? 'disabled style="opacity:.55;cursor:default"' : '') + '>Đổi quà</button>' + (isAdmin() ? '<div class="row admin-row"><button class="secondary admin-mini" data-edit-reward="' + esc(r.id) + '">Sửa</button><button class="secondary admin-mini" data-delete-reward="' + esc(r.id) + '">Xóa</button></div>' : '') + '</article>').join('') + '</div><section class="section">' + heading('Lịch sử đổi quà', 'Theo dõi trạng thái yêu cầu của bạn.') + (u.redemptions.length ? '<div class="panel">' + u.redemptions.map(r => '<p>' + esc(catalog.rewards.find(x => x.id === r.reward)?.name || r.reward) + ' · ' + esc(r.cost) + ' điểm · <span class="badge">' + statusName(r.status) + '</span></p>').join('') + '</div>' : '<div class="empty">Chưa có yêu cầu đổi quà.</div>') + (isAdmin() && manageData?.redemptions?.length ? '<div class="stack">' + manageData.redemptions.map(r => '<div class="panel list-card"><div><strong>' + esc(r.name || 'Học viên') + '</strong><p>' + esc(catalog.rewards.find(x => x.id === r.reward)?.name || r.reward) + ' · ' + r.cost + ' điểm · ' + statusName(r.status) + '</p></div>' + (r.status === 'pending' ? '<div class="row"><button class="secondary" data-review="' + esc(r.id) + '" data-status="approved">Duyệt</button><button class="secondary" data-review="' + esc(r.id) + '" data-status="rejected">Từ chối</button></div>' : '') + '</div>').join('') + '</div>' : '') + '</section>' }
function notificationsPage() { return pageHead('Thông báo', 'Cập nhật bài học, hoạt động và tin mới từ Ruby Academy.') + (isAdmin() ? '<div class="row admin-toolbar"><button class="blue-button" data-action="newnotice">＋ Tạo thông báo</button></div>' : '') + (catalog.announcements?.length ? '<div class="stack">' + catalog.announcements.map(n => '<article class="panel notice-card"><div class="row"><span class="activity-icon yellow">' + icon('bell') + '</span><div><h2>' + esc(n.title) + '</h2><small class="muted">' + esc(new Date(n.created || Date.now()).toLocaleDateString('vi-VN')) + '</small></div></div><p>' + esc(n.body) + '</p>' + (isAdmin() ? '<div class="row"><button class="secondary admin-mini" data-edit-notice="' + esc(n.id) + '">Sửa</button><button class="secondary admin-mini" data-delete-notice="' + esc(n.id) + '">Xóa</button></div>' : '') + '</article>').join('') + '</div>' : '<div class="empty">Hiện chưa có thông báo mới.</div>') }
function settingsPage() { let savedYears = []; try { const parsed = JSON.parse(catalog.settings?.schoolYears || '[]'); if (Array.isArray(parsed)) savedYears = parsed; } catch { } return pageHead('Cài đặt', 'Tùy chỉnh giao diện và tài khoản của bạn.') + '<section class="panel settings-card"><div><h2>Giao diện</h2><p class="muted">Chọn chế độ hiển thị phù hợp.</p></div><div class="row"><button class="' + (themeMode === 'light' ? 'blue-button' : 'secondary') + '" data-theme-set="light">☀ Sáng</button><button class="' + (themeMode === 'dark' ? 'blue-button' : 'secondary') + '" data-theme-set="dark">☾ Tối</button></div></section>' + '<section class="section panel"><h2>Tài khoản</h2><p class="muted">Đổi tên hiển thị và tên đăng nhập để đăng nhập khác nhé.</p><form data-form="profile" class="settings-form">' + field('name', 'Họ tên', 'text', 'value="' + esc(user.name) + '"') + field('username', 'Tên đăng nhập', 'text', 'value="' + esc(user.username) + '" minlength="3" maxlength="40" pattern="[A-Za-z0-9._-]+"') + '<p class="error" role="alert"></p><button class="blue-button">Lưu tài khoản</button></form></section>' + '<section class="section panel"><h2>Lớp học và năm học</h2><p class="muted">' + esc(user.schoolGrade === 'not_attending' ? 'Không đi học' : user.schoolGrade || 'Chưa chọn lớp') + ' &middot; ' + esc(user.schoolYear || 'Không năm học') + '</p><form data-form="academic" class="settings-form">' + academicFields(user.schoolGrade, user.schoolYear) + '<p class="error" role="alert"></p><button class="blue-button">Cập nhật thông tin học tập</button></form></section>' + (isAdmin() ? '<section class="section panel"><h2>Năm học</h2><p class="muted">Quản trị viên có thể thêm các năm học sắp tới cho danh sách lựa chọn.</p><form data-form="schoolyear-add" class="settings-form">' + field('value', 'Năm học (ví dụ: 2027-2028)', 'text', 'pattern="[0-9]{4}-[0-9]{4}" placeholder="2027-2028" required') + '<p class="error" role="alert"></p><button class="blue-button">Thêm năm học</button></form><p class="muted">' + (savedYears.map(esc).join(' &middot; ') || 'Chưa có năm học tự thêm.') + '</p></section>' : '') + (isAdmin() ? '<section class="section"><h2>Cài đặt trang tổng quan</h2><p class="muted">Nội dung chào mừng được hiển thị trên trang Tổng quan cho mọi người.</p><div class="stack">' + [['overviewTitle', 'Tiêu đề tổng quan', catalog.settings?.overviewTitle || 'Mỗi ngày một bước tiến!'], ['overviewDescription', 'Mô tả tổng quan', catalog.settings?.overviewDescription || 'Không gian học tiếng Anh và luyện thi Cambridge dành cho học sinh tiểu học, THCS.']].map(([key, label, value]) => '<form class="panel setting-form" data-form="setting" data-setting-key="' + key + '"><label class="field">' + label + '<input name="value" value="' + esc(value) + '" required></label><button class="secondary">Lưu thay đổi</button></form>').join('') + '</div></section>' : '') }
function statusName(s) { return ({ pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Đã từ chối' })[s] || esc(s) }
function managePage() { if (!manageData) return pageHead('Quản lý trung tâm', 'Đang tải dữ liệu...'); const d = manageData; return pageHead('Quản lý trung tâm', 'Quản lý tài khoản, từ vựng, bài giảng, đề luyện và hoạt động.') + '<div class="row" style="margin-bottom:18px"><button class="blue-button" data-action="newaccount">Thêm tài khoản</button><button class="secondary" data-action="newlesson">Thêm slide bài giảng</button><button class="secondary" data-action="newvocab">Thêm từ vựng</button><button class="secondary" data-action="newtest">Thêm đề luyện</button></div><section class="section">' + heading('Yêu cầu đổi quà', 'Duyệt hoặc từ chối yêu cầu đang chờ.') + '<div class="stack">' + (d.redemptions.map(r => '<div class="panel list-card"><div><h3>' + esc(r.name) + '</h3><p>' + esc(catalog.rewards.find(x => x.id === r.reward)?.name || r.reward) + ' · ' + r.cost + ' điểm · ' + statusName(r.status) + '</p></div>' + (r.status === 'pending' ? '<div class="row"><button class="secondary" data-review="' + esc(r.id) + '" data-status="approved">Duyệt</button><button class="secondary" data-review="' + esc(r.id) + '" data-status="rejected">Từ chối</button></div>' : '') + '</div>').join('') || '<div class="empty">Chưa có yêu cầu.</div>') + '</div></section>' }
const portalBrand = `<div class="portal-brand">${logo}<div><strong><span>Ruby</span> Academy</strong><small>ENGLISH CENTER</small></div></div>`;

function authPage() {
    const signup = authMode === 'signup';
    return `<main class="portal">
        <header class="portal-header">
            ${portalBrand}
            <button class="support-link" data-action="contact">${icon('headset')} Liên hệ Ruby</button>
        </header>
        <aside class="portal-art">
            <img src="/ruby-london.webp" width="1122" height="1402" alt="" fetchpriority="high">
            <div>
                <h2>Học tiếng Anh<br>cùng <span>Ruby<svg viewBox="0 0 145 16" aria-hidden="true"><path d="M3 12Q59 -6 142 8Q75 5 4 16Z" fill="#ffce37"/></svg></span></h2>
                <button data-action="explore">${icon('book')} Khám phá lộ trình ${icon('arrow')}</button>
            </div>
        </aside>
        <section class="portal-body ${signup ? 'joining' : ''}">
            <div class="portal-content">
                <h1>${signup ? 'Đăng ký học viên' : 'Đăng nhập'}</h1>
                <p>${signup ? 'Tạo tài khoản để lưu bài học và kết quả luyện tập.' : 'Vào lớp học và tiếp tục hành trình của bạn.'}</p>
                <form data-form="${authMode}">
                    ${signup ? field('name', 'Họ và tên', 'text', 'minlength="2" maxlength="80" autocomplete="name" placeholder="Nhập họ và tên"') : ''}
                    <div class="field">
                        <label for="portal-user">Tên đăng nhập</label>
                        <div class="portal-input">${icon('person')}
                            <input id="portal-user" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Nhập tên đăng nhập" required
                                ${signup ? 'minlength="3" maxlength="40" pattern="[A-Za-z0-9._\\-]+" aria-describedby="username-help"' : ''}>
                        </div>
                        ${signup ? '<small id="username-help">3–40 ký tự, gồm chữ không dấu, số hoặc dấu chấm, gạch dưới, gạch ngang.</small>' : ''}
                    </div>
                    <div class="field">
                        <div class="password-row"><label for="portal-pass">Mật khẩu</label>
                            ${signup ? '' : '<button type="button" data-action="forgot">Quên mật khẩu?</button>'}
                        </div>
                        <div class="portal-input">${icon('lock')}
                            <input id="portal-pass" name="password" type="password" required
                                ${signup ? 'autocomplete="new-password" minlength="8" maxlength="128" placeholder="Ít nhất 8 ký tự"' : 'autocomplete="current-password" placeholder="Nhập mật khẩu"'}>
                            <button type="button" data-action="reveal" aria-label="Hiện mật khẩu">${icon('eye')}</button>
                        </div>
                    </div>
                    ${signup ? '<details><summary>Lớp và năm học (không bắt buộc)</summary>' + academicFields() + '</details>' : ''}
                    <p class="error" role="alert"></p>
                    <button class="portal-submit" type="submit">${signup ? 'Tạo tài khoản' : 'Đăng nhập'} ${icon('arrow')}</button>
                </form>
                <p class="portal-switch">${signup
                    ? 'Đã có tài khoản? <button data-action="show-login">Đăng nhập</button>'
                    : 'Chưa có tài khoản? <button data-action="show-signup">Đăng ký học viên</button>'}</p>
            </div>
        </section>
        <footer>© ${new Date().getFullYear()} Ruby Academy · Trung tâm Ngoại ngữ Ruby</footer>
    </main>`;
}

function contact(forgot = false) {
    modal(forgot ? 'Quên mật khẩu?' : 'Liên hệ Ruby Academy', `
        ${forgot ? '<p>Hãy nhờ phụ huynh gọi cho trung tâm và cung cấp tên đăng nhập để được hỗ trợ đặt lại mật khẩu. Bạn không cần gửi mật khẩu cũ.</p>' : ''}
        <p><strong>Trung tâm Ngoại ngữ Ruby</strong><br>138 Điện Biên Phủ, thị trấn Ngãi Giao, Hồ Chí Minh</p>
        <a class="phone-row" href="tel:0941868537">Ms. Lê Thị Hồng Vân <strong>0941 868 537</strong></a>
        <a class="phone-row" href="tel:0933630735">Mr. Bùi Mình Viên <strong>0933 630 735</strong></a>`);
}

function explore(levelId = 'starters') {
    const level = catalog.levels.find(l => l.id === levelId);
    const item = samples[levelId];
    modal('Lộ trình Cambridge', `<div class="preview-levels">${catalog.levels.map(l =>
        `<button data-preview="${esc(l.id)}" aria-pressed="${l.id === levelId}">${esc(l.name)}</button>`).join('')}</div>
        <h3>${esc(level.cefr)} · ${esc(level.desc)}</h3><p>${esc(level.format)}</p>
        <div class="preview-sample" data-sample="${levelId}">
            <small>HỌC THỬ</small><h3 lang="en">${esc(item.question)}</h3>
            ${item.options.map((answer, i) => `<button lang="en" data-try="${i}">${String.fromCharCode(65 + i)}. ${esc(answer)}</button>`).join('')}
            <p role="status"></p>
        </div>
        <div class="modal-actions"><button class="blue-button" data-action="show-signup">Đăng ký học viên</button>
        <button class="secondary" data-action="contact">Liên hệ tư vấn</button></div>`);
}

function trySample(button) {
    const box = button.closest('[data-sample]');
    const item = samples[box.dataset.sample];
    const right = Number(button.dataset.try) === item.answer;
    for (const choice of box.querySelectorAll('button')) {
        choice.disabled = true;
        if (Number(choice.dataset.try) === item.answer) choice.classList.add('right');
        else if (choice === button) choice.classList.add('wrong');
    }
    box.querySelector('[role=status]').textContent = (right ? 'Chính xác! ' : 'Đáp án đúng là “' + item.options[item.answer] + '”. ') + item.hint;
}

async function welcome(button) {
    if (catalog) return;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
        const data = await api('catalog?view=welcome');
        if (!user) catalog = data;
    } finally {
        button.disabled = false;
        button.removeAttribute('aria-busy');
    }
}
function academicDue(u) { if (!u?.schoolGrade || u.schoolGrade === 'not_attending' || !u.schoolYear || !u.schoolUpdatedAt) return false; const updated = Date.parse(u.schoolUpdatedAt); return Number.isFinite(updated) && Date.now() - updated >= 365 * 86400000 }
function render() { if (!user) { $('#app').innerHTML = authPage(); return } if (!catalog) return; if (academicDue(user)) { $('#app').innerHTML = academicUpdatePage(); return } let pages = { overview, lessons: lessonsPage, exams: examsPage, practice: practicePage, vocabulary: vocabularyPage, attendance: attendancePage, rewards: rewardsPage, notifications: notificationsPage, settings: settingsPage, manage: managePage }; if (!pages[page]) page = isAdmin() ? 'manage' : 'overview'; $('#app').innerHTML = '<div class="shell">' + sidebar() + '<div class="workspace">' + topbar() + '<main class="content">' + pages[page]() + (page === 'manage' ? adminUserSection() + archiveHistorySection() + manageExtras() : '') + '</main></div></div>' }
function attemptHistory() { let a = user?.attempts || []; return a.length ? '<section class="section">' + heading('Lịch sử làm bài', 'Kết quả được lưu trên máy chủ.') + '<div class="panel">' + a.map(x => '<p>' + esc(catalog.tests.find(t => t.id === x.test_id)?.title || levelName(x.test_id)) + ' · ' + x.score + '/' + x.total + ' · ' + esc(new Date(x.created).toLocaleString('vi-VN')) + '</p>').join('') + '</div></section>' : '' }
function adminUserSection() { const all = manageData?.users || [], tests = manageData?.tests || [], q = adminUserSearch.trim().toLowerCase(), users = all.filter(u => (!q || [u.name, u.username, u.schoolGrade, u.schoolYear].some(x => String(x || '').toLowerCase().includes(q))) && (adminGradeFilter === 'all' || (adminGradeFilter === '__none' ? !u.schoolGrade : u.schoolGrade === adminGradeFilter)) && (adminYearFilter === 'all' || (adminYearFilter === '__none' ? !u.schoolYear : u.schoolYear === adminYearFilter))); const grades = [...new Set(all.map(u => u.schoolGrade).filter(Boolean))].sort((a, b) => (Number(a.match(/\d+/)?.[0]) || 999) - (Number(b.match(/\d+/)?.[0]) || 999) || a.localeCompare(b)), years = [...new Set(all.map(u => u.schoolYear).filter(Boolean))].sort().reverse(); return '<section class="section">' + heading('Qu\u1ea3n l\u00fd t\u00e0i kho\u1ea3n', 'T\u00ecm theo t\u00ean, t\u00e0i kho\u1ea3n, l\u1edbp ho\u1eb7c n\u0103m h\u1ecdc; l\u1ecdc danh s\u00e1ch b\u00ean d\u01b0\u1edbi.') + '<div class="row admin-toolbar"><button class="blue-button" data-action="newaccount">+ T\u1ea1o t\u00e0i kho\u1ea3n</button><input class="admin-search" data-admin-search type="search" value="' + esc(adminUserSearch) + '" placeholder="T\u00ecm t\u00ean, t\u00e0i kho\u1ea3n, l\u1edbp, n\u0103m h\u1ecdc..."><select class="admin-filter" data-admin-grade><option value="all">M\u1ecdi l\u1edbp</option>' + (all.some(u => !u.schoolGrade) ? '<option value="__none" ' + (adminGradeFilter === '__none' ? 'selected' : '') + '>Ch\u01b0a ch\u1ecdn l\u1edbp</option>' : '') + grades.map(x => '<option value="' + esc(x) + '" ' + (x === adminGradeFilter ? 'selected' : '') + '>' + esc(x === 'not_attending' ? 'Kh\u00f4ng \u0111i h\u1ecdc' : x) + '</option>').join('') + '</select><select class="admin-filter" data-admin-year><option value="all">M\u1ecdi n\u0103m h\u1ecdc</option>' + (all.some(u => !u.schoolYear) ? '<option value="__none" ' + (adminYearFilter === '__none' ? 'selected' : '') + '>Kh\u00f4ng n\u0103m h\u1ecdc</option>' : '') + years.map(x => '<option value="' + esc(x) + '" ' + (x === adminYearFilter ? 'selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div><div class="panel table-wrap"><table><thead><tr><th>H\u1ecd t\u00ean</th><th>T\u00ean \u0111\u0103ng nh\u1eadp</th><th>L\u1edbp</th><th>N\u0103m h\u1ecdc</th><th>Vai tr\u00f2</th><th>\u0110i\u1ec3m</th><th>Tr\u1ea1ng th\u00e1i</th><th>Thao t\u00e1c</th></tr></thead><tbody>' + users.map(u => '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.username) + '</td><td>' + esc(u.schoolGrade === 'not_attending' ? 'Kh\u00f4ng \u0111i h\u1ecdc' : u.schoolGrade || 'Ch\u01b0a ch\u1ecdn') + '</td><td>' + esc(u.schoolYear || 'Kh\u00f4ng n\u0103m h\u1ecdc') + '</td><td>' + (u.role === 'teacher' ? 'Qu\u1ea3n tr\u1ecb vi\u00ean' : 'H\u1ecdc vi\u00ean') + '</td><td>' + Number(u.points || 0) + '</td><td>' + (u.archived_at ? '<span class="badge archived">\u0110\u00e3 l\u01b0u tr\u1eef</span>' : '\u0110ang ho\u1ea1t \u0111\u1ed9ng') + '</td><td><div class="row">' + (u.archived_at ? '<button class="secondary admin-mini" data-restore-user="' + esc(u.id) + '">Kh\u00f4i ph\u1ee5c</button>' : '<button class="secondary admin-mini" data-edit-user="' + esc(u.id) + '">S\u1eeda</button><button class="secondary admin-mini" data-delete-user="' + esc(u.id) + '" ' + (u.id === user.id ? 'disabled' : '') + '>L\u01b0u tr\u1eef</button>') + '</div></td></tr>').join('') + '</tbody></table>' + (users.length ? '' : '<p class="muted">Kh\u00f4ng t\u00ecm th\u1ea5y t\u00e0i kho\u1ea3n ph\u00f9 h\u1ee3p.</p>') + '</div></section><section class="section">' + heading('\u0110\u1ec1 luy\u1ec7n t\u1eadp', 'T\u1ea1o, s\u1eeda ho\u1eb7c x\u00f3a \u0111\u1ec1 do trung t\u00e2m th\u00eam.') + '<div class="row admin-toolbar"><button class="blue-button" data-action="newtest">+ T\u1ea1o \u0111\u1ec1 luy\u1ec7n t\u1eadp</button></div><div class="stack">' + (tests.map(t => '<article class="panel list-card"><div><h3>' + esc(t.title) + '</h3><p>' + esc(levelName(t.level)) + ' &middot; ' + (t.questions?.length || 0) + ' c\u00e2u</p></div><div class="row"><button class="secondary admin-mini" data-edit-test="' + esc(t.id) + '">S\u1eeda</button><button class="secondary admin-mini" data-delete-test="' + esc(t.id) + '">X\u00f3a</button></div></article>').join('') || '<div class="empty">Ch\u01b0a c\u00f3 \u0111\u1ec1 t\u1ef1 t\u1ea1o.</div>') + '</div></section>' }
function archiveHistorySection() { const old = (manageData?.users || []).filter(u => u.archived_at); return '<section class="section">' + heading('Lịch sử tài khoản đã lưu trữ', 'Tài khoản và dữ liệu học tập được giữ lại. Có thể khôi phục bất cứ lúc nào.') + (old.length ? '<div class="stack">' + old.map(u => '<article class="panel list-card"><div><h3>' + esc(u.name) + '</h3><p>' + esc(u.username) + ' · ' + (u.role === 'teacher' ? 'Quản trị viên' : 'Học viên') + ' · lưu trữ ' + esc(new Date(u.archived_at).toLocaleString('vi-VN')) + '</p></div><button class="secondary" data-restore-user="' + esc(u.id) + '">Khôi phục tài khoản</button></article>').join('') + '</div>' : '<div class="empty">Chưa có tài khoản lưu trữ.</div>') + '</section>' }
function manageExtras() { return '<section class="section">' + heading('Sao lưu & tài liệu', 'Chỉ tài khoản giáo viên có thể tải dữ liệu hoặc tải tệp bài giảng.') + '<div class="panel row"><a class="secondary" href="/api/backup?format=json" download>Tải JSON</a>' + (catalog.storage === 'supabase' ? '<a class="secondary" href="/api/backup?format=csv" download>Tải điểm CSV</a>' : '') + (catalog.uploadsEnabled || catalog.storage === 'supabase' ? '<button class="secondary" data-action="upload">Thêm tệp PDF / Word / PPT / Ảnh</button>' : '<span class="muted">Đang dùng cơ sở dữ liệu hiện tại. Kết nối Supabase để bật Storage.</span>') + '</div></section>' + ((manageData?.attempts || []).length ? '<section class="section">' + heading('Kết quả làm bài', 'Các lần nộp của học viên.') + '<div class="panel table-wrap"><table><thead><tr><th>Học viên</th><th>Đề</th><th>Điểm</th><th>Thời gian</th></tr></thead><tbody>' + manageData.attempts.map(a => '<tr><td>' + esc(manageData.users.find(u => u.id === a.user_id)?.name) + '</td><td>' + esc(catalog.tests.find(t => t.id === a.test_id)?.title || levelName(a.test_id)) + '</td><td>' + a.score + '/' + a.total + '</td><td>' + esc(new Date(a.created).toLocaleString('vi-VN')) + '</td></tr>').join('') + '</tbody></table></div></section>' : '') }
let modalTrigger;
function modal(title, body) { if (!$('#modal-root').firstChild) modalTrigger = document.activeElement; $('#app').inert = true; $('#modal-root').innerHTML = '<div class="modal-overlay"><section class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="modal-head"><h2>' + esc(title) + '</h2><button class="close" data-action="close" aria-label="Đóng">' + icon('close') + '</button></div>' + body + '</section></div>'; $('.modal .close').focus() }
function closeModal() {
    const packId = practice.current();
    practice.cleanup();
    const lessonId = activeLessonId;
    if (lessonId) window.speechSynthesis?.cancel();
    const quiz = $('#modal-root form[data-form=quiz]');
    if (quiz && modalTrigger?.dataset?.quiz === quiz.dataset.level) {
        const level = quiz.dataset.level;
        modalTrigger.textContent = practiceAction(level, catalog.levels.some(l => l.id === level) ? 'Bắt đầu' : 'Làm bài');
    }
    $('#modal-root').innerHTML = '';
    $('#app').inert = false;
    activeLessonId = null;
    if (lessonId && (page === 'lessons' || page === 'overview')) {
        render();
        modalTrigger = Array.from(document.querySelectorAll('[data-lesson]')).find(b => b.dataset.lesson === lessonId);
    }
    if (packId && page === 'practice' && user && catalog) {
        render();
        modalTrigger = document.querySelector('[data-pack="' + packId + '"]');
    }
    modalTrigger?.focus({preventScroll:true});
    modalTrigger = null;
}
function field(name, label, type = 'text', extra = '') { return '<label class="field">' + label + '<input name="' + name + '" type="' + type + '" required ' + extra + '></label>' }
function optionalField(name, label) { return '<label class="field">' + label + '<input name="' + name + '" type="text"></label>' }
function startVocabMode(mode) {
    vocabMode = mode;
    vocabGridPage = flashIndex = wordQuizIndex = 0;
    flashFlipped = false;
    wordQuizChoice = null;
    wordQuizResults = [];
    flashRetryCounts = {};
    wordQuiz = mode === 'quiz' ? wordQuizData(filteredWords(), allWords()) : [];
    flashQueue = mode === 'flash' ? filteredWords().map(v => v.id) : [];
}
function form(kind, body, button) { modal(({ login: 'Đăng nhập', student: 'Thêm học viên', newaccount: 'Tạo tài khoản', newlesson: 'Thêm slide bài giảng', newvocab: 'Thêm từ vựng', editvocab: 'Sửa từ vựng', edituser: 'Quản lý tài khoản', password: 'Đổi mật khẩu', newreward: 'Thêm phần quà', editreward: 'Sửa phần quà', newnotice: 'Tạo thông báo', editnotice: 'Sửa thông báo', newtest: 'Tạo đề luyện tập', edittest: 'Sửa đề luyện tập', editlesson: 'Sửa bài giảng' })[kind], '<form data-form="' + kind + '">' + body + '<p class="error" role="alert"></p><button class="blue-button" type="submit">' + button + '</button></form>') }
function editVocabulary(id) { const v = allWords().find(x => x.id === id); if (!v) return; const sel = (name, label, values, current) => '<label class="field">' + label + '<select name="' + name + '">' + values.map(x => '<option ' + (x === current ? 'selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>'; form('editvocab', '<input type="hidden" name="id" value="' + esc(v.id) + '">' + sel('level', 'Cấp độ', [...catalog.programs, ...catalog.levels].map(x => x.id), v.level) + field('word', 'Từ tiếng Anh', 'text', 'value="' + esc(v.word) + '"') + '<label class="field">Phiên âm IPA<input name="ipa" type="text" value="' + esc(v.ipa) + '"></label>' + sel('partOfSpeech', 'Loại từ', ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'other'], String(v.type).toLowerCase()) + field('meaningVi', 'Nghĩa tiếng Việt', 'text', 'value="' + esc(v.meaningVi) + '"') + field('topic', 'Chủ đề', 'text', 'value="' + esc(v.topic) + '"') + field('emoji', 'Emoji', 'text', 'value="' + esc(v.emoji) + '"') + '<label class="field">Audio URL<input name="audioUrl" type="url" value="' + esc(v.audioUrl || '') + '"></label><label class="field">Giải thích tiếng Anh<textarea name="definitionEn">' + esc(v.definitionEn || '') + '</textarea></label><label class="field">Ví dụ tiếng Anh<input name="exampleEn" type="text" value="' + esc(v.exampleEn || '') + '"></label><label class="field">Ví dụ tiếng Việt<input name="exampleVi" type="text" value="' + esc(v.exampleVi || '') + '"></label>', 'Lưu từ vựng') }
function editAccount(id) { const u = manageData?.users.find(x => x.id === id); if (!u) return; form('edituser', '<input type="hidden" name="id" value="' + esc(u.id) + '">' + field('name', 'Họ tên', 'text', 'value="' + esc(u.name) + '"') + field('username', 'Tên đăng nhập', 'text', 'value="' + esc(u.username) + '"') + '<label class="field">Mật khẩu mới (để trống nếu không đổi)<input name="password" type="password" minlength="8"></label><label class="field">Vai trò<select name="role"><option value="student" ' + (u.role === 'student' ? 'selected' : '') + '>Học viên</option><option value="teacher" ' + (u.role === 'teacher' ? 'selected' : '') + '>Quản trị viên</option></select></label>' + academicFields(u.schoolGrade, u.schoolYear) + field('points', 'Điểm Ruby', 'number', 'min="0" value="' + Number(u.points || 0) + '"'), 'Lưu tài khoản') }
function testForm(test) { const id = test?.id || '', questions = (test?.questions || []).map(q => q[0] + ' | ' + q[1][0] + ' | ' + q[1][1] + ' | ' + q[1][2] + ' | ' + 'ABC'[q[2]]).join('\n'); form(test ? 'edittest' : 'newtest', (test ? '<input type="hidden" name="id" value="' + esc(id) + '">' : '') + '<label class="field">Cấp độ<select name="level">' + catalog.levels.map(x => '<option value="' + esc(x.id) + '" ' + (x.id === test?.level ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' + field('title', 'Tên đề', 'text', test ? 'value="' + esc(test.title) + '"' : '') + '<label class="field">Mỗi dòng: Câu hỏi | A | B | C | đáp án đúng<textarea name="questions" required rows="10" placeholder="What is red? | apple | sky | grass | A">' + esc(questions) + '</textarea></label>', 'Lưu đề') }
function rewardForm(id) { const r = catalog.rewards.find(x => x.id === id); form(r ? 'editreward' : 'newreward', (r ? '<input type="hidden" name="id" value="' + esc(r.id) + '">' : '<label class="field">Mã quà<input name="id" required minlength="2" maxlength="80" pattern="[a-z0-9-]+"></label>') + field('name', 'Tên quà', 'text', r ? 'value="' + esc(r.name) + '"' : '') + field('cost', 'Giá điểm Ruby', 'number', 'min="1" value="' + Number(r?.cost || 20) + '"') + field('icon', 'Biểu tượng (gift, star, pencil, book...)', 'text', 'value="' + esc(r?.icon || 'gift') + '"'), 'Lưu phần quà') }
function noticeForm(id) { const n = catalog.announcements?.find(x => x.id === id); form(n ? 'editnotice' : 'newnotice', (n ? '<input type="hidden" name="id" value="' + esc(n.id) + '">' : '') + field('title', 'Tiêu đề', 'text', n ? 'value="' + esc(n.title) + '"' : '') + '<label class="field">Nội dung<textarea name="body" required minlength="2" rows="5">' + esc(n?.body || '') + '</textarea></label>', 'Đăng thông báo') }
function login() { form('login', field('username', 'Tên đăng nhập', 'text', 'autocomplete="username"') + field('password', 'Mật khẩu', 'password', 'autocomplete="current-password"'), 'Đăng nhập') }
function schoolYearOptions(selected = '') { const d = new Date(), year = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; let custom = []; try { custom = JSON.parse(catalog.settings?.schoolYears || '[]') } catch { } const years = [...new Set([...Array.from({ length: 16 }, (_, i) => year + 5 - i), ...(Array.isArray(custom) ? custom.map(x => Number(String(x).slice(0, 4))) : [])])].sort((a, b) => b - a); return '<option value="" ' + (!selected ? 'selected' : '') + '>Không năm học</option>' + years.map(y => { const value = y + '-' + (y + 1); return '<option value="' + value + '" ' + (selected === value ? 'selected' : '') + '>' + value + '</option>' }).join('') }
function academicFields(grade = '', year = '') { return '<label class="field">L\u1edbp h\u1ecdc (kh\u00f4ng b\u1eaft bu\u1ed9c)<select name="schoolGrade"><option value="" ' + (!grade ? 'selected' : '') + '>Ch\u01b0a ch\u1ecdn l\u1edbp</option><option value="not_attending" ' + (grade === 'not_attending' ? 'selected' : '') + '>Kh\u00f4ng \u0111i h\u1ecdc</option>' + Array.from({ length: 12 }, (_, i) => 'L\u1edbp ' + (i + 1)).map(x => '<option value="' + x + '" ' + (grade === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="field">N\u0103m h\u1ecdc (kh\u00f4ng b\u1eaft bu\u1ed9c)<select name="schoolYear">' + schoolYearOptions(year) + '</select></label><small class="muted">B\u1ea1n c\u00f3 th\u1ec3 b\u1ecf tr\u1ed1ng l\u1edbp ho\u1eb7c n\u0103m h\u1ecdc. Ruby s\u1ebd nh\u1eafc c\u1eadp nh\u1eadt sau 12 th\u00e1ng khi b\u1ea1n \u0111ang \u0111i h\u1ecdc.</small>' }
function academicUpdatePage() { return '<main class="auth-shell"><section class="auth-card"><div class="auth-brand">' + logo + '<div><div class="brand-name">Ruby Academy</div><div class="brand-sub">ENGLISH CENTER</div></div></div><span class="eyebrow auth-eyebrow">CẬP NHẬT HỒ SƠ</span><h1>Cập nhật lớp và năm học</h1><p class="auth-copy">Đã 12 tháng từ lần cập nhật gần nhất. Hãy xác nhận thông tin mới hoặc chọn không đi học để tiếp tục.</p><form data-form="academic" class="auth-form">' + academicFields(user.schoolGrade, user.schoolYear) + '<p class="error" role="alert"></p><button class="blue-button auth-submit" type="submit">Lưu và tiếp tục</button></form></section></main>' }
function accountFields() { return field('name', 'H\u1ecd t\u00ean') + field('username', 'T\u00ean \u0111\u0103ng nh\u1eadp', 'text', 'minlength="3" maxlength="40"') + field('password', 'M\u1eadt kh\u1ea9u (\u00edt nh\u1ea5t 8 k\u00fd t\u1ef1)', 'password', 'minlength="8" autocomplete="new-password"') + academicFields() }
function listenTo(text, label = 'Nghe mẫu') {
    return `<button class="listen-line" data-speak="${esc(text)}">${icon('play')}${label}</button>`;
}

function courseSlide(lesson, slide) {
    const header = text => `<small class="unit-label">${text}</small>`;
    switch (slide.type) {
        case 'intro':
            return `<section class="unit-slide unit-cover">${gradeArt(lesson.grade)}<div>
                ${header('Lớp ' + lesson.grade + ' · Bài ' + lesson.unit)}
                <h3 lang="en">${esc(lesson.title)}</h3><p>${esc(slide.body)}</p>
                ${listenTo(lesson.title, 'Nghe tên bài')}</div></section>`;
        case 'terms':
            return `<section class="unit-slide">${header('Từ vựng')}<h3>Nghe và nhắc lại</h3>
                <div class="term-list">${slide.terms.map(([word, meaning]) =>
                    `<button data-speak="${esc(word)}"><strong lang="en">${esc(word)}</strong><span>${esc(meaning)}</span>${icon('play')}</button>`).join('')}</div></section>`;
        case 'model':
            return `<section class="unit-slide">${header('Câu mẫu')}<h3 lang="en">${esc(slide.model)}</h3>
                <p>${esc(slide.translation)}</p>${listenTo(slide.model)}
                <div class="unit-tip">${icon('spark')}${esc(slide.tip)}</div></section>`;
        case 'dialogue':
            return `<section class="unit-slide">${header('Hội thoại')}<h3>Đổi vai cùng bạn</h3>
                ${slide.lines.map((line, i) => `<button class="role-line" data-speak="${esc(line)}">
                    <strong>${i ? 'B' : 'A'}</strong><span lang="en">${esc(line)}</span>${icon('play')}</button>`).join('')}
                <p>Chọn từng câu để nghe. Đọc vai A, rồi đổi sang vai B.</p></section>`;
        case 'task':
            return `<section class="unit-slide">${header('Thực hành')}<h3>Đến lượt em!</h3>
                <p class="unit-task">${esc(slide.body)}</p>
                <details><summary>Xem lại câu mẫu</summary><p lang="en">${esc(slide.model)}</p>${listenTo(slide.model)}</details></section>`;
    }
}

function showLesson(id) {
    const lesson = catalog.lessons.find(item => item.id === id);
    if (!lesson) return;
    const sameLesson = activeLessonId === id;
    activeLessonId = id;
    const slides = lessonSlides(lesson);
    if (!sameLesson) {
        presenting = false;
        delete activeQuizAnswers[id];
        const saved = lessonProgress(lesson);
        activeLessonSlide = saved.furthest === Infinity ? 0 : Math.max(0, saved.furthest);
    }
    activeLessonSlide = Math.max(0, Math.min(activeLessonSlide, slides.length - 1));
    window.speechSynthesis?.cancel();
    saveLessonProgress(id, activeLessonSlide);
    const slide = slides[activeLessonSlide] || { type: 'text', title: lesson.title, body: '' };
    const quizAnswers = activeQuizAnswers[id] || {};
    const questions = Array.isArray(slide.questions) ? slide.questions : [];
    const quizReady = questions.length > 0 && questions.every(question => Array.isArray(question.options) && question.options.length >= 2 && Number.isInteger(question.correct) && question.correct >= 0 && question.correct < question.options.length);
    const quizPassed = slide.type === 'quiz' && quizReady && questions.every((question, index) => quizAnswers[index] === question.correct);
    let content = '';
    if (slide.type === 'quiz') {
        content = '<div class="mini-quiz"><div class="quiz-intro"><span>' + esc(slide.emoji || '🎯') + '</span><div><strong>Kiểm tra nhanh</strong><p>Trả lời đúng để hoàn thành bài học.</p></div></div>' +
            (quizReady ? questions.map((question, index) => {
                const options = Array.isArray(question.options) ? question.options : [];
                return '<section class="mini-question"><h3>' + (index + 1) + '. ' + esc(question.question || 'Chọn đáp án đúng') + '</h3>' +
                    options.map((option, choice) => '<button class="quiz-choice ' + (quizAnswers[index] === choice ? (choice === question.correct ? 'correct' : 'incorrect') : '') + '" data-lesson-answer data-question="' + index + '" data-answer="' + choice + '">' + String.fromCharCode(65 + choice) + '. ' + esc(option) + '</button>').join('') +
                    (quizAnswers[index] !== undefined ? '<p class="quiz-feedback ' + (quizAnswers[index] === question.correct ? 'right' : 'try-again') + '">' + (quizAnswers[index] === question.correct ? '✓ ' + esc(question.explanation || 'Chính xác!') : 'Thử lại nhé — ' + esc(question.explanation || 'Đọc kỹ câu hỏi rồi chọn lại.')) + '</p>' : '') + '</section>';
            }).join('') : '<p class="notice">Slide kiểm tra thiếu câu hỏi hoặc lựa chọn hợp lệ. Hãy báo giáo viên để cập nhật nội dung.</p>') + '</div>';
    } else if (lesson.builtIn && slide.type !== 'file') {
        content = courseSlide(lesson, slide);
    } else if (slide.type === 'vocabulary') {
        content = '<div class="slide-content"><aside class="slide-illustration">' + esc(slide.emoji || lesson.emoji || '📘') + '</aside><section class="slide-word"><span class="slide-word-label">TỪ VỰNG TRỌNG TÂM</span><div class="slide-word-title"><h3>' + esc(slide.word || '') + '</h3><span class="ipa">' + esc(slide.ipa || '') + '</span><button class="speak-button" data-speak="' + esc(slide.word || '') + '" aria-label="Nghe phát âm">🔊 <span>Nghe từ</span></button></div><span class="part-of-speech">' + esc(partOfSpeechLabel(slide.partOfSpeech)) + '</span><p class="vocab-meaning">' + esc(slide.meaningVi || '') + '</p><p class="vocab-definition">' + esc(slide.definitionEn || '') + '</p><div class="vocab-example"><strong>' + esc(slide.exampleEn || '') + '</strong><span>' + esc(slide.exampleVi || '') + '</span></div></section></div>';
    } else if (slide.type === 'file' && slide.file) {
        const f = slide.file, info = fileTypeInfo(f.mime, f.title), fileUrl = '/api/files/' + esc(f.id), downloadUrl = fileUrl + '?download=1';
        if (info.kind === 'pdf') {
            content = '<div class="slide-file-view"><div class="slide-file-bar"><div class="row"><span class="badge">' + info.icon + ' ' + info.badge + '</span><strong>' + esc(f.title) + '</strong></div><div class="row"><a class="secondary admin-mini" href="' + fileUrl + '" target="_blank" rel="noopener noreferrer">Mở toàn màn hình ↗</a><a class="secondary admin-mini" href="' + downloadUrl + '" download>Tải PDF</a></div></div><iframe class="file-viewer" src="' + fileUrl + '" title="' + esc(f.title) + '"></iframe></div>';
        } else if (info.kind === 'image') {
            content = '<div class="slide-file-view"><div class="slide-file-bar"><div class="row"><span class="badge">' + info.icon + ' ' + info.badge + '</span><strong>' + esc(f.title) + '</strong></div><div class="row"><a class="secondary admin-mini" href="' + fileUrl + '" target="_blank" rel="noopener noreferrer">Mở ảnh gốc ↗</a><a class="secondary admin-mini" href="' + downloadUrl + '" download>Tải ảnh</a></div></div><img class="file-preview-img" src="' + fileUrl + '" alt="' + esc(f.title) + '"></div>';
        } else {
            content = '<div class="doc-card"><span class="doc-icon">' + info.icon + '</span><span class="badge">' + info.badge + '</span><h3>' + esc(f.title) + '</h3><p class="muted">Tệp ' + info.badge + ' đính kèm bài giảng. Bấm nút bên dưới để tải về mở bằng PowerPoint/Word trên máy. (Mẹo: xuất file PowerPoint/Word sang PDF khi tải lên để trình chiếu trực tiếp ngay trong khung học.)</p><div class="row" style="justify-content:center"><a class="blue-button" href="' + downloadUrl + '" download>Tải ' + info.badge + ' xuống</a></div></div>';
        }
    } else {
        content = '<div class="slide-content"><aside class="slide-illustration">' + esc(slide.emoji || lesson.emoji || '📚') + '</aside><section class="slide-word"><h3>' + esc(slide.title || lesson.title) + '</h3><p class="slide-body">' + esc(slide.body || '').replace(/\n/g, '<br>') + '</p></section></div>';
    }
    const progress = slides.map((_, index) => '<span class="slide-segment ' + (index < activeLessonSlide ? 'done' : index === activeLessonSlide ? 'current' : '') + '"></span>').join('');
    const isLast = activeLessonSlide === slides.length - 1;
    const expand = '<button class="expand-slide" data-action="present">' + (presenting ? 'Thu nhỏ' : 'Phóng to') + '</button>';
    const canComplete = slide.type !== 'quiz' || quizPassed;
    modal(lesson.title, '<div class="lesson-modal-head"><span class="badge">' + (lesson.grade ? 'Lớp ' + lesson.grade + ' · ' : '') + esc(levelName(lesson.level)) + '</span>' + expand + '<strong>Slide ' + (activeLessonSlide + 1) + ' / ' + slides.length + '</strong></div><div class="slide-segments">' + progress + '</div>' + content +
        '<div class="modal-actions slide-actions"><button class="secondary" data-slide-nav="prev" ' + (activeLessonSlide === 0 ? 'disabled' : '') + '>← Trước</button>' +
        (isLast ? (isAdmin() ? '<button class="blue-button" data-action="close">Đóng xem trước</button>' : '<button class="blue-button" data-complete="' + esc(lesson.id) + '" ' + (!canComplete || has('lesson:' + lesson.id) ? 'disabled' : '') + '>' + (has('lesson:' + lesson.id) ? 'Đã hoàn thành' : canComplete ? 'Hoàn thành · +10 điểm' : 'Trả lời đúng để hoàn thành') + '</button>') : '<button class="blue-button" data-slide-nav="next">Tiếp →</button>') + '</div>');
    if (presenting) $('.modal').classList.add('presenting');
}
function showResult(result, questions) {
    const rows = result.details.map(({correct, chosen}, i) => {
        const question = questions[i];
        const answer = index => String.fromCharCode(65 + index) + '. ' + esc(question.options[index]);
        return `<article class="answer-review ${correct === chosen ? 'right' : 'wrong'}">
            <strong>Câu ${i + 1} · ${correct === chosen ? 'Đúng' : 'Cần ôn lại'}</strong>
            <p>${esc(question.question)}</p>
            ${question.audioUrl ? `<audio controls preload="none" src="${safeAudio(question.audioUrl)}"></audio>` : ''}
            ${correct !== chosen ? `<div>Bạn chọn <s>${answer(chosen)}</s></div>` : ''}
            <div>Đáp án đúng <b>${answer(correct)}</b></div>
        </article>`;
    });
    modal('Kết quả luyện tập', `<p class="notice">Bạn trả lời đúng <strong>${result.score}/${result.total}</strong> câu.</p>
        ${rows.join('')}<button class="blue-button" data-action="close">Hoàn tất</button>`);
}

async function showQuiz(level) { let draft = readDraft(level), q; try { q = await api('quiz/' + level) } catch (e) { if (!draft?.questions) throw e; q = draft.questions } const changed = draft && JSON.stringify(draft.questions) !== JSON.stringify(q);
    if (changed) draft = null;
    activeQuiz = q; let test = catalog.tests.find(t => t.id === level); modal(test?.title || 'Luyện tập ' + levelName(level), '<form data-form="quiz" data-level="' + level + '"><div class="notice" id="draft-status">' + (isAdmin() ? 'Chế độ xem trước quản trị viên: kết quả chấm thử không lưu vào điểm học viên.' : changed ? 'Đề đã thay đổi. Hãy làm lại từ đầu để tránh nhầm đáp án.' : draft ? 'Đã khôi phục bản nháp trên thiết bị này.' : 'Đáp án được tự động lưu nháp trên thiết bị này.') + '</div>' + q.map((v, i) => '<div class="question">' + (v.audioUrl ? '<strong>Đoạn nghe ' + (i + 1) + '</strong><audio controls preload="metadata" src="' + safeAudio(v.audioUrl) + '"></audio><p class="muted">Nguồn: <a href="' + safeExternal(v.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Tatoeba</a> · ' + esc(v.audioLicense || '') + (v.audioAuthor ? ' · <a href="' + safeExternal(v.audioAttributionUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(v.audioAuthor) + '</a>' : '') + '</p>' : '') + '<strong>' + (i + 1) + '. ' + esc(v.question) + '</strong>' + v.options.map((o, j) => '<label class="option"><input type="radio" name="q' + i + '" value="' + j + '" ' + (draft?.answers?.['q' + i] === String(j) ? 'checked' : '') + ' required> ' + esc(o) + '</label>').join('') + '</div>').join('') + '<p class="error" role="alert"></p><button class="blue-button">' + (isAdmin() ? 'Chấm thử' : 'Nộp bài') + '</button></form>') }
document.addEventListener('change', e => {
    const key = e.target.dataset.wordFilter;
    if (!key) return;
    if (key === 'level') { vocabLevel = e.target.value; vocabGrade = vocabTopic = 'all' }
    if (key === 'grade') { vocabGrade = e.target.value; vocabTopic = 'all' }
    if (key === 'topic') vocabTopic = e.target.value;
    startVocabMode(vocabMode);
    render();
    $('[data-word-filter="' + key + '"]')?.focus({ preventScroll: true });
});
document.addEventListener('change', e => {
    const f = e.target.closest('form[data-form="quiz"]');
    if (f && e.target.matches('input[type="radio"]')) { const draft = saveDraft(f); const s = $('#draft-status'); if (s) s.textContent = draft.unsaved ? 'Thiết bị không cho phép lưu nháp. Hãy giữ trang này mở.' : 'Đã lưu nháp · ' + Object.keys(draft.answers).length + '/' + activeQuiz.length + ' câu.' }
});
document.addEventListener('input', e => { if (e.target.matches('[data-admin-search]')) { adminUserSearch = e.target.value; const cursor = e.target.selectionStart, content = $('.content'); if (content) { content.innerHTML = managePage() + adminUserSection() + archiveHistorySection() + manageExtras(); const input = content.querySelector('[data-admin-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor) } } });
document.addEventListener('change', e => { if (e.target.matches('[data-admin-grade]')) { adminGradeFilter = e.target.value; render() } else if (e.target.matches('[data-admin-year]')) { adminYearFilter = e.target.value; render() } });
document.addEventListener('input', e => { if (e.target.matches('[data-lesson-search]')) { lessonSearch = e.target.value; const cursor = e.target.selectionStart, content = $('.content'); if (content) { content.innerHTML = lessonsPage(); const input = content.querySelector('[data-lesson-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor) } } else if (e.target.matches('[data-vocab-search]')) { vocabSearch = e.target.value; if (vocabMode !== 'grid') startVocabMode(vocabMode); else vocabGridPage = 0; const cursor = e.target.selectionStart, content = $('.content'); if (content) { content.innerHTML = vocabularyPage(); const input = content.querySelector('[data-vocab-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor) } } });
async function loadManage() { try { manageData = await api('manage'); if (page === 'manage' || page === 'rewards') render() } catch (e) { toast(e.message) } }
async function updateAction(kind, data = {}) { if (user) { let r = await api(kind, data); if (r.user) user = r.user; return r } let u = demo; if (kind === 'attendance') { if (!u.attendance.includes(today())) { u.attendance.unshift(today()); u.points += 5 } } else if (kind === 'complete') { if (!has('lesson:' + data.id)) { u.completions.push({ item: 'lesson:' + data.id, score: 1 }); u.points += 10 } } else if (kind === 'grade') { let r = await api('check', data); if (!has('quiz:' + data.level)) { u.completions.push({ item: 'quiz:' + data.level, score: r.result.score }); u.points += 10 } persistDemo(); return r } else if (kind === 'redeem') { let r = catalog.rewards.find(x => x.id === data.id); if (!r || u.points < r.cost) throw Error('Chưa đủ điểm Ruby.'); u.points -= r.cost; u.redemptions.unshift({ id: String(Date.now()), reward: r.id, cost: r.cost, status: 'pending' }) } persistDemo(); return {} }
document.addEventListener('click', async e => {
    let b = e.target.closest('button,[data-action="menu"],[data-lesson],[data-flip]'); if (!b) { if (menuOpen && !e.target.closest('.profile-wrap')) { menuOpen = false; render() } return } try {
        if (practice.click(b)) return;
        if (b.dataset.practiceLevel) { go('practice', b.dataset.practiceLevel); return }
        if (b.dataset.gradeOpen !== undefined) { openGrade(Number(b.dataset.gradeOpen)); return }
        if (b.dataset.action === 'present') {
            presenting = !presenting;
            $('.modal').classList.toggle('presenting', presenting);
            b.textContent = presenting ? 'Thu nhỏ' : 'Phóng to';
            return;
        }
        if (b.dataset.preview) { explore(b.dataset.preview); return }
        if (b.hasAttribute('data-try')) { trySample(b); return }
        if (b.hasAttribute('data-review-missed')) {
            const missed = wordQuiz.filter((item, i) => !wordQuizResults[i]);
            startVocabMode('flash');
            flashQueue = missed.map(item => item.word.id);
            render(); return;
        }
        if (b.dataset.materials) { showMaterials(b.dataset.materials); return }
        if (b.dataset.editVocab) { editVocabulary(b.dataset.editVocab); return }
        if (b.dataset.deleteVocab) { const v = allWords().find(x => x.id === b.dataset.deleteVocab); if (!confirm('Xóa từ “' + (v?.word || '') + '” khỏi danh sách học?')) return; await api('admin', { action: 'vocab-delete', id: b.dataset.deleteVocab, level: v?.level, word: v?.word }); catalog = await api('catalog'); render(); toast('Đã xóa từ vựng.'); return }
        if (b.dataset.editUser) { editAccount(b.dataset.editUser); return }
        if (b.dataset.deleteUser) { const target = manageData?.users.find(x => x.id === b.dataset.deleteUser); if (!confirm('Chuyển tài khoản ' + (target?.name || '') + ' vào lịch sử lưu trữ? Có thể khôi phục sau.')) return; await api('admin', { action: 'user-delete', id: b.dataset.deleteUser }); await loadManage(); toast('Đã lưu trữ tài khoản.'); return }
        if (b.dataset.restoreUser) { const target = manageData?.users.find(x => x.id === b.dataset.restoreUser); if (!confirm('Khôi phục tài khoản ' + (target?.name || '') + '?')) return; await api('admin', { action: 'user-restore', id: b.dataset.restoreUser }); await loadManage(); toast('Đã khôi phục tài khoản và dữ liệu học tập.'); return }
        if (b.dataset.themeSet) { themeMode = b.dataset.themeSet; applyTheme(); render(); return }
        if (b.dataset.editReward) { rewardForm(b.dataset.editReward); return }
        if (b.dataset.deleteReward) { const r = catalog.rewards.find(x => x.id === b.dataset.deleteReward); if (!confirm('Ẩn phần quà “' + (r?.name || '') + '”?')) return; await api('admin', { action: 'reward-delete', id: r.id, name: r.name, cost: r.cost, icon: r.icon }); catalog = await api('catalog'); render(); toast('Đã ẩn phần quà.'); return }
        if (b.dataset.editNotice) { noticeForm(b.dataset.editNotice); return }
        if (b.dataset.deleteNotice) { if (!confirm('Gỡ thông báo này khỏi trang?')) return; await api('admin', { action: 'announcement-delete', id: b.dataset.deleteNotice }); catalog = await api('catalog'); render(); toast('Đã gỡ thông báo.'); return }
        if (b.dataset.deleteLesson) { const item = catalog.lessons.find(x => x.id === b.dataset.deleteLesson); if (!confirm('Xóa bài giảng “' + (item?.title || '') + '”?')) return; await api('admin', { action: 'lesson-delete', id: b.dataset.deleteLesson }); catalog = await api('catalog'); render(); toast('Đã xóa bài giảng.'); return }
        if (b.dataset.deleteTest) { const item = manageData?.tests.find(x => x.id === b.dataset.deleteTest); if (!confirm('Xóa đề “' + (item?.title || '') + '”?')) return; await api('admin', { action: 'test-delete', id: b.dataset.deleteTest }); await loadManage(); catalog = await api('catalog'); toast('Đã xóa đề luyện tập.'); return }
        if (b.dataset.editTest) { const item = manageData?.tests.find(x => x.id === b.dataset.editTest); if (item) testForm(item); return }
        if (b.dataset.deleteFile) { if (!confirm('Xóa tệp đính kèm này khỏi bài giảng?')) return; const lessonId = b.dataset.fileLesson; await api('admin', { action: 'file-delete', id: b.dataset.deleteFile }); catalog = await api('catalog'); render(); if (catalog.lessons.find(l=>l.id===lessonId)?.builtIn) showMaterials(lessonId); else if (lessonId) openEditLesson(lessonId); toast('Đã xóa tệp đính kèm.'); return }
        if (b.dataset.editLesson) { openEditLesson(b.dataset.editLesson); return }
        if (b.dataset.go) { go(b.dataset.go); return }
        if (b.dataset.vocabPage) { const count = filteredWords().length, pages = Math.max(1, Math.ceil(count / 48)); vocabGridPage = Math.max(0, Math.min(pages - 1, vocabGridPage + (b.dataset.vocabPage === 'next' ? 1 : -1))); render(); return }
        if (b.dataset.vocabMode) { startVocabMode(b.dataset.vocabMode); render(); return }
        if (b.dataset.vocabAudio) { try { const player = new Audio(safeAudio(b.dataset.vocabAudio)); await player.play() } catch { toast('Không phát được file âm thanh; thử nút đọc bằng trình duyệt.') } return }
        if (b.dataset.vocabSpeak) { speakText(b.dataset.vocabSpeak, b.hasAttribute('data-slow') ? .75 : .92); return }
        if (b.hasAttribute('data-flip')) { flashFlipped = !flashFlipped; render(); return }
        if (b.dataset.masterWord) { const status = wordStatus(b.dataset.masterWord) === 'mastered' ? 'again' : 'mastered', result = await api('vocab-review', { id: b.dataset.masterWord, status }); if (result.user) user = result.user; render(); toast(status === 'mastered' ? (result.awarded ? 'Đã thuộc! +2 điểm Ruby' : 'Đã đánh dấu từ đã thuộc.') : 'Đã chuyển từ sang cần ôn lại.'); return }
        if (b.dataset.rateWord) {
            const id = flashQueue[flashIndex], queue = flashQueue, account = user?.id;
            const buttons = document.querySelectorAll('[data-rate-word]');
            buttons.forEach(button => button.disabled = true);
            try {
                const result = await api('vocab-review', { id, status: b.dataset.rateWord });
                if (user?.id !== account) return;
                if (result.user) user = result.user;
                if (queue !== flashQueue || id !== flashQueue[flashIndex]) return;
                if (b.dataset.rateWord === 'again' && !flashRetryCounts[id]) {
                    flashRetryCounts[id] = 1;
                    flashQueue.push(id);
                }
                flashIndex++;
                flashFlipped = false;
                render();
                if (result.awarded) toast('Đã thuộc! +2 điểm Ruby');
            } finally { buttons.forEach(button => button.disabled = false) }
            return;
        }
        if (b.dataset.wordQuizAnswer !== undefined) { wordQuizChoice = Number(b.dataset.wordQuizAnswer); render(); return }
        if (b.hasAttribute('data-word-quiz-next')) {
            const item = wordQuiz[wordQuizIndex], correct = wordQuizChoice === item.correct;
            b.disabled = true;
            try {
                const result = await api('vocab-review', { id: item.word.id, status: correct ? 'mastered' : 'again' });
                if (wordQuiz[wordQuizIndex] !== item || !user) return;
                if (result.user) user = result.user;
                wordQuizResults.push(correct);
                wordQuizIndex++; wordQuizChoice = null; render();
            } finally { b.disabled = false }
            return;
        }
        if (b.dataset.level) {
            const id = b.dataset.level;
            lessonSearch = ''; lessonStatusFilter = 'all';
            go(catalog.lessons.some(l => l.level === id) ? 'lessons' : 'practice', id);
            return;
        }
        if (b.dataset.filter) { filter = b.dataset.filter; render(); return }

        if (b.dataset.slideNav) { activeLessonSlide = Math.max(0, Math.min(lessonSlides(catalog.lessons.find(x => x.id === activeLessonId)).length - 1, activeLessonSlide + (b.dataset.slideNav === 'next' ? 1 : -1))); showLesson(activeLessonId); return }
        if (b.hasAttribute('data-lesson-answer')) {
            const scroll = $('.modal').scrollTop;
            activeQuizAnswers[activeLessonId] ||= {};
            activeQuizAnswers[activeLessonId][Number(b.dataset.question)] = Number(b.dataset.answer);
            showLesson(activeLessonId);
            $('.modal').scrollTop = scroll;
            $('[data-lesson-answer][data-question="' + b.dataset.question + '"][data-answer="' + b.dataset.answer + '"]')?.focus({preventScroll:true});
            return;
        }
        if (b.dataset.speak) { speakText(b.dataset.speak, .86); return }
        if (b.dataset.lesson) { showLesson(b.dataset.lesson); return }
        if (b.dataset.quiz) { await showQuiz(b.dataset.quiz); return }
        if (b.dataset.complete) {
            const id = b.dataset.complete, completedLesson = catalog.lessons.find(x => x.id === id);
            b.disabled = true;
            try {
                await updateAction('complete', { id, answers: Object.values(activeQuizAnswers[id] || {}) });
                if (activeLessonId === id) { closeModal(); celebrateXp(completedLesson) }
                else render();
            } finally { b.disabled = false }
            return;
        }
        if (b.dataset.redeem) { let r = catalog.rewards.find(x => x.id === b.dataset.redeem); modal('Xác nhận đổi quà', '<p>Đổi <strong>' + esc(r.name) + '</strong> với ' + r.cost + ' điểm Ruby?</p><div class="modal-actions"><button class="blue-button" data-confirm-redeem="' + r.id + '">Gửi yêu cầu</button><button class="secondary" data-action="close">Hủy</button></div>'); return }
        if (b.dataset.confirmRedeem) { await updateAction('redeem', { id: b.dataset.confirmRedeem }); closeModal(); render(); toast('Đã gửi yêu cầu đổi quà.'); return }
        if (b.dataset.review) { await api('review', { id: b.dataset.review, status: b.dataset.status }); await loadManage(); toast('Đã cập nhật yêu cầu.'); return }
        switch (b.dataset.action) {
            case 'menu': $('.sidebar').classList.toggle('open'); $('.sidebar-backdrop').classList.toggle('open'); break;
            case 'profile': menuOpen = !menuOpen; render(); break;
            case 'close': closeModal(); break;
            case 'contact': contact(); break;
            case 'forgot': contact(true); break;
            case 'reveal': {
                const input = $('#portal-pass'), show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                b.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
                b.innerHTML = icon(show ? 'hide' : 'eye');
                break;
            }
            case 'explore':
                await welcome(b);
                if (b.isConnected && !user) explore();
                break;
            case 'show-signup':
                await welcome(b);
                if (!b.isConnected || user) break;
                closeModal();
                authMode = 'signup'; render(); window.scrollTo(0, 0); break;
            case 'show-login': authMode = 'login'; render(); window.scrollTo(0, 0); break;
            case 'retry': init(); break;
            case 'login': menuOpen = false; render(); login(); break;
            case 'password': menuOpen = false; render(); form('password', field('current', 'Mật khẩu hiện tại', 'password', 'autocomplete="current-password"') + field('password', 'Mật khẩu mới', 'password', 'minlength="8" autocomplete="new-password"'), 'Đổi mật khẩu'); break;
            case 'logout': await api('logout', {}); await enterPortal(null); toast('Đã đăng xuất.'); break;
            case 'reset': menuOpen = false; demo = demoSeed(); persistDemo(); render(); toast('Đã đặt lại dữ liệu mẫu.'); break;
            case 'attendance': await updateAction('attendance'); render(); toast('Đã điểm danh hôm nay.'); break;
            case 'student': form('student', accountFields(), 'Tạo học viên'); break;
            case 'newaccount': form('newaccount', field('name', 'Họ tên') + field('username', 'Tên đăng nhập') + field('password', 'Mật khẩu', 'password', 'minlength="8"') + '<label class="field">Vai trò<select name="role"><option value="student">Học viên</option><option value="teacher">Quản trị viên</option></select></label>' + academicFields(), 'Tạo tài khoản'); break;
            case 'newtest': testForm(null); break;
            case 'newreward': rewardForm(null); break;
            case 'newnotice': noticeForm(null); break;
            case 'edit-overview': go('settings'); break;
            case 'newlesson': form('newlesson', teacherGradeField() + '<label class="field">Cấp độ<select name="level">' + [...catalog.programs, ...catalog.levels].map(l => '<option value="' + l.id + '">' + l.name + '</option>').join('') + '</select></label>' + field('title', 'Tên bài giảng') + '<label class="field">Tệp bài giảng (PDF, PowerPoint, Word, Ảnh — tối đa 25 MB/tệp)<input type="file" name="files" multiple accept="' + acceptedLessonFiles + '"></label><p class="muted">Hỗ trợ .pdf, .ppt, .pptx, .doc, .docx, .jpg, .png, .webp. PDF và ảnh sẽ hiển thị trực tiếp ngay trong khung học.</p><label class="field">Nội dung slide chữ (không bắt buộc nếu đã tải tệp)<textarea name="slides" rows="8" placeholder="Slide title\nNội dung giải thích rõ ràng...\n---\nSlide title tiếp theo\nVí dụ hoặc ghi chú..."></textarea></label><p class="muted">Ngăn các slide chữ bằng một dòng có ba gạch ngang: ---</p>', 'Lưu bài giảng'); break;
            case 'newvocab': form('newvocab', '<label class="field">Cấp độ<select name="level">' + [...catalog.programs, ...catalog.levels].map(l => '<option value="' + l.id + '">' + l.name + '</option>').join('') + '</select></label>' + field('word', 'Từ tiếng Anh') + '<label class="field">Phiên âm IPA (không bắt buộc)<input name="ipa" type="text" placeholder="/ˈwɜːd/"></label><label class="field">Loại từ<select name="partOfSpeech" required><option value="noun">noun · danh từ</option><option value="verb">verb · động từ</option><option value="adjective">adjective · tính từ</option><option value="adverb">adverb · trạng từ</option><option value="preposition">preposition · giới từ</option><option value="other">other · loại từ khác</option></select></label>' + field('meaningVi', 'Nghĩa tiếng Việt') + '<label class="field">Chủ đề<select name="topic">' + ['Trường học', 'Gia đình', 'Động vật', 'Đồ ăn', 'Màu sắc', 'Thiên nhiên', 'Du lịch', 'Cảm xúc', 'Học tập', 'Giao tiếp', 'Khác'].map(x => '<option>' + x + '</option>').join('') + '</select></label>' + field('emoji', 'Emoji minh họa', 'text', 'value="📘" maxlength="12"') + '<label class="field">Giải thích bằng tiếng Anh<textarea name="definitionEn" required minlength="8" maxlength="600"></textarea></label>' + field('exampleEn', 'Ví dụ tiếng Anh') + field('exampleVi', 'Dịch ví dụ sang tiếng Việt') + optionalField('memoryTip', 'Gợi ý ghi nhớ') + optionalField('synonym', 'Từ gần nghĩa (không bắt buộc)') + optionalField('antonym', 'Từ trái nghĩa (không bắt buộc)'), 'Lưu từ vựng'); break;
            case 'upload': modal('Thêm tệp bài giảng', catalog.lessons.length ? '<form data-form="upload"><label class="field">Bài học<select name="lessonId">' + catalog.lessons.map(l => '<option value="' + esc(l.id) + '">' + (l.grade ? 'Lớp ' + l.grade + ' · ' : '') + esc(l.title) + '</option>').join('') + '</select></label>' + field('title', 'Tên tài liệu') + '<label class="field">Tệp PDF, PowerPoint, Word hoặc Ảnh (tối đa 25 MB)<input type="file" name="file" accept="' + acceptedLessonFiles + '" required></label><p class="error" role="alert"></p><button class="blue-button">Tải lên</button></form>' : '<p class="notice">Chưa có bài giảng nào. Hãy tạo bài giảng trước khi tải tệp đính kèm.</p><div class="modal-actions"><button class="blue-button" data-action="newlesson">Tạo bài giảng mới</button><button class="secondary" data-action="close">Đóng</button></div>'); break;
        }
    } catch (err) { toast(err.message) }
});
document.addEventListener('submit', async e => {
    let f = e.target; if (!f.dataset.form) return; e.preventDefault(); let b = Object.fromEntries(new FormData(f)), err = f.querySelector('.error'); if (err) err.textContent = ''; let submit = f.querySelector('[type=submit],button:not([type])'); if (submit) submit.disabled = true;
    try {
        let kind = f.dataset.form;
        if (kind === 'upload') { const file = f.querySelector('input[type="file"]')?.files?.[0]; if (file && file.size > 26214400) throw Error('Tệp vượt quá giới hạn 25 MB.'); let r = await fetch('/api/files', { method: 'POST', body: new FormData(f) }); let v = {}; try { v = await r.json(); } catch { } if (!r.ok) throw Error(v.error || 'Không thể tải tệp.'); catalog = await api('catalog'); closeModal(); render(); toast('Đã tải tệp bài giảng thành công.'); return }
        if (kind === 'schoolyear-add') { const value = String(b.value || '').trim(), years = JSON.parse(catalog.settings?.schoolYears || '[]'); if (!/^[0-9]{4}-[0-9]{4}$/.test(value) || Number(value.slice(5)) !== Number(value.slice(0, 4)) + 1) throw Error('Nhập năm theo dạng 2027-2028.'); if (!years.includes(value)) years.push(value); await api('admin', { action: 'settings-save', key: 'schoolYears', value: JSON.stringify(years) }); catalog = await api('catalog'); render(); toast('Đã thêm năm học ' + value + '.') }
        if (kind === 'profile') { const r = await api('profile', b); user = r.user; render(); toast('Đã lưu tài khoản.') }
        if (kind === 'academic') { let r = await api('academic', b); user = r.user; if (page === 'login') page = isAdmin() ? 'manage' : 'overview'; render(); toast('Thông tin lớp và năm học đã được cập nhật.') }
        if (kind === 'login' || kind === 'signup') {
            f.setAttribute('aria-busy', 'true');
            const modeButton = $('.portal-switch button');
            if (modeButton) modeButton.disabled = true;
            try {
                const result = await api(kind, b);
                await enterPortal(result.user);
                if (kind === 'signup') toast('Chào mừng bạn đến Ruby Academy!');
            } finally {
                f.removeAttribute('aria-busy');
                if (modeButton) modeButton.disabled = false;
            }
        }
        else if (kind === 'student') { await api('students', b); closeModal(); await loadManage(); toast('Đã tạo tài khoản học viên.') }
        else if (kind === 'newaccount') { await api('admin', { ...b, action: 'user-create' }); closeModal(); await loadManage(); toast('Đã tạo tài khoản.') }
        else if (kind === 'newtest') { await api('tests', b); catalog = await api('catalog'); closeModal(); await loadManage(); toast('Đã tạo đề luyện tập.') }
        else if (kind === 'edittest') { await api('admin', { ...b, action: 'test-save' }); catalog = await api('catalog'); closeModal(); await loadManage(); toast('Đã cập nhật đề.') }
        else if (kind === 'newreward' || kind === 'editreward') { await api('admin', { ...b, action: 'reward-save' }); catalog = await api('catalog'); closeModal(); render(); toast(kind === 'newreward' ? 'Đã thêm phần quà.' : 'Đã cập nhật phần quà.') }
        else if (kind === 'newnotice' || kind === 'editnotice') { await api('admin', { ...b, action: 'announcement-save' }); catalog = await api('catalog'); closeModal(); render(); toast('Đã đăng thông báo.') }
        else if (kind === 'setting') { await api('admin', { action: 'settings-save', key: f.dataset.settingKey, ...b }); catalog = await api('catalog'); render(); toast('Đã lưu cài đặt tổng quan.') }
        else if (kind === 'newlesson') {
            const picked = Array.from(f.querySelector('input[type="file"]')?.files || []);
            const slideText = String(b.slides || '').trim();
            if (!slideText && !picked.length) throw Error('Hãy nhập nội dung slide hoặc chọn ít nhất 1 tệp PDF, PowerPoint, Word hoặc ảnh.');
            const tooBig = picked.find(file => file.size > 26214400);
            if (tooBig) throw Error('Tệp "' + tooBig.name + '" vượt quá giới hạn 25 MB.');
            const created = await api('lessons', { grade: b.grade, level: b.level, title: b.title, slides: slideText, hasFiles: picked.length > 0 });
            let uploaded = 0;
            try {
                for (const file of picked) { await uploadLessonFile(created.id, file); uploaded++; }
            } catch (uploadErr) {
                if (!slideText && uploaded === 0 && created?.id) await api('admin', { action: 'lesson-delete', id: created.id }).catch(() => {});
                throw uploadErr;
            }
            catalog = await api('catalog'); closeModal(); render(); toast(picked.length ? 'Đã lưu bài giảng và tải lên ' + picked.length + ' tệp.' : 'Đã lưu bài giảng dạng slide.');
        }
        else if (kind === 'newvocab') { await api('vocabulary', b); catalog = await api('catalog'); closeModal(); render(); toast('Đã thêm từ vựng.') }
        else if (kind === 'editvocab') { await api('admin', { ...b, action: 'vocab-save' }); catalog = await api('catalog'); closeModal(); render(); toast('Đã cập nhật từ vựng.') }
        else if (kind === 'editlesson') {
            const picked = Array.from(f.querySelector('input[type="file"]')?.files || []);
            const slideText = String(b.slides || '').trim();
            if (!slideText && !picked.length && !lessonFiles(b.id).length) throw Error('Hãy nhập nội dung slide hoặc đính kèm ít nhất 1 tệp tài liệu.');
            await api('admin', { action: 'lesson-save', id: b.id, grade: b.grade, level: b.level, title: b.title, slides: slideText, hasFiles: picked.length > 0 });
            for (const file of picked) await uploadLessonFile(b.id, file);
            catalog = await api('catalog'); closeModal(); render(); toast('Đã cập nhật bài giảng.');
        }
        else if (kind === 'edituser') { const self = b.id === user.id, changedPassword = !!b.password; await api('admin', { ...b, action: 'user-save' }); closeModal(); if (self && changedPassword) { await api('logout', {}); await enterPortal(null); toast('Mật khẩu đã đổi. Đăng nhập lại bằng mật khẩu mới.') } else { await loadManage(); toast('Đã cập nhật tài khoản.') } }
        else if (kind === 'password') { await api('password', b); await enterPortal(null); toast('Đã đổi mật khẩu. Vui lòng đăng nhập lại.') }
        else if (kind === 'quiz') {
            const level = f.dataset.level, draft = saveDraft(f);
            const answers = draft.questions.map((_, i) => Number(b['q' + i]));
            const r = isAdmin() ? await api('check', { level, answers }) : await updateAction('grade', { level, answers, attemptId: draft.attemptId });
            clearDraft(level);
            render();
            if (f.isConnected) showResult(r.result, draft.questions);
            else toast('Đã chấm bài. Kết quả ' + r.result.score + '/' + r.result.total + '.');
        }
    } catch (ex) { if (err) err.textContent = ex.message; else toast(ex.message) } finally { if (submit) submit.disabled = false }
});
function showMaterials(id) {
    const item = catalog.lessons.find(l => l.id === id);
    const attached = lessonFiles(id).map(file => '<div class="attached-file-row"><span>' + esc(file.title) + '</span><button class="secondary" data-delete-file="' + esc(file.id) + '" data-file-lesson="' + esc(id) + '">Xóa tệp</button></div>').join('');
    modal(item.title, attached + '<form data-form="upload"><input type="hidden" name="lessonId" value="' + esc(id) + '">' +
        field('title', 'Tên tài liệu') + '<label class="field">Tệp đính kèm (tối đa 25 MB)<input type="file" name="file" accept="' + acceptedLessonFiles + '" required></label><p class="error" role="alert"></p><button class="blue-button">Thêm tệp</button></form>');
}
function openEditLesson(id) {
    const item = catalog.lessons.find(x => x.id === id); if (!item) return;
    const slides = lessonTextSlides(item).map(s => [s.title, s.body].join('\n')).join('\n---\n');
    const attached = lessonFiles(item.id);
    const attachedHtml = attached.length ? '<div class="attached-file-list"><div class="vocab-filter-label">Tệp đã đính kèm</div>' + attached.map(f => { const info = fileTypeInfo(f.mime, f.title); return '<div class="attached-file-row"><span>' + info.icon + ' <strong>' + esc(f.title) + '</strong> <small class="muted">(' + info.badge + ')</small></span><button type="button" class="secondary admin-mini" data-delete-file="' + esc(f.id) + '" data-file-lesson="' + esc(item.id) + '">Xóa tệp</button></div>' }).join('') + '</div>' : '';
    form('editlesson', teacherGradeField(item.grade || 0) + '<input type="hidden" name="id" value="' + esc(item.id) + '"><label class="field">Cấp độ<select name="level">' + [...catalog.programs, ...catalog.levels].map(x => '<option value="' + esc(x.id) + '" ' + (x.id === item.level ? 'selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' + field('title', 'Tên bài giảng', 'text', 'value="' + esc(item.title) + '"') + attachedHtml + '<label class="field">Thêm tệp mới (PDF, PowerPoint, Word, Ảnh — tối đa 25 MB/tệp)<input type="file" name="files" multiple accept="' + acceptedLessonFiles + '"></label><label class="field">Nội dung slide chữ (không bắt buộc nếu có tệp)<textarea name="slides" rows="8">' + esc(slides) + '</textarea></label>', 'Lưu bài giảng');
}
async function uploadLessonFile(lessonId, file) {
    const fd = new FormData();
    fd.set('lessonId', lessonId);
    fd.set('title', file.name || 'Tài liệu');
    fd.set('file', file);
    const r = await fetch('/api/files', { method: 'POST', body: fd });
    let v; try { v = await r.json(); } catch { v = {}; }
    if (!r.ok) throw Error(v.error || 'Không thể tải tệp ' + (file.name || ''));
    return v;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('.sidebar')?.classList.remove('open'); $('.sidebar-backdrop')?.classList.remove('open'); if (menuOpen) { menuOpen = false; render() } return } if (activeLessonId && $('#modal-root .unit-slide, #modal-root .slide-content, #modal-root .mini-quiz, #modal-root .slide-file-view, #modal-root .doc-card')) { const slides = lessonSlides(catalog.lessons.find(x => x.id === activeLessonId)); if (e.key === 'ArrowRight' && activeLessonSlide < slides.length - 1) { activeLessonSlide++; showLesson(activeLessonId) } else if (e.key === 'ArrowLeft' && activeLessonSlide > 0) { activeLessonSlide--; showLesson(activeLessonId) } return } if (!$('#modal-root').firstChild && page === 'vocabulary' && vocabMode === 'flash' && !e.target.closest?.('input,textarea,select,button')) { if (e.code === 'Space') { e.preventDefault(); flashFlipped = !flashFlipped; render() } else if (e.key === 'ArrowRight' && flashIndex < flashQueue.length) { flashIndex++; flashFlipped = false; render() } else if (e.key === 'ArrowLeft' && flashIndex > 0) { flashIndex--; flashFlipped = false; render() } } });
$('#modal-root').addEventListener('click', e => { if (e.target.classList.contains('modal-overlay')) closeModal() });
function statusPage(message, retry = false) {
    $('#app').innerHTML = `<main class="portal-status" role="status">${portalBrand}
        <p>${esc(message)}</p>${retry ? '<button class="blue-button" data-action="retry">Thử lại</button><button data-action="contact">Liên hệ Ruby</button>' : ''}</main>`;
}

async function enterPortal(account) {
    closeModal();
    user = account;
    authMode = 'login';
    if (!user) {
        page = 'login';
        catalog = manageData = wordSource = null;
        menuOpen = false;
        activeQuizAnswers = {};
        activeQuiz = []; wordQuiz = []; normalizedWords = []; flashQueue = [];
        adminUserSearch = lessonSearch = vocabSearch = '';
        adminGradeFilter = adminYearFilter = vocabTopic = vocabGrade = vocabLevel = lessonStatusFilter = 'all';
        startVocabMode('grid');
        render();
        return;
    }
    statusPage('Đang tải nội dung học tập…');
    try {
        catalog = await api('catalog');
        go(isAdmin() ? 'manage' : 'overview');
    } catch {
        statusPage('Chưa tải được nội dung học tập. Hãy kiểm tra kết nối và thử lại.', true);
    }
}

async function init() {
    applyTheme();
    statusPage('Đang mở Ruby Academy…');
    try {
        const session = await api('me');
        await enterPortal(session.user);
    } catch {
        statusPage('Chưa kết nối được với Ruby Academy. Hãy kiểm tra kết nối và thử lại.', true);
    }
}
init();
