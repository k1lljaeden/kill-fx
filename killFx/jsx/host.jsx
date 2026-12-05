// kill.Fx — часть внутри After Effects (ExtendScript, ES3)

function kfxRun(P){
  app.beginUndoGroup("kill.Fx");
  var r;
  try{ r=kfxMain(P); }catch(e){ r="Ошибка: "+e.toString()+" (стр. "+e.line+")"; }
  app.endUndoGroup();
  return r;
}

function kfxSelText(comp){
  var out=[],sel=comp.selectedLayers,i;
  for(i=0;i<sel.length;i++){ if(sel[i] instanceof TextLayer) out.push(sel[i]); }
  return out;
}
function kfxClear(layer,prefix){
  var an=layer.property("ADBE Text Properties").property("ADBE Text Animators");
  for(var i=an.numProperties;i>=1;i--){
    if(an.property(i).name.indexOf(prefix)===0) an.property(i).remove();
  }
}
function kfxClearAll(layer){ kfxClear(layer,"kFX"); kfxClear(layer,"TFX"); }
function kfxRemoveShadow(layer){
  var fx=layer.property("ADBE Effect Parade"),n=["kFX Shadow","TFX Shadow"],i,old;
  for(i=0;i<n.length;i++){ old=fx.property(n[i]); if(old) old.remove(); }
}
function kfxCenter(layer,comp){
  var r=layer.sourceRectAtTime(comp.time,false);
  layer.property("Anchor Point").setValue([r.left+r.width/2,r.top+r.height/2]);
  layer.property("Position").setValue([comp.width/2,comp.height/2]);
}

function kfxMain(P){
  var comp=app.project.activeItem;
  if(!(comp instanceof CompItem)) return "Откройте композицию";
  var i,layers=kfxSelText(comp);

  // --- инструменты ---
  if(P.tool==="stagger"){
    var sl=comp.selectedLayers;
    if(sl.length<2) return "Выберите 2+ слоя";
    var base=sl[0].startTime, dt=P.step/comp.frameRate;
    for(i=0;i<sl.length;i++) sl[i].startTime=base+i*dt;
    return "Лесенка: "+sl.length+" сл. × "+P.step+" к";
  }
  if(P.tool==="center"){
    if(!layers.length) return "Выберите текстовый слой";
    for(i=0;i<layers.length;i++) kfxCenter(layers[i],comp);
    return "Отцентровано: "+layers.length;
  }
  if(P.tool==="selectTexts"){
    var n=0;
    for(i=1;i<=comp.numLayers;i++){ var L=comp.layer(i); if(L instanceof TextLayer){ L.selected=true; n++; } else L.selected=false; }
    return "Текстовых слоёв: "+n;
  }
  if(P.clear){
    if(!layers.length) return "Выберите текстовый слой";
    for(i=0;i<layers.length;i++){ kfxClearAll(layers[i]); kfxRemoveShadow(layers[i]); }
    return "Анимации kill.Fx убраны ("+layers.length+")";
  }

  if(P.tool==="subs"){
    var cues=P.cues,base=P.abs?0:(P.place?comp.time:0),made=0,q;
    for(q=0;q<cues.length;q++){
      var c=cues[q],s0=base+c.start,e0=s0+c.dur;
      if(s0>=comp.duration) break;
      if(e0>comp.duration) e0=comp.duration;
      var sl2=comp.layers.addText(c.text);
      sl2.startTime=s0; sl2.outPoint=e0;
      sl2.name="SUB "+(q+1<10?"0":"")+(q+1);
      var len2=e0-s0;
      var PP={k:P.P.k,dur:Math.min(P.P.dur,len2*0.5),delay:0,sm:P.P.sm,out:P.P.out,outDur:Math.min(P.P.outDur,len2*0.35)};
      kfxStyle(sl2,{text:c.text,size:P.size,look:P.look,anim:P.anim,loop:P.loop,outOnly:false,P:PP},true,c.text,comp);
      sl2.property("Position").setValue([comp.width/2,comp.height*(P.yPos||0.86)]);
      made++;
    }
    return "Субтитры: "+made+" сл.";
  }

  if(P.tool==="subs1"){
    var cs1=P.cues;
    if(!cs1||!cs1.length) return "Нет реплик";
    var base1=P.abs?0:(P.place?comp.time:0), k1;
    var lyr=comp.layers.addText(" ");
    lyr.name="SUBS kill.Fx";
    var sp=lyr.property("Source Text"), dd=sp.value;
    dd.justification=ParagraphJustification.CENTER_JUSTIFY;
    dd.applyFill=true; dd.fillColor=[1,1,1]; dd.fontSize=P.size;
    if(P.look) kfxApplyLook(dd,P.look,P.size);
    sp.setValue(dd);
    dd=sp.value;
    var t00=Math.max(0,base1+cs1[0].start-0.1);
    dd.text=""; sp.setValueAtTime(t00,dd);
    var lastB=0;
    for(k1=0;k1<cs1.length;k1++){
      var cc=cs1[k1], a1=base1+cc.start, b1=a1+cc.dur;
      if(a1>=comp.duration) break;
      dd.text=String(cc.text).replace(/\n/g,"\r"); sp.setValueAtTime(a1,dd);
      var nx=(k1+1<cs1.length)?base1+cs1[k1+1].start:null;
      if(nx===null||nx-b1>0.04){ dd.text=""; sp.setValueAtTime(b1,dd); }
      lastB=b1;
    }
    lyr.inPoint=t00;
    lyr.outPoint=Math.min(comp.duration,lastB+0.5);
    lyr.property("Position").setValue([comp.width/2,comp.height*(P.yPos||0.86)]);
    if(P.look&&P.look.sh) kfxShadow(lyr,P.look.sh,P.size);
    if(P.anim) kfxSubAnim(lyr,P.anim,P.P,P.size);
    if(P.loop) kfxLoop(lyr,P.loop,P.P,P.size);
    return "Субтитры: "+cs1.length+" реплик (1 слой)";
  }

  // --- применение ---
  var created=false, targets=layers, texts=[];
  if(!targets.length){
    created=true; targets=[];
    var t0=P.place?comp.time:0, len=P.len>0?P.len:3;
    var lines=[String(P.text)];
    if(P.split){
      var parts=String(P.text).split(/\r\n|\n|\r/), j; lines=[];
      for(j=0;j<parts.length;j++){ if(parts[j].replace(/\s+/g,"")!=="") lines.push(parts[j]); }
      if(!lines.length) lines=[String(P.text)];
    }
    for(i=0;i<lines.length;i++){
      var l=comp.layers.addText(lines[i]);
      var s=t0+(P.split?i*len:0);
      l.startTime=s;
      var e=s+len; if(e>comp.duration) e=comp.duration;
      if(e>s) l.outPoint=e;
      targets.push(l); texts.push(lines[i]);
    }
  }
  for(i=0;i<targets.length;i++) kfxStyle(targets[i],P,created,created?texts[i]:null,comp);
  return "Готово: "+targets.length+" сл.";
}

function kfxStyle(layer,P,created,text,comp){
  var srcProp=layer.property("Source Text");
  var doc=srcProp.value;
  if(created) doc.text=String(text).replace(/\n/g,"\r");
  else if(P.replaceText) doc.text=String(P.text).replace(/\n/g,"\r");
  if(created){
    doc.justification=ParagraphJustification.CENTER_JUSTIFY;
    doc.applyFill=true; doc.fillColor=[1,1,1];
  }
  if(created||P.look) doc.fontSize=P.size;
  if(P.look) kfxApplyLook(doc,P.look,P.size);
  srcProp.setValue(doc);
  if(created) kfxCenter(layer,comp);
  if(P.look){ kfxRemoveShadow(layer); if(P.look.sh) kfxShadow(layer,P.look.sh,P.size); }
  var fs=srcProp.value.fontSize;
  if(P.anim) kfxAnim(layer,P.anim,P.P,fs,P.outOnly);
  if(P.loop) kfxLoop(layer,P.loop,P.P,fs);
}

function kfxApplyLook(doc,L,size){
  var i;
  for(i=0;i<L.fonts.length;i++){
    try{ doc.font=L.fonts[i]; if(doc.font===L.fonts[i]) break; }catch(e){}
  }
  var k=size/110;
  if(L.nofill){ doc.applyFill=false; } else { doc.applyFill=true; doc.fillColor=[L.fill[0],L.fill[1],L.fill[2]]; }
  if(L.stroke){
    doc.applyStroke=true; doc.strokeColor=[L.stroke[0],L.stroke[1],L.stroke[2]];
    doc.strokeWidth=L.sw*k; doc.strokeOverFill=false;
  } else { doc.applyStroke=false; }
  try{ doc.tracking=L.trk||0; }catch(e2){}
  doc.justification=ParagraphJustification.CENTER_JUSTIFY;
}

function kfxShadow(layer,sh,size){
  var k=size/110;
  var e=layer.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
  e.name="kFX Shadow";
  e.property("ADBE Drop Shadow-0001").setValue([sh.c[0],sh.c[1],sh.c[2],1]);
  e.property("ADBE Drop Shadow-0002").setValue(255*sh.o/100);
  e.property("ADBE Drop Shadow-0003").setValue(sh.dir);
  e.property("ADBE Drop Shadow-0004").setValue(sh.d*k);
  e.property("ADBE Drop Shadow-0005").setValue(sh.b*k);
}

function kfxNewAnimator(layer,name){
  var an=layer.property("ADBE Text Properties").property("ADBE Text Animators");
  var a=an.addProperty("ADBE Text Animator");
  a.name=name;
  return a;
}

function kfxSetProps(a,p,fs,k){
  var pr=a.property("ADBE Text Animator Properties"),x;
  if(p.pos){ x=pr.addProperty("ADBE Text Position 3D"); x.setValue([p.pos[0]*fs*k,p.pos[1]*fs*k,0]); }
  if(p.scale){ x=pr.addProperty("ADBE Text Scale 3D"); x.setValue([100+(p.scale[0]-100)*k,100+(p.scale[1]-100)*k,100]); }
  if(p.rot){ x=pr.addProperty("ADBE Text Rotation"); x.setValue(p.rot*k); }
  if(p.op!==undefined&&p.op!==null){ x=pr.addProperty("ADBE Text Opacity"); x.setValue(p.op); }
  if(p.blur){ x=pr.addProperty("ADBE Text Blur"); x.setValue([p.blur*fs*k,p.blur*fs*k]); }
  if(p.trk){ x=pr.addProperty("ADBE Text Tracking Amount"); x.setValue(p.trk*k); }
  if(p.skew){ x=pr.addProperty("ADBE Text Skew"); x.setValue(p.skew*k); }
  if(p.fill){ x=pr.addProperty("ADBE Text Fill Color"); x.setValue([p.fill[0],p.fill[1],p.fill[2],1]); }
}

function kfxRangeSel(a){
  var sels=a.property("ADBE Text Selectors");
  if(sels.numProperties>0) return sels.property(1);
  return sels.addProperty("ADBE Text Selector");
}

function kfxEase(prop,kind,D,T){
  if(kind==="lin") return;
  var avg=D/T, s1=0, i1=70, i2=70;
  if(kind==="out"){ s1=avg*2; i1=55; i2=85; }
  else if(kind==="expo"){ s1=avg*4; i1=55; i2=95; }
  try{
    prop.setTemporalEaseAtKey(1,[new KeyframeEase(0,i2)],[new KeyframeEase(s1,i1)]);
    prop.setTemporalEaseAtKey(2,[new KeyframeEase(0,i2)],[new KeyframeEase(0,i1)]);
  }catch(e){}
}

function kfxAnimBlock(layer,A,P,fs,name,reverse){
  var a=kfxNewAnimator(layer,name);
  kfxSetProps(a,A.p,fs,P.k);
  var sel=kfxRangeSel(a);
  var adv=sel.property("ADBE Text Range Advanced");
  var basedOn=(A.based==="words")?3:(A.based==="lines")?4:1;
  try{ adv.property("ADBE Text Range Type2").setValue(basedOn); }catch(e1){}
  try{ adv.property("ADBE Text Selector Smoothness").setValue(P.sm*100); }catch(e2){}
  if(A.order==="random"){ try{ adv.property("ADBE Text Randomize Order").setValue(1); }catch(e3){} }
  // Offset в AE ограничен диапазоном -100..100, поэтому двигаем Start (слева направо)
  // или End (справа налево): так все символы гарантированно проходят полный путь.
  var prop,v0,v1;
  if(A.order==="rtl"){ prop=sel.property("ADBE Text Percent End"); v0=100; v1=0; }
  else { prop=sel.property("ADBE Text Percent Start"); v0=0; v1=100; }
  var t0,t1,kind=A.ease;
  if(!reverse){
    t0=layer.inPoint+P.delay; t1=t0+P.dur;
    prop.setValueAtTime(t0,v0); prop.setValueAtTime(t1,v1);
    kfxEase(prop,kind,v1-v0,t1-t0);
  } else {
    t1=layer.outPoint; t0=t1-P.outDur; kind="inout";
    if(t0<layer.inPoint+P.delay+P.dur) t0=layer.inPoint+P.delay+P.dur;
    if(t1<=t0) return;
    prop.setValueAtTime(t0,v1); prop.setValueAtTime(t1,v0);
    kfxEase(prop,kind,v0-v1,t1-t0);
  }
  return a;
}

function kfxAnim(layer,A,P,fs,outOnly){
  kfxClear(layer,"kFX-OUT"); kfxClear(layer,"TFX-OUT");
  if(!outOnly){ kfxClear(layer,"kFX-IN"); kfxClear(layer,"TFX-IN"); kfxAnimBlock(layer,A,P,fs,"kFX-IN · "+A.name,false); }
  if(P.out) kfxAnimBlock(layer,A,P,fs,"kFX-OUT · "+A.name,true);
}

function kfxTry(fn){ try{ fn(); }catch(e){} }

function kfxLoop(layer,Lp,P,fs){
  kfxClear(layer,"kFX-LOOP"); kfxClear(layer,"TFX-LOOP");
  var a=kfxNewAnimator(layer,"kFX-LOOP · "+Lp.name);
  kfxSetProps(a,Lp.p,fs,P.k);
  var sels=a.property("ADBE Text Selectors");
  if(Lp.mode==="wave"){
    var s=kfxRangeSel(a);
    s.property("ADBE Text Percent Start").setValue(0);
    s.property("ADBE Text Percent End").setValue(Lp.W*100);
    kfxTry(function(){ s.property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(6); });
    var off=s.property("ADBE Text Percent Offset");
    var t0=layer.inPoint+P.delay;
    off.setValueAtTime(t0,-Lp.W*100);
    off.setValueAtTime(t0+Lp.period,100);
    kfxTry(function(){ off.setInterpolationTypeAtKey(1,KeyframeInterpolationType.LINEAR); off.setInterpolationTypeAtKey(2,KeyframeInterpolationType.LINEAR); });
    kfxTry(function(){ off.expression='loopOut("cycle")'; });
  } else {
    while(sels.numProperties>0) sels.property(1).remove();
    var w=sels.addProperty("ADBE Text Wiggly Selector");
    var hasOp=(Lp.p.op!==undefined&&Lp.p.op!==null);
    kfxTry(function(){ w.property("ADBE Text Wiggly Max Amount").setValue(100); });
    kfxTry(function(){ w.property("ADBE Text Wiggly Min Amount").setValue(hasOp?0:-100); });
    kfxTry(function(){ w.property("ADBE Text Temporal Freq").setValue(Lp.freq); });
    kfxTry(function(){ w.property("ADBE Text Correlation").setValue(Lp.corr); });
    kfxTry(function(){ w.property("ADBE Text Wiggly Lock Dim").setValue(0); });
  }
}


// ---- источник для распознавания речи ----
function kfxEsc(s){ return String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"'); }
function kfxSource(){
  var comp=app.project.activeItem;
  if(!(comp instanceof CompItem)) return "ERR:Откройте композицию";
  var sel=comp.selectedLayers,i,l=null;
  for(i=0;i<sel.length;i++){
    try{
      if(sel[i] instanceof AVLayer && sel[i].source && sel[i].source.mainSource instanceof FileSource && sel[i].source.mainSource.file){ l=sel[i]; break; }
    }catch(e){}
  }
  if(!l) return "ERR:Выделите слой с видео или аудио из файла";
  return '{"path":"'+kfxEsc(l.source.mainSource.file.fsName)+'","start":'+l.startTime+',"stretch":'+l.stretch+',"inP":'+l.inPoint+',"outP":'+l.outPoint+',"name":"'+kfxEsc(l.name)+'","remap":'+(l.timeRemapEnabled?1:0)+'}';
}

// ---- анимация появления/исчезания для ОДНОГО слоя, где реплики — ключи Source Text ----
function kfxSubExpr(kind,ind,outd,rtl){
  var e={lin:"p",out:"1-Math.pow(1-p,3)",expo:"p>=1?1:1-Math.pow(2,-10*p)",inout:"p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2"};
  var f=e[kind]||e.out;
  var s="";
  s+="function ez(p){return "+f+";}\n";
  s+="var s=text.sourceText;var n=s.numKeys;var p=0;\n";
  s+="if(n>0){var i=s.nearestKey(time).index;if(s.key(i).time>time)i--;\n";
  s+=" if(i>=1){var t0=s.key(i).time;var t1=(i<n)?s.key(i+1).time:t0+9;var L=t1-t0;\n";
  s+="  var ind=Math.min("+ind+",L*0.6);p=ind>0?Math.min(1,Math.max(0,(time-t0)/ind)):1;p=ez(p);\n";
  if(outd>0){
    s+="  if(i<n){var nv=s.key(i+1);var tx=(nv.value!==undefined)?nv.value:nv;if((''+tx).length==0){var od=Math.min("+outd+",L*0.4);var q=od>0?Math.min(1,Math.max(0,(t1-time)/od)):1;p=Math.min(p,ez(q));}}\n";
  }
  s+=" }}\n";
  s+=rtl?"100*(1-p)":"100*p";
  return s;
}

function kfxSubAnim(layer,A,P,fs){
  var a=kfxNewAnimator(layer,"kFX-SUB · "+A.name);
  kfxSetProps(a,A.p,fs,P.k);
  var sel=kfxRangeSel(a);
  var adv=sel.property("ADBE Text Range Advanced");
  var basedOn=(A.based==="words")?3:(A.based==="lines")?4:1;
  try{ adv.property("ADBE Text Range Type2").setValue(basedOn); }catch(e1){}
  try{ adv.property("ADBE Text Selector Smoothness").setValue(P.sm*100); }catch(e2){}
  if(A.order==="random"){ try{ adv.property("ADBE Text Randomize Order").setValue(1); }catch(e3){} }
  var rtl=(A.order==="rtl");
  var prop=sel.property(rtl?"ADBE Text Percent End":"ADBE Text Percent Start");
  prop.expression=kfxSubExpr(A.ease,P.dur,P.out?P.outDur:0,rtl);
}
