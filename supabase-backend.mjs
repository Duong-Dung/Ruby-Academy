import {levels,programs,lessons,retiredLesson,lessonGrade,validLessonAnswers,vocabulary,rewards,publicCatalog,publicQuiz,grade,listeningTest} from './catalog.mjs';
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const field=(v,min,max,label)=>{if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(label+' không hợp lệ.');return v.trim()};
function equal(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const cookie=request=>(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ruby_session='))?.slice(13);
const cookieHeader=(token,url,age)=>'ruby_session='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+age+(url.protocol==='https:'?'; Secure':'');
const emailFor=username=>username+'@accounts.ruby.example.com';
const encodePath=p=>p.split('/').map(encodeURIComponent).join('/');
function client(env) {
 const base=String(env.SUPABASE_URL||'').replace(/\/$/,'');
 if(!/^https:\/\/[a-z0-9.-]+$/i.test(base)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base))fail('Supabase chưa được cấu hình.',503);
 const secret=env.SUPABASE_SERVICE_ROLE_KEY, publicKey=env.SUPABASE_ANON_KEY;
 if(!secret||!publicKey)fail('Thiếu khóa Supabase phía máy chủ.',503);
 async function call(path,{method='GET',body,headers={},auth='service',raw=false}={}) {
  const key=auth==='public'?publicKey:secret;
  const h={apikey:key,...(key.startsWith('eyJ')?{authorization:'Bearer '+key}:{}),...headers};
  if(body!==undefined && !(body instanceof ArrayBuffer) && !ArrayBuffer.isView(body) && !(body instanceof Blob)) {h['content-type']='application/json';body=JSON.stringify(body)}
  const r=await fetch(base+path,{method,headers:h,body});
  if(!r.ok){const e=Error('Supabase không xử lý được yêu cầu.');e.status=r.status;throw e}
  if(raw)return r;
  const text=await r.text();return text?JSON.parse(text):null;
 }
 const query=(table,params={})=>'/rest/v1/'+table+'?'+new URLSearchParams(params);
 const rows=(table,params)=>call(query(table,params));
 const first=async(table,params)=>{const r=await rows(table,{...params,limit:'1'});return r[0]||null};
 const insert=(table,body)=>call('/rest/v1/'+table,{method:'POST',body,headers:{Prefer:'return=representation'}});
 const remove=(table,params)=>call(query(table,params),{method:'DELETE'});
 const rpc=(name,body)=>call('/rest/v1/rpc/'+name,{method:'POST',body});
 return {base,call,rows,first,insert,remove,rpc};
}
async function identity(db,request) {
 const token=cookie(request);if(!token)return null;
 const s=await db.first('ruby_sessions',{token:'eq.'+await digest(token),expires:'gt.'+new Date().toISOString()});
 if(!s||await db.first('ruby_account_archive',{user_id:'eq.'+s.user_id}))return null;
 return await db.first('ruby_profiles',{id:'eq.'+s.user_id});
}
function requireUser(u,role){if(!u)fail('Vui lòng đăng nhập.',401);if(role&&u.role!==role)fail('Bạn không có quyền thực hiện thao tác này.',403)}
async function all(db,table,params={}) {
 const result=[];for(let offset=0;;offset+=500){const page=await db.rows(table,{...params,limit:'500',offset:String(offset)});result.push(...page);if(page.length<500)return result}
}
function streak(days){const set=new Set(days);let d=new Date(today()+'T12:00:00Z'),n=0;if(!set.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);while(set.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1)}return n}
async function profile(db,u) {
 const f={user_id:'eq.'+u.id};
 const [a,c,r,attempts,academic]=await Promise.all([all(db,'ruby_attendance',{...f,order:'day.desc'}),all(db,'ruby_completions',f),all(db,'ruby_redemptions',{...f,order:'created.desc'}),all(db,'ruby_attempts',{...f,select:'id,test_id,score,total,created',order:'created.desc'}),db.first('ruby_student_academic',f)]);
 const attendance=a.map(x=>x.day);
 return {id:u.id,name:u.name,username:u.username,role:u.role,points:u.points,schoolGrade:academic?.school_grade||'',schoolYear:academic?.school_year||'',schoolUpdatedAt:academic?.updated_at||null,attendance,streak:streak(attendance),completions:c,redemptions:r,attempts,today:today()};
}
async function createUser(db,b,role) {
 const name=field(b.name,2,80,'Họ tên'),username=field(b.username,3,40,'Tên đăng nhập').toLowerCase(),password=b.password;
 if(typeof password!=='string'||password.length<8||password.length>128)fail('Mật khẩu cần từ 8 đến 128 ký tự.');
 if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');
 if(await db.first('ruby_profiles',{username:'eq.'+username}))fail('Tên đăng nhập đã tồn tại.');
 let created;
 try{created=await db.call('/auth/v1/admin/users',{method:'POST',body:{email:emailFor(username),password,email_confirm:true}})}catch{fail('Không thể tạo tài khoản. Tên đăng nhập có thể đã tồn tại.')}
 const id=created.id||created.user?.id;if(!id)fail('Không nhận được tài khoản Supabase.',502);
 try{const academic=validateAcademic(b.schoolGrade,b.schoolYear);await db.insert('ruby_profiles',{id,name,username,role});await db.insert('ruby_student_academic',{user_id:id,school_grade:academic.schoolGrade,school_year:academic.schoolYear,updated_at:academic.schoolGrade||academic.schoolYear?new Date().toISOString():null})}
 catch(e){try{await db.call('/auth/v1/admin/users/'+id,{method:'DELETE'})}catch{}fail('Không thể lưu hồ sơ tài khoản.')}
 return id;
}
function validateAcademic(gradeValue,yearValue){const schoolGrade=String(gradeValue??'').trim(),schoolYear=String(yearValue??'').trim();if(schoolGrade&&!['not_attending',...Array.from({length:12},(_,i)=>'Lớp '+(i+1))].includes(schoolGrade))fail('Lớp học không hợp lệ.');if(schoolYear&&!/^\d{4}-\d{4}$/.test(schoolYear))fail('Năm học không hợp lệ.');return {schoolGrade,schoolYear}}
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
function parseQuestions(value) {
 if(typeof value!=='string')fail('Nội dung đề không hợp lệ.');
 const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length||lines.length>100)fail('Mỗi đề cần từ 1 đến 100 câu.');
 return lines.map((line,i)=>{const p=line.split('|').map(s=>s.trim());if(p.length!==5||p.slice(0,4).some(s=>!s||s.length>500)||!/^[ABC]$/.test(p[4]))fail('Câu '+(i+1)+' cần đủ 3 lựa chọn và đáp án A, B hoặc C.');return [p[0],p.slice(1,4),'ABC'.indexOf(p[4])]} );
}
async function testQuestions(db,id) {
 const builtin=publicQuiz(id);if(builtin)return builtin;
 if(id===listeningTest.id)return listeningTest.items.map(({question,options,audioUrl,sourceUrl,audioAuthor,audioLicense,audioAttributionUrl})=>({question,options,audioUrl,sourceUrl,audioAuthor,audioLicense,audioAttributionUrl}));
 const t=await db.first('ruby_tests',{id:'eq.'+id});if(!t)fail('Không tìm thấy đề.',404);
 return t.questions.map(([question,options])=>({question,options}));
}
async function gradeTest(db,id,answers) {
 const t=await db.first('ruby_tests',{id:'eq.'+id});
 const imported=id===listeningTest.id?listeningTest:null;
 if(!t&&!imported){try{return grade(id,answers)}catch(e){fail(e.message)}}
 const q=imported?.questions||t.questions;
 if(!Array.isArray(answers)||answers.length!==q.length||answers.some(a=>!Number.isInteger(a)||a<0||a>2))fail('Câu trả lời chưa hợp lệ.');
 return {score:q.filter((v,i)=>v[2]===answers[i]).length,total:q.length,details:q.map((v,i)=>({correct:v[2],chosen:answers[i]}))};
}
function csvCell(v){let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
export function snapshotCsv(s) {
 const names=new Map(s.profiles.map(p=>[p.id,p]));
 const rows=[['Tên học viên','Tên đăng nhập','Đề','Điểm đúng','Tổng câu','Thời gian']];
 for(const a of s.attempts){const p=names.get(a.user_id);rows.push([p?.name,p?.username,a.test_id,a.score,a.total,a.created])}
 return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
export async function supabaseApi(request,env) {
 const url=new URL(request.url),path=url.pathname;
 try{
  const db=client(env);
  if(request.method==='POST'){
   const origin=request.headers.get('origin');if(origin&&origin!==url.origin)fail('Nguồn yêu cầu không hợp lệ.',403);
   if(Number(request.headers.get('content-length')||0)>30000000)fail('Tệp quá lớn.',413);
   if(path!=='/api/files'&&!(request.headers.get('content-type')||'').includes('application/json'))fail('Yêu cầu không hợp lệ.',415);
  }
  const u=await identity(db,request);
  if(request.method==='GET'){
   if(path==='/api/me')return json({user:u?await profile(db,u):null,setupMode:'code',setupAvailable:!!env.RUBY_SETUP_CODE&&!(await db.first('ruby_profiles',{role:'eq.teacher'})),storage:'supabase'});
   if(path==='/api/catalog'){
    if(url.searchParams.get('view')==='welcome'){
     const years=await db.first('ruby_site_settings',{select:'value',key:'eq.schoolYears'});
     return json({levels,settings:{schoolYears:years?.value||'[]'}});
    }
    const [ls,ts,files]=await Promise.all([all(db,'ruby_lessons'),all(db,'ruby_tests'),all(db,'ruby_files')]);
    const split=splitLearningContent(ls);
    const [rewardOverrides,notices,settingsRows]=await Promise.all([all(db,'ruby_reward_overrides'),all(db,'ruby_announcements',{active:'eq.true',order:'created.desc'}),all(db,'ruby_site_settings')]);
    const settings=Object.fromEntries(settingsRows.map(s=>[s.key,s.value]));
    return json({...publicCatalog(split.customLessons,split.customVocabulary,split.hiddenVocabulary,rewardOverrides,notices,settings),tests:[{id:listeningTest.id,title:listeningTest.title,level:listeningTest.level,size:listeningTest.items.length,audioCount:listeningTest.items.length,audioUrl:listeningTest.items[0]?.audioUrl},...ts.map(t=>({id:t.id,title:t.title,level:t.level,size:t.questions.length}))],files:files.filter(f=>f.lesson_id!==retiredLesson).map(f=>({id:f.id,lesson_id:f.lesson_id,title:f.title,mime:f.mime})),storage:'supabase',uploadsEnabled:true});
   }
   if(path.startsWith('/api/quiz/'))return json(await testQuestions(db,path.split('/').pop()));
   if(path==='/api/manage'){
    requireUser(u,'teacher');
    const [users,attendance,rs,attempts,tests,archives,academic]=await Promise.all([all(db,'ruby_profiles',{select:'id,name,username,role,points',order:'role.asc,name.asc'}),all(db,'ruby_attendance'),all(db,'ruby_redemptions',{order:'created.desc'}),all(db,'ruby_attempts',{select:'id,user_id,test_id,score,total,created',order:'created.desc'}),all(db,'ruby_tests',{select:'id,title,level,questions',order:'title.asc'}),all(db,'ruby_account_archive'),all(db,'ruby_student_academic')]);
    const academics=new Map(academic.map(a=>[a.user_id,a]));for(const p of users){const a=academics.get(p.id);p.schoolGrade=a?.school_grade||'';p.schoolYear=a?.school_year||'';p.schoolUpdatedAt=a?.updated_at||null}
    const archived=new Map(archives.map(a=>[a.user_id,a.archived_at]));for(const p of users)p.archived_at=archived.get(p.id)||null;
    const names=new Map(users.map(p=>[p.id,p.name]));
    return json({users,attendance,redemptions:rs.map(r=>({...r,name:names.get(r.user_id)})),attempts,tests});
   }
   if(path==='/api/backup'){
    requireUser(u,'teacher');const snap=await db.rpc('ruby_backup_snapshot',{});
    const csv=url.searchParams.get('format')==='csv',body=csv?snapshotCsv(snap):JSON.stringify(snap,null,2);
    return new Response(body,{headers:{'content-type':csv?'text/csv; charset=utf-8':'application/json; charset=utf-8','content-disposition':'attachment; filename="ruby-backup-'+today()+'.'+(csv?'csv':'json')+'"','cache-control':'no-store'}});
   }
   if(path.startsWith('/api/files/')){
    requireUser(u);const id=path.split('/').pop();if(!uuid(id))fail('Không tìm thấy tệp.',404);
    const f=await db.first('ruby_files',{id:'eq.'+id});if(!f||f.lesson_id===retiredLesson)fail('Không tìm thấy tệp.',404);
    const signed=await db.call('/storage/v1/object/sign/ruby-materials/'+encodePath(f.storage_path),{method:'POST',body:{expiresIn:300}});
    const link=signed.signedURL||signed.signedUrl;if(!link)fail('Không thể mở tệp.',502);
    let target=link.startsWith('https://')?link:db.base+'/storage/v1'+(link.startsWith('/')?link:'/'+link);
    if(url.searchParams.get('download')==='1')target+=(target.includes('?')?'&':'?')+'download='+encodeURIComponent(f.title);
    return new Response(null,{status:302,headers:{location:target,'cache-control':'no-store'}});
   }
   return json({error:'Không tìm thấy.'},404);
  }
  if(request.method!=='POST')fail('Phương thức không được hỗ trợ.',405);
  if(path==='/api/files'){
   requireUser(u,'teacher');const form=await request.formData(),file=form.get('file'),lessonId=String(form.get('lessonId')||'');
   if(!(file instanceof Blob)||file.size<1||file.size>26214400)fail('Chọn tệp tối đa 25 MB.');
   const {ext,mime}=resolveUploadType(file);
   if(lessonId===retiredLesson)fail('Bài học đã được gỡ.');
   if(!lessons.some(l=>l.id===lessonId)&&!(await db.first('ruby_lessons',{id:'eq.'+lessonId})))fail('Không tìm thấy bài học.');
   const title=field(String(form.get('title')||file.name||'Tài liệu'),2,120,'Tên tệp'),storagePath=crypto.randomUUID()+'.'+ext;
   await db.call('/storage/v1/object/ruby-materials/'+storagePath,{method:'POST',body:await file.arrayBuffer(),headers:{'content-type':mime}});
   let created;
   try{created=await db.insert('ruby_files',{lesson_id:lessonId,title,mime,storage_path:storagePath})}
   catch(e){try{await db.call('/storage/v1/object/ruby-materials',{method:'DELETE',body:{prefixes:[storagePath]}})}catch{}throw e}
   const row=Array.isArray(created)?created[0]:created;
   return json({ok:true,file:row?{id:row.id,lesson_id:row.lesson_id,title:row.title,mime:row.mime}:null});
  }
  const raw=await request.text();if(raw.length>100000)fail('Yêu cầu quá lớn.',413);
  let b;try{b=JSON.parse(raw)}catch{fail('Dữ liệu không hợp lệ.')}if(!b||typeof b!=='object')fail('Dữ liệu không hợp lệ.');
  if(path==='/api/signup'){
   const id=await createUser(db,b,'student'),p=await db.first('ruby_profiles',{id:'eq.'+id}),token=random();
   await db.insert('ruby_sessions',{token:await digest(token),user_id:id,expires:new Date(Date.now()+7*86400000).toISOString()});
   return json({user:await profile(db,p)},201,{'set-cookie':cookieHeader(token,url,604800)});
  }
  if(path==='/api/setup'){
   if(!env.RUBY_SETUP_CODE||!equal(String(b.code||''),env.RUBY_SETUP_CODE))fail('Mã thiết lập không đúng.',403);
   if(await db.first('ruby_profiles',{role:'eq.teacher'}))fail('Đã có tài khoản giáo viên.');
   await createUser(db,b,'teacher');return json({ok:true});
  }
  if(path==='/api/login'){
   const username=String(b.username||'').trim().toLowerCase().slice(0,40),password=String(b.password||'').slice(0,128);
   if(!/^[a-z0-9._-]{3,40}$/.test(username))fail('Tên đăng nhập hoặc mật khẩu không đúng.',401);
   const p=await db.first('ruby_profiles',{username:'eq.'+username});if(!p||await db.first('ruby_account_archive',{user_id:'eq.'+p.id}))fail('Tài khoản đang được lưu trữ hoặc thông tin đăng nhập không đúng.',401);
   try{await db.call('/auth/v1/token?grant_type=password',{method:'POST',auth:'public',body:{email:emailFor(username),password}})}catch(e){if(e.status===429)fail('Thử lại sau ít phút.',429);fail('Tên đăng nhập hoặc mật khẩu không đúng.',401)}
   const token=random();await db.insert('ruby_sessions',{token:await digest(token),user_id:p.id,expires:new Date(Date.now()+7*86400000).toISOString()});
   return json({user:await profile(db,p)},200,{'set-cookie':cookieHeader(token,url,604800)});
  }
  if(path==='/api/logout'){const token=cookie(request);if(token)await db.remove('ruby_sessions',{token:'eq.'+await digest(token)});return json({ok:true},200,{'set-cookie':cookieHeader('',url,0)})}
  if(path==='/api/check'){if(!publicQuiz(b.level)&&u?.role!=='teacher')fail('Đăng nhập để nộp đề của giáo viên.',401);return json({result:await gradeTest(db,b.level,b.answers)})}
  requireUser(u);
  if(path==='/api/academic'){const academic=validateAcademic(b.schoolGrade,b.schoolYear);await db.call('/rest/v1/ruby_student_academic?on_conflict=user_id',{method:'POST',body:{user_id:u.id,school_grade:academic.schoolGrade,school_year:academic.schoolYear,updated_at:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({user:await profile(db,await db.first('ruby_profiles',{id:'eq.'+u.id}))})}
  if(path==='/api/profile'){const name=field(b.name,2,80,'Họ tên'),username=field(b.username,3,40,'Tên đăng nhập').toLowerCase();if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');if(await db.first('ruby_profiles',{username:'eq.'+username,id:'neq.'+u.id}))fail('Tên đăng nhập đã tồn tại.');await db.call('/auth/v1/admin/users/'+encodeURIComponent(u.id),{method:'PUT',body:{email:emailFor(username),email_confirm:true}});await db.call('/rest/v1/ruby_profiles?id=eq.'+encodeURIComponent(u.id),{method:'PATCH',body:{name,username},headers:{Prefer:'return=minimal'}});return json({user:await profile(db,await db.first('ruby_profiles',{id:'eq.'+u.id}))})}
  if(path==='/api/password'){
   if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail('Mật khẩu mới cần từ 8 đến 128 ký tự.');
   try{await db.call('/auth/v1/token?grant_type=password',{method:'POST',auth:'public',body:{email:emailFor(u.username),password:String(b.current||'').slice(0,128)}})}catch{fail('Mật khẩu hiện tại không đúng.',401)}
   await db.call('/auth/v1/admin/users/'+u.id,{method:'PUT',body:{password:b.password}});
   await db.remove('ruby_sessions',{user_id:'eq.'+u.id});
   return json({ok:true},200,{'set-cookie':cookieHeader('',url,0)});
  }
  if(path==='/api/students'){requireUser(u,'teacher');await createUser(db,b,'student');return json({ok:true})}
  if(path==='/api/admin'){
   requireUser(u,'teacher');const action=String(b.action||'');
   if(action==='user-create'){const role=String(b.role||'student');if(!['student','teacher'].includes(role))fail('Vai trò không hợp lệ.');await createUser(db,b,role);return json({ok:true})}
   if(action==='user-save'){
    const id=field(b.id,1,100,'Tài khoản'),name=field(b.name,2,80,'Họ tên'),username=field(b.username,3,40,'Tên đăng nhập').toLowerCase(),role=String(b.role||'student'),points=Number(b.points);
    if(!/^[a-z0-9._-]+$/.test(username)||!['student','teacher'].includes(role)||!Number.isInteger(points)||points<0||points>1000000)fail('Thông tin tài khoản không hợp lệ.');
    const target=await db.first('ruby_profiles',{id:'eq.'+id});if(!target)fail('Không tìm thấy tài khoản.',404);
    if(await db.first('ruby_profiles',{username:'eq.'+username,'id':'neq.'+id}))fail('Tên đăng nhập đã tồn tại.');
    if(target.role==='teacher'&&role!=='teacher'){const [teachers,archives]=await Promise.all([all(db,'ruby_profiles',{role:'eq.teacher',select:'id'}),all(db,'ruby_account_archive')]);const archived=new Set(archives.map(x=>x.user_id));if(teachers.filter(p=>!archived.has(p.id)).length<=1)fail('Không thể hạ quyền quản trị viên cuối cùng.');}
    await db.call('/rest/v1/ruby_profiles?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:{name,username,role,points},headers:{Prefer:'return=minimal'}});
    const academic=validateAcademic(b.schoolGrade,b.schoolYear);await db.call('/rest/v1/ruby_student_academic?on_conflict=user_id',{method:'POST',body:{user_id:id,school_grade:academic.schoolGrade,school_year:academic.schoolYear,updated_at:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
    if(typeof b.password==='string'&&b.password){if(b.password.length<8||b.password.length>128)fail('Mật khẩu cần từ 8 đến 128 ký tự.');await db.call('/auth/v1/admin/users/'+encodeURIComponent(id),{method:'PUT',body:{password:b.password,email:emailFor(username),email_confirm:true}});await db.remove('ruby_sessions',{user_id:'eq.'+id});}
    else if(username!==target.username)await db.call('/auth/v1/admin/users/'+encodeURIComponent(id),{method:'PUT',body:{email:emailFor(username),email_confirm:true}});
    return json({ok:true});
   }
   if(action==='user-delete'){const id=field(b.id,1,100,'Tài khoản'),target=await db.first('ruby_profiles',{id:'eq.'+id});if(!target)fail('Không tìm thấy tài khoản.',404);if(id===u.id)fail('Không thể lưu trữ tài khoản đang đăng nhập.');if(target.role==='teacher'){const [teachers,archives]=await Promise.all([all(db,'ruby_profiles',{role:'eq.teacher',select:'id'}),all(db,'ruby_account_archive')]);const archived=new Set(archives.map(x=>x.user_id));if(teachers.filter(p=>!archived.has(p.id)).length<=1)fail('Không thể lưu trữ quản trị viên cuối cùng.')}await db.call('/rest/v1/ruby_account_archive?on_conflict=user_id',{method:'POST',body:{user_id:id,archived_at:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});await db.remove('ruby_sessions',{user_id:'eq.'+id});return json({ok:true})}
   if(action==='user-restore'){const id=field(b.id,1,100,'Tài khoản');if(!await db.first('ruby_profiles',{id:'eq.'+id}))fail('Không tìm thấy tài khoản đã lưu trữ.',404);await db.remove('ruby_account_archive',{user_id:'eq.'+id});return json({ok:true})}
   if(action==='vocab-delete'){
    const id=field(b.id,1,100,'Từ vựng');await db.call('/rest/v1/ruby_lessons?on_conflict=id',{method:'POST',body:{id,level:String(b.level||'starters'),title:String(b.word||id),content:JSON.stringify({type:'vocabulary_deleted'})},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true});
   }
   if(action==='vocab-save'){
    const id=field(b.id,1,100,'Từ vựng'),level=String(b.level||'');if(![...levels,...programs].some(x=>x.id===level))fail('Cấp độ không hợp lệ.');
    const word=field(b.word,2,60,'Từ vựng'),partOfSpeech=field(b.partOfSpeech,2,40,'Loại từ'),meaningVi=field(b.meaningVi,1,160,'Nghĩa tiếng Việt'),opt=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
    const content={type:'vocabulary',partOfSpeech,meaningVi,definitionEn:opt(b.definitionEn,600),exampleEn:opt(b.exampleEn,300),exampleVi:opt(b.exampleVi,300),ipa:opt(b.ipa,50),topic:opt(b.topic,60)||'Khác',emoji:opt(b.emoji,12)||'📘',audioUrl:opt(b.audioUrl,500)};
    await db.call('/rest/v1/ruby_lessons?on_conflict=id',{method:'POST',body:{id,level,title:word,content:JSON.stringify(content)},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true});
   }
   if(action==='file-delete'){const id=field(b.id,1,100,'Tệp');if(!uuid(id))fail('Không tìm thấy tệp.',404);const f=await db.first('ruby_files',{id:'eq.'+id});if(!f)fail('Không tìm thấy tệp.',404);await db.remove('ruby_files',{id:'eq.'+id});try{await db.call('/storage/v1/object/ruby-materials',{method:'DELETE',body:{prefixes:[f.storage_path]}})}catch{}return json({ok:true})}
   if(['lesson-delete','lesson-save'].includes(action)&&(b.id===retiredLesson||lessons.some(l=>l.id===b.id)))fail('Bài học này không thể chỉnh sửa trực tiếp.');
   if(action==='lesson-delete'){const id=field(b.id,1,100,'Bài giảng');const attached=await all(db,'ruby_files',{lesson_id:'eq.'+id});if(attached.length){await db.remove('ruby_files',{lesson_id:'eq.'+id});try{await db.call('/storage/v1/object/ruby-materials',{method:'DELETE',body:{prefixes:attached.map(f=>f.storage_path)}})}catch{}}await db.remove('ruby_lessons',{id:'eq.'+id});return json({ok:true})}
   if(action==='lesson-save'){const id=field(b.id,1,100,'Bài giảng'),level=String(b.level||'');if(![...levels,...programs].some(x=>x.id===level))fail('Cấp độ không hợp lệ.');const existingFiles=await all(db,'ruby_files',{lesson_id:'eq.'+id});const slides=parseSlides(b.slides,Boolean(b.hasFiles)||existingFiles.length>0);await db.call('/rest/v1/ruby_lessons?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:{level,title:field(b.title,2,100,'Tiêu đề'),content:JSON.stringify({type:'slides',grade:lessonGrade(b.grade),slides})},headers:{Prefer:'return=minimal'}});return json({ok:true})}
   if(action==='test-delete'){await db.remove('ruby_tests',{id:'eq.'+field(b.id,1,100,'Đề')});return json({ok:true})}
   if(action==='test-save'){const id=field(b.id,1,100,'Đề'),level=String(b.level||'');if(!levels.some(x=>x.id===level))fail('Cấp độ không hợp lệ.');await db.call('/rest/v1/ruby_tests?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:{title:field(b.title,3,100,'Tên đề'),level,questions:parseQuestions(b.questions)},headers:{Prefer:'return=minimal'}});return json({ok:true})}
   if(action==='reward-save'||action==='reward-delete'){const id=field(b.id,2,80,'Mã quà');if(action==='reward-delete'){const old=await db.first('ruby_reward_overrides',{id:'eq.'+id});const base=rewards.find(r=>r.id===id);await db.call('/rest/v1/ruby_reward_overrides?on_conflict=id',{method:'POST',body:{id,name:String(b.name||old?.name||base?.name||id),cost:Number(b.cost||old?.cost||base?.cost||1),icon:String(b.icon||old?.icon||base?.icon||'gift'),deleted:true},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true})}const name=field(b.name,2,100,'Tên quà'),cost=Number(b.cost),icon=field(b.icon||'gift',2,30,'Biểu tượng');if(!Number.isInteger(cost)||cost<1||cost>1000000)fail('Điểm đổi quà không hợp lệ.');await db.call('/rest/v1/ruby_reward_overrides?on_conflict=id',{method:'POST',body:{id,name,cost,icon,deleted:false},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true})}
   if(action==='announcement-save'){const id=field(b.id||random(),8,100,'Thông báo'),title=field(b.title,2,120,'Tiêu đề'),body=field(b.body,2,2000,'Nội dung');await db.call('/rest/v1/ruby_announcements?on_conflict=id',{method:'POST',body:{id,title,body,created:new Date().toISOString(),active:true},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true})}
   if(action==='announcement-delete'){await db.call('/rest/v1/ruby_announcements?id=eq.'+encodeURIComponent(field(b.id,8,100,'Thông báo')),{method:'PATCH',body:{active:false},headers:{Prefer:'return=minimal'}});return json({ok:true})}
   if(action==='settings-save'){const key=String(b.key||'');if(key==='schoolYears'){let years;try{years=JSON.parse(String(b.value||'[]'))}catch{fail('Danh sách năm học không hợp lệ.')}if(!Array.isArray(years)||years.length>100||years.some(y=>typeof y!=='string'||!/^\d{4}-\d{4}$/.test(y)||Number(y.slice(5))!==Number(y.slice(0,4))+1))fail('Danh sách năm học không hợp lệ.');const value=JSON.stringify([...new Set(years)]);await db.call('/rest/v1/ruby_site_settings?on_conflict=key',{method:'POST',body:{key,value},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true})}if(!['overviewTitle','overviewDescription'].includes(key))fail('Cài đặt không hợp lệ.');const value=field(b.value,2,220,'Nội dung');await db.call('/rest/v1/ruby_site_settings?on_conflict=key',{method:'POST',body:{key,value},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});return json({ok:true})}
   fail('Thao tác quản trị không hợp lệ.');
  }
  if(path==='/api/vocab-review'){
   requireUser(u);const id=field(b.id,3,100,'Từ vựng'),status=String(b.status||'');if(!['again','unsure','mastered'].includes(status))fail('Trạng thái ôn tập không hợp lệ.');
   let exists=publicCatalog().vocabulary.some(v=>v.id===id);if(!exists){const row=await db.first('ruby_lessons',{id:'eq.'+id,select:'content'});try{exists=JSON.parse(row?.content||'{}').type==='vocabulary'}catch{}}
   if(!exists)fail('Không tìm thấy từ vựng.',404);
   const item='vocab:'+id,old=await db.first('ruby_completions',{user_id:'eq.'+u.id,item:'eq.'+item,select:'score'}),awarded=old&&(old.score===2||old.score>=10),value=({again:0,unsure:1,mastered:2})[status]+(awarded?10:0);
   await db.call('/rest/v1/ruby_completions?on_conflict=user_id,item',{method:'POST',body:{user_id:u.id,item,score:value,created:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
   if(status==='mastered'&&!awarded)await db.call('/rest/v1/ruby_profiles?id=eq.'+u.id,{method:'PATCH',body:{points:u.points+2},headers:{Prefer:'return=minimal'}});
   const updated=await db.first('ruby_profiles',{id:'eq.'+u.id});return json({user:await profile(db,updated),awarded:status==='mastered'&&!awarded});
  }
  if(path==='/api/lessons'){requireUser(u,'teacher');if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');const slides=parseSlides(b.slides,Boolean(b.hasFiles));const id=random();await db.insert('ruby_lessons',{id,level:b.level,title:field(b.title,2,100,'Tiêu đề'),content:JSON.stringify({type:'slides',grade:lessonGrade(b.grade),slides})});return json({ok:true,id})}
  if(path==='/api/vocabulary'){requireUser(u,'teacher');if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');const word=field(b.word,2,60,'Từ vựng'),partOfSpeech=field(b.partOfSpeech,2,40,'Loại từ'),meaningVi=field(b.meaningVi,2,160,'Nghĩa tiếng Việt'),definitionEn=field(b.definitionEn,8,600,'Giải thích tiếng Anh'),exampleEn=field(b.exampleEn,5,300,'Ví dụ tiếng Anh'),exampleVi=field(b.exampleVi,5,300,'Dịch ví dụ'),optional=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';await db.insert('ruby_lessons',{id:random(),level:b.level,title:word,content:JSON.stringify({type:'vocabulary',partOfSpeech,meaningVi,definitionEn,exampleEn,exampleVi,ipa:optional(b.ipa,50),topic:optional(b.topic,60)||'Khác',emoji:optional(b.emoji,12)||'📘',memoryTip:optional(b.memoryTip,300),synonym:optional(b.synonym,80),antonym:optional(b.antonym,80)})});return json({ok:true})}
  if(path==='/api/tests'){requireUser(u,'teacher');if(!levels.some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');await db.insert('ruby_tests',{id:random(),title:field(b.title,3,100,'Tên đề'),level:b.level,questions:parseQuestions(b.questions)});return json({ok:true})}
  if(path==='/api/review'){requireUser(u,'teacher');if(!['approved','rejected'].includes(b.status)||!await db.rpc('ruby_review',{p_id:String(b.id),p_status:b.status}))fail('Yêu cầu đã được xử lý hoặc không hợp lệ.');return json({ok:true})}
  requireUser(u,'student');
  if(path==='/api/attendance')await db.rpc('ruby_checkin',{p_user:u.id,p_day:today()});
  else if(path==='/api/complete'){
   const builtIn=lessons.find(l=>l.id===b.id);
   if(b.id===retiredLesson)fail('Bài học đã được gỡ.');
   if(builtIn){
    if(!validLessonAnswers(builtIn,b.answers))fail('Hãy trả lời đúng các câu hỏi cuối bài.');
   }else{
    const row=await db.first('ruby_lessons',{id:'eq.'+String(b.id)});
    if(!row||!splitLearningContent([row]).customLessons.length)fail('Không tìm thấy bài học.');
   }
   await db.rpc('ruby_complete',{p_user:u.id,p_item:'lesson:'+b.id,p_score:1});
  }else if(path==='/api/grade'){
   const result=await gradeTest(db,b.level,b.answers),attemptId=uuid(b.attemptId)?b.attemptId:crypto.randomUUID();
   let a=await db.rpc('ruby_submit_attempt',{p_id:attemptId,p_user:u.id,p_test:b.level,p_answers:b.answers,p_score:result.score,p_total:result.total});if(Array.isArray(a))a=a[0];
   const saved=await gradeTest(db,b.level,a.answers);
   const p=await db.first('ruby_profiles',{id:'eq.'+u.id});return json({result:saved,user:await profile(db,p)});
  }else if(path==='/api/redeem'){
   const overrides=await all(db,'ruby_reward_overrides');const r=publicCatalog([],[],[],overrides).rewards.find(x=>x.id===b.id);if(!r)fail('Không tìm thấy quà.');
   if(!await db.rpc('ruby_redeem',{p_id:random(),p_user:u.id,p_reward:r.id,p_cost:r.cost}))fail('Bạn chưa đủ điểm Ruby.');
  }else fail('Không tìm thấy thao tác.',404);
  return json({user:await profile(db,await db.first('ruby_profiles',{id:'eq.'+u.id}))});
 }catch(e){return json({error:e.status&&e.status<500?e.message:'Không thể kết nối hoặc xử lý dữ liệu Supabase.'},e.status&&e.status<500?e.status:503)}
}
