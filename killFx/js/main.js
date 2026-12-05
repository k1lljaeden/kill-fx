(function(){
var cs=new CSInterface(), T=window.TFX;
var $=function(s){return document.querySelector(s);};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v));};
var EASE={lin:function(t){return t;},out:function(t){return 1-Math.pow(1-t,3);},expo:function(t){return t>=1?1:1-Math.pow(2,-10*t);},inout:function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}};
var REF=110; // базовый размер шрифта AE для стилей

/* ================= Stage: движок превью ================= */
function Stage(el,o){
  this.el=el;this.o=Object.assign({fs:44,auto:true},o||{});
  this.text='Текст';this.look=null;this.anim=null;this.loop=null;
  this.P={k:1,dur:.8,delay:.2,sm:.5,out:false,outDur:.6,size:110};
  this.t0=performance.now();this.raf=0;this.static=true;
  this.build();
}
Stage.prototype.setText=function(t){this.text=t&&t.length?t:' ';this.build();};
Stage.prototype.build=function(){
  var el=this.el;el.innerHTML='';
  var box=document.createElement('div');box.className='stx';el.appendChild(box);this.box=box;
  this.lines=[];this.words=[];this.chars=[];
  var self=this;
  this.text.split('\n').forEach(function(line){
    var ln=document.createElement('div');ln.className='ln';box.appendChild(ln);self.lines.push(ln);
    var ws=line.split(/\s+/).filter(Boolean);
    if(!ws.length){ln.innerHTML='&nbsp;';}
    ws.forEach(function(w,wi){
      var wd=document.createElement('span');wd.className='wd';
      for(var i=0;i<w.length;i++){var c=document.createElement('span');c.className='ch';c.textContent=w[i];wd.appendChild(c);self.chars.push(c);}
      ln.appendChild(wd);self.words.push(wd);
      if(wi<ws.length-1)ln.appendChild(document.createTextNode(' '));
    });
  });
  this.fs=this.o.fs;box.style.fontSize=this.fs+'px';
  var fe=this.o.fit||el;
  if(this.o.auto&&fe.clientWidth>0){var g=0;while((box.offsetWidth>fe.clientWidth*.9||box.offsetHeight>fe.clientHeight*.82)&&this.fs>10&&g++<60){this.fs-=2;box.style.fontSize=this.fs+'px';}}
  this.applyLook();this.setupOrder();this.draw(0,true);
};
Stage.prototype.applyLook=function(){
  var L=this.look,b=this.box.style,q=this.fs/(this.P.size||REF);
  var rgb=function(c,a){return 'rgba('+Math.round(c[0]*255)+','+Math.round(c[1]*255)+','+Math.round(c[2]*255)+','+(a==null?1:a)+')';};
  this.base=L?L.fill:[1,1,1];
  b.fontFamily=L?L.css:'-apple-system,"Segoe UI",Arial,sans-serif';
  b.color=L&&L.nofill?'transparent':rgb(this.base);
  b.letterSpacing=L&&L.trk?(L.trk/1000)+'em':'0';
  var sh=[];
  if(L){
    var r=(L.stroke?L.sw*q*(this.fs/REF>0?1:1)/2:0), N=18;
    var ring=function(rad,col,dx,dy){var a=[];for(var i=0;i<N;i++){var ang=i/N*6.2832;a.push((Math.cos(ang)*rad+dx).toFixed(1)+'px '+(Math.sin(ang)*rad+dy).toFixed(1)+'px 0 '+col);}return a;};
    var dx=0,dy=0;
    if(L.sh){var d=L.sh.d*q,ang=L.sh.dir*Math.PI/180;dx=Math.sin(ang)*d;dy=-Math.cos(ang)*d;}
    if(L.stroke&&r>.4){var sc=rgb(L.stroke);sh=sh.concat(ring(r,sc,0,0),ring(r*.6,sc,0,0));}
    if(L.sh){
      var c=rgb(L.sh.c,L.sh.o/100);
      if(L.sh.b<=0.5){var rr=Math.max(r,.01);sh=sh.concat(ring(rr,c,dx,dy),ring(rr*.6,c,dx,dy),[dx.toFixed(1)+'px '+dy.toFixed(1)+'px 0 '+c]);}
      else sh.push(dx.toFixed(1)+'px '+dy.toFixed(1)+'px '+(L.sh.b*q).toFixed(1)+'px '+c,dx.toFixed(1)+'px '+dy.toFixed(1)+'px '+(L.sh.b*q*.5).toFixed(1)+'px '+c);
    }
  }
  b.textShadow=sh.join(',');
};
Stage.prototype.units=function(a){return a.based==='words'?this.words:a.based==='lines'?this.lines:this.chars;};
Stage.prototype.setupOrder=function(){
  var a=this.anim;if(!a){this.ord=null;return;}
  var u=this.units(a),n=u.length,ord=[],i;
  for(i=0;i<n;i++)ord.push((i+.5)/n);
  if(a.order==='rtl')ord=ord.map(function(x){return 1-x;});
  if(a.order==='random'){var s=7;for(i=n-1;i>0;i--){s=(s*9301+49297)%233280;var j=Math.floor(s/233280*(i+1));var t=ord[i];ord[i]=ord[j];ord[j]=t;}}
  this.ord=ord;
};
Stage.prototype.set=function(k,v){this[k]=v;if(k==='look'){this.applyLook();}if(k==='anim'){this.setupOrder();}};
function acc(S,p,c,k,fs){
  if(!p)return;
  if(p.pos){S.x+=p.pos[0]*fs*k*c;S.y+=p.pos[1]*fs*k*c;}
  if(p.scale){S.sx*=1+(p.scale[0]/100-1)*k*c;S.sy*=1+(p.scale[1]/100-1)*k*c;}
  if(p.rot)S.rot+=p.rot*k*c;
  if(p.op!=null)S.op*=1+(p.op/100-1)*Math.abs(c);
  if(p.blur)S.bl+=p.blur*fs*k*Math.abs(c);
  if(p.trk)S.tr+=p.trk*k*c;
  if(p.skew)S.sk+=p.skew*k*c;
  if(p.fill)S.fill=[p.fill,c];
}
function paint(el,S,base){
  el.style.transform='translate('+S.x.toFixed(2)+'px,'+S.y.toFixed(2)+'px) rotate('+S.rot.toFixed(2)+'deg) skewX('+S.sk.toFixed(2)+'deg) scale('+Math.max(S.sx,0).toFixed(3)+','+Math.max(S.sy,0).toFixed(3)+')';
  el.style.opacity=clamp(S.op,0,1);
  el.style.filter=S.bl>.05?'blur('+S.bl.toFixed(2)+'px)':'';
  el.style.letterSpacing=S.tr?(S.tr/1000)+'em':'';
  if(S.fill){var f=S.fill[0],c=S.fill[1];el.style.color='rgb('+[0,1,2].map(function(i){return Math.round((base[i]+(f[i]-base[i])*c)*255);}).join(',')+')';}
  else el.style.color='';
}
var newS=function(){return {x:0,y:0,sx:1,sy:1,rot:0,op:1,bl:0,tr:0,sk:0,fill:null};};
/* time — секунды; static — финальное состояние */
Stage.prototype.draw=function(time,stat){
  var P=this.P,a=this.anim,lp=this.loop,fs=this.fs,k=P.k,te=1,self=this;
  if(!stat&&a){
    var Tin=P.delay+P.dur,hold=1.4,To=P.out?P.outDur:0,tot=Tin+hold+To+.7,tt=time%tot,t=1;
    if(tt<P.delay)t=0;else if(tt<Tin)t=(tt-P.delay)/P.dur;
    else if(P.out&&tt>Tin+hold)t=1-clamp((tt-Tin-hold)/P.outDur,0,1);
    te=(EASE[(P.out&&tt>Tin+hold)?'inout':a.ease]||EASE.out)(clamp(t,0,1));
  }
  var smv=P.sm,E=te*(1+smv);
  var cov=function(i){var x=self.ord[i];return smv<=0.001?(E>x?0:1):1-clamp((E-x)/smv,0,1);};
  var amp=stat?0:(a?te:1);
  var all=[this.chars,this.words,this.lines];
  all.forEach(function(arr){arr.forEach(function(el){el.__S=newS();});});
  if(a){var u=this.units(a);u.forEach(function(el,i){acc(el.__S,a.p,cov(i),k,fs);});}
  if(lp&&!stat){
    var n=this.chars.length;
    this.chars.forEach(function(el,i){
      var c;
      if(lp.mode==='wave'){
        var W=lp.W,cc=-W/2+((time/lp.period)%1)*(1+W),x=(i+.5)/n,d=x-cc;
        c=Math.abs(d)<W/2?.5+.5*Math.cos(2*Math.PI*d/W):0;
      }else{
        var ph=i*2.3*(1-lp.corr/100),f=lp.freq*2*Math.PI;
        var nz=Math.sin(f*time*.5+ph)*.6+Math.sin(f*time*.5*1.7+ph*2.1)*.4;
        c=lp.p.op!=null?.5+.5*nz:nz;
      }
      acc(el.__S,lp.p,c*amp,k,fs);
    });
  }
  all.forEach(function(arr){arr.forEach(function(el){paint(el,el.__S,self.base);});});
};
Stage.prototype.start=function(){
  var self=this;this.static=false;this.t0=performance.now();cancelAnimationFrame(this.raf);
  var f=function(now){self.draw((now-self.t0)/1000,false);self.raf=requestAnimationFrame(f);};
  this.raf=requestAnimationFrame(f);
};
Stage.prototype.stop=function(){cancelAnimationFrame(this.raf);this.static=true;this.draw(0,true);};

/* ================= Состояние ================= */
var st={tab:'combos',cat:'Все',q:'',sel:null,bg:'bg-dark'};
var TABS=[['combos','Готовые'],['anims','Анимации'],['looks','Стили'],['loops','Петли'],['fav','\u2605']];
var main=new Stage($('#stage'),{fs:46,auto:true,fit:$('#stagebox')});
main.setText($('#txt').value);
var tiles=[];
var key=function(p){return p.type+':'+p.id;};
var store={get:function(k,d){try{var v=localStorage.getItem('killfx.'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:function(k,v){try{localStorage.setItem('killfx.'+k,JSON.stringify(v));}catch(e){}}};
var favs=store.get('fav',[]);

/* ---- контролы ---- */
function slider(id,label,min,max,val){return '<div class="row"><label>'+label+'</label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'"><output id="o-'+id+'"></output></div>';}
function sw(id,label,hint,on){return '<div class="row sw-row"><div><span class="lbl">'+label+'</span><span class="hint">'+hint+'</span></div><label class="sw"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i></label></div>';}
$('#ctl-a').innerHTML=slider('p-dur','Длительность',10,300,80)+slider('p-delay','Задержка',0,300,20)+slider('p-sm','Каскад',0,100,50)+slider('p-k','Сила',20,250,100)+slider('p-outd','Исчез. длит.',10,150,40)+sw('p-out','Исчезание','текст плавно уходит в конце слоя',true);
$('#ctl-l').innerHTML=slider('p-size','Размер',30,300,110)+slider('p-len','Длина слоя',10,300,40)+
  sw('p-play','На курсор','новый слой встанет на текущий кадр',true)+
  sw('p-split','Строка = слой','каждая строка текста — отдельный слой по очереди',false)+
  sw('p-rep','Заменить текст','у выбранных слоёв',false);
$('#ctl-t').innerHTML=slider('p-step','Шаг лесенки',1,60,6)+
  '<div class="btnrow"><button class="ghost" id="t-stag" title="Сдвинуть выбранные слои друг за другом на N кадров">Лесенка слоёв</button><button class="ghost" id="t-center" title="Центрировать выбранные текстовые слои">Центр</button><button class="ghost" id="t-sel" title="Выделить все текстовые слои композиции">Все тексты</button></div>';
function sel(id,label,opts){return '<div class="row"><label>'+label+'</label><select id="'+id+'">'+opts.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>';}).join('')+'</select></div>';}
$('#ctl-s').innerHTML=
  '<div class="asr"><div class="asr-btns"><button class="primary sm" id="asr">Распознать выбранный слой</button><button class="ghost" id="asr-stop" style="display:none">Стоп</button></div>'+
  '<div class="prog" id="prog"><i></i></div><div class="subinfo" id="asr-st">Выдели слой с видео или аудио и нажми «Распознать»</div>'+
  '<button class="ghost" id="asr-inst" style="display:none">Установить Whisper (pip)</button></div>'+
  sel('s-lang','Язык',[['auto','Авто'],['ru','Русский'],['en','English'],['uk','Українська'],['de','Deutsch'],['es','Español'],['fr','Français'],['pl','Polski'],['tr','Türkçe']])+
  sel('s-model','Модель',[['tiny','tiny · очень быстро'],['base','base · быстро'],['small','small · баланс'],['medium','medium · точнее']])+
  '<textarea id="subtxt" rows="4" spellcheck="false" placeholder="Сюда попадёт распознанный текст — его можно править. Или вставь свой текст / SRT"></textarea>'+
  '<div class="subinfo" style="text-align:left">Показывать:</div><div class="chips wrapchips" id="gmode"></div>'+
  slider('p-nw','Слов за раз',2,8,3)+slider('p-max','Знаков в строке',12,60,30)+slider('p-sh','Сдвиг тайминга',-300,300,0)+
  slider('p-cps','Скорость чтения',8,30,15)+slider('p-sz','Размер',30,200,72)+slider('p-ypos','Высота',40,95,80)+
  sw('p-caps','Заглавные','ПРИВЕТ вместо Привет',true)+sw('p-nopunct','Без знаков','убрать . , ! ? и т. п.',false)+sw('p-one','Один слой','быстро: все реплики в одном слое',true)+
  '<div class="subinfo" id="subinfo">Реплик: 0</div><button class="primary" id="mksub" style="flex:none;width:100%;padding:10px;font-size:13px">Создать субтитры</button>';
var FMT={'p-outd':function(v){return (v/100).toFixed(2)+'с';},'p-cps':function(v){return v+' зн/с';},'p-max':function(v){return v;},'p-sz':function(v){return v;},'p-nw':function(v){return v;},'p-sh':function(v){return (v>0?'+':'')+v+' мс';},'p-ypos':function(v){return v+'%';},'p-dur':function(v){return (v/100).toFixed(2)+'с';},'p-delay':function(v){return (v/100).toFixed(2)+'с';},'p-sm':function(v){return v+'%';},'p-k':function(v){return v+'%';},'p-size':function(v){return v;},'p-len':function(v){return (v/10).toFixed(1)+'с';},'p-step':function(v){return v+' к';}};
function upd(el){var mn=+el.min,mx=+el.max;el.style.setProperty('--p',((el.value-mn)/(mx-mn)*100)+'%');$('#o-'+el.id).textContent=FMT[el.id](+el.value);}
var SAVED=store.get('set2',{});
function saveSet(){var o={};document.querySelectorAll('#app input[type=range],#app .sw input,#app select').forEach(function(e){o[e.id]=e.type==='checkbox'?e.checked:(e.tagName==='SELECT'?e.value:+e.value);});store.set('set2',o);}
document.querySelectorAll('#app input[type=range],#app .sw input,#app select').forEach(function(el){
  if(SAVED[el.id]!=null){if(el.type==='checkbox')el.checked=SAVED[el.id];else el.value=SAVED[el.id];}
  if(el.type==='range'){upd(el);el.addEventListener('input',function(){upd(el);saveSet();syncP();});}
  else el.addEventListener('change',function(){saveSet();syncP();});
});
function setSlider(id,v){var el=$('#'+id);el.value=v;upd(el);}
function params(){return {k:+$('#p-k').value/100,dur:+$('#p-dur').value/100,delay:+$('#p-delay').value/100,sm:+$('#p-sm').value/100,out:$('#p-out').checked,outDur:+$('#p-outd').value/100,size:+$('#p-size').value};}
function syncP(){main.P=params();main.applyLook();main.setupOrder();restart();}
function restart(){main.start();}

/* ---- фоны ---- */
['bg-dark','bg-ocean','bg-xp','bg-snow','bg-light','bg-green','bg-check'].forEach(function(c){
  var b=document.createElement('b');b.className=c+(c===st.bg?' on':'');b.onclick=function(){
    $('#stagebox').className='stagebox '+c;st.bg=c;document.querySelectorAll('#bgs b').forEach(function(x){x.classList.remove('on');});b.classList.add('on');};
  $('#bgs').appendChild(b);
});
$('#replay').onclick=restart;
$('#rand').onclick=function(){
  var r=function(a){return a[Math.floor(Math.random()*a.length)];};
  main.set('look',r(T.looks));main.set('anim',r(T.anims));main.set('loop',Math.random()<.5?r(T.loops):null);
  setSlider('p-dur',Math.round(main.anim.dur*100));setSlider('p-sm',Math.round(main.anim.sm*100));setSlider('p-size',main.look.size||110);
  st.sel=null;document.querySelectorAll('.tile').forEach(function(t){t.classList.remove('on');});
  main.P=params();main.applyLook();main.setupOrder();renderStack();restart();
};

/* ---- стек активных слоёв ---- */
function renderStack(){
  var s=$('#stack');s.innerHTML='';
  [['look','Стиль'],['anim','Анимация'],['loop','Петля']].forEach(function(p){
    var v=main[p[0]];if(!v)return;
    var d=document.createElement('span');d.className='pill';d.innerHTML='<small>'+p[1]+'</small>'+v.name+'<u>&#10005;</u>';
    d.querySelector('u').onclick=function(){main.set(p[0],null);renderStack();restart();};s.appendChild(d);
  });
}
function pick(p){
  st.sel=key(p);
  var anim=null;
  if(p.type==='combo'){main.set('look',T.byId(T.looks,p.look));main.set('anim',T.byId(T.anims,p.anim));main.set('loop',p.loop?T.byId(T.loops,p.loop):null);anim=main.anim;}
  else if(p.type==='look')main.set('look',p);
  else if(p.type==='anim'){main.set('anim',p);anim=p;}
  else main.set('loop',p);
  if(anim){setSlider('p-dur',Math.round(anim.dur*100));setSlider('p-sm',Math.round(anim.sm*100));}
  if(main.look)setSlider('p-size',main.look.size||110);
  main.P=params();main.applyLook();main.setupOrder();
  renderStack();restart();
  document.querySelectorAll('.tile').forEach(function(t){t.classList.toggle('on',t.dataset.k===st.sel);});
}

/* ---- список пресетов ---- */
function source(){
  if(st.tab==='fav'){var all=T.combos.concat(T.anims,T.looks,T.loops);return all.filter(function(p){return favs.indexOf(key(p))>=0;});}
  return T[st.tab];
}
function list(){return source().filter(function(p){return (st.cat==='Все'||p.cat===st.cat)&&(!st.q||p.name.toLowerCase().indexOf(st.q)>=0);});}
function renderChips(){
  var cats=['Все'];source().forEach(function(p){if(cats.indexOf(p.cat)<0)cats.push(p.cat);});
  var c=$('#chips');c.innerHTML='';
  if(cats.length<=2||st.tab==='fav'){c.style.display='none';return;}c.style.display='';
  cats.forEach(function(n){var b=document.createElement('button');b.className='chip'+(n===st.cat?' on':'');b.textContent=n;b.onclick=function(){st.cat=n;renderChips();renderGrid();};c.appendChild(b);});
}
function renderGrid(){
  tiles.forEach(function(s){s.stop();});tiles=[];
  var g=$('#grid');g.innerHTML='';
  var items=list();
  if(!items.length){g.innerHTML='<div class="empty">'+(st.tab==='fav'?'Нажми \u2605 на пресете, чтобы сохранить его сюда':'Ничего не найдено')+'</div>';}
  items.forEach(function(p){
    var t=document.createElement('div');t.className='tile'+(st.sel===key(p)?' on':'');t.dataset.k=key(p);
    var ts=document.createElement('div');ts.className='ts';
    var nm=document.createElement('div');nm.className='nm';nm.textContent=p.name;nm.title=p.name;
    var star=document.createElement('span');star.className='star'+(favs.indexOf(key(p))>=0?' on':'');star.textContent='\u2605';
    star.onclick=function(e){e.stopPropagation();var i=favs.indexOf(key(p));if(i>=0)favs.splice(i,1);else favs.push(key(p));store.set('fav',favs);star.classList.toggle('on',i<0);if(st.tab==='fav'){renderChips();renderGrid();}};
    t.appendChild(ts);t.appendChild(nm);t.appendChild(star);g.appendChild(t);
    var s=new Stage(ts,{fs:p.type==='look'||p.type==='combo'?19:21,auto:false});
    s.P={k:1,dur:p.dur||.8,delay:.1,sm:p.sm!=null?p.sm:.5,out:false,outDur:.6,size:110};
    s.setText('Текст');
    if(p.type==='look'){s.set('look',p);}
    if(p.type==='anim')s.set('anim',p);
    if(p.type==='loop'){s.set('loop',p);}
    if(p.type==='combo'){var l=T.byId(T.looks,p.look),a=T.byId(T.anims,p.anim);s.set('look',l);s.set('anim',a);s.P.dur=a.dur;s.P.sm=a.sm;if(p.loop)s.set('loop',T.byId(T.loops,p.loop));}
    s.applyLook();s.draw(0,true);
    t.onmouseenter=function(){s.start();};t.onmouseleave=function(){s.stop();};
    t.onclick=function(){pick(p);};
    tiles.push(s);
  });
  var total=T.anims.length+T.looks.length+T.loops.length+T.combos.length;
  $('#count').textContent=items.length+' / '+total;
}
function renderTabs(){
  var tb=$('#tabs');tb.querySelectorAll('button').forEach(function(b){b.remove();});
  TABS.forEach(function(t){var b=document.createElement('button');b.textContent=t[1];b.className=st.tab===t[0]?'on':'';
    b.onclick=function(){st.tab=t[0];st.cat='Все';renderTabs();renderChips();renderGrid();};tb.appendChild(b);});
  thumb();
}
function thumb(){
  var th=$('#tabs .thumb'),on=$('#tabs button.on');if(!on)return;
  th.style.width=on.offsetWidth+'px';th.style.transform='translateX('+on.offsetLeft+'px)';
  var sg=$('#tabs');if(on.offsetLeft<sg.scrollLeft)sg.scrollLeft=on.offsetLeft-4;else if(on.offsetLeft+on.offsetWidth>sg.scrollLeft+sg.clientWidth)sg.scrollLeft=on.offsetLeft+on.offsetWidth-sg.clientWidth+4;
}

$('#q').addEventListener('input',function(e){st.q=e.target.value.toLowerCase().trim();renderGrid();});
$('#txt').addEventListener('input',function(e){main.setText(e.target.value);restart();});

/* ---- связь с After Effects ---- */
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(function(){t.classList.remove('show');},3000);}
function strip(o){return o?JSON.parse(JSON.stringify(o)):null;}
function host(payload){
  if(!cs.hasHost()){toast('Вне After Effects работает только предпросмотр');return;}
  cs.evalScript('kfxRun('+JSON.stringify(payload)+')',function(r){toast(r||'Готово');});
}
$('#apply').onclick=function(){
  if(!main.look&&!main.anim&&!main.loop){toast('Выберите пресет');return;}
  var P=params(),anim=main.anim,outOnly=false;
  if(!anim&&P.out){anim=T.byId(T.anims,'fade');outOnly=true;}
  host({text:$('#txt').value||'Текст',replaceText:$('#p-rep').checked,size:P.size,place:$('#p-play').checked,len:+$('#p-len').value/10,split:$('#p-split').checked,
    look:strip(main.look),anim:strip(anim),loop:strip(main.loop),outOnly:outOnly,
    P:{k:P.k,dur:P.dur,delay:P.delay,sm:P.sm,out:P.out,outDur:P.outDur}});
};
$('#clear').onclick=function(){host({clear:true});};
$('#t-stag').onclick=function(){host({tool:'stagger',step:+$('#p-step').value});};
$('#t-center').onclick=function(){host({tool:'center'});};
$('#t-sel').onclick=function(){host({tool:'selectTexts'});};


/* ================= Субтитры: распознавание + нарезка ================= */
var S={words:null};           // распознанные слова во времени композиции
var nd=null;try{nd={cp:require('child_process'),fs:require('fs'),path:require('path'),os:require('os')};}catch(e){}
var isWin=navigator.platform.indexOf('Win')===0;
st.gm=store.get('gm','1');
var GM=[['1','1 слово'],['n','Несколько слов'],['p','Фразы']];
function renderGM(){
  var g=$('#gmode');g.innerHTML='';
  GM.forEach(function(x){var b=document.createElement('button');b.className='chip'+(st.gm===x[0]?' on':'');b.textContent=x[1];
    b.onclick=function(){st.gm=x[0];store.set('gm',x[0]);renderGM();subInfo();};g.appendChild(b);});
  $('#p-nw').closest('.row').style.display=st.gm==='n'?'':'none';
  $('#p-max').closest('.row').style.display=st.gm==='1'?'none':'';
}
function toSec(s){var a=s.replace(',','.').split(':');return (+a[0])*3600+(+a[1])*60+parseFloat(a[2]);}
function parseSRT(t){
  var blocks=t.replace(/\r/g,'').split(/\n\s*\n/),cues=[],first=null;
  blocks.forEach(function(b){
    var ls=b.split('\n').map(function(x){return x.trim();}).filter(Boolean),i=-1;
    ls.forEach(function(l,k){if(i<0&&l.indexOf('-->')>=0)i=k;});
    if(i<0)return;
    var mt=ls[i].match(/(\d+:\d\d:\d\d[,.]\d+)\s*-->\s*(\d+:\d\d:\d\d[,.]\d+)/);if(!mt)return;
    var a=toSec(mt[1]),z=toSec(mt[2]),tx=ls.slice(i+1).join('\n');if(!tx)return;
    if(first===null)first=a;
    cues.push({text:tx,start:a-first,dur:Math.max(.3,z-a)});
  });
  return cues;
}
function expandSRT(cues){
  var w=[];
  cues.forEach(function(c){
    var tk=c.text.replace(/\n/g,' ').split(/\s+/).filter(Boolean),tot=tk.join('').length||1,t=c.start;
    tk.forEach(function(x){var d=c.dur*x.length/tot;w.push({w:x,s:t,e:t+d});t+=d;});
  });
  return w;
}
function synthWords(raw,cps){
  var w=[],t=0;
  raw.replace(/\r/g,'').split('\n').forEach(function(line,li){
    var tk=line.split(/\s+/).filter(Boolean);if(li>0&&tk.length)t+=.35;
    tk.forEach(function(x){
      var d=Math.max(.18,x.length/cps+.06);w.push({w:x,s:t,e:t+d});t+=d;
      if(/[.!?\u2026]["\u00bb\u201d)]*$/.test(x))t+=.45;else if(/[,;:]$/.test(x))t+=.2;
    });
  });
  return w;
}
/* правленый текст ↔ распознанные слова: если слов столько же — тайминг 1:1, иначе растягиваем пропорционально */
function alignWords(tokens,words){
  var n=tokens.length,m=words.length;
  if(n===m)return tokens.map(function(t,i){return {w:t,s:words[i].s,e:words[i].e};});
  var at=function(x){var a=Math.min(m-1,Math.floor(x)),fr=x-a;return words[a].s+fr*(words[a].e-words[a].s);};
  return tokens.map(function(t,i){return {w:t,s:at(i*m/n),e:at((i+1)*m/n)};});
}
function wrap2(s,max){
  if(s.length<=max||s.indexOf('\n')>=0)return s;
  var mid=s.length/2,cut=-1,best=1e9,i;
  for(i=1;i<s.length-1;i++){if(s.charAt(i)===' '){var d=Math.abs(i-mid);if(d<best){best=d;cut=i;}}}
  return cut<0?s:s.slice(0,cut)+'\n'+s.slice(cut+1);
}
function group(words,mode,N,max){
  var cues=[],cur=[];
  var len=function(){return cur.map(function(x){return x.w;}).join(' ').length;};
  var flush=function(){if(cur.length){cues.push({text:cur.map(function(x){return x.w;}).join(' '),start:cur[0].s,end:cur[cur.length-1].e});cur=[];}};
  words.forEach(function(w){
    if(cur.length){
      var gap=w.s-cur[cur.length-1].e;
      if(mode==='p'&&(gap>.45||len()+1+w.w.length>max||cur.length>=9))flush();
      else if(mode!=='p'&&gap>.8)flush();
    }
    cur.push(w);
    if(mode==='1'||(mode==='n'&&cur.length>=N))flush();
    else if(mode==='p'){
      if(/[.!?\u2026]["\u00bb\u201d)]*$/.test(w.w))flush();
      else if(/[,;:]$/.test(w.w)&&len()>max*.55)flush();
    }
  });
  flush();
  return cues;
}
function finish(cues,abs,mode,timed){
  var sh=(+$('#p-sh').value)/1000,caps=$('#p-caps').checked,np=$('#p-nopunct').checked,max=+$('#p-max').value;
  if(timed){
    var HOLD=.35,TAIL=mode==='1'?.1:.18,MIN=mode==='1'?.22:.5;
    cues.forEach(function(c,i){
      var nx=cues[i+1],e=c.end;
      if(nx&&nx.start-e<HOLD)e=nx.start;else e=nx?Math.min(nx.start,e+TAIL):e+TAIL;
      if(e-c.start<MIN)e=nx?Math.min(nx.start,c.start+MIN):c.start+MIN;
      c.end=e;
    });
  }else{
    cues.forEach(function(c,i){var nx=cues[i+1];if(nx&&c.end>nx.start)c.end=nx.start;});
  }
  var out=[];
  cues.forEach(function(c){
    var tx=c.text;
    if(np)tx=tx.replace(/[.,!?\u2026;:"\u00ab\u00bb\u201c\u201d()]/g,'').replace(/[ \t]+/g,' ').trim();
    if(!tx)return;
    if(caps)tx=tx.toUpperCase();
    if(mode!=='1')tx=wrap2(tx,max);
    out.push({text:tx,start:Math.max(0,c.start+sh),dur:Math.max(.15,c.end-c.start)});
  });
  return {cues:out,abs:abs};
}
function buildCues(){
  var raw=$('#subtxt').value.trim();if(!raw)return null;
  var mode=st.gm,N=+$('#p-nw').value,max=+$('#p-max').value,cps=+$('#p-cps').value,words=null,abs=false,srtFlag=false;
  if(raw.indexOf('-->')>=0){
    var srt=parseSRT(raw);
    if(srt.length){
      if(mode==='p'){var rr=finish(srt.map(function(c){return {text:c.text,start:c.start,end:c.start+c.dur};}),false,mode,false);rr.srt=true;return rr;}
      words=expandSRT(srt);srtFlag=true;
    }
  }
  if(!words){
    var toks=raw.split(/\s+/).filter(Boolean);
    if(S.words&&S.words.length){words=alignWords(toks,S.words);abs=true;}
    else words=synthWords(raw,cps);
  }
  var res=finish(group(words,mode,N,max),abs,mode,true);res.srt=srtFlag;return res;
}
function fmtT(s){var m=Math.floor(s/60),r=Math.round(s%60);return m+':'+(r<10?'0':'')+r;}
function subInfo(){
  var r=buildCues(),el=$('#subinfo');
  if(!r||!r.cues.length){el.textContent='Распознай слой или вставь текст';return;}
  var c=r.cues,end=c[c.length-1].start+c[c.length-1].dur;
  el.textContent='Реплик: '+c.length+' \u00b7 '+(r.abs?'тайминг по голосу':(r.srt?'тайминг из SRT':'тайминг по скорости чтения'))+' \u00b7 '+fmtT(end-c[0].start);
}
['#subtxt','#p-cps','#p-max','#p-nw','#p-sh','#p-caps','#p-nopunct'].forEach(function(s){$(s).addEventListener(s==='#p-caps'||s==='#p-nopunct'?'change':'input',subInfo);});
$('#subtxt').addEventListener('input',function(){if(S.words&&!$('#subtxt').value.trim())S.words=null;});

/* ---- Whisper через Node (локально) ---- */
var PY=null,child=null;
function stat(t){$('#asr-st').textContent=t;}
function prog(p){$('#prog').style.setProperty('--w',(p*100)+'%');$('#prog').classList.toggle('on',p>0&&p<1);}
function findPython(cb){
  if(PY)return cb(PY);
  var c=isWin?[['py','-3'],['python'],['python3']]:[['python3'],['python']];
  (function t(i){
    if(i>=c.length)return cb(null);
    nd.cp.execFile(c[i][0],c[i].slice(1).concat(['-c','import sys;print(sys.version_info[0])']),{windowsHide:true},function(err,out){
      if(!err&&String(out).trim()==='3'){PY=c[i];cb(PY);}else t(i+1);
    });
  })(0);
}
function hasWhisper(cb){nd.cp.execFile(PY[0],PY.slice(1).concat(['-c','import faster_whisper']),{windowsHide:true},function(err){cb(!err);});}
function busy(on){$('#asr').disabled=on;$('#asr-stop').style.display=on?'':'none';if(!on)prog(0);}
function transcribe(info){
  var script=nd.path.join(cs.getSystemPath('extension'),'py','transcribe.py');
  var out=nd.path.join(nd.os.tmpdir(),'killfx_'+Date.now()+'.json');
  var k=info.stretch/100;
  var s0=Math.max(0,(info.inP-info.start)/k),e1=Math.max(0,(info.outP-info.start)/k);
  var args=PY.slice(1).concat([script,info.path,out,$('#s-model').value,$('#s-lang').value,String(s0),String(e1)]);
  var env=Object.assign({},process.env,{PYTHONIOENCODING:'utf-8',PYTHONUNBUFFERED:'1'});
  var err='';busy(true);prog(.02);stat('Запускаю распознавание...');
  child=nd.cp.spawn(PY[0],args,{windowsHide:true,env:env});
  child.stdout.on('data',function(d){String(d).split(/\r?\n/).forEach(function(l){
    if(l.indexOf('P:')===0){var p=parseFloat(l.slice(2));if(!isNaN(p)){prog(Math.max(.03,p));stat('Распознаю... '+Math.round(p*100)+'%');}}
    else if(l.indexOf('M:')===0)stat(l.slice(2));
  });});
  child.stderr.on('data',function(d){err=(err+String(d)).slice(-600);});
  child.on('error',function(e){busy(false);child=null;stat('Не удалось запустить Python: '+e.message);});
  child.on('close',function(code){
    child=null;busy(false);
    if(code!==0){stat(code===null?'Остановлено':'Ошибка: '+(err.trim().split('\n').pop()||'код '+code));return;}
    try{
      var r=JSON.parse(nd.fs.readFileSync(out,'utf8'));try{nd.fs.unlinkSync(out);}catch(e){}
      var ws=r.words.map(function(w){return {w:w.w,s:info.start+w.s*k,e:info.start+w.e*k};})
        .filter(function(w){return w.e>=info.inP-.05&&w.s<=info.outP+.05;});
      if(!ws.length){stat('Речь не найдена');return;}
      S.words=ws;$('#subtxt').value=ws.map(function(w){return w.w;}).join(' ');
      stat('Готово: '+ws.length+' слов · язык '+r.language+(info.remap?' · (есть Time Remap — тайминг может сместиться)':''));
      subInfo();
    }catch(e){stat('Не удалось прочитать результат: '+e.message);}
  });
}
$('#asr-stop').onclick=function(){if(child){try{child.kill();}catch(e){}}};
$('#asr').onclick=function(){
  if(!nd||!cs.hasHost()){toast('Распознавание работает только внутри After Effects');return;}
  $('#asr-inst').style.display='none';
  cs.evalScript('kfxSource()',function(r){
    if(!r||r.indexOf('ERR:')===0){stat((r||'ERR:Нет ответа от After Effects').slice(4));return;}
    var info;try{info=JSON.parse(r);}catch(e){stat('Не удалось прочитать слой');return;}
    stat('Ищу Python...');busy(true);
    findPython(function(py){
      if(!py){busy(false);stat('Python 3 не найден. Установи его с python.org (галочка «Add to PATH»).');return;}
      hasWhisper(function(ok){
        if(!ok){busy(false);stat('Нужен Whisper (один раз, ~200 МБ). Нажми «Установить».');$('#asr-inst').style.display='';return;}
        transcribe(info);
      });
    });
  });
};
$('#asr-inst').onclick=function(){
  if(!PY){stat('Сначала нажми «Распознать», чтобы найти Python');return;}
  $('#asr-inst').style.display='none';busy(true);stat('Устанавливаю faster-whisper... (пара минут)');
  var ch=nd.cp.spawn(PY[0],PY.slice(1).concat(['-m','pip','install','--upgrade','faster-whisper']),{windowsHide:true});
  var tail='';
  ch.stdout.on('data',function(d){tail=String(d).trim().split('\n').pop()||tail;stat('pip: '+tail.slice(0,60));});
  ch.stderr.on('data',function(d){tail=String(d).trim().split('\n').pop()||tail;});
  ch.on('close',function(c){busy(false);if(c===0)stat('Whisper установлен. Нажми «Распознать».');else{stat('Не вышло: '+tail.slice(0,90));$('#asr-inst').style.display='';}});
};

/* ---- создание ---- */
renderGM();subInfo();
$('#mksub').onclick=function(){
  var r=buildCues();if(!r||!r.cues.length){toast('Нет текста для субтитров');return;}
  var P=params(),look=main.look||T.byId(T.looks,'sub'),anim=main.anim||T.byId(T.anims,'fade');
  host({tool:$('#p-one').checked?'subs1':'subs',cues:r.cues,abs:r.abs,place:$('#p-play').checked,size:+$('#p-sz').value,yPos:+$('#p-ypos').value/100,
    look:strip(look),anim:strip(anim),loop:strip(main.loop),
    P:{k:P.k,dur:Math.min(P.dur,.45),delay:0,sm:P.sm,out:P.out,outDur:Math.min(P.outDur,.35)}});
};

/* ---- адаптивность: перестраиваем превью при смене размера панели ---- */
var rt=0,lastW=0;
function onResize(){clearTimeout(rt);rt=setTimeout(function(){var w=$('#stagebox').clientWidth,h=$('#stagebox').clientHeight;if(Math.abs(w-lastW)>2||true){lastW=w;main.build();restart();}thumb();},120);}
if(window.ResizeObserver){new ResizeObserver(onResize).observe($('#stagebox'));}
window.addEventListener('resize',onResize);

renderTabs();renderChips();renderGrid();
pick(T.combos[0]);
})();
