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
export const lessons = [
 {id:'s-hello',level:'starters',title:'Hello, friends!',content:'Chào hỏi và giới thiệu bản thân.\\nHello! = Xin chào!\\nMy name is Anna. = Tên mình là Anna.\\nHow are you? = Bạn khỏe không?\\nI’m fine, thank you. = Mình khỏe, cảm ơn bạn.\\nThực hành: hãy giới thiệu tên và hỏi thăm một người bạn.'},
 {id:'s-colors',level:'starters',title:'Colours around us',content:'Từ vựng màu sắc: red (đỏ), blue (xanh dương), green (xanh lá), yellow (vàng).\\nWhat colour is it? = Nó màu gì?\\nIt is a red pencil. = Đó là một chiếc bút chì màu đỏ.'},
 {id:'m-day',level:'movers',title:'My daily routine',content:'I get up at seven. = Tôi thức dậy lúc 7 giờ.\\nI go to school at eight. = Tôi đi học lúc 8 giờ.\\nDùng hiện tại đơn để nói về thói quen. Với he hoặc she, thêm -s hoặc -es vào động từ.'},
 {id:'f-story',level:'flyers',title:'A story in the past',content:'Dùng quá khứ đơn cho sự việc đã xảy ra.\\nYesterday, Ben visited his aunt. = Hôm qua Ben thăm dì.\\nGo → went, see → saw, have → had.\\nThực hành: kể ba việc bạn đã làm cuối tuần trước.'},
 {id:'k-email',level:'ket',title:'Writing a short email',content:'Một email ngắn có lời chào, nội dung chính và lời kết.\\nHi Tom,\\nWould you like to play badminton on Sunday? Let me know!\\nBest,\\nMai\\nThực hành: viết lời mời bạn đi chơi và nêu thời gian, địa điểm.'},
 {id:'p-opinion',level:'pet',title:'Expressing an opinion',content:'Dùng I think… để nêu ý kiến và because để giải thích.\\nI think reading is useful because it helps us learn new words.\\nDùng however để chuyển sang ý đối lập.\\nThực hành: viết một đoạn ngắn về sở thích đọc sách.'},
 {id:'pri-school',level:'primary',title:'My school things',content:'Từ vựng lớp 1–5: pen (bút), ruler (thước), eraser (cục tẩy), book (sách).\nThis is my book. = Đây là sách của em.\nWhat is this? It is a ruler. = Đây là gì? Đây là một chiếc thước.\nThực hành: chỉ vào ba đồ vật và nói tên bằng tiếng Anh.'},
 {id:'pri-family',level:'primary',title:'My family',content:'Mother (mẹ), father (bố), sister (chị hoặc em gái), brother (anh hoặc em trai).\nThis is my sister. = Đây là chị/em gái của em.\nThực hành: vẽ cây gia đình và giới thiệu hai người.'},
 {id:'sec-present',level:'secondary',title:'Present simple and routines',content:'Thì hiện tại đơn diễn tả thói quen.\nI play football on Fridays. She plays football on Fridays.\nCâu phủ định dùng do not hoặc does not.\nThực hành: viết ba câu về thói quen và một câu phủ định.'},
 {id:'sec-compare',level:'secondary',title:'Comparatives and superlatives',content:'Tính từ ngắn thêm -er khi so sánh hơn và -est khi so sánh nhất.\nA bike is faster than a walk. = Đi xe đạp nhanh hơn đi bộ.\nThis is the tallest tree. = Đây là cây cao nhất.\nThực hành: so sánh hai đồ vật trong lớp.'}
];
export const quizzes = {
 starters:[['What colour is a banana?',['Blue','Yellow','Green'],1],['I ___ a student.',['am','is','are'],0],['How are you?',['I am fine.','My name is Ben.','It is red.'],0]],
 movers:[['She ___ to school every day.',['go','goes','going'],1],['There are two ___ on the desk.',['book','books','bookes'],1],['What does “usually” mean?',['Không bao giờ','Thường xuyên','Hôm qua'],1]],
 flyers:[['Yesterday we ___ a film.',['watch','watched','watching'],1],['This is the ___ mountain here.',['high','higher','highest'],2],['I have lived here ___ 2020.',['for','since','at'],1]],
 ket:[['If it rains, we ___ at home.',['stay','stayed','will stay'],2],['This bag is ___ than mine.',['heavy','heavier','heaviest'],1],['I would like ___ a ticket.',['buy','to buy','buying'],1]],
 pet:[['By the time we arrived, the film ___.',['had started','starts','has started'],0],['She suggested ___ by bus.',['to travel','travelling','travel'],1],['The book, ___ was published last year, is popular.',['who','which','where'],1]]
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
export function publicCatalog(custom=[]) {
 return {levels,programs,lessons:[...lessons,...custom],rewards,examFormats,quizSizes:Object.fromEntries(Object.entries(quizzes).map(([k,v])=>[k,v.length]))};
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
