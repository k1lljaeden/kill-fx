(function(){
var hx=function(h){h=h.replace('#','');return [0,2,4].map(function(i){return parseInt(h.substr(i,2),16)/255;});};

/* ---------- АНИМАЦИИ ----------
 p: pos [x,y] в em (доля размера шрифта), scale [x,y] %, rot °, op % (значение при полном выделении),
    blur в em, trk (трекинг, 1/1000 em), skew °, fill [r,g,b]
*/
var A=[];
function add(id,name,cat,p,o){A.push(Object.assign({id:id,name:name,cat:cat,type:'anim',p:p,based:'chars',dur:.8,sm:.5,order:'ltr',ease:'out'},o||{}));}

add('fade','Плавно','Появление',{op:0},{sm:.7,dur:.9,ease:'inout'});
add('fade-w','Плавно · слова','Появление',{op:0},{based:'words',sm:.6,dur:.9,ease:'inout'});
add('fade-l','Плавно · строки','Появление',{op:0},{based:'lines',sm:.6,dur:1,ease:'inout'});

var dirs=[['l','слева',[-1.2,0]],['r','справа',[1.2,0]],['u','снизу',[0,.7]],['d','сверху',[0,-.7]]];
dirs.forEach(function(d){
  add('slide-'+d[0],'Слайд '+d[1],'Появление',{pos:d[2],op:0});
  add('slide-'+d[0]+'-w','Слайд '+d[1]+' · слова','Появление',{pos:[d[2][0]*1.4,d[2][1]*1.4],op:0},{based:'words',sm:.45});
  add('slide-'+d[0]+'-l','Слайд '+d[1]+' · строки','Появление',{pos:[d[2][0]*2,d[2][1]*2],op:0},{based:'lines',sm:.4,dur:.9});
  add('bslide-'+d[0],'Слайд+блюр '+d[1],'Размытие',{pos:d[2],op:0,blur:.3},{dur:.9});
});
add('drift','Дрейф','Появление',{pos:[.5,.5],op:0,trk:100},{sm:.8,dur:1.1});
add('rtl','Справа налево','Появление',{pos:[0,.5],op:0},{order:'rtl'});
add('drop-big','Падение','Появление',{pos:[0,-2.2],op:0},{ease:'expo',sm:.4,dur:.7});
add('rise-big','Взлёт','Появление',{pos:[0,2.2],op:0},{ease:'expo',sm:.4,dur:.7});

add('pop','Поп','Поп',{scale:[0,0],op:0},{dur:.5,sm:.5});
add('pop-big','Поп · крупный','Поп',{scale:[300,300],op:0},{dur:.55});
add('stomp','Удар','Поп',{scale:[500,500],op:0},{dur:.35,sm:.3,ease:'expo'});
add('squash','Сплющивание','Поп',{scale:[140,0],op:0},{dur:.6});
add('stretch','Растяжение','Поп',{scale:[0,160],op:0},{dur:.6});
add('zoom-w','Зум · слова','Поп',{scale:[250,250],op:0},{based:'words',sm:.5});
add('shrink-b','Сжатие + блюр','Поп',{scale:[400,400],op:0,blur:.2},{dur:.7});
add('pop-rnd','Поп · случайно','Поп',{scale:[0,0],op:0},{order:'random',sm:.25,dur:.7});
add('grow-l','Рост · строки','Поп',{scale:[60,60],op:0,pos:[0,.4]},{based:'lines',sm:.4,dur:.8});

add('spin','Вращение','Вращение',{rot:-180,scale:[0,0],op:0},{dur:.8});
add('swing','Качели','Вращение',{rot:40,pos:[0,.6],op:0});
add('tilt','Наклон','Вращение',{rot:-25,pos:[-.5,0],op:0});
add('flip','Переворот','Вращение',{scale:[100,0],skew:20,op:0},{dur:.7});
add('cart','Колесо','Вращение',{rot:360,scale:[0,0],op:0},{dur:1});
add('wobble','Шатание','Вращение',{rot:15,skew:25,op:0},{dur:.8});
add('spin-w','Поворот · слова','Вращение',{rot:90,pos:[0,.5],op:0},{based:'words',sm:.5});
add('rot-rnd','Случайный поворот','Вращение',{rot:45,pos:[0,.8],op:0},{order:'random',sm:.5,dur:.9});
add('rise-spin','Взлёт + спин','Вращение',{pos:[0,1],rot:90,op:0},{order:'random',dur:.9});

add('blur-in','Из размытия','Размытие',{blur:.5,op:0},{dur:1,sm:.6,ease:'inout'});
add('blur-zoom','Блюр-зум','Размытие',{blur:.4,scale:[150,150],op:0},{dur:.9});
add('focus','Фокус','Размытие',{blur:.3,trk:150,op:0},{dur:1,sm:.6});
add('ghost','Призрак','Размытие',{op:0,blur:.15,pos:[0,-.15]},{sm:.9,dur:1.4,ease:'inout'});
add('blur-w','Блюр · слова','Размытие',{blur:.4,op:0},{based:'words',dur:.9});
add('blur-l','Блюр · строки','Размытие',{blur:.5,op:0,pos:[0,.3]},{based:'lines',dur:1});

add('trk-in','Раздвижка','Трекинг',{trk:400,op:0},{dur:1,sm:.2,ease:'inout'});
add('trk-tight','Стягивание','Трекинг',{trk:-300,op:0},{dur:.9,sm:.2});
add('trk-w','Раздвижка · слова','Трекинг',{trk:600,op:0},{based:'words',dur:1});
add('trk-blur','Раздвижка + блюр','Трекинг',{trk:300,blur:.2,op:0},{dur:1.1,sm:.3});

add('type','Печатная машинка','Печать',{op:0},{sm:0,dur:1.2,ease:'lin'});
add('type-w','Печать · слова','Печать',{op:0},{based:'words',sm:0,dur:1,ease:'lin'});
add('type-j','Печать · прыжок','Печать',{pos:[0,-.4],op:0},{sm:0,dur:1.2,ease:'lin'});
add('type-p','Печать · поп','Печать',{scale:[0,0],op:0},{sm:0,dur:1,ease:'lin'});
add('type-c','Печать · курсор','Печать',{op:0,fill:hx('#0a84ff')},{sm:.05,dur:1.3,ease:'lin'});

add('c-flash','Красная вспышка','Эффекты',{fill:hx('#ff2d55'),op:0},{sm:.5});
add('c-blue','Синяя вспышка','Эффекты',{fill:hx('#0a84ff'),op:0},{sm:.5});
add('c-lime','Лаймовая вспышка','Эффекты',{fill:hx('#a6ff00'),op:0},{sm:.5});
add('neon-on','Неон включается','Эффекты',{fill:[1,1,1],op:0},{sm:.1,dur:.6,ease:'lin',order:'random'});
add('gold','Золото','Эффекты',{fill:hx('#ffd60a'),scale:[130,130],op:0},{dur:.9});
add('glitch','Глитч','Эффекты',{pos:[.3,0],skew:30,op:0},{sm:0,dur:.35,ease:'lin'});
add('jitter','Дёрганье','Эффекты',{pos:[.15,-.1],rot:8,op:0},{sm:0,dur:.5,ease:'lin'});
add('vhs','VHS','Эффекты',{pos:[-.2,0],blur:.05,op:0,skew:-20},{sm:.2,dur:.5});
add('rnd-fade','Случайное мерцание','Эффекты',{op:0},{order:'random',sm:.3,dur:1,ease:'lin'});
add('rnd-drop','Случайное падение','Эффекты',{pos:[0,-1.5],rot:30,op:0},{order:'random',sm:.4,dur:.9});
add('ink','Чернила','Эффекты',{scale:[200,200],blur:.3,op:0},{based:'words',dur:.9});

/* ---------- СТИЛИ ---------- */
var S=[];
function look(id,name,o){S.push(Object.assign({id:id,name:name,type:'look',cat:'Стили',fonts:['ArialRoundedMTBold','Arial-Black','Arial-BoldMT'],css:'"Arial Rounded MT Bold","Arial Black",Arial,sans-serif',fill:[1,1,1],stroke:null,sw:0,sh:null,trk:0,size:110},o));}
var COMIC={fonts:['ComicSansMS-Bold','Verdana-Bold','Arial-Black'],css:'"Comic Sans MS","Chalkboard SE","Marker Felt","Arial Black",sans-serif'};
var IMPACT={fonts:['Impact','Arial-Black'],css:'Impact,"Arial Narrow Bold","Arial Black",sans-serif'};
var SEGOE={fonts:['SegoeUI-Bold','SegoeUI-Semibold','ArialMT','Arial-BoldMT'],css:'-apple-system,"SF Pro Display","Segoe UI",Arial,sans-serif'};
var CHILL={fonts:['Arial-Black','Arial-BoldMT'],css:'"Arial Black",Arial,sans-serif'};
look('sub','Субтитры',{fonts:['Arial-BoldMT','ArialMT'],css:'Arial,"Segoe UI",sans-serif',fill:[1,1,1],stroke:[0,0,0],sw:9,sh:{c:[0,0,0],o:60,d:4,b:8,dir:135},size:72});
look('hype','Хайп жёлтый',Object.assign({},COMIC,{fill:hx('#FFD400'),stroke:[0,0,0],sw:16,sh:{c:[0,0,0],o:100,d:10,b:0,dir:135}}));
look('comic-red','Комикс красный',Object.assign({},COMIC,{fill:hx('#FF2D2D'),stroke:[0,0,0],sw:16,sh:{c:[0,0,0],o:100,d:12,b:0,dir:135}}));
look('lime','Лайм-стикер',Object.assign({},COMIC,{fill:hx('#A6FF00'),stroke:[0,0,0],sw:16,sh:{c:[0,0,0],o:100,d:10,b:0,dir:135}}));
look('retro-blue','Ретро синий',Object.assign({},COMIC,{fill:hx('#1E5BFF'),stroke:hx('#06124a'),sw:14,sh:{c:hx('#06124a'),o:100,d:9,b:0,dir:135}}));
look('xp','Windows XP',Object.assign({},COMIC,{fill:[1,1,1],stroke:hx('#1a47a0'),sw:12,sh:{c:hx('#0b2a6b'),o:90,d:7,b:3,dir:135}}));
look('impact-w','Импакт белый',Object.assign({},IMPACT,{fill:[1,1,1],stroke:[0,0,0],sw:14,sh:{c:[0,0,0],o:100,d:8,b:0,dir:135},trk:20}));
look('impact-y','Импакт жёлтый',Object.assign({},IMPACT,{fill:hx('#FFE600'),stroke:[0,0,0],sw:14,sh:{c:[0,0,0],o:100,d:8,b:0,dir:135},trk:20}));
look('sticker','Чёрный стикер',Object.assign({},CHILL,{fill:[0,0,0],stroke:[1,1,1],sw:16,sh:{c:[0,0,0],o:70,d:8,b:6,dir:135}}));
look('gold','Золото',Object.assign({},CHILL,{fill:hx('#FFC93C'),stroke:hx('#5a3a00'),sw:10,sh:{c:[0,0,0],o:80,d:8,b:4,dir:135}}));
look('mint','Мятный',Object.assign({},COMIC,{fill:hx('#30D5C8'),stroke:hx('#003a36'),sw:14,sh:{c:hx('#003a36'),o:100,d:8,b:0,dir:135}}));
look('violet','Фиолетовая ночь',Object.assign({},COMIC,{fill:hx('#BF5AF2'),stroke:hx('#1c0033'),sw:14,sh:{c:hx('#1c0033'),o:100,d:9,b:0,dir:135}}));
look('neon-p','Неон розовый',Object.assign({},CHILL,{fill:[1,1,1],stroke:null,sw:0,sh:{c:hx('#ff2dd4'),o:100,d:0,b:36,dir:135}}));
look('neon-b','Неон голубой',Object.assign({},CHILL,{fill:[1,1,1],stroke:null,sw:0,sh:{c:hx('#18d4ff'),o:100,d:0,b:36,dir:135}}));
look('ios','iOS чистый',Object.assign({},SEGOE,{fill:[1,1,1],stroke:null,sw:0,sh:{c:[0,0,0],o:45,d:6,b:18,dir:135},size:100}));
look('mono','Минимал чёрный',Object.assign({},SEGOE,{fill:hx('#111111'),stroke:null,sw:0,sh:null,size:100}));
look('outline','Только контур',Object.assign({},CHILL,{nofill:true,fill:[1,1,1],stroke:[1,1,1],sw:5,sh:null}));

/* ---------- ПЕТЛИ ---------- */
var L=[];
function loop(id,name,p,o){L.push(Object.assign({id:id,name:name,type:'loop',cat:'Петли',mode:'wiggle',p:p,freq:2,corr:0},o||{}));}
loop('sway','Покачивание',{pos:[0,.05],rot:3},{freq:1.5});
loop('shake','Дрожь',{pos:[.025,.025]},{freq:14});
loop('glitchL','Глитч-тряска',{pos:[.08,0],skew:15},{freq:7});
loop('breath','Дыхание',{scale:[110,110]},{freq:.8,corr:100});
loop('float','Плавание',{pos:[.08,.14]},{freq:.7});
loop('chaos','Хаос',{pos:[.12,.12],rot:12},{freq:3});
loop('flicker','Мерцание',{op:25},{freq:9});
loop('jelly','Желе',{scale:[112,92],rot:4},{freq:2.5});
loop('wave','Волна',{pos:[0,-.3]},{mode:'wave',W:.5,period:1.6});
loop('wave-r','Волна · наклон',{rot:14},{mode:'wave',W:.5,period:1.6});
loop('wave-p','Волна · пульс',{scale:[135,135]},{mode:'wave',W:.45,period:1.4});

/* ---------- ГОТОВЫЕ (стиль + анимация + петля) ---------- */
var C=[];
function combo(id,name,l,a,lp){C.push({id:id,name:name,type:'combo',cat:'Готовые',look:l,anim:a,loop:lp||null});}
combo('c1','YouTube хайп','hype','pop-big','sway');
combo('c2','Ретро-интро','retro-blue','glitch','glitchL');
combo('c3','XP окно','xp','drop-big','float');
combo('c4','Неон-вывеска','neon-p','neon-on','flicker');
combo('c5','Голубой неон','neon-b','blur-in','breath');
combo('c6','Золотой титул','gold','gold','float');
combo('c7','Комикс-удар','comic-red','stomp','shake');
combo('c8','Лайм-прыжок','lime','pop','wave');
combo('c9','Чистый iOS','ios','bslide-u','breath');
combo('c10','Импакт-мем','impact-w','type-p');
combo('c11','Фиолет-спин','violet','spin','jelly');
combo('c12','Мята-слайд','mint','slide-l-w','sway');
combo('c13','Контур-призрак','outline','ghost','float');
combo('c14','Жёлтый импакт','impact-y','rnd-drop','shake');
combo('c15','Стикер-зум','sticker','zoom-w','wave-r');
combo('c16','Минимал','mono','fade-l');

window.TFX={anims:A,looks:S,loops:L,combos:C,
  byId:function(list,id){for(var i=0;i<list.length;i++)if(list[i].id===id)return list[i];return null;}};
})();
