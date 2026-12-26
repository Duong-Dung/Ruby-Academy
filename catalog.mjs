import {openListening} from './open-listening.mjs';
import {generatedVocabulary} from './data/vocabulary.generated.mjs';
import {courseLessons} from './curriculum.mjs';
export {openListening};
export const listeningTest={
 id:'open-listening',title:'Nghe hiểu · Bộ tổng hợp',level:'starters',
 items:openListening.flatMap(item=>item.questions.map(([question,options,answer])=>({question,options,answer,audioUrl:item.audioUrl,sourceUrl:item.sourceUrl,audioAuthor:item.audioAuthor,audioLicense:item.audioLicense,audioAttributionUrl:item.audioAttributionUrl}))),
 questions:openListening.flatMap(item=>item.questions)
};
export const levels = [
 {id:'starters',name:'Starters',cefr:'Pre A1',color:'mint',icon:'sprout',desc:'Nền tảng đầu tiên',skills:'Nghe, Đọc & Viết, Nói',format:'Làm quen với từ vựng, chỉ dẫn và hình ảnh quen thuộc.',url:'https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/starters/format/'},
 {id:'movers',name:'Movers',cefr:'A1',color:'sky',icon:'compass',desc:'Tự tin giao tiếp',skills:'Nghe, Đọc & Viết, Nói',format:'Hiểu hội thoại ngắn và mô tả các tình huống hằng ngày.',url:'https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/movers/format/'},
 {id:'flyers',name:'Flyers',cefr:'A2',color:'lilac',icon:'plane',desc:'Mở rộng kỹ năng',skills:'Nghe, Đọc & Viết, Nói',format:'Đọc truyện ngắn, viết câu và trao đổi thông tin.',url:'https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/flyers/format/'},
 {id:'ket',name:'KET',cefr:'A2 Key',color:'peach',icon:'key',desc:'Ứng dụng thực tế',skills:'Đọc & Viết, Nghe, Nói',format:'A2 Key đánh giá khả năng sử dụng tiếng Anh trong các tình huống đơn giản.',url:'https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/format/'},
 {id:'pet',name:'PET',cefr:'B1 Preliminary',color:'rose',icon:'award',desc:'Chinh phục B1',skills:'Đọc, Viết, Nghe, Nói',format:'B1 Preliminary đánh giá khả năng giao tiếp ở mức độc lập trong đời sống.',url:'https://www.cambridgeenglish.org/exams-and-tests/qualifications/preliminary/format/'}
];
export const programs = [
 {id:'primary',name:'Tiểu học',cefr:'Lớp 1–5'},
 {id:'secondary',name:'THCS',cefr:'Lớp 6–9'}
];
const makeVocabulary=(id,level,word,ipa,type,meaningVi,definitionEn,exampleEn,exampleVi,topic,emoji,memoryTip,synonym='',antonym='')=>({id,level,word,ipa,type,partOfSpeech:type,meaning:meaningVi,meaningVi,definitionEn,exampleEn,exampleVi,topic,emoji,memoryTip,synonym,antonym});
export const vocabulary = [
 makeVocabulary('v-primary-book','primary','book','/bʊk/','noun','quyển sách','A set of printed pages that you read or use to learn about a subject.','I read a book before bed.','Mình đọc một quyển sách trước khi đi ngủ.','Trường học','📚','Picture a book opening to a new story.','textbook'),
 makeVocabulary('v-primary-pencil','primary','pencil','/ˈpensl/','noun','bút chì','A long, thin tool for writing or drawing, usually with a point of graphite.','I have a blue pencil in my bag.','Mình có một chiếc bút chì màu xanh trong cặp.','Trường học','✏️','A pencil can be erased and used again.','pen'),
 makeVocabulary('v-primary-teacher','primary','teacher','/ˈtiːtʃə(r)/','noun','giáo viên','A person whose job is to help people learn.','Our teacher reads us a funny story.','Giáo viên đọc cho chúng mình nghe một câu chuyện vui.','Trường học','👩‍🏫','A teacher teaches; both words begin with teach.'),
 makeVocabulary('v-primary-apple','primary','apple','/ˈæpl/','noun','quả táo','A round fruit with smooth skin that can be red, green or yellow.','Would you like an apple for a snack?','Bạn có muốn ăn táo làm bữa phụ không?','Đồ ăn','🍎','Imagine a bright red apple in your lunchbox.','fruit'),
 makeVocabulary('v-primary-classroom','primary','classroom','/ˈklɑːsruːm/','noun','phòng học','A room where a class of students has lessons.','The classroom has twenty small desks.','Phòng học có hai mươi chiếc bàn nhỏ.','Trường học','🏫','A classroom is a room for a class.'),
 makeVocabulary('v-secondary-challenge','secondary','challenge','/ˈtʃælɪndʒ/','noun','thử thách','A difficult task or situation that tests your ability.','Learning a new language can be a fun challenge.','Học một ngôn ngữ mới có thể là thử thách thú vị.','Học tập','🧩','A challenge makes you use your skills.','test'),
 makeVocabulary('v-secondary-choice','secondary','choice','/tʃɔɪs/','noun','sự lựa chọn','The act of choosing between two or more possibilities.','You have a choice of three topics.','Bạn có thể chọn một trong ba chủ đề.','Học tập','🛤️','A choice means picking one option.','option'),
 makeVocabulary('v-secondary-communicate','secondary','communicate','/kəˈmjuːnɪkeɪt/','verb','giao tiếp, truyền đạt','To share information, ideas or feelings with another person.','We communicate by speaking and writing.','Chúng ta giao tiếp bằng cách nói và viết.','Giao tiếp','💬','Communication sends a message from one person to another.','talk'),
 makeVocabulary('v-secondary-carefully','secondary','carefully','/ˈkeəfəli/','adverb','một cách cẩn thận','In a way that avoids mistakes, danger or damage.','Read the instructions carefully before you begin.','Đọc kỹ hướng dẫn trước khi bắt đầu.','Học tập','🔎','Carefully means taking care while doing something.','cautiously'),
 makeVocabulary('v-secondary-choiceful','secondary','curious','/ˈkjʊəriəs/','adjective','tò mò, ham tìm hiểu','Wanting to know more about something.','Curious students ask thoughtful questions.','Những học sinh ham tìm hiểu thường đặt câu hỏi sâu sắc.','Cảm xúc','🧐','A curious person wants to find out more.','interested'),
 makeVocabulary('v-school','starters','school','/skuːl/','noun','trường học','A place where children go to learn, meet teachers and study different subjects.','My school has a big library.','Trường của mình có một thư viện lớn.','Trường học','🏫','Picture your classroom, teacher and friends in one place.','academy'),
 makeVocabulary('v-friendly','starters','friendly','/ˈfrendli/','adjective','thân thiện, dễ mến','Kind and pleasant to other people; behaving in a way that makes them feel welcome.','Our new teacher is very friendly.','Giáo viên mới của chúng mình rất thân thiện.','Cảm xúc','😊','A friendly smile helps people feel welcome.','kind','unfriendly'),
 makeVocabulary('v-red','starters','red','/red/','adjective','màu đỏ','Having the colour of ripe strawberries or a stop sign.','I have a red pencil.','Mình có một chiếc bút chì màu đỏ.','Màu sắc','🔴','Think of a ripe strawberry.','scarlet'),
 makeVocabulary('v-cat','starters','cat','/kæt/','noun','con mèo','A small animal with soft fur, whiskers and sharp claws, often kept as a pet.','The cat is sleeping on the chair.','Con mèo đang ngủ trên ghế.','Động vật','🐈','A cat says “meow”.','kitten'),
 makeVocabulary('v-movers-quickly','movers','quickly','/ˈkwɪkli/','adverb','một cách nhanh chóng','At a fast speed or after only a short time.','She quickly finished her homework.','Bạn ấy nhanh chóng làm xong bài tập.','Học tập','⚡','Quickly comes from quick: done at a fast speed.','fast','slowly'),
 makeVocabulary('v-movers-borrow','movers','borrow','/ˈbɒrəʊ/','verb','mượn','To take and use something that belongs to somebody else, and return it later.','Can I borrow your pencil, please?','Mình có thể mượn bút chì của bạn được không?','Trường học','✏️','Borrow it now; bring it back later.','lend'),
 makeVocabulary('v-movers-market','movers','market','/ˈmɑːkɪt/','noun','khu chợ','A place where people buy and sell food and other things.','Dad bought fresh oranges at the market.','Bố mua cam tươi ở chợ.','Đồ ăn','🧺','A market has many stalls and things to buy.','shop'),
 makeVocabulary('v-movers-delicious','movers','delicious','/dɪˈlɪʃəs/','adjective','ngon','Having a very pleasant taste or smell.','The vegetable soup smells delicious.','Món súp rau có mùi rất thơm ngon.','Đồ ăn','🍜','If you want another bite, it may be delicious.','tasty'),
 makeVocabulary('v-flyers-improve','flyers','improve','/ɪmˈpruːv/','verb','cải thiện, tiến bộ','To become better, or to make something better in quality, skill or condition.','Reading every day can improve your English.','Đọc sách mỗi ngày có thể cải thiện tiếng Anh của bạn.','Học tập','📈','Small steps can improve a skill over time.','develop'),
 makeVocabulary('v-flyers-confident','flyers','confident','/ˈkɒnfɪdənt/','adjective','tự tin','Feeling sure that you can do something well or deal successfully with a situation.','He felt confident before the speaking test.','Bạn ấy cảm thấy tự tin trước bài thi nói.','Cảm xúc','🌟','Confidence grows when you prepare and practise.','sure','uncertain'),
 makeVocabulary('v-flyers-discover','flyers','discover','/dɪˈskʌvə(r)/','verb','khám phá, phát hiện','To find something that you did not know about before.','We discovered a quiet path beside the lake.','Chúng mình phát hiện một con đường yên tĩnh bên hồ.','Thiên nhiên','🧭','Discover is finding something new to you.','find'),
 makeVocabulary('v-flyers-crowded','flyers','crowded','/ˈkraʊdɪd/','adjective','đông đúc','Full of people, leaving little space to move.','The bus was crowded after school.','Xe buýt đông đúc sau giờ học.','Giao tiếp','🚌','A crowded place has many people close together.','busy','empty'),
 makeVocabulary('v-ket-opportunity','ket','opportunity','/ˌɒpəˈtjuːnəti/','noun','cơ hội','A situation in which it is possible to do something that you want to do.','The exchange programme gave her an opportunity to practise English.','Chương trình trao đổi cho cô ấy cơ hội luyện tiếng Anh.','Học tập','🚪','An opportunity is a door opening to a possible action.','chance'),
 makeVocabulary('v-ket-avoid','ket','avoid','/əˈvɔɪd/','verb','tránh','To keep away from somebody or something, or to prevent something from happening.','Try to avoid using your phone while you study.','Hãy cố tránh dùng điện thoại trong khi học.','Học tập','🛑','Avoid means stay away from something.','prevent'),
 makeVocabulary('v-ket-arrange','ket','arrange','/əˈreɪndʒ/','verb','sắp xếp, thu xếp','To plan or organise something, or put things in a particular order.','We arranged to meet outside the station.','Chúng mình đã hẹn gặp bên ngoài nhà ga.','Du lịch','🗓️','Arrange a meeting by choosing its time and place.','organise'),
 makeVocabulary('v-ket-convenient','ket','convenient','/kənˈviːniənt/','adjective','thuận tiện','Useful and easy for somebody because it saves time or effort.','The bus stop is convenient for our school.','Trạm xe buýt thuận tiện cho trường mình.','Du lịch','🚏','A convenient choice makes a task easier.','handy'),
 makeVocabulary('v-pet-reliable','pet','reliable','/rɪˈlaɪəbl/','adjective','đáng tin cậy','That can be trusted to work well or to do what is expected.','This website is a reliable source of information.','Trang web này là một nguồn thông tin đáng tin cậy.','Công nghệ','✅','You can rely on a reliable person or source.','dependable','unreliable'),
 makeVocabulary('v-pet-achieve','pet','achieve','/əˈtʃiːv/','verb','đạt được, hoàn thành','To succeed in doing something after trying hard.','She achieved her goal of reading one book a week.','Cô ấy đạt được mục tiêu đọc một quyển sách mỗi tuần.','Học tập','🏆','A goal is achieved after effort and action.','accomplish'),
 makeVocabulary('v-pet-evidence','pet','evidence','/ˈevɪdəns/','noun','bằng chứng','Facts, objects or information that help show whether something is true.','The writer gives evidence to support the main idea.','Tác giả đưa ra bằng chứng để hỗ trợ ý chính.','Học tập','🔍','Evidence helps you decide if a claim is true.','proof'),
 makeVocabulary('v-pet-environment','pet','environment','/ɪnˈvaɪrənmənt/','noun','môi trường','The natural world, including the air, land, water, plants and animals.','We can help the environment by using less plastic.','Chúng ta có thể giúp môi trường bằng cách dùng ít nhựa hơn.','Thiên nhiên','🌍','Think of the air, land and living things around us.','nature')
];
export const lessons = courseLessons;

// Retire the original trial upload only. A new teacher lesson named "test" is unaffected.
export const retiredLesson = 'b1e549a56f235c5fa55b791a1bddd321bc9fad3169a68779';

export function lessonGrade(value) {
 return /^[1-9]$/.test(String(value)) ? Number(value) : null;
}

export function validLessonAnswers(lesson, answers) {
 const questions = JSON.parse(lesson.content).slides.at(-1).questions;
 return Array.isArray(answers) && answers.length === questions.length &&
   questions.every((question, index) => answers[index] === question.correct);
}
export const quizzes = {
 starters:[
  ['What colour is a banana?',['Blue','Yellow','Green'],1],['I ___ a student.',['am','is','are'],0],['How are you?',['I am fine.','My name is Ben.','It is red.'],0],['There ___ a cat under the chair.',['are','is','am'],1],['What is the plural of “box”?',['boxs','boxes','box'],1],['Choose the correct greeting.',['Good morning!','Good night!','Good bye!'],0],['My sister ___ eight years old.',['am','are','is'],2],['Which word is a fruit?',['Pencil','Apple','Window'],1],['We ___ football after school.',['play','plays','playing'],0],['Where is the book? It is ___ the desk.',['on','at','to'],0]
 ],
 movers:[
  ['She ___ to school every day.',['go','goes','going'],1],['There are two ___ on the desk.',['book','books','bookes'],1],['What does “usually” mean?',['Không bao giờ','Thường xuyên','Hôm qua'],1],['Tom is ___ than his brother.',['tall','taller','tallest'],1],['We ___ dinner at seven yesterday.',['have','had','has'],1],['How ___ water do you drink?',['many','much','few'],1],['They ___ watching a film now.',['is','are','am'],1],['The opposite of “noisy” is ___.',['quiet','busy','early'],0],['I have lived here ___ two years.',['since','for','at'],1],['You ___ wear a helmet when cycling.',['should','would','did'],0]
 ],
 flyers:[
  ['Yesterday we ___ a film.',['watch','watched','watching'],1],['This is the ___ mountain here.',['high','higher','highest'],2],['I have lived here ___ 2020.',['for','since','at'],1],['If you heat ice, it ___.',['melt','melts','melted'],1],['Mia ___ her homework before dinner.',['finish','finished','finishing'],1],['The library is ___ the bank and the park.',['between','under','through'],0],['I was reading when the phone ___.',['rings','rang','rung'],1],['You have got ___ apples than I have.',['little','less','fewer'],2],['He asked me ___ I was feeling better.',['if','that','what'],0],['We ___ already seen that film.',['has','have','having'],1]
 ],
 ket:[
  ['If it rains, we ___ at home.',['stay','stayed','will stay'],2],['This bag is ___ than mine.',['heavy','heavier','heaviest'],1],['I would like ___ a ticket.',['buy','to buy','buying'],1],['You ___ bring food; lunch is provided.',['mustn’t','don’t have to','couldn’t'],1],['I have never ___ sushi before.',['eat','ate','eaten'],2],['The train leaves ___ 8:15.',['in','on','at'],2],['She is interested ___ learning French.',['in','on','for'],0],['Would you mind ___ the window?',['open','opening','to open'],1],['We missed the bus, ___ we walked home.',['because','so','although'],1],['This is the café ___ we first met.',['where','which','who'],0]
 ],
 pet:[
  ['By the time we arrived, the film ___.',['had started','starts','has started'],0],['She suggested ___ by bus.',['to travel','travelling','travel'],1],['The book, ___ was published last year, is popular.',['who','which','where'],1],['If I ___ more time, I would join the club.',['have','had','will have'],1],['The report ___ by the team last Friday.',['completed','was completed','has completing'],1],['Despite ___ tired, he finished the race.',['be','being','was'],1],['Neither the teacher nor the students ___ late.',['was','were','is'],1],['She has worked here ___ she graduated.',['for','since','during'],1],['I wish I ___ how to play the piano.',['know','knew','will know'],1],['The new plan is likely ___ costs.',['reduce','reducing','to reduce'],2]
 ]
};
export const rewards = [
 {id:'sticker',name:'Bộ sticker ngôi sao',cost:20,icon:'star'},
 {id:'pencil',name:'Bút chì Ruby',cost:40,icon:'pencil'},
 {id:'notebook',name:'Sổ tay học tập',cost:80,icon:'book'},
 {id:'badge',name:'Huy hiệu chăm học',cost:120,icon:'award'}
];
export const examFormats = {
 starters:[['Nghe','Khoảng 20 phút · 4 phần'],['Đọc & Viết','20 phút · 5 phần'],['Nói','3–5 phút · 4 phần']],
 movers:[['Nghe','Khoảng 25 phút · 5 phần'],['Đọc & Viết','30 phút · 6 phần'],['Nói','5–7 phút · 4 phần']],
 flyers:[['Nghe','Khoảng 25 phút · 5 phần'],['Đọc & Viết','40 phút · 7 phần'],['Nói','7–9 phút · 4 phần']],
 ket:[['Đọc & Viết','60 phút · 7 phần'],['Nghe','Khoảng 30 phút · 5 phần'],['Nói','8–10 phút mỗi cặp · 2 phần']],
 pet:[['Đọc','45 phút · 6 phần'],['Viết','45 phút · 2 phần'],['Nghe','Khoảng 30 phút · 4 phần'],['Nói','10–12 phút mỗi cặp · 4 phần']]
};
export function publicCatalog(custom=[],customVocabulary=[],hiddenVocabulary=[],rewardOverrides=[],notices=[],settings={}) {
 const known=new Set(vocabulary.map(v=>v.word.toLowerCase()));
 const expanded=generatedVocabulary.filter(v=>v.grade!=null||/^(EnglishCue|ozbonus|tyypgzl|winterdl)/i.test(v.source||'')||!known.has(v.word.toLowerCase()));
 // Keep rejected contexts in the import file for review, away from flashcards and quizzes.
 const words=new Map([...vocabulary,...expanded].map(v=>{
  const hideExample = v.omitExample || /^I learned the word .+ today\.$/.test(v.exampleEn);
  const hideDefinition = v.omitDefinition || /^The word .+ is used in English\.$/.test(v.definitionEn);
  if (!hideExample && !hideDefinition) return [v.id,v];
  return [v.id,{...v,...(hideExample ? {exampleEn:'',exampleVi:''} : {}),...(hideDefinition ? {definitionEn:''} : {})}];
 }));
 for(const v of customVocabulary)words.set(v.id,v);
 for(const id of hiddenVocabulary)words.delete(id);
 const rewardMap=new Map(rewards.map(r=>[r.id,r]));
 for(const r of rewardOverrides){if(r.deleted||r.active===false)rewardMap.delete(r.id);else rewardMap.set(r.id,{...r,cost:Number(r.cost),active:true})}
 const teacherLessons = custom.filter(l=>l.id!==retiredLesson).map(l=>{
  let grade = null;
  try {grade = lessonGrade(JSON.parse(l.content)?.grade)} catch {}
  return {...l,grade};
 });
 return {levels,programs,lessons:[...teacherLessons,...lessons],vocabulary:[...words.values()],rewards:[...rewardMap.values()],announcements:notices.filter(n=>n.active!==false),settings,rewardsSeed:rewards,examFormats,quizSizes:Object.fromEntries(Object.entries(quizzes).map(([k,v])=>[k,v.length]))};
}
export function grade(level,answers) {
 const q=quizzes[level];
 if(!q || !Array.isArray(answers) || answers.length!==q.length || answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=q[i][1].length)) throw Error('Câu trả lời chưa hợp lệ.');
 return {score:q.filter((v,i)=>v[2]===answers[i]).length,total:q.length,details:q.map((v,i)=>({correct:v[2],chosen:answers[i]}))};
}
export function publicQuiz(level) {
 if(!quizzes[level]) return null;
 return quizzes[level].map(([question,options])=>({question,options}));
}
