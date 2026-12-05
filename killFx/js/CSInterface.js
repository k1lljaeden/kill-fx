// Минимальная обёртка CEP (достаточно для evalScript)
function CSInterface(){}
CSInterface.prototype.evalScript=function(script,cb){
  if(window.__adobe_cep__){ window.__adobe_cep__.evalScript(script,cb||function(){}); }
  else if(cb){ cb('NO_HOST'); }
};
CSInterface.prototype.hasHost=function(){ return !!window.__adobe_cep__; };

CSInterface.prototype.getSystemPath=function(type){
  try{
    var p=decodeURI(window.__adobe_cep__.getSystemPath(type));
    if(navigator.platform.indexOf('Win')===0) p=p.replace('file:///','');
    else p=p.replace('file://','');
    return p;
  }catch(e){ return ''; }
};
