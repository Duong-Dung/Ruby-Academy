import {levels,programs,lessons,retiredLesson,lessonGrade,validLessonAnswers,vocabulary,rewards,publicCatalog,publicQuiz,grade,listeningTest} from './catalog.mjs';
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function passwordHash(password,salt=random()) {
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256);
 return salt+':'+hex(bits);
}
function equal(a,b) { if(a.length!==b.length)return false; let n=0; for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i); return n===0; }
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const now=()=>new Date().toISOString();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const all=async(db,sql,...args)=>(await stmt(db,sql,...args).all()).results??[];
const one=async(db,sql,...args)=>await stmt(db,sql,...args).first();
const run=async(db,sql,...args)=>await stmt(db,sql,...args).run();
function streak(days) {
 const set=new Set(days); let d=new Date(day()+'T12:00:00Z'), n=0;
 if(!set.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);
 while(set.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1);}
 return n;
}
async function profile(db,u) {
 const attendance=(await all(db,'SELECT day FROM attendance WHERE user_id=? ORDER BY day DESC',u.id)).map(x=>x.day);
 const completions=await all(db,'SELECT item,score,created FROM completions WHERE user_id=? ORDER BY created DESC',u.id);
 const redemptions=await all(db,'SELECT id,reward,cost,status,created FROM redemptions WHERE user_id=? ORDER BY created DESC',u.id);
 const attempts=await all(db,'SELECT id,test_id,score,total,created FROM attempts WHERE user_id=? ORDER BY created DESC',u.id);
 const academic=await one(db,'SELECT school_grade,school_year,updated_at FROM student_academic WHERE user_id=?',u.id);
 return {id:u.id,name:u.name,username:u.username,role:u.role,points:u.points,schoolGrade:academic?.school_grade||'',schoolYear:academic?.school_year||'',schoolUpdatedAt:academic?.updated_at||null,attendance,streak:streak(attendance),completions,redemptions,attempts,today:day()};
}
async function identity(db,request) {
 const cookie=request.headers.get('cookie')??'';
 const token=cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('ruby_session='))?.slice(13);
 if(!token)return null;
 return await one(db,'SELECT users.* FROM users JOIN sessions ON users.id=sessions.user_id LEFT JOIN account_archive ar ON ar.user_id=users.id WHERE sessions.token=? AND sessions.expires>? AND ar.user_id IS NULL',await digest(token),Date.now());
}
function requireUser(u,role) {if(!u)fail('Vui lòng đăng nhập.',401); if(role&&u.role!==role)fail('Bạn không có quyền thực hiện thao tác này.',403);}
function textField(v,min,max,label) {if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(label+' không hợp lệ.');return v.trim();}
async function createUser(db,b,role) {
 const name=textField(b.name,2,80,'Họ tên'), username=textField(b.username,3,40,'Tên đăng nhập').toLowerCase();
 if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');
 const password=textField(b.password,8,128,'Mật khẩu');
 if(await one(db,'SELECT id FROM users WHERE username=?',username))fail('Tên đăng nhập đã tồn tại.');
 const academic=validateAcademic(b.schoolGrade,b.schoolYear),academicAt=academic.schoolGrade||academic.schoolYear?now():null;
 const id=random();
 await run(db,'INSERT INTO users(id,name,username,password,role) VALUES(?,?,?,?,?)',id,name,username,await passwordHash(password),role);
 await run(db,'INSERT INTO student_academic(user_id,school_grade,school_year,updated_at) VALUES(?,?,?,?)',id,academic.schoolGrade,academic.schoolYear,academicAt);
 return id;
}
function validateAcademic(gradeValue,yearValue){const schoolGrade=String(gradeValue??'').trim(),schoolYear=String(yearValue??'').trim();if(schoolGrade&&!['not_attending',...Array.from({length:12},(_,i)=>'Lớp '+(i+1))].includes(schoolGrade))fail('Lớp học không hợp lệ.');if(schoolYear&&!/^\d{4}-\d{4}$/.test(schoolYear))fail('Năm học không hợp lệ.');return {schoolGrade,schoolYear}}
async function testRecord(db,id) {return await one(db,'SELECT * FROM practice_tests WHERE id=?',String(id));}
function splitLearningContent(rows){
 const customLessons=[],customVocabulary=[],hiddenVocabulary=[];
 for(const row of rows){let data;try{data=JSON.parse(row.content)}catch{data=null}
  if(data?.type==='vocabulary')customVocabulary.push({id:row.id,level:row.level,word:row.title,...data,type:data.partOfSpeech||'noun'});
  else if(data?.type==='vocabulary_deleted')hiddenVocabulary.push(row.id);
  else customLessons.push(row);
 }
 return {customLessons,customVocabulary,hiddenVocabulary};
}
const uploadTypes={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
const mimeToExt={'application/pdf':'pdf','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','application/vnd.ms-powerpoint':'ppt','application/vnd.openxmlformats-officedocument.presentationml.presentation':'pptx','image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
function resolveUploadType(file){
 const nameExt=String(file?.name||'').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1]||'';
 const ext=mimeToExt[file?.type]||(uploadTypes[nameExt]?(nameExt==='jpeg'?'jpg':nameExt):'');
 if(!ext)fail('Chỉ nhận tệp PDF, Word (.doc, .docx), PowerPoint (.ppt, .pptx) hoặc ảnh (JPG, PNG, WebP).');
 return {ext,mime:uploadTypes[ext]};
}
function parseSlides(value,allowEmpty=false){
 if(value==null||String(value).trim()===''){if(allowEmpty)return [];fail('Nội dung slide không hợp lệ.');}
 if(typeof value!=='string'||value.length>30000)fail('Nội dung slide không hợp lệ.');
 const slides=value.split(/^\s*---\s*$/m).map(block=>block.trim()).filter(Boolean).map(block=>{const [title,...lines]=block.split(/\r?\n/);return {title:title.trim(),body:lines.join('\n').trim()}});
 if(!slides.length||slides.length>30||slides.some(s=>s.title.length<2||s.title.length>120||s.body.length<5||s.body.length>4000))fail('Mỗi slide cần tiêu đề và nội dung từ 5 đến 4.000 ký tự; tối đa 30 slide.');
 return slides;
}
async function gradeFor(db,id,answers) {
 const test=await testRecord(db,id);
 const imported=id===listeningTest.id?listeningTest:null;
 if(!test&&!imported)return grade(id,answers);
 const q=imported?.questions||JSON.parse(test.questions);
 if(!Array.isArray(answers)||answers.length!==q.length||answers.some(a=>!Number.isInteger(a)||a<0||a>2))throw Error('Câu trả lời chưa hợp lệ.');
 return {score:q.filter((v,i)=>v[2]===answers[i]).length,total:q.length,details:q.map((v,i)=>({correct:v[2],chosen:answers[i]}))};
}
function parseQuestions(value) {
 if(typeof value!=='string')fail('Nội dung đề không hợp lệ.');
 const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length||lines.length>100)fail('Mỗi đề cần từ 1 đến 100 câu.');
 return lines.map((line,i)=>{
  const parts=line.split('|').map(s=>s.trim());
  if(parts.length!==5||parts.slice(0,4).some(s=>!s||s.length>500)||!/^[ABC]$/.test(parts[4]))fail('Câu '+(i+1)+' cần đủ câu hỏi, 3 lựa chọn và đáp án A, B hoặc C.');
  return [parts[0],parts.slice(1,4),'ABC'.indexOf(parts[4])];
 });
}
export async function api(request,env) {
 const url=new URL(request.url), db=env.DB;
 try {
  if(!db)fail('Cơ sở dữ liệu chưa được cấu hình.',503);
  if(typeof env.RUBY_ADMIN_PASSWORD==='string'&&env.RUBY_ADMIN_PASSWORD.length>=16&&env.RUBY_ADMIN_PASSWORD.length<=128){
   const rotated=await one(db,"SELECT value FROM site_settings WHERE key='admin_password_rotated'");
   if(!rotated){const admin=await one(db,"SELECT id FROM users WHERE role='teacher' AND id NOT IN (SELECT user_id FROM account_archive) ORDER BY rowid LIMIT 1");if(admin){await db.batch([stmt(db,'UPDATE users SET password=? WHERE id=?',await passwordHash(env.RUBY_ADMIN_PASSWORD),admin.id),stmt(db,'DELETE FROM sessions WHERE user_id=?',admin.id),stmt(db,"INSERT INTO site_settings(key,value) VALUES('admin_password_rotated',?)",now())]);}}
  }
  if(request.method==='POST') {
   const origin=request.headers.get('origin');
   if(origin && origin!==url.origin)fail('Nguồn yêu cầu không hợp lệ.',403);
   if(url.pathname!=='/api/files'&&!(request.headers.get('content-type')??'').includes('application/json'))fail('Yêu cầu không hợp lệ.',415);
  }
  let u=await identity(db,request);
  const path=url.pathname;
  if(request.method==='GET') {
   if(path==='/api/catalog') {
    if(url.searchParams.get('view')==='welcome'){
     const years=await one(db,"SELECT value FROM site_settings WHERE key='schoolYears'");
     return json({levels,settings:{schoolYears:years?.value||'[]'}});
    }
    const split=splitLearningContent(await all(db,'SELECT * FROM lessons ORDER BY rowid'));
    const [rewardOverrides,notices,settingsRows,files]=await Promise.all([all(db,'SELECT * FROM reward_overrides'),all(db,'SELECT * FROM announcements WHERE active=1 ORDER BY created DESC'),all(db,'SELECT key,value FROM site_settings'),all(db,'SELECT id,lesson_id,title,mime FROM lesson_files ORDER BY rowid')]);
    const settings=Object.fromEntries(settingsRows.map(s=>[s.key,s.value]));
    const catalog=publicCatalog(split.customLessons,split.customVocabulary,split.hiddenVocabulary,rewardOverrides.map(r=>({...r,deleted:!!r.deleted})),notices,settings);
    catalog.tests=[{id:listeningTest.id,title:listeningTest.title,level:listeningTest.level,size:listeningTest.items.length,audioCount:listeningTest.items.length,audioUrl:listeningTest.items[0]?.audioUrl},...(await all(db,'SELECT * FROM practice_tests ORDER BY rowid DESC')).map(t=>({id:t.id,title:t.title,level:t.level,size:JSON.parse(t.questions).length}))];
    catalog.files=files.filter(f=>f.lesson_id!==retiredLesson);
    return json({...catalog,storage:'d1',uploadsEnabled:!!env.FILES});
   }
   if(path==='/api/me') {
    const siteSetup=env.RUBY_SITE_BOOTSTRAP==='true' && !!request.headers.get('oai-authenticated-user-id');
    return json({user:u?await profile(db,u):null,setupMode:siteSetup?'site':'code',setupAvailable:(!!env.RUBY_SETUP_CODE||siteSetup) && !(await one(db,"SELECT id FROM users WHERE role='teacher' LIMIT 1"))});
   }
   if(path.startsWith('/api/quiz/')) {
      const id=path.split('/').pop(),q=publicQuiz(id);if(q)return json(q);
      if(id===listeningTest.id)return json(listeningTest.items.map(({question,options,audioUrl,sourceUrl,audioAuthor,audioLicense,audioAttributionUrl})=>({question,options,audioUrl,sourceUrl,audioAuthor,audioLicense,audioAttributionUrl})));
    const test=await testRecord(db,id);if(!test)fail('Không tìm thấy đề.',404);
    return json(JSON.parse(test.questions).map(([question,options])=>({question,options})));
   }
   if(path==='/api/manage') {
    requireUser(u,'teacher');
    const users=await all(db,"SELECT users.id,name,username,role,points,account_archive.archived_at,student_academic.school_grade AS schoolGrade,student_academic.school_year AS schoolYear,student_academic.updated_at AS schoolUpdatedAt FROM users LEFT JOIN account_archive ON account_archive.user_id=users.id LEFT JOIN student_academic ON student_academic.user_id=users.id ORDER BY account_archive.archived_at,role,name");
    const attendance=await all(db,'SELECT user_id,day FROM attendance ORDER BY day DESC');
    const redemptions=await all(db,'SELECT redemptions.*,users.name FROM redemptions JOIN users ON users.id=redemptions.user_id ORDER BY created DESC');
    const attempts=await all(db,'SELECT id,user_id,test_id,score,total,created FROM attempts ORDER BY created DESC');
    const tests=(await all(db,'SELECT id,title,level,questions FROM practice_tests ORDER BY rowid DESC')).map(t=>({...t,questions:JSON.parse(t.questions)}));
    return json({users,attendance,redemptions,attempts,tests});
   }
   if(path.startsWith('/api/files/')) {
    requireUser(u);if(!env.FILES)fail('Kho lưu tệp chưa được bật trên máy chủ này.',503);
    const id=path.split('/').pop();
    const f=await one(db,'SELECT * FROM lesson_files WHERE id=?',id);if(!f||f.lesson_id===retiredLesson)fail('Không tìm thấy tệp.',404);
    const bytes=await env.FILES.get(f.storage_path);if(!bytes)fail('Không tìm thấy tệp trên máy chủ.',404);
    const ext=f.storage_path.split('.').pop()||'bin';
    const baseName=f.title.replace(/[\r\n"\\]/g,' ').trim()||'tai-lieu';
    const fileName=baseName.toLowerCase().endsWith('.'+ext)?baseName:baseName+'.'+ext;
    const asciiName=fileName.replace(/đ/g,'d').replace(/Đ/g,'D').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._ -]/g,'_')||('file.'+ext);
    const isInline=url.searchParams.get('download')!=='1'&&(f.mime==='application/pdf'||f.mime.startsWith('image/'));
    return new Response(bytes,{headers:{'content-type':f.mime,'content-disposition':(isInline?'inline':'attachment')+'; filename="'+asciiName+'"; filename*=UTF-8\'\''+encodeURIComponent(fileName),'x-content-type-options':'nosniff','cache-control':'private, max-age=300'}});
   }
   if(path==='/api/backup') {
    requireUser(u,'teacher');
    const [profiles,attendance,completions,attempts,redemptions,ls,ts,files]=await Promise.all([
     all(db,'SELECT id,name,username,role,points FROM users'),all(db,'SELECT * FROM attendance'),
     all(db,'SELECT * FROM completions'),all(db,'SELECT * FROM attempts'),all(db,'SELECT * FROM redemptions'),
     all(db,'SELECT * FROM lessons'),all(db,'SELECT * FROM practice_tests'),all(db,'SELECT id,lesson_id,title,mime,storage_path,created FROM lesson_files')]);
    const snap={version:1,exported_at:now(),profiles,attendance,completions,attempts:attempts.map(a=>({...a,answers:JSON.parse(a.answers)})),redemptions,lessons:ls,tests:ts.map(t=>({...t,questions:JSON.parse(t.questions)})),files};
    return json(snap,200,{'content-disposition':'attachment; filename="ruby-backup-'+day()+'.json"'});
   }
   return json({error:'Không tìm thấy.'},404);
  }
  if(request.method!=='POST')fail('Phương thức không được hỗ trợ.',405);
  if(path==='/api/files') {
   requireUser(u,'teacher');
   if(!env.FILES)fail('Máy chủ này chưa cấu hình kho lưu tệp. Hãy kết nối Supabase hoặc chạy bằng server Node cục bộ.',503);
   const form=await request.formData(),file=form.get('file'),lessonId=String(form.get('lessonId')||'');
   if(!(file instanceof Blob)||file.size<1||file.size>26214400)fail('Chọn tệp tối đa 25 MB.');
   const {ext,mime}=resolveUploadType(file);
   if(lessonId===retiredLesson)fail('Bài học đã được gỡ.');
   if(!lessons.some(l=>l.id===lessonId)&&!(await one(db,'SELECT id FROM lessons WHERE id=?',lessonId)))fail('Không tìm thấy bài học.');
   const title=textField(String(form.get('title')||file.name||'Tài liệu'),2,120,'Tên tệp');
   const id=crypto.randomUUID(),storagePath=id+'.'+ext;
   await env.FILES.put(storagePath,await file.arrayBuffer());
   try{await run(db,'INSERT INTO lesson_files(id,lesson_id,title,mime,storage_path,created) VALUES(?,?,?,?,?,?)',id,lessonId,title,mime,storagePath,now());}
   catch(e){try{await env.FILES.delete(storagePath)}catch{}throw e}
   return json({ok:true,file:{id,lesson_id:lessonId,title,mime}});
  }
  const raw=await request.text(); if(raw.length>100000)fail('Yêu cầu quá lớn.',413);
  let b; try{b=JSON.parse(raw);}catch{fail('Dữ liệu không hợp lệ.');}
  if(!b||typeof b!=='object')fail('Dữ liệu không hợp lệ.');
  if(path==='/api/signup'){
   const id=await createUser(db,b,'student'),created=await one(db,'SELECT * FROM users WHERE id=?',id),token=random();
   await run(db,'INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)',await digest(token),id,Date.now()+7*86400000);
   return json({user:await profile(db,created)},201,{'set-cookie':'ruby_session='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/setup') {
   const siteSetup=env.RUBY_SITE_BOOTSTRAP==='true' && !!request.headers.get('oai-authenticated-user-id');
   if(!siteSetup && (!env.RUBY_SETUP_CODE || !equal(String(b.code??''),env.RUBY_SETUP_CODE)))fail('Mã thiết lập không đúng.',403);
   if(await one(db,"SELECT id FROM users WHERE role='teacher' LIMIT 1"))fail('Đã có tài khoản giáo viên.');
   await createUser(db,b,'teacher'); return json({ok:true});
  }
  if(path==='/api/login') {
   const username=String(b.username??'').trim().toLowerCase().slice(0,40);
   const rateKey=await digest((request.headers.get('cf-connecting-ip')||'local')+'|'+username);
   const time=Date.now();
   await run(db,'INSERT INTO login_attempts(key,count,reset) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset<=? THEN 1 ELSE count+1 END, reset=CASE WHEN reset<=? THEN excluded.reset ELSE reset END',rateKey,time+900000,time,time);
   const attempts=await one(db,'SELECT count FROM login_attempts WHERE key=?',rateKey);
   if(attempts.count>10)fail('Đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.',429);
   const found=await one(db,'SELECT users.* FROM users LEFT JOIN account_archive ar ON ar.user_id=users.id WHERE users.username=? AND ar.user_id IS NULL',username);
   const pwd=String(b.password??'').slice(0,128);
   if(!found || !equal(await passwordHash(pwd,found.password.split(':')[0]),found.password))fail('Tên đăng nhập hoặc mật khẩu không đúng.',401);
   await run(db,'DELETE FROM login_attempts WHERE key=?',rateKey);
   const token=random(); await run(db,'INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)',await digest(token),found.id,Date.now()+7*86400000);
   return json({user:await profile(db,found)},200,{'set-cookie':'ruby_session='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/logout') {
   const token=(request.headers.get('cookie')??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ruby_session='))?.slice(13);
   if(token)await run(db,'DELETE FROM sessions WHERE token=?',await digest(token));
   return json({ok:true},200,{'set-cookie':'ruby_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/check') {
   if(!publicQuiz(b.level)&&u?.role!=='teacher')fail('Đăng nhập để nộp đề của giáo viên.',401);
   try{return json({result:await gradeFor(db,b.level,b.answers)});}catch(e){fail(e.message);}
  }
  requireUser(u);
  if(path==='/api/academic'){const academic=validateAcademic(b.schoolGrade,b.schoolYear);await run(db,'INSERT INTO student_academic(user_id,school_grade,school_year,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET school_grade=excluded.school_grade,school_year=excluded.school_year,updated_at=excluded.updated_at',u.id,academic.schoolGrade,academic.schoolYear,now());return json({user:await profile(db,await one(db,'SELECT * FROM users WHERE id=?',u.id))});}
  if(path==='/api/profile'){const name=textField(b.name,2,80,'Họ tên'),username=textField(b.username,3,40,'Tên đăng nhập').toLowerCase();if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');if(await one(db,'SELECT id FROM users WHERE username=? AND id<>?',username,u.id))fail('Tên đăng nhập đã tồn tại.');await run(db,'UPDATE users SET name=?,username=? WHERE id=?',name,username,u.id);return json({user:await profile(db,await one(db,'SELECT * FROM users WHERE id=?',u.id))});}
  if(path==='/api/password'){
   if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail('Mật khẩu mới cần từ 8 đến 128 ký tự.');
   if(!equal(await passwordHash(String(b.current||''),u.password.split(':')[0]),u.password))fail('Mật khẩu hiện tại không đúng.',401);
   await db.batch([stmt(db,'UPDATE users SET password=? WHERE id=?',await passwordHash(b.password),u.id),stmt(db,'DELETE FROM sessions WHERE user_id=?',u.id)]);
   return json({ok:true},200,{'set-cookie':'ruby_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path==='/api/students') {requireUser(u,'teacher'); await createUser(db,b,'student'); return json({ok:true});}
  if(path==='/api/admin') {
   requireUser(u,'teacher'); const action=String(b.action||'');
   if(action==='user-create'){const role=String(b.role||'student');if(!['student','teacher'].includes(role))fail('Vai trò không hợp lệ.');await createUser(db,b,role);return json({ok:true});}
   if(action==='user-save') {
    const id=textField(b.id,1,100,'Tài khoản'),name=textField(b.name,2,80,'Họ tên'),username=textField(b.username,3,40,'Tên đăng nhập').toLowerCase(),role=String(b.role||'student'),points=Number(b.points);
    if(!/^[a-z0-9._-]+$/.test(username)||!['student','teacher'].includes(role)||!Number.isInteger(points)||points<0||points>1000000)fail('Thông tin tài khoản không hợp lệ.');
    const target=await one(db,'SELECT * FROM users WHERE id=?',id);if(!target)fail('Không tìm thấy tài khoản.',404);
    if(await one(db,'SELECT id FROM users WHERE username=? AND id<>?',username,id))fail('Tên đăng nhập đã tồn tại.');
    if(target.role==='teacher'&&role!=='teacher'&&(await one(db,"SELECT COUNT(*) AS n FROM users WHERE role='teacher' AND id NOT IN (SELECT user_id FROM account_archive)")).n<=1)fail('Không thể hạ quyền giáo viên cuối cùng.');
    await run(db,'UPDATE users SET name=?,username=?,role=?,points=? WHERE id=?',name,username,role,points,id);
    const academic=validateAcademic(b.schoolGrade,b.schoolYear);await run(db,'INSERT INTO student_academic(user_id,school_grade,school_year,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET school_grade=excluded.school_grade,school_year=excluded.school_year,updated_at=excluded.updated_at',id,academic.schoolGrade,academic.schoolYear,now());
    if(typeof b.password==='string'&&b.password){if(b.password.length<8||b.password.length>128)fail('Mật khẩu cần từ 8 đến 128 ký tự.');await run(db,'UPDATE users SET password=? WHERE id=?',await passwordHash(b.password),id);await run(db,'DELETE FROM sessions WHERE user_id=?',id);}
    return json({ok:true});
   }
   if(action==='user-delete') {const id=textField(b.id,1,100,'Tài khoản'),target=await one(db,'SELECT role FROM users WHERE id=?',id);if(!target)fail('Không tìm thấy tài khoản.',404);if(id===u.id)fail('Không thể lưu trữ tài khoản đang đăng nhập.');if(target.role==='teacher'&&(await one(db,"SELECT COUNT(*) AS n FROM users WHERE role='teacher' AND id NOT IN (SELECT user_id FROM account_archive)")).n<=1)fail('Không thể lưu trữ quản trị viên cuối cùng.');await run(db,'INSERT OR REPLACE INTO account_archive(user_id,archived_at) VALUES(?,?)',id,now());await run(db,'DELETE FROM sessions WHERE user_id=?',id);return json({ok:true});}
   if(action==='user-restore'){const id=textField(b.id,1,100,'Tài khoản');if(!await one(db,'SELECT id FROM users WHERE id=?',id))fail('Không tìm thấy tài khoản đã lưu trữ.',404);await run(db,'DELETE FROM account_archive WHERE user_id=?',id);return json({ok:true});}
   if(action==='vocab-delete') {
    const id=textField(b.id,1,100,'Từ vựng');
    await run(db,'INSERT INTO lessons(id,level,title,content) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content',id,String(b.level||'starters'),String(b.word||id),JSON.stringify({type:'vocabulary_deleted'}));return json({ok:true});
   }
   if(action==='vocab-save') {
    const id=textField(b.id,1,100,'Từ vựng'),level=String(b.level||'');if(![...levels,...programs].some(x=>x.id===level))fail('Cấp độ không hợp lệ.');
    const word=textField(b.word,2,60,'Từ vựng'),partOfSpeech=textField(b.partOfSpeech,2,40,'Loại từ'),meaningVi=textField(b.meaningVi,1,160,'Nghĩa tiếng Việt'),optional=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
    const content={type:'vocabulary',partOfSpeech,meaningVi,definitionEn:optional(b.definitionEn,600),exampleEn:optional(b.exampleEn,300),exampleVi:optional(b.exampleVi,300),ipa:optional(b.ipa,50),topic:optional(b.topic,60)||'Khác',emoji:optional(b.emoji,12)||'📘',audioUrl:optional(b.audioUrl,500)};
    await run(db,'INSERT INTO lessons(id,level,title,content) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET level=excluded.level,title=excluded.title,content=excluded.content',id,level,word,JSON.stringify(content));return json({ok:true});
   }
   if(action==='file-delete'){const id=textField(b.id,1,100,'Tệp');const f=await one(db,'SELECT * FROM lesson_files WHERE id=?',id);if(!f)fail('Không tìm thấy tệp.',404);await run(db,'DELETE FROM lesson_files WHERE id=?',id);try{await env.FILES?.delete(f.storage_path)}catch{}return json({ok:true});}
   if(['lesson-delete','lesson-save'].includes(action)&&(b.id===retiredLesson||lessons.some(l=>l.id===b.id)))fail('Bài học này không thể chỉnh sửa trực tiếp.');
   if(action==='lesson-delete'){const id=textField(b.id,1,100,'Bài giảng');const attached=await all(db,'SELECT id,storage_path FROM lesson_files WHERE lesson_id=?',id);await run(db,'DELETE FROM lesson_files WHERE lesson_id=?',id);await run(db,'DELETE FROM lessons WHERE id=?',id);for(const f of attached){try{await env.FILES?.delete(f.storage_path)}catch{}}return json({ok:true});}
   if(action==='lesson-save') {const id=textField(b.id,1,100,'Bài giảng'),level=String(b.level||'');if(![...levels,...programs].some(x=>x.id===level))fail('Cấp độ không hợp lệ.');const existingFiles=await all(db,'SELECT id FROM lesson_files WHERE lesson_id=?',id);const slides=parseSlides(b.slides,Boolean(b.hasFiles)||existingFiles.length>0);await run(db,'UPDATE lessons SET level=?,title=?,content=? WHERE id=?',level,textField(b.title,2,100,'Tiêu đề'),JSON.stringify({type:'slides',grade:lessonGrade(b.grade),slides}),id);return json({ok:true});}
   if(action==='test-delete'){await run(db,'DELETE FROM practice_tests WHERE id=?',textField(b.id,1,100,'Đề'));return json({ok:true});}
   if(action==='test-save'){const id=textField(b.id,1,100,'Đề'),level=String(b.level||'');if(!levels.some(x=>x.id===level))fail('Cấp độ không hợp lệ.');await run(db,'UPDATE practice_tests SET title=?,level=?,questions=? WHERE id=?',textField(b.title,3,100,'Tên đề'),level,JSON.stringify(parseQuestions(b.questions)),id);return json({ok:true});}
   if(action==='reward-save'||action==='reward-delete'){const id=textField(b.id,2,80,'Mã quà');if(action==='reward-delete'){await run(db,'INSERT INTO reward_overrides(id,name,cost,icon,deleted) VALUES(?,?,? ,?,1) ON CONFLICT(id) DO UPDATE SET deleted=1',id,String(b.name||id),Math.max(1,Number(b.cost)||1),String(b.icon||'gift'));return json({ok:true})}const name=textField(b.name,2,100,'Tên quà'),cost=Number(b.cost),iconName=textField(b.icon||'gift',2,30,'Biểu tượng');if(!Number.isInteger(cost)||cost<1||cost>1000000)fail('Điểm đổi quà không hợp lệ.');await run(db,'INSERT INTO reward_overrides(id,name,cost,icon,deleted) VALUES(?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET name=excluded.name,cost=excluded.cost,icon=excluded.icon,deleted=0',id,name,cost,iconName);return json({ok:true})}
   if(action==='announcement-save'){const id=textField(b.id||random(),8,100,'Thông báo'),title=textField(b.title,2,120,'Tiêu đề'),body=textField(b.body,2,2000,'Nội dung');await run(db,'INSERT INTO announcements(id,title,body,created,active) VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,active=1',id,title,body,now());return json({ok:true})}
   if(action==='announcement-delete'){await run(db,'UPDATE announcements SET active=0 WHERE id=?',textField(b.id,8,100,'Thông báo'));return json({ok:true})}
   if(action==='settings-save'){const key=String(b.key||'');if(key==='schoolYears'){let years;try{years=JSON.parse(String(b.value||'[]'))}catch{fail('Danh sách năm học không hợp lệ.')}if(!Array.isArray(years)||years.length>100||years.some(y=>typeof y!=='string'||!/^\d{4}-\d{4}$/.test(y)||Number(y.slice(5))!==Number(y.slice(0,4))+1))fail('Danh sách năm học không hợp lệ.');const value=JSON.stringify([...new Set(years)]);await run(db,'INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,value);return json({ok:true})}if(!['overviewTitle','overviewDescription'].includes(key))fail('Cài đặt không hợp lệ.');const value=textField(b.value,2,220,'Nội dung');await run(db,'INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,value);return json({ok:true})}
   fail('Thao tác quản trị không hợp lệ.');
  }
  if(path==='/api/vocab-review') {
   requireUser(u);const id=textField(b.id,3,100,'Từ vựng'),status=String(b.status||'');if(!['again','unsure','mastered'].includes(status))fail('Trạng thái ôn tập không hợp lệ.');
   let exists=publicCatalog().vocabulary.some(v=>v.id===id);if(!exists){const row=await one(db,'SELECT content FROM lessons WHERE id=?',id);try{exists=JSON.parse(row?.content||'{}').type==='vocabulary'}catch{}}
   if(!exists)fail('Không tìm thấy từ vựng.',404);
   const item='vocab:'+id,ts=now();
   let awarded=false;
   if(status==='mastered'){
    const res=await db.batch([
     stmt(db,'INSERT OR IGNORE INTO completions(user_id,item,score,created) VALUES(?,?,2,?)',u.id,item,ts),
     stmt(db,'UPDATE users SET points=points+2 WHERE id=? AND changes()=1',u.id),
     stmt(db,'UPDATE completions SET score=2, created=? WHERE user_id=? AND item=? AND score<2',ts,u.id,item),
     stmt(db,'UPDATE users SET points=points+2 WHERE id=? AND changes()=1',u.id),
     stmt(db,'UPDATE completions SET score=12, created=? WHERE user_id=? AND item=? AND score>=10',ts,u.id,item)
    ]);
    awarded=Boolean(res[1]?.meta?.changes||res[3]?.meta?.changes);
   }else{
    const base=({again:0,unsure:1})[status];
    await run(db,'INSERT INTO completions(user_id,item,score,created) VALUES(?,?,?,?) ON CONFLICT(user_id,item) DO UPDATE SET score=CASE WHEN score=2 OR score>=10 THEN ?+10 ELSE ? END, created=excluded.created',u.id,item,base,ts,base,base);
   }
   return json({user:await profile(db,await one(db,'SELECT * FROM users WHERE id=?',u.id)),awarded});
  }
  if(path==='/api/lessons') {
   requireUser(u,'teacher'); if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');
   const slides=parseSlides(b.slides,Boolean(b.hasFiles));
   const id=random();
   await run(db,'INSERT INTO lessons(id,level,title,content) VALUES(?,?,?,?)',id,b.level,textField(b.title,2,100,'Tiêu đề'),JSON.stringify({type:'slides',grade:lessonGrade(b.grade),slides}));
   return json({ok:true,id});
  }
  if(path==='/api/vocabulary') {
   requireUser(u,'teacher');if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');
   const word=textField(b.word,2,60,'Từ vựng'),partOfSpeech=textField(b.partOfSpeech,2,40,'Loại từ'),meaningVi=textField(b.meaningVi,2,160,'Nghĩa tiếng Việt'),definitionEn=textField(b.definitionEn,8,600,'Giải thích tiếng Anh'),exampleEn=textField(b.exampleEn,5,300,'Ví dụ tiếng Anh'),exampleVi=textField(b.exampleVi,5,300,'Dịch ví dụ');
   const optional=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
   await run(db,'INSERT INTO lessons(id,level,title,content) VALUES(?,?,?,?)',random(),b.level,word,JSON.stringify({type:'vocabulary',partOfSpeech,meaningVi,definitionEn,exampleEn,exampleVi,ipa:optional(b.ipa,50),topic:optional(b.topic,60)||'Khác',emoji:optional(b.emoji,12)||'📘',memoryTip:optional(b.memoryTip,300),synonym:optional(b.synonym,80),antonym:optional(b.antonym,80)}));
   return json({ok:true});
  }
  if(path==='/api/tests') {
   requireUser(u,'teacher');if(!levels.some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');
   const questions=parseQuestions(b.questions);
   await run(db,'INSERT INTO practice_tests(id,title,level,questions) VALUES(?,?,?,?)',random(),textField(b.title,3,100,'Tên đề'),b.level,JSON.stringify(questions));
   return json({ok:true});
  }
  if(path==='/api/review') {
   requireUser(u,'teacher'); if(!['approved','rejected'].includes(b.status))fail('Trạng thái không hợp lệ.');
   const r=await one(db,"SELECT * FROM redemptions WHERE id=? AND status='pending'",String(b.id));
   if(!r)fail('Yêu cầu đã được xử lý.');
   if(b.status==='rejected')await db.batch([
    stmt(db,"UPDATE redemptions SET status='rejected' WHERE id=? AND status='pending'",r.id),
    stmt(db,'UPDATE users SET points=points+? WHERE id=? AND changes()=1',r.cost,r.user_id)]);
   else await run(db,"UPDATE redemptions SET status='approved' WHERE id=? AND status='pending'",r.id);
   return json({ok:true});
  }
  requireUser(u,'student');
  if(path==='/api/attendance') {
   await db.batch([stmt(db,'INSERT OR IGNORE INTO attendance(user_id,day) VALUES(?,?)',u.id,day()),
    stmt(db,'UPDATE users SET points=points+5 WHERE id=? AND changes()=1',u.id)]);
  } else if(path==='/api/complete' || path==='/api/grade') {
   let item,score;
   if(path==='/api/complete') {
    const builtIn=lessons.find(l=>l.id===b.id);
    if(b.id===retiredLesson)fail('Bài học đã được gỡ.');
    if(builtIn){
     if(!validLessonAnswers(builtIn,b.answers))fail('Hãy trả lời đúng các câu hỏi cuối bài.');
    }else{
     const row=await one(db,'SELECT id,content FROM lessons WHERE id=?',String(b.id));
     if(!row||!splitLearningContent([row]).customLessons.length)fail('Không tìm thấy bài học.');
    }
    item='lesson:'+b.id;score=1;
   } else {
    let result;try{result=await gradeFor(db,b.level,b.answers);}catch(e){fail(e.message);}
    const attemptId=typeof b.attemptId==='string'&&/^[0-9a-f-]{36}$/i.test(b.attemptId)?b.attemptId:crypto.randomUUID();
    await run(db,'INSERT OR IGNORE INTO attempts(id,user_id,test_id,answers,score,total,created) VALUES(?,?,?,?,?,?,?)',attemptId,u.id,b.level,JSON.stringify(b.answers),result.score,result.total,now());
    const saved=await one(db,'SELECT * FROM attempts WHERE id=?',attemptId);
    if(saved.user_id!==u.id||saved.test_id!==b.level)fail('Mã bài làm không hợp lệ.');
    result=await gradeFor(db,b.level,JSON.parse(saved.answers));
    item='quiz:'+b.level;score=result.score;
    await db.batch([stmt(db,'INSERT OR IGNORE INTO completions(user_id,item,score,created) VALUES(?,?,?,?)',u.id,item,score,now()),
      stmt(db,'UPDATE users SET points=points+10 WHERE id=? AND changes()=1',u.id)]);
    u=await one(db,'SELECT * FROM users WHERE id=?',u.id);
    return json({result,user:await profile(db,u)});
   }
   await db.batch([stmt(db,'INSERT OR IGNORE INTO completions(user_id,item,score,created) VALUES(?,?,?,?)',u.id,item,score,now()),
    stmt(db,'UPDATE users SET points=points+10 WHERE id=? AND changes()=1',u.id)]);
  } else if(path==='/api/redeem') {
   const overrides=await all(db,'SELECT * FROM reward_overrides');const reward=publicCatalog([],[],[],overrides.map(r=>({...r,deleted:!!r.deleted}))).rewards.find(x=>x.id===b.id); if(!reward)fail('Không tìm thấy quà.');
   const id=random();
   const result=await db.batch([stmt(db,'UPDATE users SET points=points-? WHERE id=? AND points>=?',reward.cost,u.id,reward.cost),
    stmt(db,"INSERT INTO redemptions(id,user_id,reward,cost,status,created) SELECT ?,?,?,?,'pending',? WHERE changes()=1",id,u.id,reward.id,reward.cost,now())]);
   if(!result[0].meta?.changes)fail('Bạn chưa đủ điểm Ruby.');
  } else fail('Không tìm thấy thao tác.',404);
  u=await one(db,'SELECT * FROM users WHERE id=?',u.id); return json({user:await profile(db,u)});
 } catch(e) {return json({error:e.status?e.message:'Có lỗi khi xử lý yêu cầu.'},e.status??500);}
}
