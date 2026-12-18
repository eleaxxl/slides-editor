/* 簡報編輯器：登入與 GitHub 存取（deck.html、index.html 共用）
   權杖以「編輯密碼」加密（PBKDF2-SHA256 250000 次 + AES-GCM），存在本 repo 的 auth.json。
   草稿存在私人 repo（DATA），程式在公開 repo（CODE）。 */
(function(){
'use strict';
var CFG={ owner:'eleaxxl', code:'slides-editor', data:'slides-drafts', branch:'main' };
var TOKEN=null, waiting=null;

function b64(u8){ var s='',ch=0x8000; for(var i=0;i<u8.length;i+=ch) s+=String.fromCharCode.apply(null,u8.subarray(i,i+ch)); return btoa(s); }
function ub64(s){ var b=atob(s),u=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
function utf8b64(str){ return b64(new TextEncoder().encode(str)); }
function kdf(pw,salt){ return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']).then(function(k){ return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']); }); }
function store(tok,remember){ try{ if(remember) localStorage.setItem('slides_editor_tok',tok); else sessionStorage.setItem('slides_editor_tok',tok); }catch(e){} }
function forget(){ TOKEN=null; try{ localStorage.removeItem('slides_editor_tok'); sessionStorage.removeItem('slides_editor_tok'); }catch(e){} }

// ---------- 對話框 ----------
var css='.sa-dlg{position:fixed;inset:0;background:rgba(15,20,23,.82);z-index:9999;display:flex;align-items:center;justify-content:center;font-family:"Noto Sans TC",system-ui,sans-serif}'+
'.sa-box{background:#fbfcfb;color:#22303a;border-radius:16px;padding:26px 26px 20px;width:min(440px,92vw);font-size:15px;line-height:1.7;box-shadow:0 10px 40px rgba(0,0,0,.4)}'+
'.sa-box h3{margin:0 0 10px;font-size:19px}.sa-box input[type=password]{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #c9d3d0;border-radius:8px;font-size:15px;margin:6px 0 10px;font-family:inherit}'+
'.sa-row{display:flex;gap:10px;justify-content:flex-end;margin-top:6px}.sa-box button{padding:8px 18px;border-radius:20px;border:1px solid #2f6f73;background:#2f6f73;color:#fff;font-size:15px;cursor:pointer}'+
'.sa-err{color:#b4524a;font-size:14px;min-height:1.4em}.sa-hint{font-size:13px;color:#5b6a72}';
function dlg(html){ var st=document.getElementById('sa-css'); if(!st){ st=document.createElement('style'); st.id='sa-css'; st.textContent=css; document.head.appendChild(st); }
  var d=document.createElement('div'); d.className='sa-dlg'; d.innerHTML='<div class="sa-box">'+html+'</div>'; document.body.appendChild(d); return d; }

function fetchAuth(){ // 直接讀 repo（不等網站部署）
  return fetch('https://api.github.com/repos/'+CFG.owner+'/'+CFG.code+'/contents/auth.json?ref='+CFG.branch+'&t='+Date.now(),{headers:{Accept:'application/vnd.github.raw'},cache:'no-store'})
    .then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; });
}
function login(auth){
  return new Promise(function(res){
    var d=dlg('<h3>簡報編輯器</h3><div>請輸入編輯密碼。</div><input type="password" id="sa-pw" autocomplete="current-password">'+
      '<label class="sa-hint"><input type="checkbox" id="sa-rem" checked style="margin:0 6px 0 0">這台電腦記住我（公用電腦請不要勾）</label><div class="sa-err" id="sa-err"></div>'+
      '<div class="sa-row"><button id="sa-ok">進入</button></div>');
    var pw=d.querySelector('#sa-pw'), er=d.querySelector('#sa-err'); pw.focus();
    function go(){ if(!pw.value) return; er.textContent='解鎖中……';
      kdf(pw.value,ub64(auth.salt)).then(function(k){ return crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(auth.iv)},k,ub64(auth.ct)); })
      .then(function(buf){ var t=new TextDecoder().decode(buf); store(t,d.querySelector('#sa-rem').checked); d.remove(); res(t); })
      .catch(function(){ er.textContent='密碼不對，再試一次。'; pw.select(); }); }
    d.querySelector('#sa-ok').onclick=go; pw.addEventListener('keydown',function(e){ if(e.key==='Enter') go(); });
  });
}
function setup(){
  return new Promise(function(res){
    var d=dlg('<h3>第一次設定編輯密碼</h3><div class="sa-hint">貼上 GitHub 權杖（要能寫入 '+CFG.code+' 和 '+CFG.data+'），再自訂一組編輯密碼。權杖會用這組密碼加密後保存，之後只要輸入密碼就能編輯。</div>'+
      '<input type="password" id="sa-tok" placeholder="GitHub 權杖（github_pat_ 開頭）"><input type="password" id="sa-p1" placeholder="自訂編輯密碼"><input type="password" id="sa-p2" placeholder="再輸入一次">'+
      '<div class="sa-err" id="sa-err"></div><div class="sa-row"><button id="sa-ok">完成設定</button></div>');
    var er=d.querySelector('#sa-err');
    d.querySelector('#sa-ok').onclick=function(){
      var tok=d.querySelector('#sa-tok').value.trim(), a=d.querySelector('#sa-p1').value, b=d.querySelector('#sa-p2').value;
      if(!tok){ er.textContent='請貼上權杖。'; return; } if(a.length<4){ er.textContent='密碼至少 4 個字。'; return; } if(a!==b){ er.textContent='兩次密碼不一樣。'; return; }
      er.textContent='檢查權杖中……';
      Promise.all([CFG.code,CFG.data].map(function(rp){ return fetch('https://api.github.com/repos/'+CFG.owner+'/'+rp,{headers:{Authorization:'Bearer '+tok}}).then(function(r){ return r.json(); })
        .then(function(j){ if(!j||!j.permissions||!j.permissions.push) throw new Error('這把權杖沒有寫入 '+rp+' 的權限。'); }); }))
      .then(function(){ var salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
        return kdf(a,salt).then(function(k){ return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(tok)); })
          .then(function(ct){ TOKEN=tok; return commit(CFG.code,[{path:'auth.json',content:utf8b64(JSON.stringify({salt:b64(salt),iv:b64(iv),ct:b64(new Uint8Array(ct))}))}],'設定編輯密碼'); }); })
      .then(function(){ store(tok,true); d.remove(); res(tok); })
      .catch(function(e){ TOKEN=null; er.textContent=(e&&e.message)||'權杖無法使用，請確認是否正確。'; });
    };
  });
}
function token(){
  if(TOKEN) return Promise.resolve(TOKEN);
  try{ var r=localStorage.getItem('slides_editor_tok')||sessionStorage.getItem('slides_editor_tok'); if(r){ TOKEN=r; return Promise.resolve(r); } }catch(e){}
  if(waiting) return waiting;
  waiting=fetchAuth().then(function(a){ return a?login(a):setup(); }).then(function(t){ TOKEN=t; waiting=null; return t; });
  return waiting;
}

// ---------- GitHub ----------
function gh(repo,method,path,body){
  return fetch('https://api.github.com/repos/'+CFG.owner+'/'+repo+path,{method:method,headers:{Authorization:'Bearer '+TOKEN,'Accept':'application/vnd.github+json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'})
    .then(function(r){ if(r.status===401){ forget(); throw new Error('登入過期，請重新整理後再輸入密碼。'); } return r.json().then(function(j){ if(!r.ok) throw new Error(j.message||('HTTP '+r.status)); return j; }); });
}
function raw(repo,path){ // 讀檔（回傳 Response）
  return fetch('https://api.github.com/repos/'+CFG.owner+'/'+repo+'/contents/'+encodeURI(path)+'?ref='+CFG.branch+'&t='+Date.now(),{headers:{Authorization:'Bearer '+TOKEN,Accept:'application/vnd.github.raw'},cache:'no-store'})
    .then(function(r){ if(r.status===401){ forget(); throw new Error('登入過期，請重新整理後再輸入密碼。'); } return r; });
}
function json(repo,path){ return raw(repo,path).then(function(r){ if(r.status===403||(r.status===404&&path==='decks.json')){ forget(); throw new Error('這把權杖讀不到草稿庫，請重新整理頁面再登入。'); } if(!r.ok) throw new Error('讀不到 '+path); return r.json(); }); }
function list(repo,path){ return gh(repo,'GET','/contents/'+encodeURI(path)+'?ref='+CFG.branch).catch(function(){ return []; }); }
function commit(repo,files,msg){ // 多個檔案一次存成一個版本；content 為 base64；del:true 表示刪除
  var head;
  return gh(repo,'GET','/git/ref/heads/'+CFG.branch).then(function(r){ head=r.object.sha; return gh(repo,'GET','/git/commits/'+head); })
  .then(function(c){ return Promise.all(files.map(function(f){
      if(f.del) return {path:f.path,mode:'100644',type:'blob',sha:null};
      return gh(repo,'POST','/git/blobs',{content:f.content,encoding:'base64'}).then(function(b){ return {path:f.path,mode:'100644',type:'blob',sha:b.sha}; }); }))
    .then(function(tree){ return gh(repo,'POST','/git/trees',{base_tree:c.tree.sha,tree:tree}); }); })
  .then(function(t){ return gh(repo,'POST','/git/commits',{message:msg,tree:t.sha,parents:[head]}); })
  .then(function(c){ return gh(repo,'PATCH','/git/refs/heads/'+CFG.branch,{sha:c.sha}); });
}
function logout(){ forget(); location.reload(); }

window.SA={ CFG:CFG, token:token, gh:gh, raw:raw, json:json, list:list, commit:commit, logout:logout, b64:b64, ub64:ub64, utf8b64:utf8b64 };
})();
