import {levels,programs,lessons,rewards,publicCatalog,publicQuiz,grade} from './catalog.mjs';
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
 return s?await db.first('ruby_profiles',{id:'eq.'+s.user_id}):null;
}
function requireUser(u,role){if(!u)fail('Vui lòng đăng nhập.',401);if(role&&u.role!==role)fail('Bạn không có quyền thực hiện thao tác này.',403)}
async function all(db,table,params={}) {
 const result=[];for(let offset=0;;offset+=500){const page=await db.rows(table,{...params,limit:'500',offset:String(offset)});result.push(...page);if(page.length<500)return result}
}
function streak(days){const set=new Set(days);let d=new Date(today()+'T12:00:00Z'),n=0;if(!set.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);while(set.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1)}return n}
async function profile(db,u) {
 const f={user_id:'eq.'+u.id};
 const [a,c,r,attempts]=await Promise.all([all(db,'ruby_attendance',{...f,order:'day.desc'}),all(db,'ruby_completions',f),all(db,'ruby_redemptions',{...f,order:'created.desc'}),all(db,'ruby_attempts',{...f,select:'id,test_id,score,total,created',order:'created.desc'})]);
 const attendance=a.map(x=>x.day);
 return {id:u.id,name:u.name,role:u.role,points:u.points,attendance,streak:streak(attendance),completions:c,redemptions:r,attempts,today:today()};
}
async function createUser(db,b,role) {
 const name=field(b.name,2,80,'Họ tên'),username=field(b.username,3,40,'Tên đăng nhập').toLowerCase(),password=b.password;
 if(typeof password!=='string'||password.length<8||password.length>128)fail('Mật khẩu cần từ 8 đến 128 ký tự.');
 if(!/^[a-z0-9._-]+$/.test(username))fail('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.');
 if(await db.first('ruby_profiles',{username:'eq.'+username}))fail('Tên đăng nhập đã tồn tại.');
 let created;
 try{created=await db.call('/auth/v1/admin/users',{method:'POST',body:{email:emailFor(username),password,email_confirm:true}})}catch{fail('Không thể tạo tài khoản. Tên đăng nhập có thể đã tồn tại.')}
 const id=created.id||created.user?.id;if(!id)fail('Không nhận được tài khoản Supabase.',502);
 try{await db.insert('ruby_profiles',{id,name,username,role})}
 catch(e){try{await db.call('/auth/v1/admin/users/'+id,{method:'DELETE'})}catch{}fail('Không thể lưu hồ sơ tài khoản.')}
}
function parseQuestions(value) {
 if(typeof value!=='string')fail('Nội dung đề không hợp lệ.');
 const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length||lines.length>100)fail('Mỗi đề cần từ 1 đến 100 câu.');
 return lines.map((line,i)=>{const p=line.split('|').map(s=>s.trim());if(p.length!==5||p.slice(0,4).some(s=>!s||s.length>500)||!/^[ABC]$/.test(p[4]))fail('Câu '+(i+1)+' cần đủ 3 lựa chọn và đáp án A, B hoặc C.');return [p[0],p.slice(1,4),'ABC'.indexOf(p[4])]} );
}
async function testQuestions(db,id) {
 const builtin=publicQuiz(id);if(builtin)return builtin;
 const t=await db.first('ruby_tests',{id:'eq.'+id});if(!t)fail('Không tìm thấy đề.',404);
 return t.questions.map(([question,options])=>({question,options}));
}
async function gradeTest(db,id,answers) {
 const t=await db.first('ruby_tests',{id:'eq.'+id});
 if(!t){try{return grade(id,answers)}catch(e){fail(e.message)}}
 const q=t.questions;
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
   if(Number(request.headers.get('content-length')||0)>11000000)fail('Tệp quá lớn.',413);
   if(path!=='/api/files'&&!(request.headers.get('content-type')||'').includes('application/json'))fail('Yêu cầu không hợp lệ.',415);
  }
  const u=await identity(db,request);
  if(request.method==='GET'){
   if(path==='/api/me')return json({user:u?await profile(db,u):null,setupMode:'code',setupAvailable:!!env.RUBY_SETUP_CODE&&!(await db.first('ruby_profiles',{role:'eq.teacher'})),storage:'supabase'});
   if(path==='/api/catalog'){
    const [ls,ts,files]=await Promise.all([all(db,'ruby_lessons'),all(db,'ruby_tests'),all(db,'ruby_files')]);
    return json({...publicCatalog(ls),tests:ts.map(t=>({id:t.id,title:t.title,level:t.level,size:t.questions.length})),files:files.map(f=>({id:f.id,lesson_id:f.lesson_id,title:f.title,mime:f.mime})),storage:'supabase'});
   }
   if(path.startsWith('/api/quiz/'))return json(await testQuestions(db,path.split('/').pop()));
   if(path==='/api/manage'){
    requireUser(u,'teacher');
    const [users,attendance,rs,attempts]=await Promise.all([all(db,'ruby_profiles',{role:'eq.student',select:'id,name,username,points',order:'name.asc'}),all(db,'ruby_attendance'),all(db,'ruby_redemptions',{order:'created.desc'}),all(db,'ruby_attempts',{select:'id,user_id,test_id,score,total,created',order:'created.desc'})]);
    const names=new Map(users.map(p=>[p.id,p.name]));
    return json({users,attendance,redemptions:rs.map(r=>({...r,name:names.get(r.user_id)})),attempts});
   }
   if(path==='/api/backup'){
    requireUser(u,'teacher');const snap=await db.rpc('ruby_backup_snapshot',{});
    const csv=url.searchParams.get('format')==='csv',body=csv?snapshotCsv(snap):JSON.stringify(snap,null,2);
    return new Response(body,{headers:{'content-type':csv?'text/csv; charset=utf-8':'application/json; charset=utf-8','content-disposition':'attachment; filename="ruby-backup-'+today()+'.'+(csv?'csv':'json')+'"','cache-control':'no-store'}});
   }
   if(path.startsWith('/api/files/')){
    requireUser(u);const id=path.split('/').pop();if(!uuid(id))fail('Không tìm thấy tệp.',404);
    const f=await db.first('ruby_files',{id:'eq.'+id});if(!f)fail('Không tìm thấy tệp.',404);
    const signed=await db.call('/storage/v1/object/sign/ruby-materials/'+encodePath(f.storage_path),{method:'POST',body:{expiresIn:300}});
    const link=signed.signedURL||signed.signedUrl;if(!link)fail('Không thể mở tệp.',502);
    const target=link.startsWith('https://')?link:db.base+'/storage/v1'+(link.startsWith('/')?link:'/'+link);
    return new Response(null,{status:302,headers:{location:target,'cache-control':'no-store'}});
   }
   return json({error:'Không tìm thấy.'},404);
  }
  if(request.method!=='POST')fail('Phương thức không được hỗ trợ.',405);
  if(path==='/api/files'){
   requireUser(u,'teacher');const form=await request.formData(),file=form.get('file'),lessonId=String(form.get('lessonId')||'');
   if(!(file instanceof Blob)||file.size<1||file.size>10485760)fail('Chọn tệp tối đa 10 MB.');
   const ext=({'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type];if(!ext)fail('Chỉ nhận PDF, JPG, PNG hoặc WebP.');
   if(!lessons.some(l=>l.id===lessonId)&&!(await db.first('ruby_lessons',{id:'eq.'+lessonId})))fail('Không tìm thấy bài học.');
   const title=field(String(form.get('title')||file.name||'Tài liệu'),2,100,'Tên tệp'),storagePath=crypto.randomUUID()+'.'+ext;
   await db.call('/storage/v1/object/ruby-materials/'+storagePath,{method:'POST',body:await file.arrayBuffer(),headers:{'content-type':file.type}});
   try{await db.insert('ruby_files',{lesson_id:lessonId,title,mime:file.type,storage_path:storagePath})}
   catch(e){try{await db.call('/storage/v1/object/ruby-materials',{method:'DELETE',body:{prefixes:[storagePath]}})}catch{}throw e}
   return json({ok:true});
  }
  const raw=await request.text();if(raw.length>100000)fail('Yêu cầu quá lớn.',413);
  let b;try{b=JSON.parse(raw)}catch{fail('Dữ liệu không hợp lệ.')}if(!b||typeof b!=='object')fail('Dữ liệu không hợp lệ.');
  if(path==='/api/setup'){
   if(!env.RUBY_SETUP_CODE||!equal(String(b.code||''),env.RUBY_SETUP_CODE))fail('Mã thiết lập không đúng.',403);
   if(await db.first('ruby_profiles',{role:'eq.teacher'}))fail('Đã có tài khoản giáo viên.');
   await createUser(db,b,'teacher');return json({ok:true});
  }
  if(path==='/api/login'){
   const username=String(b.username||'').trim().toLowerCase().slice(0,40),password=String(b.password||'').slice(0,128);
   if(!/^[a-z0-9._-]{3,40}$/.test(username))fail('Tên đăng nhập hoặc mật khẩu không đúng.',401);
   const p=await db.first('ruby_profiles',{username:'eq.'+username});if(!p)fail('Tên đăng nhập hoặc mật khẩu không đúng.',401);
   try{await db.call('/auth/v1/token?grant_type=password',{method:'POST',auth:'public',body:{email:emailFor(username),password}})}catch(e){if(e.status===429)fail('Thử lại sau ít phút.',429);fail('Tên đăng nhập hoặc mật khẩu không đúng.',401)}
   const token=random();await db.insert('ruby_sessions',{token:await digest(token),user_id:p.id,expires:new Date(Date.now()+7*86400000).toISOString()});
   return json({user:await profile(db,p)},200,{'set-cookie':cookieHeader(token,url,604800)});
  }
  if(path==='/api/logout'){const token=cookie(request);if(token)await db.remove('ruby_sessions',{token:'eq.'+await digest(token)});return json({ok:true},200,{'set-cookie':cookieHeader('',url,0)})}
  if(path==='/api/check'){if(!publicQuiz(b.level))fail('Đăng nhập để nộp đề của giáo viên.',401);return json({result:await gradeTest(db,b.level,b.answers)})}
  requireUser(u);
  if(path==='/api/password'){
   if(typeof b.password!=='string'||b.password.length<8||b.password.length>128)fail('Mật khẩu mới cần từ 8 đến 128 ký tự.');
   try{await db.call('/auth/v1/token?grant_type=password',{method:'POST',auth:'public',body:{email:emailFor(u.username),password:String(b.current||'').slice(0,128)}})}catch{fail('Mật khẩu hiện tại không đúng.',401)}
   await db.call('/auth/v1/admin/users/'+u.id,{method:'PUT',body:{password:b.password}});
   await db.remove('ruby_sessions',{user_id:'eq.'+u.id});
   return json({ok:true},200,{'set-cookie':cookieHeader('',url,0)});
  }
  if(path==='/api/students'){requireUser(u,'teacher');await createUser(db,b,'student');return json({ok:true})}
  if(path==='/api/lessons'){requireUser(u,'teacher');if(![...levels,...programs].some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');await db.insert('ruby_lessons',{id:random(),level:b.level,title:field(b.title,3,100,'Tiêu đề'),content:field(b.content,10,10000,'Nội dung')});return json({ok:true})}
  if(path==='/api/tests'){requireUser(u,'teacher');if(!levels.some(x=>x.id===b.level))fail('Cấp độ không hợp lệ.');await db.insert('ruby_tests',{id:random(),title:field(b.title,3,100,'Tên đề'),level:b.level,questions:parseQuestions(b.questions)});return json({ok:true})}
  if(path==='/api/review'){requireUser(u,'teacher');if(!['approved','rejected'].includes(b.status)||!await db.rpc('ruby_review',{p_id:String(b.id),p_status:b.status}))fail('Yêu cầu đã được xử lý hoặc không hợp lệ.');return json({ok:true})}
  requireUser(u,'student');
  if(path==='/api/attendance')await db.rpc('ruby_checkin',{p_user:u.id,p_day:today()});
  else if(path==='/api/complete'){
   if(!lessons.some(l=>l.id===b.id)&&!await db.first('ruby_lessons',{id:'eq.'+String(b.id)}))fail('Không tìm thấy bài học.');
   await db.rpc('ruby_complete',{p_user:u.id,p_item:'lesson:'+b.id,p_score:1});
  }else if(path==='/api/grade'){
   const result=await gradeTest(db,b.level,b.answers),attemptId=uuid(b.attemptId)?b.attemptId:crypto.randomUUID();
   let a=await db.rpc('ruby_submit_attempt',{p_id:attemptId,p_user:u.id,p_test:b.level,p_answers:b.answers,p_score:result.score,p_total:result.total});if(Array.isArray(a))a=a[0];
   const saved=await gradeTest(db,b.level,a.answers);
   const p=await db.first('ruby_profiles',{id:'eq.'+u.id});return json({result:saved,user:await profile(db,p)});
  }else if(path==='/api/redeem'){
   const r=rewards.find(x=>x.id===b.id);if(!r)fail('Không tìm thấy quà.');
   if(!await db.rpc('ruby_redeem',{p_id:random(),p_user:u.id,p_reward:r.id,p_cost:r.cost}))fail('Bạn chưa đủ điểm Ruby.');
  }else fail('Không tìm thấy thao tác.',404);
  return json({user:await profile(db,await db.first('ruby_profiles',{id:'eq.'+u.id}))});
 }catch(e){return json({error:e.status&&e.status<500?e.message:'Không thể kết nối hoặc xử lý dữ liệu Supabase.'},e.status&&e.status<500?e.status:503)}
}
