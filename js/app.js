{
/* ▼ 同期用：Firebaseコンソールの「SDKの設定と構成」をここに貼る（例 {apiKey:"...",authDomain:"...",projectId:"...",appId:"..."}） */
const GOOGLE_CLIENT_ID=window.MATTPLO_CLIENT_ID||null;/* GitHub版：Google CloudのOAuthクライアントIDを入れると同期が有効になります */
const GSCOPE='https://www.googleapis.com/auth/drive.appdata openid email profile';
const KEY='mattplo-v1';
/* アップデート情報（GitHubへ上げるたびに日付と内容を更新。前回から24時間以内の追加は下に足していく） */
const UPDATE={date:'2026-12-17',items:['ページ数・文字数の小計を「巻ごと」に区切れるようになりました。1巻は1～6話、2巻は7～16話…のように、巻ごとに好きな話数を決められます。','小計を「集計しない」も選べるようになりました。','「作業済み」にした範囲に書きかけの話があるときは、消さずにうしろの話数へ繰り下げるようにしました。','作品の種類（漫画・小説・台本）を切り替えたとき、まだ空の話には、元のモードの本文を自動で取り込むようにしました。']};
let tc=null,gtok=null,gexp=0,user=null,syncT,sync='';
const GENRES=['少年','少女','青年','女性','TL','BL','百合','異世界','ホラー','エッセイ','４コマ','アダルト'];
const COLORS=['#e2383f','#2f6bff','#1f9e6e','#e8920c','#8a4fd8','#2a2833','#d94f93','#2a9bbf'];
const $=s=>document.querySelector(s);
const app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let D,cur={},F={q:'',label:'',genre:'',mode:''},sel=false,S=new Set(),selWork=null,tmp=null,pend=null,lastTa=null,saveT;
function load(){try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){}return null}
function save(now){clearTimeout(saveT);const f=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};if(now)f();else saveT=setTimeout(f,300);if(typeof gtok!=='undefined'&&gtok)schedPush()}
addEventListener('pagehide',()=>save(true));
const PATS=[['none','無地',''],['dot','ドット','radial-gradient(rgba(255,255,255,.35) 2px,transparent 2.6px) 0 0/10px 10px'],['stripe','ストライプ','repeating-linear-gradient(45deg,rgba(255,255,255,.2) 0 7px,transparent 7px 15px)'],['check','チェック','repeating-conic-gradient(rgba(255,255,255,.18) 0 25%,transparent 0 50%) 0 0/20px 20px'],['border','ボーダー','repeating-linear-gradient(0deg,rgba(0,0,0,.15) 0 9px,transparent 9px 22px)'],['speed','集中線','repeating-conic-gradient(from 0deg at 62% 38%,rgba(255,255,255,.24) 0 2deg,transparent 2deg 9deg)'],['split','ななめ','linear-gradient(155deg,transparent 58%,rgba(0,0,0,.25) 58%)'],['frame','枠','']];
const pst=w=>{const p=PATS.find(x=>x[0]===w.pat);return`--c:${esc(w.color)}${p&&p[2]?';--pt:'+p[2]:''}`};
const NP=t=>({t:t||'',c:false,s:false,pid:uid(),sp:''});
const newEp=()=>({id:uid(),sub:'',kaki:false,nv:'',sc:[],pages:[NP('')]});
const unn=e=>e.kaki||e.ara;
const epNo=(w,e)=>unn(e)?0:w.eps.filter(x=>!unn(x)).indexOf(e)+1;
const epLb=(w,e)=>e.ara?'あらすじ':e.kaki?'かきおろし':`第${epNo(w,e)}話`;
const newWork=t=>({id:uid(),title:t,label:'',genres:[],free:'',color:COLORS[D.works.length%COLORS.length],unit:5,pat:'none',mode:'manga',nv:{vert:true,font:'M'},ne:{enc:'utf8',dir:'v',size:10.5},eps:[],at:Date.now()});
const zn=v=>parseInt(String(v||'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[^0-9]/g,''));
function norm(w){w.vm=!!w.vm;w.ns=!!w.ns;w.vols=(Array.isArray(w.vols)?w.vols:[]).map(zn).filter((v,i,a)=>v>0&&(!i||v>a[i-1]));w.id=String(w.id||uid()).replace(/[^a-z0-9]/gi,'').toLowerCase()||uid();w.title=w.title||'無題の作品';w.label=w.label||'';w.genres=Array.isArray(w.genres)?w.genres:[];w.free=w.free||'';w.color=w.color||COLORS[0];w.pat=PATS.some(p=>p[0]===w.pat)?w.pat:'none';w.unit=Math.max(1,Math.min(99,parseInt(w.unit)||5));w.mode=['manga','novel','script'].includes(w.mode)?w.mode:'manga';w.nv=Object.assign({vert:true,font:'M'},w.nv||{});w.sv=Object.assign({vert:false,font:'R'},w.sv||{});w.ne=Object.assign({enc:'utf8',dir:'v',size:10.5},w.ne||{});w.eps=(w.eps||[]).map(e=>({kaki:!!e.kaki&&!e.ara,ara:!!e.ara,done:!!e.done,dp:Math.max(0,parseInt(e.dp)||0),dc:Math.max(0,parseInt(e.dc)||0),nv:String(e.nv||''),sc:(Array.isArray(e.sc)?e.sc:[]).map(b=>({k:['h','a','d','b'].includes(b.k)?b.k:'a',n:String(b.n||''),t:String(b.t||''),c:!!b.c})),id:String(e.id||uid()).replace(/[^a-z0-9]/gi,'').toLowerCase()||uid(),sub:e.sub||'',pages:(e.pages&&e.pages.length?e.pages:[{t:''}]).map(p=>({t:String(p.t||''),c:!!p.c,s:!!p.s,pid:String(p.pid||uid()),sp:p.sp?String(p.sp):''}))}));w.eps.forEach(e=>e.pages.forEach((p,i)=>{if(p.s&&!p.sp&&i>0)p.sp=e.pages[i-1].pid}));return w}
const SMPV=2;
function seed(at){const G={label:'ほしぞらコミックス',genres:['少年','異世界'],sample:SMPV};
const SUB=['はじまりの手紙','消えた宛先','時計塔の番人','流れ星の郵便局','空へ届ける'];
const MG=[
['夜の町。屋根の上を走る少女・ミナ。\n手には光る手紙。','*ミナ「間に合え……！」\n時計塔の鐘が鳴る。','^*見開き：町全体を見下ろす大ゴマ。\n星がいっせいに降ってくる。','ミナ、手紙を窓に差し入れる。\n中から寝ぼけた少年・レンの声。','レン「……誰？」\nミナ、にっと笑って去る。','翌朝。配達所。\n所長「また夜中に飛び回ってたな」','ミナ「星の手紙は、星が降る夜しか届けられないもん」\n引き：レンの手紙の差出人は「空」。'],
['翌朝。配達所のカウンター。\n所長「宛先のない手紙が届いた」','ミナ、封筒を光にかざす。\n浮かび上がる星図。','*ミナ「これ、空の上の住所だ」','回想：幼いミナと、星を見上げる母の背中。','そこへレンが配達所に乗り込んでくる。\nレン「昨日の手紙、どういうことだよ！」','レンの手紙を並べると、星図が一つにつながる。','*ミナ・レン「……時計塔？」\n二人、顔を見合わせる。'],
['時計塔の入口。重い扉。\nレン「本当に入るのか」','らせん階段を上る二人。\n壁一面に古い手紙が貼られている。','*最上階。歯車の間に座る老人・トキ。\nトキ「百年ぶりの客だな」','トキ、星の郵便の昔話をする。\n（星は、届かなかった手紙のかけら）','^見開き：歯車ごしに見える夜空と、無数の光の筋。','トキ「宛先が空なら、流れ星の郵便局へ行け」','*ミナ「行き方は？」\nトキ、黙って大きな鍵を渡す。'],
['夜。町はずれの丘。\n鍵を空にかざすと、光の階段が伸びる。','*レン「うそだろ……」\nミナ、迷わず一段目を踏む。','^*見開き：雲の上に浮かぶ、星の欠片でできた流れ星の郵便局。','窓口の局員は、顔のない影。\n局員「その手紙は、まだ書き終わっていない」','ミナ「書き終わってない……？」\nレン、封筒の中の白紙に気づく。','*白紙に、うっすらと母の筆跡。\nミナ「……お母さん」'],
['ミナ、白紙の手紙を胸に抱く。\n局員「続きを書けるのは受取人だけ」','*レン「受取人って……お前だろ」\nミナ、ペンを取る。書きたかった言葉が、文字になって光る。','^*見開き：書き終えた手紙が流れ星になって、町へ降りていく。','朝。配達所。\nいつも通りの忙しいカウンター。','所長「今日の分だ。宛先は……」\nミナ「どこへでも！」','ラスト：屋根の上を走るミナとレン。\n（第一部・完）']];
const NV=[
`　星が降る夜にしか、届けられない手紙がある。
　ミナは屋根から屋根へと跳びながら、胸の前で光る封筒を握りしめた。時計塔の鐘が鳴り終わるまでに、あの窓まで行かなければならない。
「間に合え……！」
　最後の屋根を蹴ったとき、町じゅうの空から、星がいっせいにこぼれ落ちた。
　ミナは窓の隙間に手紙を差し入れる。中から、寝ぼけた声がした。
「……誰？」
　答えるかわりに、ミナはにっと笑って夜の中へ消えた。`,
`　翌朝の配達所は、いつもより静かだった。
「宛先のない手紙が届いた」
　所長が差し出した封筒には、切手も住所もない。ミナが窓の光にかざすと、紙の奥に細かな星図が浮かび上がった。
「これ、空の上の住所だ」
　そのとき、扉が乱暴に開いた。昨夜の少年――レンが、くしゃくしゃの封筒を握って立っている。
「昨日の手紙、どういうことだよ！」
　二枚の封筒を並べると、星図は一本の線でつながった。その先にあるのは、町の真ん中にそびえる時計塔だった。`,
`　時計塔の扉は、思っていたよりずっと重かった。
　らせん階段の壁には、色あせた手紙が何枚も貼られている。どれも宛先が書かれていない。
　最上階では、歯車の隙間に小さな老人が座っていた。
「百年ぶりの客だな。わしはトキ。塔の番人だ」
　トキは古い煙管《きせる》をくわえ、ゆっくりと話しはじめた。降ってくる星は、届かなかった手紙のかけらなのだと。
「宛先が空なら、流れ星の郵便局へ行け」
　そう言って、トキは錆びた大きな鍵をミナの手にのせた。`,
`　町はずれの丘で鍵を空にかざすと、光の階段がまっすぐ雲の上まで伸びた。
「うそだろ……」
　レンがつぶやくより先に、ミナは一段目を踏んでいた。
　雲の上には、星の欠片《かけら》を積み上げたような建物が浮かんでいた。窓口に立つ局員には、顔がない。
「その手紙は、まだ書き終わっていない」
　レンが封を切ると、中の便箋は白紙だった。けれど光にかざすと、うっすらと文字の跡が見える。
「……お母さん」
　ミナの声が、夜風にほどけた。`,
`「続きを書けるのは、受取人だけです」
　局員の言葉に、レンがミナの背中を押した。
「受取人って……お前だろ」
　ミナはペンを握った。言えなかったこと、聞きたかったこと。書くたびに、文字は小さな光になって紙の上で揺れた。
　書き終えた手紙は、ひとすじの流れ星になって町へ降りていった。
　翌朝、配達所はいつも通りに忙しかった。
「今日の分だ。宛先は――」
「どこへでも！」
　屋根の上を、二つの影が駆けていく。`];
const SC=[
`◯夜・星降る町の屋根の上
屋根から屋根へ跳ぶミナ。胸に光る封筒。
ミナ「間に合え……！」
時計塔の鐘が鳴り、星がいっせいに降る。
◯レンの部屋・窓辺
窓の隙間から差し込まれる手紙。
レン「……誰？」
ミナ、笑って夜の中へ消える。`,
`◯配達所・朝
所長「宛先のない手紙が届いた」
ミナ、封筒を光にかざす。星図が浮かぶ。
ミナ「これ、空の上の住所だ」
扉が開き、レンが飛び込んでくる。
レン「昨日の手紙、どういうことだよ！」
二枚の星図が一本の線でつながる。
ミナ「時計塔……」`,
`◯時計塔・らせん階段
壁一面に、宛先のない古い手紙。
レン「本当に入るのか」
ミナ「ここまで来て帰るの？」
◯時計塔・最上階
歯車の間に座る老人・トキ。
トキ「百年ぶりの客だな」
トキ「宛先が空なら、流れ星の郵便局へ行け」
トキ、大きな鍵をミナに渡す。
――幕間：降ってくる星は、届かなかった手紙のかけら――`,
`◯町はずれの丘・夜
鍵を空にかざすと、光の階段が伸びる。
レン「うそだろ……」
◯流れ星の郵便局・窓口
顔のない局員が二人を迎える。
局員「その手紙は、まだ書き終わっていない」
レン、封筒を開ける。中は白紙。
ミナ「……お母さん」`,
`◯流れ星の郵便局・窓口（続き）
局員「続きを書けるのは、受取人だけです」
レン「受取人って……お前だろ」
ミナ、ペンを取り、手紙を書く。
書き終えた手紙が流れ星になって町へ降りていく。
◯配達所・朝
所長「今日の分だ。宛先は――」
ミナ「どこへでも！」
屋根の上を駆けていくミナとレン。`];
const scp=t=>t.split('\n').map(l=>{let m;if(l[0]==='◯')return{k:'h',n:'',t:l.slice(1)};if(m=l.match(/^――幕間：(.*)――$/))return{k:'b',n:'',t:m[1]};if(m=l.match(/^([^「]{1,6})「(.*)」$/))return{k:'d',n:m[1],t:m[2]};return{k:'a',n:'',t:l}});
const mk=(t,mode,f)=>{const w=Object.assign(newWork(t),G,{mode});w.genres=G.genres.slice();w.eps=SUB.map((sub,i)=>Object.assign({id:uid(),sub,pages:[{t:''}]},f(i)));return w};
const ws=[mk('星降る町の配達人（サンプル）','manga',i=>({pages:MG[i].map(t=>{const c=/^\^?\*/.test(t),s=t[0]==='^';return{t:t.replace(/^\^?\*?/,''),c,s,pid:uid(),sp:''}})})),
mk('星降る町の配達人 小説版（サンプル）','novel',i=>({nv:NV[i]})),mk('星降る町の配達人 台本版（サンプル）','script',i=>({sc:scp(SC[i])}))];
ws[1].color=COLORS[3%COLORS.length];ws[2].color=COLORS[5%COLORS.length];
D.works.splice(at==null?D.works.length:at,0,...ws)}
D=load();if(!D||!Array.isArray(D.works)){D={works:[]};seed();D.works.forEach(norm);save(true)}else{const k=D.works.findIndex(w=>w.sample&&w.sample!==SMPV);if(k>=0){D.works=D.works.filter(w=>!w.sample||w.sample===SMPV);seed(k);D.works.forEach(norm);save(true)}else D.works.forEach(norm)}
const THEMES=[["pop", "シャーロット"], ["night", "ソフィア"], ["mono", "グレイス"], ["retro", "ナタリー"], ["khaki", "オリビア"], ["rogo", "ロウゴ"]];
function setTheme(id){if(id==='pop'||!THEMES.some(t=>t[0]===id))delete document.documentElement.dataset.c;else document.documentElement.dataset.c=id;try{localStorage.setItem(KEY+'-theme',id)}catch(x){}}
try{setTheme(localStorage.getItem(KEY+'-theme')||'pop')}catch(x){}
const curTheme=()=>document.documentElement.dataset.c||'pop';
/* 同期（各自のGoogleドライブ「アプリ専用の保存場所」） */
const strip=w=>{const {upd,...r}=w;return JSON.stringify(r)};
const hsh=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)+'.'+s.length.toString(36)};
const loadJs=u=>new Promise((ok,ng)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=ng;document.head.append(e)});
const GDK=KEY+'-gd',DRV='https://www.googleapis.com/drive/v3/files',UPL='https://www.googleapis.com/upload/drive/v3/files';
const gdSt=()=>{let s=null;try{s=JSON.parse(localStorage.getItem(GDK))}catch(x){}s=s||{};s.sent=s.sent||{};return s};
const gdSave=s=>{try{localStorage.setItem(GDK,JSON.stringify(s))}catch(x){}};
function acct(){const b=$('#acct');b.classList.toggle('in',!!user);b.classList.toggle('err',sync==='err'||sync==='need');if(user){b.textContent=((user.name||user.email||'?').trim()[0]||'?').toUpperCase();b.title=(sync==='need'?'再接続が必要：':'同期：')+(user.email||'')}else{b.innerHTML=ACCT_ICON;b.title='アカウント'};bub()}
/* 同期状態のフキダシ */
let reFail=false,bubX='';const GBK=KEY+'-gbub';
function bub(){if(!GOOGLE_CLIENT_ID)return;const a=$('#acct');if(!a)return;let k='';
let nv=false;if(!user){let g='';try{g=localStorage.getItem(GBK)||''}catch(x){}nv=g==='never';k=nv?'':'guest'}else if(sync==='need'&&reFail)k='off';else if(sync==='err'&&gtok)k='err';
if(sync==='err'&&gtok&&!bub.rt)bub.rt=setTimeout(()=>{bub.rt=0;if(gtok&&sync==='err')pull()},90000);
a.classList.toggle('warn',!!k||nv);let el=$('#sbub');
let hide=!k||bubX===k;if(k==='guest'){let t=0;try{t=+localStorage.getItem(GBK)||0}catch(x){}if(Date.now()-t<864e5)hide=true}
if(hide||!$('#modal').hidden){el&&el.remove();return}
if(el&&el.dataset.k===k)return;el&&el.remove();el=document.createElement('div');el.id='sbub';el.dataset.k=k;el.className=k==='err'?'off':k;el.setAttribute('role','status');
el.innerHTML=k==='err'?'<b>同期できていません</b>通信の状態か、Google側の不具合で同期が止まっています。変更はこの端末に保存されていて、つながりしだい自動で同期します。<div class="bb"><button class="hl" data-act="syncNow">今すぐ再試行</button><button data-act="backupAll">バックアップ</button></div><button class="x" data-act="bubClose" aria-label="閉じる">×</button>':k==='guest'?'<b>Googleアカウントでログインしていません</b>作品はこの端末のブラウザにだけ保存されています。ブラウザのデータ削除や機種変更で、作品が消える可能性があります。<div class="bb"><button class="hl" data-act="bubLogin">Googleでログイン</button><button data-act="bubNever">ログインせず使う</button><button data-act="backupAll">バックアップ</button></div><button class="x" data-act="bubClose" aria-label="閉じる">×</button>'
:'<b>ログアウト状態のため、同期が止まっています</b>今の変更は、この端末にだけ保存されています。再接続すると、Googleドライブへの保存を再開します。<div class="bb"><button class="hl" data-act="bubLogin">再接続する</button><button data-act="backupAll">バックアップ</button></div><button class="x" data-act="bubClose" aria-label="閉じる">×</button>';
a.parentNode.append(el)}
const ACCT_ICON=$('#acct').innerHTML;
async function gdInit(){if(!GOOGLE_CLIENT_ID)return;try{await loadJs('https://accounts.google.com/gsi/client');
tc=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:GSCOPE,callback:gotTok,error_callback:()=>{if(!gtok){if(user)reFail=true;sync=user?'need':'';acct()}}});
const st=gdSt();if(st.email&&st.keep===false){try{localStorage.removeItem(GDK)}catch(x){}}else if(st.email){user={email:st.email,name:st.name};const k=tkGet();if(k&&k.em===st.email&&k.e>Date.now()){gtok=k.t;gexp=k.e;sync='ok';acct();pull()}else{sync='need';acct();armReauth()}}}catch(e){sync='err';acct()}}
/* アクセストークン（有効1時間）を端末に一時保存して、開き直すたびのGoogle小窓を減らす */
const TKK=KEY+'-tk';function tkSave(){try{const st=gdSt();if(st.keep===false&&KEEP!==true)return;localStorage.setItem(TKK,JSON.stringify({t:gtok,e:gexp,em:(user&&user.email)||st.email||''}))}catch(x){}}
function tkGet(){try{return JSON.parse(localStorage.getItem(TKK)||'null')}catch(x){return null}}
function tkDel(){try{localStorage.removeItem(TKK)}catch(x){}}
const RAK=KEY+'-ra';function armReauth(){if(armReauth.on||!tc||!user)return;let last=0;try{last=+localStorage.getItem(RAK)||0}catch(x){}if(Date.now()-last<50*60000){reFail=true;sync='need';acct();return}armReauth.on=true;const f=()=>{document.removeEventListener('pointerdown',f,true);armReauth.on=false;if(!gtok&&user){try{localStorage.setItem(RAK,Date.now())}catch(x){}tc.requestAccessToken({prompt:'',login_hint:user.email})}};document.addEventListener('pointerdown',f,true)}
let KEEP=null;function login(){if(!tc)return toast('同期はGitHub版で使えます');tc.requestAccessToken(user?{prompt:'',login_hint:user.email}:{prompt:'select_account'})}
async function gotTok(r){if(!r||r.error||!r.access_token){if(user)reFail=true;sync=user?'need':'';acct();return}reFail=false;gtok=r.access_token;gexp=Date.now()+((+r.expires_in||3600)-120)*1000;tkSave();
try{const u=await (await gapi('https://www.googleapis.com/oauth2/v3/userinfo')).json();const st=gdSt();if(st.email&&st.email!==u.email){st.sent={};st.meta='';st.metaUpd=0}st.email=u.email;st.name=u.name||'';if(KEEP!=null)st.keep=KEEP;gdSave(st);user={email:u.email,name:u.name||''};tkSave()}catch(e){}
acct();pull()}
function logout(){try{gtok&&google.accounts.oauth2.revoke(gtok,()=>{})}catch(x){}gtok=null;tkDel();user=null;sync='';try{localStorage.removeItem(GDK)}catch(x){}acct();toast('ログアウトしました（この端末の作品はそのまま残ります）')}
async function gapi(url,opt={}){if(!gtok||Date.now()>gexp){gtok=null;tkDel();sync='need';acct();armReauth();throw new Error('tok')}
const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+gtok,...(opt.headers||{})}});if(r.status===401){gtok=null;tkDel();sync='need';acct();armReauth();throw new Error('tok')}if(!r.ok)throw new Error('http'+r.status);return r}
async function upload(id,name,body,upd){const meta=id?{appProperties:{upd:String(upd)}}:{name,parents:['appDataFolder'],appProperties:{upd:String(upd)}},b='mp'+Math.random().toString(36).slice(2),
data=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n--${b}--`;
return (await gapi(`${UPL}${id?'/'+id:''}?uploadType=multipart&fields=id,name,appProperties`,{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:data,keepalive:data.length<60000})).json()}
const upOf=f=>+((f&&f.appProperties||{}).upd||0);
let gfiles={},lastPull=0,busy=null,again=false;
async function listFiles(){const out={};let pt='';do{const r=await (await gapi(`${DRV}?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,appProperties)${pt?'&pageToken='+pt:''}`)).json();(r.files||[]).forEach(f=>out[f.name]=f);pt=r.nextPageToken||''}while(pt);return out}
const lsave=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
async function pull(){if(!gtok)return;if(busy){again=true;return busy}sync='sync';acct();busy=(async()=>{try{
gfiles=await listFiles();lastPull=Date.now();const st=gdSt();let changed=new Set();
const mf=gfiles['meta.json'];if(mf&&upOf(mf)>(st.metaUpd||0)){const m=await (await gapi(`${DRV}/${mf.id}?alt=media`)).json();if(m.profile)D.profile=m.profile;D.del={...(D.del||{}),...(m.del||{})};st.metaUpd=upOf(mf);st.meta=hsh(JSON.stringify({profile:D.profile||{},del:D.del||{}}));changed.add('*')}
Object.entries(D.del||{}).forEach(([id,t])=>{const i=D.works.findIndex(w=>w.id===id);if(i>=0&&(D.works[i].upd||0)<=t&&st.sent[id]===hsh(strip(D.works[i]))){D.works.splice(i,1);delete st.sent[id];changed.add(id)}});
for(const n in gfiles){const m=n.match(/^w_([a-z0-9]+)\.json$/);if(!m)continue;const id=m[1],up=upOf(gfiles[n]);if(D.del&&D.del[id]>=up)continue;const i=D.works.findIndex(x=>x.id===id),lw=D.works[i];
if(lw&&(lw.upd||0)>=up)continue;
const w=norm(await (await gapi(`${DRV}/${gfiles[n].id}?alt=media`)).json());w.upd=up;
if(lw&&st.sent[id]!==hsh(strip(lw))){const c=JSON.parse(JSON.stringify(lw));c.id=uid();c.title=lw.title+'（この端末の版）';delete c.upd;D.works.push(c)}
i<0?D.works.push(w):D.works[i]=w;st.sent[id]=hsh(strip(w));changed.add(id)}
gdSave(st);if(changed.size){lsave();const h=location.hash;if(!/^#e-/.test(h)||changed.has('*')||!cur.w||changed.has(cur.w.id))route()}
await pushNow();sync='ok'}catch(e){if(e.message!=='tok')sync='err'}acct();busy=null;if(again){again=false;pushNow()}})();return busy}
async function pushNow(){if(!gtok)return;const st=gdSt(),now=Date.now();
for(const w of D.works){if(w.sample)continue;const j=strip(w),h=hsh(j);if(st.sent[w.id]===h&&gfiles['w_'+w.id+'.json'])continue;w.upd=now;const f=gfiles['w_'+w.id+'.json'];const nf=await upload(f&&f.id,'w_'+w.id+'.json',j,now);gfiles[nf.name||'w_'+w.id+'.json']=nf;st.sent[w.id]=h;gdSave(st)}
for(const id of Object.keys(st.sent)){if(W(id))continue;D.del=D.del||{};D.del[id]=now;const f=gfiles['w_'+id+'.json'];if(f){try{await gapi(`${DRV}/${f.id}`,{method:'DELETE'})}catch(e){if(e.message==='tok')throw e}delete gfiles['w_'+id+'.json']}delete st.sent[id];gdSave(st)}
const mj=JSON.stringify({profile:D.profile||{},del:D.del||{}}),mh=hsh(mj);if(st.meta!==mh||!gfiles['meta.json']){const f=gfiles['meta.json'];const nf=await upload(f&&f.id,'meta.json',mj,now);gfiles['meta.json']=nf;st.meta=mh;st.metaUpd=now;gdSave(st)}
lsave()}
async function push(){if(!gtok)return;if(busy){again=true;return}sync='sync';acct();busy=(async()=>{try{if(!lastPull)gfiles=await listFiles(),lastPull=Date.now();await pushNow();sync='ok'}catch(e){if(e.message!=='tok')sync='err'}acct();busy=null;if(again){again=false;push()}})()}
function schedPush(ms){if(!gtok)return;clearTimeout(syncT);syncT=setTimeout(push,ms||30000)}
document.addEventListener('visibilitychange',()=>{if(!gtok)return;if(document.hidden){clearTimeout(syncT);push()}else if(Date.now()-lastPull>120000)pull()});
addEventListener('online',()=>{if(gtok)pull()});
addEventListener('pagehide',()=>{if(gtok){clearTimeout(syncT);push()}});
addEventListener('hashchange',()=>schedPush(3000));
const W=id=>D.works.find(w=>w.id===id);
const okS=i=>i>=2&&i%2===0;
const on=(ps,i)=>okS(i)&&!!ps[i]&&ps[i].s&&(!ps[i].sp||(ps[i-1]&&ps[i-1].pid===ps[i].sp));
function st(e){const ps=e.pages;const t=(ps.length===1&&!ps[0].t.trim()&&!ps[0].c)?0:ps.length;return{t,c:t?ps.filter(p=>p.c).length:0,j:ps.filter((p,i)=>on(ps,i)).length}}
const pct=(c,t)=>t?Math.round(c/t*100):0;
const sum=eps=>eps.reduce((a,e)=>{if(e.done){a.t+=e.dp||0;return a}const s=st(e);a.t+=s.t;a.c+=s.c;return a},{t:0,c:0});
const sumW=(w,eps)=>w.mode==='novel'?{t:eps.reduce((a,e)=>a+(e.done?e.dc||0:cn(e.nv)),0),c:0,u:'字'}:w.mode==='script'?{t:eps.reduce((a,e)=>a+(e.done?e.dc||0:cn(scRaw(e.sc))),0),c:0,u:'字'}:{...sum(eps),u:'p'};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1800)}
function go(h){if(location.hash==='#'+h)route();else location.hash=h}
function route(){const h=location.hash.slice(1);let m;$('#foot').hidden=true;hideUndo();if(!/^e-/.test(h)){cur.e=null;selUI()}if($('#cut').classList.contains('fl'))$('#cut').hidden=true;close();
if(m=h.match(/^e-([a-z0-9]+)-([a-z0-9]+)$/)){const w=W(m[1]),e=w&&w.eps.find(x=>x.id===m[2]);if(e)return editor(w,e)}
if(m=h.match(/^w-([a-z0-9]+)$/)){const w=W(m[1]);if(w)return folder(w)}
shelf()}
addEventListener('hashchange',()=>{route();scrollTo(0,0)});

/* 本棚 */
function updHtml(){const d=new Date((location.hostname.endsWith('github.io')&&document.lastModified)||UPDATE.date);const z=n=>String(n).padStart(2,'0'),ds=isNaN(d)?UPDATE.date.replace(/-/g,'.'):`${d.getFullYear()}.${z(d.getMonth()+1)}.${z(d.getDate())}`;
return`<footer class="updf"><span>Updated on ${ds}</span><div class="bw upw"><button class="bear sm" data-act="bear" aria-label="アップデート内容" aria-expanded="false">🧸</button><div class="bubble" hidden><b>アップデート内容</b><ul>${UPDATE.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div></div></footer>`}
function shelf(){cur={};document.title='MATTPLO';
const labels=[...new Set(D.works.map(w=>w.label).filter(Boolean))];
if(F.label&&!labels.includes(F.label))F.label='';
app.innerHTML=`<header class="top"><h1 class="logo"><b>MATT<span>PLO</span></b><small>-マップロ-</small></h1><div class="tools one"><button class="hl" data-act="search">検索${fn()?`（${fn()}）`:''}</button><button data-act="backupAll">全体バックアップ</button><button data-act="restore">復元</button><button class="bear hq" data-act="hhelp" data-k="shelf" aria-label="使い方" title="使い方">？</button></div></header>
${bkBanner()}${fsum()}
<main class="shelf" id="list"></main>${updHtml()}`;list()}
function list(){const q=F.q.trim().toLowerCase();
const ws=D.works.filter(w=>(!q||[w.title,w.label,w.free,MN[w.mode],...w.genres].join(' ').toLowerCase().includes(q))&&(!F.label||w.label===F.label)&&(!F.genre||w.genres.includes(F.genre))&&(!F.mode||w.mode===F.mode));
$('#list').innerHTML=ws.map(w=>{const s=sumW(w,w.eps);return`<div class="slot"><div class="stand"><button class="book" data-act="openWork" data-id="${w.id}" data-p="${w.pat}" style="${pst(w)}"><span class="bt">${esc(w.title)}</span>${w.label?`<span class="bl">${esc(w.label)}</span>`:''}</button></div><div class="meta">${w.eps.length}話・${s.t}${s.u}${s.u==='p'?`・ピック${pct(s.c,s.t)}%`:''}</div><div class="tags"><i class="md">${MN[w.mode]}</i>${[...w.genres,w.free].filter(Boolean).map(g=>`<i>${esc(g)}</i>`).join('')}</div></div>`}).join('')
+`<div class="slot"><div class="stand"><button class="book add" data-act="newWork"><b>＋</b>新しい作品</button></div></div>`
+(ws.length||!D.works.length?'':'<p class="empty" style="grid-column:1/-1">条件に合う作品がありません</p>')}

const fn=()=>[F.q.trim(),F.label,F.genre,F.mode].filter(Boolean).length;
const fsum=()=>fn()?`<div class="fbar">${[F.q.trim()&&'「'+esc(F.q.trim())+'」',F.mode&&MN[F.mode],F.label&&esc(F.label),F.genre&&esc(F.genre)].filter(Boolean).map(x=>`<span class="chip on">${x}</span>`).join('')}<button class="chip" data-act="fclear">条件をクリア</button></div>`:'';
function search(){const labels=[...new Set(D.works.map(w=>w.label).filter(Boolean))];
modal(`<h3>作品を検索</h3><label class="f">キーワード<input id="q" type="search" placeholder="作品名・レーベル・漫画/小説/台本など" value="${esc(F.q)}"></label>
<div class="f">種類<div class="chips">${['','manga','novel','script'].map(m=>`<button class="chip${(F.mode||'')===m?' on':''}" data-act="fm" data-m="${m}">${m?MN[m]:'すべて'}</button>`).join('')}</div></div>
<label class="f">レーベル<select id="fl"><option value="">すべて</option>${labels.map(l=>`<option value="${esc(l)}"${F.label===l?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
<div class="f">ジャンル<div class="chips">${['',...GENRES].map(g=>`<button class="chip${F.genre===g?' on':''}" data-act="fg" data-g="${g}">${g||'すべて'}</button>`).join('')}</div></div>
<div class="row"><button data-act="fclear">クリア</button><span class="sp"></span><button class="pri" data-act="close">結果を見る</button></div>`)}
/* 作品フォルダ */
function folder(w){if(selWork!==w.id){sel=false;S.clear();selWork=w.id}cur={w};document.title=w.title+' | MATTPLO';
const s=sumW(w,w.eps),u=w.unit,mg=w.mode==='manga',ns=w.ns,vm=!ns&&w.vm&&w.vols.length,cust=!ns&&!vm&&u!==5&&u!==6;const chunks=[];let cu=null;const vk=e=>{const no=epNo(w,e),k=w.vols.findIndex(b=>no<=b);return k<0?w.vols.length:k};
w.eps.forEach(e=>{if(!cu||(!ns&&!unn(e)&&(vm?vk(e)!==cu.v:cu.n>=u))){cu={eps:[],n:0,a:0,b:0,v:vm&&!unn(e)?vk(e):cu?cu.v:0};chunks.push(cu)}cu.eps.push(e);if(!unn(e)){cu.n++;const no=epNo(w,e);if(!cu.a)cu.a=no;cu.b=no}});
if(!chunks.length)chunks.push({eps:[],n:0});
let groups='';chunks.forEach((c,ci)=>{const gs=sumW(w,c.eps),last=ci===chunks.length-1,spn=[...new Set(c.eps.filter(unn).map(e=>epLb(w,e)))];
const ttl=(vm?(c.v<w.vols.length?`${c.v+1}巻　`:'巻未設定　'):'')+(c.n?(c.a===c.b?`第${c.a}話`:`第${c.a}–${c.b}話`):'')+(spn.length?(c.n?'＋':'')+spn.join('・'):'');
groups+=`<section class="grp${ns?' ns':''}">${c.eps.length&&!ns?`<h3>${ttl}<small>${gs.t}${gs.u}${mg?`・ピック${gs.c}p（${pct(gs.c,gs.t)}%）`:''}</small></h3>`:''}<div class="grid">${c.eps.map(e=>{const es=sumW(w,[e]);return`<div><button class="ep${e.ara?' ar':e.kaki?' kk':''}${e.done?' dn':''}${S.has(e.id)?' on':''}" style="--c:${esc(w.color)}" data-act="openEp" data-id="${e.id}"><span class="no">${epLb(w,e)}</span><span class="sb">${e.done?'作業済み':esc(e.sub)}</span>${sel&&!e.done?'<span class="ck"></span>':''}</button><div class="epm">${e.done?((mg?e.dp:e.dc)?`${es.t}${es.u}`:'—'):`${es.t}${es.u}${mg?` <em>${pct(es.c,es.t)}%</em>`:''}`}</div></div>`}).join('')}${last&&!sel?'<div><button class="addep" data-act="addEp">＋ 話を追加</button></div><div><button class="addep" data-act="addKaki">＋ かきおろしを追加</button></div>':''}</div></section>`});

app.innerHTML=`<header class="top"><button class="back" data-act="home">‹ 本棚</button><div class="tools"><button class="hl" data-act="selMode">${sel?'選択をやめる':'話を選んで書き出し'}</button>${mg?'':'<button data-act="nvOutSet">書き出し設定</button>'}<button data-act="settings">設定</button><button class="dupb" data-act="dupWork">複製</button><button data-act="backupWork">この作品をバックアップ</button><button class="bear hq" data-act="fhelp" aria-label="作品フォルダの使い方" title="使い方">？</button></div></header>
<section class="whead" style="--c:${esc(w.color)}"><div class="mini" data-p="${w.pat}" style="${pst(w)}"></div><div><h2>${esc(w.title)}</h2><div class="tags"><i class="md">${MN[w.mode]}</i>${[w.label,...w.genres,w.free].filter(Boolean).map(g=>`<i>${esc(g)}</i>`).join('')}</div><p class="tot">全${w.eps.length}話・合計 <b>${s.t}</b>${s.u}${mg?`・ピック${s.c}p（${pct(s.c,s.t)}%）`:''}</p></div></section>

${sel?`<div class="selbar"><span style="width:100%;font-size:14px;color:var(--sub)">書き出す話をタップして選んでください</span><button data-act="selAll">${S.size===w.eps.length?'選択解除':'すべて選択'}</button><span>${S.size}話を選択中</span><span class="sp"></span><button data-act="pdf">PDF書き出し</button><button data-act="txt">テキスト保存</button><button data-act="copy">コピー</button></div>`:''}
<div class="bar"><span>${mg?'ページ数':'文字数'}の小計</span><label><input type="checkbox" data-unit="5"${!ns&&!vm&&u===5?' checked':''}>5話ごと</label><label><input type="checkbox" data-unit="6"${!ns&&!vm&&u===6?' checked':''}>6話ごと</label><label class="cu"><input type="checkbox" data-unit="c"${cust?' checked':''}>自由<input type="number" id="cuv" min="1" max="99" inputmode="numeric" placeholder="例10" value="${cust?u:''}" aria-label="何話ごとか">話ごと</label><label><input type="checkbox" data-unit="v"${vm?' checked':''}>巻ごと</label>${vm?'<button class="volb" data-act="volSet">巻の区切りを設定</button>':''}<label><input type="checkbox" data-unit="n"${ns?' checked':''}>集計しない</label><span class="dnset">第<input id="dna" type="text" inputmode="numeric" maxlength="3" placeholder="1" aria-label="何話から">話～第<input id="dnb" type="text" inputmode="numeric" maxlength="3" placeholder="5" aria-label="何話まで">話を<button data-act="doneSet">作業済みにする</button></span></div>
<main>${groups}</main>`}

/* プロット編集 */
function editor(w,e){return w.mode==='novel'?editorN(w,e):w.mode==='script'?editorS(w,e):editorM(w,e)}
function editorM(w,e){cur={w,e};SEL.clear();hideUndo();UNDO=null;selUI();const n=epLb(w,e);document.title=`${n} | ${w.title}`;
app.innerHTML=`<header class="top"><button class="back" data-act="openWork" data-id="${w.id}">‹ ${esc(w.title)}</button><div class="tools one"><button class="hl" data-act="epOut">この話を書き出し</button><button data-act="delEp">この話を削除</button><div class="bw"><button class="bear" data-act="bear" aria-label="使い方のヒント" aria-expanded="false">🧸</button><div class="bubble" hidden>ピック：私は濡れ場の割合を出すのに使ってるけど、魅せ場にしるしを入れておけば全体の何％が魅せシーンかわかるよ！<br>プロットの書き方は台本でも箇条書きでも好きにしてね。小説をコピペして割ることもできるよ。</div></div><button class="bear hq"<button class="bear hq" data-act="help" aria-label="使い方" title="使い方">？</button></div></header>
<div class="ehead"><span class="epno${e.ara?' ar':e.kaki?' kk':''}">${n}</span><input id="sub" placeholder="サブタイトル" value="${esc(e.sub)}"><label class="esw" title="Enterを素早く2回押したときにページを区切るかどうか"><input type="checkbox" id="entsw"${w.ent===false?'':' checked'}><span class="tg"></span>Enter区切り${w.ent===false?'OFF':'ON'}</label><button class="eset" data-act="epSet">話の設定</button></div>
<div id="pages"></div>`;
$('#foot').hidden=false;$('#mgep').hidden=w.eps.indexOf(e)<1;const c=$('#cut');if(c.classList.contains('fl')){c.hidden=false;requestAnimationFrame(place)}pages()}
function pages(focus){const e=cur.e,box=$('#pages');
box.innerHTML=e.pages.map((p,i)=>(i?`<button class="sep${on(e.pages,i)?' sp':''}" title="クリックで見開き／右クリックで結合" data-act="sep" data-i="${i}" aria-label="P${i}とP${i+1}の区切り"><span class="ln"></span>${on(e.pages,i)?`<span class="lb">見開き P${i}-${i+1}</span>`:''}</button>`:'')
+`<div class="pg${SEL.has(p)?' sel':''}" data-i="${i}"><button class="nb${p.c?' c':''}" data-act="color" data-i="${i}" aria-pressed="${p.c}" aria-label="P${i+1} ピック切替">${i+1}</button><textarea data-i="${i}" rows="1" placeholder="${i?'':'ここにプロットを書く…'}"></textarea><button class="tr" data-act="trash" data-i="${i}" aria-label="P${i+1}を削除" title="このページを削除"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`).join('')+'<div id="dropbar" hidden></div>';
box.querySelectorAll('textarea').forEach(t=>{t.value=e.pages[+t.dataset.i].t;fit(t)});foot();selUI();
if(focus){const t=box.querySelector(`textarea[data-i="${focus[0]}"]`);if(t){t.focus();t.setSelectionRange(focus[1],focus[1]);lastTa=t}}}
const fit=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function foot(){const s=st(cur.e);$('#ft').textContent=s.t;$('#fc').textContent=s.c;$('#fp').textContent=pct(s.c,s.t)+'%';$('#fs').textContent=s.j?`見開き ${s.j}組`:''}
function split(i,pos){const ps=cur.e.pages,p=ps[i];const b=p.t.slice(pos).replace(/^\n/,'');p.t=p.t.slice(0,pos).replace(/\n+$/,'');ps.splice(i+1,0,NP(b));save();pages([i+1,0])}
const TYPED=new WeakSet();let SEL=new Set(),UNDO=null,undoT;
function snap(){return cur.e.pages.map(p=>({...p}))}
function showUndo(msg,before){UNDO={e:cur.e,pages:before};$('#undoMsg').textContent=msg;$('#undo').hidden=false;clearTimeout(undoT);undoT=setTimeout(()=>{$('#undo').hidden=true},9000)}
function epSnap(w){const eps=w.eps.slice();return{w,eps,at:cur.e,pg:new Map(eps.map(e=>[e,{pages:e.pages.map(p=>({...p})),sc:e.sc.map(b=>({...b})),nv:e.nv,sub:e.sub}]))}}
function epUndo(snap,msg){UNDO={snap};$('#undoMsg').textContent=msg;$('#undo').hidden=false;clearTimeout(undoT);undoT=setTimeout(()=>{$('#undo').hidden=true},9000)}
let VE=null;function volRead(){document.querySelectorAll('.ve').forEach(x=>{VE[+x.dataset.i]=zn(x.value)})}
function hideUndo(){$('#undo').hidden=true;clearTimeout(undoT)}
/* 並べ替え・削除後の見開き：偶数ページ分なら同じ2ページが隣り合う偶数位置のものだけ残し、奇数ページ分なら影響位置以降を解除 */
function targetSet(i){const p=cur.e.pages[i];return SEL.has(p)&&SEL.size>0?cur.e.pages.filter(x=>SEL.has(x)):[p]}
function delPages(list){const e=cur.e,old=e.pages.slice(),before=snap();let keep=old.filter(p=>!list.includes(p));
if(!keep.length){keep=[NP('')]}
e.pages=keep;SEL.clear();save();pages();showUndo(`${list.length}ページを削除しました`,before)}
function movePages(list,k){const e=cur.e,old=e.pages.slice(),before=snap(),idx=list.map(p=>old.indexOf(p)).sort((a,b)=>a-b);
const mv=idx.map(i=>old[i]),rest=old.filter(p=>!mv.includes(p));let pos=0;for(let j=0;j<k;j++)if(!mv.includes(old[j]))pos++;
const np=[...rest.slice(0,pos),...mv,...rest.slice(pos)];if(np.every((p,i)=>p===old[i]))return;
e.pages=np;save();pages();showUndo(`${mv.length}ページを移動しました`,before)}
let DR=null,lastPT='mouse',NC=0,GH=null,armT=0;
function selUI(){const b=$('#selbar');if(!b)return;const n=SEL.size,show=n>0&&lastPT!=='mouse'&&!!cur.e;b.hidden=!show;if(show)$('#selMsg').textContent=`${n}ページ選択中（番号を長押ししてドラッグで移動）`}
function selSet(p,v){v?SEL.add(p):SEL.delete(p);const el=document.querySelectorAll('#pages .pg')[cur.e.pages.indexOf(p)];if(el)el.classList.toggle('sel',SEL.has(p));selUI()}
function selClear(){SEL.clear();document.querySelectorAll('#pages .pg.sel').forEach(x=>x.classList.remove('sel'));selUI()}
function mkGhost(list,touch){const g=document.createElement('div');g.id='ghost';g.innerHTML=list.slice(0,3).map(p=>`<div class="gc"><b>${cur.e.pages.indexOf(p)+1}</b><span>${esc((p.t.split('\n').find(x=>x.trim())||'（空）').slice(0,40))}</span></div>`).join('')+(list.length>1?`<i class="gn">${list.length}</i>`:'');document.body.append(g);GH={g,touch}}
function mvGhost(x,y){if(!GH)return;GH.g.style.transform=`translate(${x+(GH.touch?-60:16)}px,${y+(GH.touch?-96:10)}px)`}
function dropIndex(y){const pgs=[...$('#pages').querySelectorAll('.pg')];for(let k=0;k<pgs.length;k++){const r=pgs[k].getBoundingClientRect();if(y<r.top+r.height/2)return k}return pgs.length}
function showDrop(k){const box=$('#pages'),pgs=[...box.querySelectorAll('.pg')],b=$('#dropbar'),br=box.getBoundingClientRect();if(!b)return;b.hidden=false;
const y=k<pgs.length?pgs[k].getBoundingClientRect().top-2:pgs[pgs.length-1].getBoundingClientRect().bottom+1;b.style.top=(y-br.top-2)+'px'}
function startDrag(ev){DR.moved=true;document.body.classList.add('gragging');DR.list=targetSet(DR.i);const set=new Set(DR.list);
document.querySelectorAll('#pages .pg').forEach((el,i)=>{el.classList.remove('arm');el.classList.toggle('drg',set.has(cur.e.pages[i]))});mkGhost(DR.list,DR.touch);mvGhost(ev.clientX,ev.clientY)}
document.addEventListener('pointerdown',ev=>{lastPT=ev.pointerType||'mouse';if(!cur.e||ev.button!==0)return;const pg=ev.target.closest&&ev.target.closest('#pages .pg');
if(lastPT!=='mouse'){selUI();const nb=ev.target.closest&&ev.target.closest('.nb');if(nb&&pg){const i=+pg.dataset.i,x=ev.clientX,y=ev.clientY;clearTimeout(armT);
armT=setTimeout(()=>{DR={i,x,y,moved:false,k:i,touch:true};pg.classList.add('arm');if(navigator.vibrate)try{navigator.vibrate(25)}catch(e){}},450);DR=null;DR0={x,y}}return}
if(pg&&!ev.target.closest('.tr')&&(ev.shiftKey||!ev.target.closest('textarea'))){const i=+pg.dataset.i;DR={i,x:ev.clientX,y:ev.clientY,moved:false,k:i,sel:ev.shiftKey};
if(ev.shiftKey){ev.preventDefault();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
else if(SEL.size&&!SEL.has(cur.e.pages[i]))selClear();return}
if(!ev.shiftKey&&SEL.size&&!ev.target.closest('.tr')&&!ev.target.closest('#undo'))selClear()});
let DR0=null;
document.addEventListener('pointermove',ev=>{if(armT&&DR0&&!DR&&Math.hypot(ev.clientX-DR0.x,ev.clientY-DR0.y)>10){clearTimeout(armT);armT=0}
if(!DR)return;if(!DR.moved){if(Math.hypot(ev.clientX-DR.x,ev.clientY-DR.y)<6)return;startDrag(ev)}
mvGhost(ev.clientX,ev.clientY);DR.k=dropIndex(ev.clientY);showDrop(DR.k);if(ev.clientY<80)scrollBy(0,-18);else if(innerHeight-ev.clientY<120)scrollBy(0,18)});
const endDrag=ev=>{clearTimeout(armT);armT=0;DR0=null;if(!DR)return;const d=DR;DR=null;document.body.classList.remove('gragging');const db=$('#dropbar');if(db)db.hidden=true;if(GH){GH.g.remove();GH=null}
document.querySelectorAll('#pages .pg.arm').forEach(x=>x.classList.remove('arm'));
if(!d.moved){if(!d.sel&&!d.touch)return;const p=cur.e.pages[d.i];if(!p)return;if(d.touch)NC=Date.now();selSet(p,!SEL.has(p));return}
NC=Date.now();document.querySelectorAll('#pages .pg.drg').forEach(x=>x.classList.remove('drg'));if(ev.type==='pointerup')movePages(d.list,d.k)};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
/* 作品フォルダ：表紙をドラッグして話の順番を入れ替える（マウスはそのままドラッグ、タッチは長押ししてから） */
let FD=null,fdT=0;const fdOk=()=>cur.w&&!cur.e&&!sel&&/^#w-/.test(location.hash);
const fdMark=()=>document.querySelectorAll('main .ep.dl,main .ep.dr').forEach(x=>x.classList.remove('dl','dr'));
document.addEventListener('pointerdown',ev=>{if(ev.button!==0||!fdOk())return;const t=ev.target.closest&&ev.target.closest('main .ep[data-id]');if(!t)return;
const touch=ev.pointerType!=='mouse';FD={id:t.dataset.id,el:t,x:ev.clientX,y:ev.clientY,on:!touch,moved:false,touch,to:null};clearTimeout(fdT);
if(touch)fdT=setTimeout(()=>{if(!FD)return;FD.on=true;t.classList.add('arm');if(navigator.vibrate)try{navigator.vibrate(25)}catch(e){}},400)});
document.addEventListener('pointermove',ev=>{if(!FD)return;const d=Math.hypot(ev.clientX-FD.x,ev.clientY-FD.y);
if(!FD.on){if(d>10){clearTimeout(fdT);FD=null}return}
if(!FD.moved){if(d<6)return;FD.moved=true;document.body.classList.add('gragging');FD.el.classList.remove('arm');const g=FD.el.cloneNode(true);g.id='epghost';g.removeAttribute('data-act');g.style.width=FD.el.offsetWidth+'px';document.body.append(g);FD.g=g;FD.el.classList.add('drg')}
const W2=FD.el.offsetWidth,H2=FD.el.offsetHeight;FD.g.style.transform=`translate(${ev.clientX-W2/2}px,${ev.clientY-(FD.touch?H2+16:H2/2)}px)`;
fdMark();FD.to=null;const el=document.elementFromPoint(ev.clientX,ev.clientY),t=el&&el.closest&&el.closest('main .ep[data-id]');
if(t&&t!==FD.el){const r=t.getBoundingClientRect(),after=ev.clientX>r.left+r.width/2;t.classList.add(after?'dr':'dl');FD.to={id:t.dataset.id,after}}
if(ev.clientY<80)scrollBy(0,-18);else if(innerHeight-ev.clientY<100)scrollBy(0,18)});
document.addEventListener('touchmove',ev=>{if(FD&&FD.on&&ev.cancelable)ev.preventDefault()},{passive:false});
document.addEventListener('contextmenu',ev=>{if(FD&&FD.on)ev.preventDefault()});
const fdEnd=ev=>{clearTimeout(fdT);if(!FD)return;const f=FD;FD=null;document.body.classList.remove('gragging');if(f.g)f.g.remove();f.el.classList.remove('arm','drg');fdMark();
if(f.touch&&f.on&&!f.moved){NC=Date.now();return}if(!f.moved)return;NC=Date.now();if(ev.type!=='pointerup'||!f.to||!fdOk())return;
const w=cur.w,before=w.eps.slice(),e=w.eps.find(x=>x.id===f.id);if(!e)return;const from=epLb(w,e),rest=w.eps.filter(x=>x!==e);let k=rest.findIndex(x=>x.id===f.to.id);if(k<0)return;if(f.to.after)k++;rest.splice(k,0,e);
if(rest.every((x,i)=>x===before[i]))return;w.eps=rest;save(true);route();const to=epLb(w,e);
UNDO={w,eps:before};$('#undoMsg').textContent=from===to?`${from}の位置を移動しました`:`${from}を${to}に移動しました`;$('#undo').hidden=false;clearTimeout(undoT);undoT=setTimeout(()=>{$('#undo').hidden=true},9000)};
document.addEventListener('pointerup',fdEnd);document.addEventListener('pointercancel',fdEnd);
let ENTSH=false,LE={t:null,time:0};
document.addEventListener('keydown',ev=>{if(ev.key==='Enter')ENTSH=ev.shiftKey},true);
document.addEventListener('beforeinput',ev=>{const t=ev.target;if(!t.matches||!t.matches('#pages textarea')||(ev.inputType!=='insertLineBreak'&&ev.inputType!=='insertParagraph'))return;
if(ENTSH||(cur.w&&cur.w.ent===false)){ENTSH=false;LE.time=0;return}
const now=Date.now();
if(LE.t===t&&now-LE.time<400&&t.selectionStart===t.selectionEnd&&t.value[t.selectionStart-1]==='\n'&&ev.cancelable){ev.preventDefault();LE.time=0;const pos=t.selectionStart-1,i=+t.dataset.i;t.value=t.value.slice(0,pos)+t.value.slice(pos+1);cur.e.pages[i].t=t.value;split(i,pos);return}
LE={t,time:now}});
document.addEventListener('contextmenu',ev=>{const t=ev.target;if(!t.closest)return;if(t.closest('.nb'))ev.preventDefault();
const sp=t.closest('.sep');if(sp&&lastPT==='mouse'&&cur.e){ev.preventDefault();const before=snap();merge(+sp.dataset.i);showUndo('区切りを結合しました',before)}});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing&&ev.target.closest&&ev.target.closest('.dnset')){ev.preventDefault();A.doneSet();return}if(ev.key==='Shift')document.body.classList.add('shiftk');if(ev.key==='Escape'&&SEL.size)selClear()});
document.addEventListener('keyup',ev=>{if(ev.key==='Shift')document.body.classList.remove('shiftk')});
addEventListener('blur',()=>document.body.classList.remove('shiftk'));
function dropEmpty(i,focus){const ps=cur.e.pages;if(ps.length<2||!ps[i]||ps[i].t.trim())return false;
ps.splice(i,1);save();pages(focus?[Math.max(0,i-1),ps[Math.max(0,i-1)].t.length]:null);toast('空のページを詰めました');return true}
function merge(i){const ps=cur.e.pages,a=ps[i-1],pos=a.t.length;a.t+=(a.t&&ps[i].t?'\n':'')+ps[i].t;ps.splice(i,1);save();pages([i-1,pos])}

/* 書き出し */
const jo=(ps,i)=>on(ps,i)?`P${i}-${i+1}`:on(ps,i+1)?`P${i+1}-${i+2}`:'';
function epText(w,e){return w.mode==='novel'?nvTextOut(w,e):w.mode==='script'?scTextOut(w,e):epTextM(w,e)}
function epTextM(w,e){const n=epLb(w,e),s=st(e);
return `${w.title} ${n}${e.sub?'「'+e.sub+'」':''}\n合計${s.t}p／★${s.c}p（${pct(s.c,s.t)}%）\n\n`+e.pages.map((p,i)=>{const j=jo(e.pages,i);return`■P${i+1}${p.c?'  ★':''}${j?`  ［見開き ${j}］`:''}\n${p.t}`}).join('\n\n')}
let OUT=null;const chosen=()=>OUT||cur.w.eps.filter(e=>S.has(e.id));
const allText=()=>chosen().map(e=>epText(cur.w,e)).join('\n\n'+'─'.repeat(20)+'\n\n');
const stamp=()=>{const d=new Date();return`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`};
const fname=t=>t.replace(/[\\/:*?"<>|\s]/g,'_').slice(0,40);
let DLS=null;try{window.claude&&window.claude.use&&window.claude.use('downloads').then(d=>{DLS=d}).catch(()=>{})}catch(x){}
function dl(name,text,type){if(DLS){DLS.save({filename:name,data:text}).then(()=>toast('保存しました'),()=>toast('保存されませんでした'));return}try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('保存しました')}catch(x){toast('保存できませんでした')}}
function copy(t){const fb=()=>{const ta=document.createElement('textarea');ta.value=t;document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(y){}ta.remove();toast(ok?'コピーしました':'コピーできませんでした')};
try{navigator.clipboard.writeText(t).then(()=>toast('コピーしました'),fb)}catch(x){fb()}}
const PF={H:['Zen Maru Gothic','Zen丸ゴシック'],C:['Noto Sans JP','Noto Sans JP（ゴシック）'],B:['BIZ UDPMincho','BIZ UDP明朝']};
const pfk=()=>{const k=D.profile&&D.profile.pdfFont;return PF[k]?k:'H'};
function pdf(){if(cur.w.mode!=='manga')return pdfX(chosen());const eps=chosen(),f=PF[pfk()][0];$('#print').style.fontFamily=`"${f}",sans-serif`;
const txt=[...new Set(eps.map(e=>cur.w.title+e.sub+e.pages.map(p=>p.t).join('')).join('')+'0123456789合計ピック見開き組話第／（）%')].join('')+((D.profile&&D.profile.name)||'');
let done=false;const go=()=>{if(!done){done=true;pdfRun(eps)}};
try{Promise.all([document.fonts.load(`400 16px "${f}"`,txt),document.fonts.load(`700 16px "${f}"`,txt)]).then(go,go);setTimeout(go,4000)}catch(x){go()}}
function pgSize(land){let st=document.getElementById('pgsz');if(!st){st=document.createElement('style');st.id='pgsz';document.head.append(st)}st.textContent=land?'@media print{@page{size:A4 landscape;margin:0}}':'';$('#print').style.width=land?'297mm':''}
function pdfRun(eps){pgSize(false);const w=cur.w,P=$('#print'),au=(D.profile&&D.profile.name)||'',H=296*96/25.4;P.innerHTML='';P.classList.add('meas');
eps.forEach(e=>{const n=epLb(w,e),s=st(e),ps=e.pages,ttl=`${w.title} ${n}${e.sub?'「'+e.sub+'」':''}`;
const row=(k,c)=>`<div class="pp${c}"><div class="nc"><span class="pn${ps[k].c?' c':''}">${k+1}</span></div><div class="pt">${esc(ps[k].t)}</div></div>`;
const items=[];for(let i=0;i<ps.length;i++){if(on(ps,i+1)){items.push(`<div class="pair">${row(i,' j1')}${row(i+1,' j2')}</div>`);i++}else items.push(row(i,''))}
const pages=[];const mk=first=>{const d=document.createElement('section');d.className='pe';d.style.height=H+'px';
d.innerHTML=(first?`<div class="hb"><span class="hn">${n}</span><div class="ht">${e.sub?`<small>${esc(w.title)}</small><b>${esc(e.sub)}</b>`:`<b>${esc(w.title)}</b>`}</div><div class="hm">${esc(au)}${au?'<br>':''}${s.t}p・★${s.c}p（${pct(s.c,s.t)}%）${s.j?`・見開き${s.j}組`:''}<span class="pno"></span></div></div>`:`<div class="hs"><span>${esc(ttl)}</span><span>${esc(au)}</span><span class="pno"></span></div>`)+`<div class="pb"></div>`;P.append(d);pages.push(d);return d};
let pg=mk(true),pb=pg.querySelector('.pb');pb.innerHTML=items.join('');
const over=()=>pb.scrollWidth>pb.clientWidth+1||pb.scrollHeight>pb.clientHeight+1;
const two=!(D.profile&&D.profile.pdfCols===1),mn=two?6.5:8;
if(over()){let ok=false;if(two)pb.classList.add('c2');for(let fs=11;fs>=mn;fs-=.5){pg.style.setProperty('--fs',fs+'pt');if(!over()){ok=true;break}}
if(!ok){pb.innerHTML='';for(const h of items){const t=document.createElement('div');t.innerHTML=h;const el=t.firstElementChild;pb.append(el);
if(over()&&pb.children.length>1){el.remove();pg=mk(false);pg.style.setProperty('--fs',mn+'pt');pb=pg.querySelector('.pb');if(two)pb.classList.add('c2');pb.append(el)}}}}
if(pages.length>1)pages.forEach((d,i)=>{const q=d.querySelector('.pno');q.textContent=i?`${i+1}/${pages.length}`:`　${i+1}/${pages.length}`})});
P.classList.remove('meas');
try{window.print()}catch(x){toast('PDF書き出しできませんでした')}}

/* モーダル */
function modal(h){const m=$('#modal');m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">${h}</div>`;m.hidden=false;const f=m.querySelector('input,button');f&&f.focus({preventScroll:true});m.querySelector('.sheet').scrollTop=0}
function close(){const m=$('#modal');m.hidden=true;m.innerHTML='';tmp=null;bub()}
function ask(msg,ok,fn){pend=fn;modal(`<h3>${msg}</h3><div class="row"><span class="sp"></span><button data-act="close">キャンセル</button><button class="pri" data-act="ok">${ok}</button></div>`)}
function settings(w,isNew){tmp={w,isNew,genres:[...w.genres],color:w.color,pat:w.pat||'none',mode:w.mode||'manga'};const labels=[...new Set(D.works.map(x=>x.label).filter(Boolean))];
modal(`<h3>${isNew?'新しい作品':'作品の設定'}</h3>
<label class="f">作品名<input id="s_t" value="${esc(w.title)}" placeholder="作品名"></label>
<div class="f">作品の種類<div class="chips">${[['manga','漫画'],['novel','小説'],['script','台本']].map(([k,n])=>`<button type="button" class="chip${tmp.mode===k?' on':''}" data-act="smode" data-k="${k}">${n}</button>`).join('')}</div><p class="hint">切り替えても、各モードの本文・区切り線などは別々に残ります。作品名と話数・サブタイトルは共通です。</p></div>
<label class="f">レーベル<input id="s_l" list="lbls" value="${esc(w.label)}" placeholder="例：〇〇コミックス"><datalist id="lbls">${labels.map(l=>`<option value="${esc(l)}">`).join('')}</datalist></label>
<div class="f">ジャンル<div class="chips">${GENRES.map(g=>`<button type="button" class="chip${tmp.genres.includes(g)?' on':''}" data-act="sg" data-g="${g}">${g}</button>`).join('')}</div></div>
<label class="f">ジャンル（自由入力・原作名など）<input id="s_f" value="${esc(w.free)}" placeholder="例：鬼滅の刃、ヒプマイ"></label>
<div class="f">表紙の柄<div class="pats">${PATS.map(([id,n])=>`<button type="button" class="${tmp.pat===id?'on':''}" data-act="sp" data-id="${id}"><span class="mini" data-p="${id}" style="${pst({color:tmp.color,pat:id})}"></span>${n}</button>`).join('')}</div></div>
<div class="f">表紙の色<div class="sw">${COLORS.map(c=>`<button type="button" class="dot${tmp.color===c?' on':''}" data-act="sc" data-c="${c}" style="background:${c}" aria-label="表紙色 ${c}"></button>`).join('')}</div></div>
<div class="row">${isNew?'':'<button class="danger" data-act="delWork">作品を削除</button>'}<span class="sp"></span><button data-act="close">キャンセル</button><button class="pri" data-act="saveSet">${isNew?'作成':'保存'}</button></div>`)}

const TR='<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const row=(n,t,c,j)=>`<div class="mr"><b class="mn${c?' p':''}${j?' j':''}">${n}</b><span>${t}</span></div>`;
const eTile=(t,hl)=>`<span style="border:1.5px solid var(--ink);border-left:4px solid var(--acc);border-radius:3px 6px 6px 3px;padding:3px 5px;font-size:9px;font-weight:900;white-space:nowrap;background:${hl?'var(--yel)':'var(--card)'};color:${hl?'var(--yink)':'var(--ink)'}">${t}</span>`;
const hsec=(h,mk,t)=>`<section><div class="mk">${mk}</div><div><h4>${h}</h4><p>${t}</p></div></section>`,hfl=c=>`<div style="display:flex;gap:3px;justify-content:center;align-items:center;padding:4px 0;flex-wrap:wrap">${c}</div>`,
pill=(t,st)=>`<span style="border:1.5px solid var(--ink);border-radius:99px;padding:1px 8px;font-size:9px;font-weight:900;white-space:nowrap;${st||''}">${t}</span>`,PON='background:var(--ink);color:var(--card)',PY='background:var(--yel);color:var(--yink);border-color:var(--yel)',
gray=t=>`<span style="border:1.5px solid var(--line);border-left:4px solid var(--line);border-radius:3px 6px 6px 3px;padding:3px 5px;font-size:9px;font-weight:900;white-space:nowrap;color:var(--sub);opacity:.7">${t}</span>`,
hpWrap=(t,items)=>`<h3>${t}</h3><div class="hp">${items.filter(Boolean).map((x,i)=>hsec(`${i+1}. ${x[0]}`,x[1],x[2])).join('')}</div><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`,
EPS=`${hfl(eTile('第1話')+eTile('第2話',1))}<div style="text-align:center">${pill('前の話と結合')} ${pill('→ ここから次の話',PY)}</div>`,
EPT=w=>`${w}の右端に<b>「ここから次の話」</b>があります。カーソルの位置から先が新しい次の話になり、うしろの話は1つずつ繰り下がります。第2話以降の<b>「前の話と結合」</b>で前の話と1つにまとめられます。直後の「元に戻す」で戻せます。`;
const TXT=c=>`<div style="font-size:10px;line-height:1.7;text-align:left;background:var(--bg);border-radius:8px;padding:4px 8px">${c}</div>`,KB=(k,c)=>`<b style="display:inline-block;min-width:34px;text-align:center;border-radius:5px;padding:0 3px;margin-right:4px;font-size:8px;${c}">${k}</b>`;
const HELP={
novel:()=>hpWrap('小説モードの使い方',[
['表示を切り替える',hfl(pill('縦書き',PON)+pill('横書き'))+hfl(pill('明朝')+pill('ゴシック')+pill('丸ゴシック')),'右上の<b>「Aa」</b>で、<b>縦書き・横書き</b>と<b>フォント</b>（明朝・ゴシック・丸ゴシック）を切り替えられます。'],
['自動で整える',TXT('　ミナは走った――。<br>「間に合え……！」'),'段落の頭に<b>全角スペース</b>が入ります（かぎかっこの行はのぞく）。<b>――</b>と<b>……</b>は2つずつにそろい、縦書きでは1桁の数字が全角になります。'],
['ルビをふる',`<div style="text-align:center;font-size:14px;font-weight:900"><ruby>漢字<rt style="font-size:7px">かんじ</rt></ruby></div><div style="text-align:center">${pill('選んだ文字にルビをふる',PY)}</div>`,'文字を選ぶと<b>「選んだ文字にルビをふる」</b>ボタンが出ます。ふりがなを入れると<b>漢字《かんじ》</b>の形で入り、PDFではルビになります。'],
['ほかのモードから取り込む',hfl(pill('漫画モードの最新内容を適用')),'同じ作品を漫画・台本モードでも書いているときは、ボタン1つでその本文を取り込めます。'],
['ここから次の話・前の話と結合',EPS,EPT('文字数の行')],
['書き出す',hfl(pill('PDF')+pill('テキスト')+pill('コピー')),'<b>「この話を書き出し」</b>でPDF・テキスト・コピー。縦書きはA4横、横書きはA4縦です。作品フォルダの<b>「書き出し設定」</b>で、向き・文字サイズ・文字コード（UTF-8／Shift-JIS）を変えられます。']]),
script:()=>hpWrap('台本モードの使い方',[
['ブロックで書く',TXT(KB('柱','background:var(--yel);color:var(--yink)')+'時計塔<br>'+KB('ト書き','border:1px solid var(--line)')+'老人が座る<br>'+KB('セリフ','border:1px solid var(--line)')+'トキ　やあ<br>'+KB('幕間','border:1px solid var(--line)')+'――'),'<b>柱・ト書き・セリフ・幕間</b>のブロックで書きます。下の<b>「＋柱」「＋セリフ」</b>などで追加し、左の種類で切り替えられます。'],
['セリフは自動で分かれる',TXT('トキ「百年ぶりだな」')+`<div style="text-align:center;font-size:10px">↓</div>`+hfl(pill('トキ',PY)+pill('百年ぶりだな')),'<b>「」『』</b>でくくると、自動でセリフのブロックになり、前の名前が<b>役名</b>になります。一度使った役名は下にボタンで並び、タップでセリフを追加できます。'],
['ピックをつける',row(1,'時計塔・最上階',0)+row(2,'見せ場のセリフ',1),'ブロック番号を<b>タップ</b>するとピックになり、文字数の行に<b>ピックの割合（％）</b>が出ます。'],
['表示を切り替える',hfl(pill('縦書き')+pill('横書き',PON)),'右上の<b>「Aa」</b>で縦書き・横書きとフォントを切り替えられます。縦書きのままでも編集できます。'],
['ほかのモードから取り込む',hfl(pill('小説モードの最新内容を適用')),'同じ作品を漫画・小説モードでも書いているときは、ボタン1つでその本文を取り込めます。'],
['ここから次の話・前の話と結合',EPS,EPT('文字数の行')],
['書き出す',hfl(pill('PDF')+pill('テキスト')+pill('コピー')),'<b>「この話を書き出し」</b>で、柱は「◯」、セリフは「役名「…」」の台本の形で書き出せます。']]),
shelf:()=>hpWrap('本棚の使い方',[
['新しい作品をつくる',hfl(`<span style="background:var(--acc);border:1.5px solid var(--ink);border-radius:3px;width:18px;height:26px;display:inline-block"></span><span style="border:1.5px dashed var(--sub);border-radius:4px;padding:5px 6px;font-size:9px;color:var(--sub);white-space:nowrap">＋ 新しい作品</span>`),'<b>「＋ 新しい作品」</b>で作品をつくります。作品名・レーベル・ジャンル・表紙の色と、<b>漫画・小説・台本</b>のどれで書くかを決められます。'],
['作品をひらく',hfl(`<span style="background:var(--acc);border:1.5px solid var(--ink);border-radius:3px;width:18px;height:26px;display:inline-block"></span><b style="font-size:11px">→</b>`+eTile('第1話')+eTile('第2話')),'本棚の<b>表紙をタップ</b>すると作品フォルダがひらき、話ごとに書いていけます。'],
['作品をさがす',hfl(pill('検索',PY)+pill('漫画')+pill('小説')+pill('台本')),'<b>「検索」</b>で、キーワード・種類（漫画・小説・台本）・レーベル・ジャンルでしぼりこめます。'],
['バックアップ・復元',hfl(pill('全体バックアップ')+pill('復元')),'<b>「全体バックアップ」</b>で全作品を1つのファイルに保存し、<b>「復元」</b>でそのファイルから戻せます。機種変更のときにも。'],
['ログイン・同期',hfl(`<span style="width:22px;height:22px;border:1.5px solid var(--ink);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;"><svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="3" fill="currentColor"/><path d="M2 15c0-3.5 3-5 6-5s6 1.5 6 5z" fill="currentColor"/></svg></span>`),'右上の<b>人型ボタン</b>から<b>Googleでログイン</b>すると、自分のGoogleドライブにも保存され、スマホとパソコンで同じ作品を使えます。ログインしなくても全部の機能を使えます。作家名やPDFの設定もここから。'],
['カラーテーマ',hfl(['var(--acc)','var(--yel)','#5b7cfa'].map(c=>`<span style="width:16px;height:16px;border-radius:50%;background:${c};border:1px solid var(--ink);display:inline-block"></span>`).join('')),'右上の<b>丸いボタン</b>で、画面の色（6種類）を変えられます。PDFの色は変わりません。'],
['画面ごとの「？」',hfl(`<span style="width:22px;height:22px;border:1.5px solid var(--ink);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900">？</span>`),'作品フォルダや書く画面の<b>「？」</b>で、その画面の使い方を見られます。']])};
function fhelpHtml(){let n=0;const S=(h,mk,t)=>hsec(`${++n}. ${h}`,mk,t),fl=hfl;
return`<h3>作品フォルダの使い方</h3><div class="hp">`
+S('話を追加する',fl(eTile('第1話')+eTile('第2話')+`<span style="border:1.5px dashed var(--sub);border-radius:6px;padding:3px 5px;font-size:9px;color:var(--sub);white-space:nowrap">＋ 話を追加</span>`),'いちばん最後の<b>「＋ 話を追加」</b>で新しい話が増えます。<b>「＋ かきおろしを追加」</b>は番号のつかない話です。表紙をタップすると、その話を書く画面が開きます。')
+S('話の順番を入れかえる',fl(eTile('第3話',1)+'<b style="font-size:11px">→</b>'+eTile('第1話')+eTile('第2話')),'表紙を<b>つかんでドラッグ</b>すると、話の順番を入れかえられます（スマホは<b>長押し</b>してから動かします）。話数は自動でふり直され、直後の「元に戻す」で戻せます。')
+S('ページ数・文字数の小計',fl(pill('5話ごと','background:var(--ink);color:var(--card)')+pill('6話ごと')+pill('自由')),'<b>5話ごと・6話ごと・好きな話数ごと</b>に区切って、ページ数（小説・台本は文字数）の小計を出せます。単行本1冊分の目安に。')
+S('作業済みにする',fl(gray('第1話')+gray('第2話')+eTile('第3話',1))+`<div style="text-align:center;font-size:9px;font-weight:900">第[1]話～第[2]話を ${pill('作業済みにする')}</div>`,'ほかのアプリで書き終えた話は、小計の右の欄で<b>「作業済み」</b>にできます。グレーの表紙でならび、続きの話から書きはじめられます。グレーの表紙をタップすると解除できます。')
+S('話を選んで書き出す',fl(eTile('第1話',1)+eTile('第2話',1)+eTile('第3話'))+`<div style="text-align:center">${pill('PDF')} ${pill('テキスト')} ${pill('コピー')}</div>`,'<b>「話を選んで書き出し」</b>を押して表紙をタップで選ぶと、何話分でもまとめて<b>PDF・テキスト・コピー</b>できます。作業済みの話は書き出しに入りません。')
+S('作品を複製する',fl(`<span style="background:var(--acc);border:1.5px solid var(--ink);border-radius:3px;width:16px;height:22px;display:inline-block"></span><b style="font-size:11px">→</b><span style="background:var(--acc);border:1.5px solid var(--ink);border-radius:3px;width:16px;height:22px;display:inline-block"></span><span style="background:var(--acc);border:1.5px solid var(--ink);border-radius:3px;width:16px;height:22px;display:inline-block"></span>`)+`<div style="text-align:center">${pill('複製','border-style:dashed;color:var(--acc);border-color:var(--acc)')}</div>`,'<b>「複製」を2回押す</b>と、作品をまるごとコピーして本棚に増やせます。コピーは<b>別の作品</b>なので、片方を直してももう片方は変わりません。')
+S('作品の設定・バックアップ',fl(pill('設定')+pill('この作品をバックアップ')),'<b>「設定」</b>で作品名・レーベル・ジャンル・表紙の色・<b>漫画／小説／台本</b>の切り替えができます。<b>「この作品をバックアップ」</b>で、この作品だけをファイルに保存できます。')
+`</div><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`}
function helpHtml(){const sec=hsec;
let n=0;const sec2=(h,mk,t)=>sec(`${++n}. ${h}`,mk,t);
return`<h3>使い方</h3><div class="hp">`
+sec2('ページを区切る',row(1,'夜の町。屋根の上を走る少女。')+`<div class="ms" style="border-top:2px dashed var(--sub)"><i style="color:var(--sub);border-color:var(--sub)">Enter ×2</i></div>`+row(2,'ミナ「間に合え！」'),'区切りたい場所で、<b>Enterを素早く2回</b>押すと、そこから次のページになります。Shift＋Enterは普通の改行です。「区切る」ボタンでもOK。先にふつうに書きたいときは、「話の設定」の左のスイッチで<b>Enter区切りをOFF</b>にできます。')
+sec2('ページを動かす',row(1,'夜の町。')+row(2,'ミナ「間に合え！」')+row(3,'星が降ってくる。')+`<div class="mg">3　星が降って…</div>`,'<b>ページ番号をつかんで</b>ドラッグすると入れ替えできます（スマホは番号を長押ししてドラッグ）。複数ページは、<b>Shiftを押しながらクリック</b>で選んでから動かします。')
+sec2('消す・つなげる',row(1,'夜の町。').replace('</div>',`<span style="color:var(--acc)">${TR}</span></div>`)+`<div class="ms" style="border-top:2px dashed var(--sub)"><i style="color:var(--sub);border-color:var(--sub)">右クリック</i></div>`+row(2,'ミナ「間に合え！」'),'ページにカーソルを合わせると右に<b>ゴミ箱</b>が出ます。区切り線を<b>右クリック</b>すると前後がつながります（スマホは区切り線をタップ）。まちがえても<b>「元に戻す」</b>で戻せます。')
+sec2('ピックをつける',row(1,'夜の町。',0)+row(2,'見せ場のシーン',1)+row(3,'ミナ、笑って去る。',0),'ページ番号を<b>タップ（クリック）</b>すると、薄い丸がついて「ピック」に。見せ場に印をつけると、画面下に<b>合計ページ数とピックの割合（％）</b>が出ます。')
+sec2('見開きにする',row(2,'町を見下ろす大ゴマ。',0,1)+'<div class="mv" style="left:19px;top:33px;height:16px"></div><div class="ms"><i>見開き P2-3</i></div>'+row(3,'星が降ってくる。',0,1),'<b>偶数ページと奇数ページの間</b>（2-3、4-5…）の区切り線を、クリックで見開きに。番号が青い線でつながります。もう一度クリックで解除。スマホは区切り線をタップ。')
+sec2('書き出す',`<div style="background:#111;color:#fff;margin:-8px -10px 6px;padding:6px 10px;display:flex;gap:6px;align-items:center"><span style="background:var(--acc);color:var(--on);border-radius:99px;padding:0 7px;font-size:9px">第1話</span><b>はじまりの手紙</b></div>`+row(1,'夜の町…',1)+row(2,'ミナ「…」'),'「この話を書き出し」で<b>PDF・テキスト・コピー</b>。作品フォルダでは「話を選んで書き出し」で複数話もまとめて。作家名やPDFの設定は、右上の人型ボタンから。')
+sec2('話の設定',`<div style="display:flex;gap:3px;justify-content:center;padding:4px 0"><span style="background:var(--acc);color:var(--on);border-radius:6px;padding:2px 4px;font-weight:900;white-space:nowrap;font-size:9px">第1話</span><span style="background:var(--yel);color:var(--yink);border-radius:6px;padding:2px 4px;font-weight:900;white-space:nowrap;font-size:9px">かきおろし</span><span style="background:var(--sp);color:#fff;border-radius:6px;padding:2px 4px;font-weight:900;white-space:nowrap;font-size:9px">あらすじ</span></div>`,'「話の設定」ボタンから、その話を<b>「かきおろし」</b>や<b>「あらすじ」</b>にできます。番号はつかず、ほかの話の番号はそれを飛ばして振られます。')
+sec2('ここから次の話',row(3,'ミナ、窓に手紙を<i style="font-style:normal;color:var(--acc);font-weight:900">|</i>差し入れる。')+`<div style="text-align:center;margin:4px 0"><span style="background:var(--yel);color:var(--yink);border-radius:99px;padding:2px 8px;font-size:9px;font-weight:900;white-space:nowrap">→ ここから次の話</span></div><div style="display:flex;gap:3px;justify-content:center;align-items:center">${eTile('第1話')}${eTile('第2話',1)}${eTile('第3話')}</div>`,'次の話にしたい場所に<b>カーソルを置いて</b>「ここから次の話」を押すと、そこから先が<b>新しい次の話</b>になります。うしろの話は1つずつ繰り下がります（元の第2話→第3話）。漫画は画面下のバー、小説・台本は文字数の行の右端にあります。')
+sec2('前の話と結合',`<div style="display:flex;gap:3px;justify-content:center;align-items:center;padding:4px 0">${eTile('第1話')}<b style="font-size:11px">＋</b>${eTile('第2話')}<b style="font-size:11px">→</b>${eTile('第1話',1)}</div><div style="text-align:center;margin-top:4px"><span style="border:1.5px solid var(--ink);border-radius:99px;padding:1px 8px;font-size:9px;font-weight:900;white-space:nowrap">前の話と結合</span></div>`,'第2話以降に出る<b>「前の話と結合」</b>を押すと、その話を<b>前の話のうしろにつなげて</b>1つの話にします。うしろの話は1つずつ繰り上がります。どちらも直後の<b>「元に戻す」</b>で戻せます。')
+sec2('小説・台本モード',`<div style="display:flex;gap:6px;justify-content:center;padding:4px 0">${['漫画','小説','台本'].map((t,k)=>`<span style="border:1.5px solid var(--ink);border-radius:99px;padding:1px 8px;white-space:nowrap;${k?'':'background:var(--ink);color:var(--card)'}">${t}</span>`).join('')}</div>`,'作品フォルダの「設定」で<b>漫画・小説・台本</b>を切り替えられます。モードごとの本文は別々に残り、「○○モードの最新内容を適用」で本文を取り込めます。')
+sec2('保存について',`<div class="tl"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="4" y="3" width="22" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 3v7h12V3M9 27v-8h12v8" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>自動で保存</span></div>`,'入力した内容は、<b>自動でこの端末のブラウザに保存</b>されます。右上の人型ボタンから<b>Googleでログイン</b>すると、自分のGoogleドライブにも保存され、スマホとパソコンで同じ作品を使えます。念のため、ときどき「バックアップ」でファイルに残しておくと安心です。')
+`</div><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`}
const A={
theme:()=>modal(`<h3>カラーテーマ</h3><div class="thm">${THEMES.map(([id,n])=>`<button data-act="setTh" data-id="${id}" data-c="${id}" class="${curTheme()===id?'on':''}" style="background:var(--bg);color:var(--ink);border-color:var(--ink)"><i><b style="background:var(--acc)"></b><b style="background:var(--yel)"></b><b style="background:var(--card)"></b></i>${n}</button>`).join('')}</div><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`),
setTh:b=>{setTheme(b.dataset.id);document.querySelectorAll('.thm button').forEach(x=>x.classList.toggle('on',x===b))},
acct:()=>{const pr=D.profile||{};const sy=!GOOGLE_CLIENT_ID?'<p class="hint">パソコンとスマホの同期は、GitHub版で使えます（Googleアカウントでログイン）。このプレビューでは、作品はこの端末だけに保存されます。</p>':!user?'<p class="hint">Googleアカウントでログインすると、あなたのGoogleドライブの「アプリ専用の保存場所」に作品が保存され、同じアカウントで入ったパソコンとスマホで同じ作品を編集できます。ドライブのほかのファイルは見えませんし、利用は無料です。</p><label class="kp"><input type="checkbox" id="keep" checked> ログインしたままにする（次からはログイン不要）</label><div class="row"><button class="pri gbtn" data-act="login"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Googleでログイン</button></div>':`<p>${esc(user.email||'')}</p><p class="hint">${sync==='need'?'Googleとの接続が切れています。「再接続」を押してください。':sync==='err'?'同期でエラーが起きています。通信を確認してください。':sync==='sync'?'同期しています…':'作品はGoogleドライブに自動で保存されます（入力が止まって30秒後・画面を閉じたとき）。'}</p><label class="kp"><input type="checkbox" id="keepOn"${gdSt().keep===false?'':' checked'}> ログインしたままにする</label><div class="row">${sync==='need'?'<button class="pri" data-act="login">再接続</button>':'<button data-act="syncNow">今すぐ同期</button>'}<button class="danger" data-act="logout">ログアウト</button></div>`;
modal(`<h3>アカウント</h3><label class="f">作家名<input id="p_name" value="${esc(pr.name||'')}" placeholder="ペンネームなど"></label><p class="hint">PDFの各ページに印刷されます。</p>
<h4 class="psec">漫画の書き出し</h4><div class="f">長いプロットのPDF<div class="chips" id="p_cols"><button type="button" class="chip${!pr.pdfCols||pr.pdfCols===2?' on':''}" data-act="pfont" data-k="2">2段組（小さめの文字で1ページに収める）</button><button type="button" class="chip${pr.pdfCols===1?' on':''}" data-act="pfont" data-k="1">1段組</button></div></div>
<div class="f">PDFのフォント<div class="chips" id="p_font">${Object.entries(PF).map(([k,v])=>`<button type="button" class="chip${pfk()===k?' on':''}" data-act="pfont" data-k="${k}" style="font-family:'${v[0]}'">${v[1]}</button>`).join('')}</div></div>
<h4 class="psec">小説の書き出し</h4>${neHtml('novel')}<h4 class="psec">台本の書き出し</h4>${neHtml('script')}<p class="hint">小説・台本の設定はすぐに反映され、作品フォルダの「書き出し設定」と連動します。</p>
<h3 style="margin-top:20px">ログインと同期</h3><ul class="syi"><li>作品と設定は、ログインした人それぞれのGoogleドライブに自動で保存されます。</li><li>文字だけのデータなので、ドライブの容量はほとんど使いません。</li><li>保存は、入力が止まって約30秒後・話を移動したとき・画面を閉じたときに行います。ほかの端末に反映されるまで少し時間がかかります。</li><li>Googleアカウントで同期していても、念のため、ときどき「全体バックアップ」でファイルに残しておくと安心です。</li><li>入力した内容が、アプリの開発者に送られることはありません。</li><li><a href="privacy.html" target="_blank" rel="noopener">プライバシーポリシー</a>・<a href="terms.html" target="_blank" rel="noopener">利用規約</a></li></ul>${sy}<p class="hint">この端末での保存の保護：${PST?'有効（ブラウザが自動で消さないよう設定済み）':'未設定（ふだんは問題ありません。念のためバックアップかGoogleログインがおすすめです）'}。iPhoneは、Safariの共有ボタンから「ホーム画面に追加」して使うと、作品が自動で消えにくくなります。</p>
<div class="row"><span class="sp"></span><button data-act="close">閉じる</button><button class="pri" data-act="saveProf">保存</button></div>`)},
help:()=>modal(helpHtml()),
fhelp:()=>modal(fhelpHtml()),
hhelp:b=>modal(HELP[b.dataset.k]()),
pfont:b=>{b.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b))},
saveProf:()=>{const fb2=document.querySelector('#p_font .chip.on'),cb=document.querySelector('#p_cols .chip.on');D.profile={...(D.profile||{}),name:$('#p_name').value.trim(),pdfFont:fb2?fb2.dataset.k:'H',pdfCols:cb&&cb.dataset.k==='1'?1:2};save(true);close();toast('保存しました')},
login:()=>{const k=document.getElementById('keep');if(k)KEEP=k.checked;close();login()},
logout:()=>{close();logout()},
bubLogin:()=>{reFail=false;bubX='';login()},
bubNever:()=>{try{localStorage.setItem(GBK,'never')}catch(x){}bub();toast('ログインしたくなったら、右上の人型ボタンからログインできます')},
bubClose:()=>{const el=$('#sbub');const k=el&&el.dataset.k;bubX=k||'';if(k==='guest'){try{localStorage.setItem(GBK,Date.now())}catch(x){}}bub()},
syncNow:()=>{close();if(!gtok)return login();pull().then(()=>toast(sync==='ok'?'同期しました':'同期できませんでした'))},
bear:b=>{const u=b.nextElementSibling;u.hidden=!u.hidden;b.setAttribute('aria-expanded',!u.hidden)},
trash:b=>{delPages(targetSet(+b.dataset.i))},
selDel:()=>{const l=[...SEL];if(l.length)delPages(l)},
selClear,
undo:()=>{if(!UNDO)return;const u=UNDO;UNDO=null;hideUndo();if(u.snap){const w=u.snap.w;w.eps=u.snap.eps;u.snap.pg.forEach((v,e)=>Object.assign(e,v));save(true);toast('元に戻しました');go(`e-${w.id}-${u.snap.at.id}`);return}if(u.eps){if(cur.w===u.w&&!cur.e&&u.w.eps.length===u.eps.length&&u.eps.every(x=>u.w.eps.includes(x))){u.w.eps=u.eps;save(true);route();toast('元に戻しました')}return}if(cur.e!==u.e)return;u.e.pages=u.pages;SEL.clear();save();pages();toast('元に戻しました')},
home:()=>go('shelf'),
openWork:b=>go('w-'+b.dataset.id),
newWork:()=>settings(newWork(''),true),
settings:()=>settings(cur.w,false),
fm:b=>{F.mode=b.dataset.m;b.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));shelf()},
fg:b=>{F.genre=b.dataset.g;b.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));shelf()},
search,
fclear:()=>{F={q:'',label:'',genre:'',mode:''};close();shelf()},
sg:b=>{const g=b.dataset.g,i=tmp.genres.indexOf(g);i<0?tmp.genres.push(g):tmp.genres.splice(i,1);b.classList.toggle('on')},
smode:b=>{tmp.mode=b.dataset.k;b.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b))},
sp:b=>{tmp.pat=b.dataset.id;document.querySelectorAll('.pats button').forEach(d=>d.classList.toggle('on',d===b))},
sc:b=>{tmp.color=b.dataset.c;document.querySelectorAll('.pats .mini').forEach(m=>m.style.setProperty('--c',tmp.color));document.querySelectorAll('.dot').forEach(d=>d.classList.toggle('on',d===b))},
saveSet:()=>{const w=tmp.w;w.title=$('#s_t').value.trim()||'無題の作品';w.label=$('#s_l').value.trim();w.free=$('#s_f').value.trim();w.genres=GENRES.filter(g=>tmp.genres.includes(g));w.color=tmp.color;w.pat=tmp.pat;const om=w.mode;w.mode=tmp.mode;const isNew=tmp.isNew;let cv=0;if(!isNew&&om!==w.mode)w.eps.forEach(e=>{if(!getT(e,w.mode).trim()&&getT(e,om).trim()){setT(e,w.mode,getT(e,om),w);cv++}});if(isNew)D.works.push(w);save(true);close();isNew?go('w-'+w.id):route();if(cv)toast(`${cv}話分の本文を${MN[om]}モードから取り込みました`)},
delWork:()=>{const w=tmp.w;ask(`「${esc(w.title)}」を削除しますか？`,'削除',()=>{D.works=D.works.filter(x=>x!==w);save(true);go('shelf')})},
close,
ok:()=>{const f=pend;pend=null;close();f&&f()},
addEp:()=>{cur.w.eps.push(newEp());save(true);route()},
addKaki:()=>{const e=newEp();e.kaki=true;cur.w.eps.push(e);save(true);route()},
openEp:b=>{if(Date.now()-NC<300)return;const de=cur.w.eps.find(x=>x.id===b.dataset.id);if(de&&de.done){if(!sel){tmp=de;modal(`<h3>${epLb(cur.w,de)}は作業済みです</h3><p class="hint">ほかのアプリなどで執筆済みの話として、グレーで表示しています。${cur.w.mode==='manga'?'ページ数':'文字数'}を入れると、小計と合計に入ります。</p><label class="f">${cur.w.mode==='manga'?'この話のページ数':'この話の文字数'}<span style="display:flex;align-items:center;gap:8px"><input id="dnp" type="text" inputmode="numeric" maxlength="${cur.w.mode==='manga'?3:7}" style="width:8em;text-align:center" value="${(cur.w.mode==='manga'?de.dp:de.dc)||''}" placeholder="${cur.w.mode==='manga'?'例 32':'例 12000'}">${cur.w.mode==='manga'?'p':'字'}</span></label><div class="row"><button data-act="undone">作業済みを解除する</button><span class="sp"></span><button data-act="close">キャンセル</button><button class="pri" data-act="donePg">保存</button></div>`);const i=$('#dnp');i.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();A.donePg()}})}return}if(sel){S.has(b.dataset.id)?S.delete(b.dataset.id):S.add(b.dataset.id);route()}else go(`e-${cur.w.id}-${b.dataset.id}`)},
selMode:()=>{sel=!sel;S.clear();route()},
selAll:()=>{const es=cur.w.eps.filter(e=>!e.done),all=S.size===es.length;S.clear();if(!all)es.forEach(e=>S.add(e.id));route()},
donePg:()=>{const e=tmp,v=zn($('#dnp').value)||0;if(e){if(cur.w.mode==='manga')e.dp=v;else e.dc=v;save(true)}close();route()},
undone:()=>{const e=tmp;if(e){e.done=false;save(true)}close();route()},
doneSet:()=>{const w=cur.w,nb=id=>parseInt(($(id).value||'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[^0-9]/g,'')),a=nb('#dna'),b=nb('#dnb');
if(!(a>=1)||!(b>=1))return toast('話数を数字で入れてください');if(a>b)return toast('左の話数は右の話数以下にしてください');if(b>300)return toast('300話までにしてください');
const hasC=e=>e.sub.trim()||['manga','novel','script'].some(m=>getT(e,m).trim()),nums=()=>w.eps.filter(e=>!unn(e)),addAfterLast=e=>{const ns=nums(),l=ns[ns.length-1];w.eps.splice(l?w.eps.indexOf(l)+1:w.eps.length,0,e)};let mv=0;
for(let n=a;n<=b;n++){const ns=nums(),e=ns[n-1],d=newEp();d.done=true;if(!e)addAfterLast(d);else if(e.done)continue;else if(hasC(e)){w.eps.splice(w.eps.indexOf(e),0,d);mv++}else e.done=true}
if(!nums().slice(b).some(e=>!e.done))addAfterLast(newEp());
save(true);route();toast((a===b?`第${a}話を作業済みにしました`:`第${a}～${b}話を作業済みにしました`)+(mv?`（書いていた話は第${b+1}話からに繰り下げました）`:''))},
pdf:()=>S.size?pdf():toast('話を選んでください'),
txt:()=>S.size?dlTxt(`${fname(cur.w.title)}_${stamp()}.txt`,allText()):toast('話を選んでください'),
copy:()=>S.size?copy(allText()):toast('話を選んでください'),
backupAll:()=>{bkDone();dl(`mattplo_all_${stamp()}.json`,JSON.stringify({app:'mattplo',v:1,type:'all',works:D.works}),'application/json')},
backupWork:()=>{bkDone();dl(`mattplo_${fname(cur.w.title)}_${stamp()}.json`,JSON.stringify({app:'mattplo',v:1,type:'work',works:[cur.w]}),'application/json')},
restore:()=>$('#file').click(),
epOut:()=>modal(`<h3>${epLb(cur.w,cur.e)}を書き出し</h3><div class="stack">${cur.w.mode==='manga'?'':'<button data-act="nvOutSet">書き出し設定（縦横・文字サイズ・文字コード）</button>'}<button data-act="o1" data-k="pdf">PDF書き出し</button><button data-act="o1" data-k="txt">テキスト保存</button><button data-act="o1" data-k="copy">コピー</button><button data-act="close">閉じる</button></div>${cur.w.mode==='manga'?'':'<p class="hint">'+DOUJIN+'</p>'}`),
o1:b=>{const k=b.dataset.k;OUT=[cur.e];try{k==='pdf'?pdf():k==='txt'?dlTxt(`${fname(cur.w.title)}_${epLb(cur.w,cur.e)}_${stamp()}.txt`,allText()):copy(allText())}finally{OUT=null}close()},
delEp:()=>{const {w,e}=cur;ask(`${epLb(w,e)}を削除しますか？`,'削除',()=>{w.eps=w.eps.filter(x=>x!==e);save(true);go('w-'+w.id)})},
color:b=>{if(Date.now()-NC<250)return;const p=cur.e.pages[+b.dataset.i];if(SEL.size&&lastPT!=='mouse'){selSet(p,!SEL.has(p));return}p.c=!p.c;b.classList.toggle('c',p.c);b.setAttribute('aria-pressed',p.c);save();foot()},
sep:b=>{const i0=+b.dataset.i;if(lastPT==='mouse'){const ps=cur.e.pages,q=ps[i0];if(on(ps,i0)){q.s=false;q.sp=''}else if(okS(i0)){q.s=true;q.sp=ps[i0-1].pid}else{toast('見開きは偶数-奇数ページ（2-3、4-5…）の間だけ設定できます');return}save();pages();return}
const i=i0,p=cur.e.pages[i],ok=okS(i),isOn=on(cur.e.pages,i);pend=null;
modal(`<h3>P${i}とP${i+1}の区切り</h3><div class="stack">${isOn?`<button data-act="spOff" data-i="${i}">見開きを解除</button>`:`<button data-act="spOn" data-i="${i}"${ok?'':' disabled'}>見開きにする（P${i}-${i+1}）</button>${ok?'':'<p class="hint">見開きは偶数-奇数ページ（2-3、4-5…）の間だけ設定できます。</p>'}`}<button class="danger" data-act="unsep" data-i="${i}">区切り線を消す（ページを結合）</button><button data-act="close">閉じる</button></div>`)},
spOn:b=>{const ps=cur.e.pages,i=+b.dataset.i;ps[i].s=true;ps[i].sp=ps[i-1].pid;save();close();pages()},
spOff:b=>{const q=cur.e.pages[+b.dataset.i];q.s=false;q.sp='';save();close();pages()},
unsep:b=>{close();merge(+b.dataset.i)},
splitEp:()=>{const {w,e}=cur,m=w.mode,ne=newEp(),TAP='次の話にしたい場所をタップしてから押してください',NO='ここから先に文章がありません';ne.kaki=e.kaki;ne.ara=e.ara;let snap;
const cutT=(x,pos)=>[x.slice(0,pos).replace(/\n+$/,''),x.slice(pos).replace(/^\n+/,'')];
if(m==='novel'){const t=$('#nvt');if(!t)return;const [h,tl]=cutT(t.value,t.selectionStart);if(!tl.trim())return toast(NO);snap=epSnap(w);e.nv=h;t.value=h;ne.nv=nvNorm(tl,w.nv.vert)}
else if(m==='script'){const t=lastSc&&document.contains(lastSc)?lastSc:null;if(!t)return toast(TAP);const i=+t.dataset.i,b=e.sc[i];if(!b)return;const [h,tl]=cutT(b.t,t.selectionStart),keep=e.sc.slice(0,i),move=e.sc.slice(i+1);
if(!tl.trim()&&!move.some(x=>x.t.trim()))return toast(NO);snap=epSnap(w);if(h){b.t=h;keep.push(b);if(tl)move.unshift({...b,t:tl})}else{b.t=tl;move.unshift(b)}if(!keep.length)keep.push(BK('h'));e.sc=keep;ne.sc=move}
else{const t=lastTa&&document.contains(lastTa)?lastTa:null;if(!t)return toast(TAP);const i=+t.dataset.i,ps=e.pages,p=ps[i],[h,tl]=cutT(p.t,t.selectionStart),keep=ps.slice(0,i),move=ps.slice(i+1);
if(!tl.trim()&&!move.some(x=>x.t.trim()))return toast(NO);snap=epSnap(w);if(h){p.t=h;keep.push(p);if(tl||!move.length)move.unshift(NP(tl))}else{p.t=tl;move.unshift(p)}if(!keep.length)keep.push(NP(''));
move[0].s=false;move[0].sp='';e.pages=keep;ne.pages=move}
w.eps.splice(w.eps.indexOf(e)+1,0,ne);save(true);route();epUndo(snap,`ここから先を${epLb(w,ne)}にしました`)},
mergeEp:()=>{const {w,e}=cur,k=w.eps.indexOf(e),pv=w.eps[k-1];if(!pv)return;if(pv.done)return toast(`${epLb(w,pv)}は作業済みなので結合できません`);
ask(`${epLb(w,e)}を${epLb(w,pv)}のうしろにつなげて、1つの話にしますか？`,'結合する',()=>{const snap=epSnap(w),m=w.mode;
if(m==='novel')pv.nv=[pv.nv.replace(/\n+$/,''),e.nv.replace(/^\n+/,'')].filter(x=>x.trim()).join('\n');
else if(m==='script'){const emp=x=>!x.t.trim()&&!x.n.trim();pv.sc=(pv.sc.length===1&&emp(pv.sc[0])?[]:pv.sc).concat(e.sc.filter(x=>!emp(x)));if(!pv.sc.length)pv.sc=[BK('h')]}
else{const empty=x=>!x.t.trim();if(pv.pages.length===1&&empty(pv.pages[0]))pv.pages=[];const add=e.pages.filter((x,j)=>!(e.pages.length>1&&j===e.pages.length-1&&empty(x)));if(add[0]){add[0].s=false;add[0].sp=''}pv.pages=pv.pages.concat(add);if(!pv.pages.length)pv.pages=[NP('')]}
if(!pv.sub)pv.sub=e.sub;w.eps.splice(k,1);save(true);const show=()=>epUndo(snap,`${epLb(w,pv)}に結合しました`);addEventListener('hashchange',show,{once:true});location.hash=`e-${w.id}-${pv.id}`})},
volSet:()=>{VE=null;A.volUI()},
volUI:()=>{if(!VE)VE=(cur.w.vols.length?cur.w.vols:[6]).slice();const ends=VE;
modal(`<h3>巻の区切り</h3><p class="hint">巻ごとに、最後の話数を入れてください（全角・半角どちらでもOK）。設定した巻よりあとの話は「巻未設定」にまとまります。かきおろし・あらすじは、直前の話と同じ巻に入ります。</p><div class="vols">${ends.map((b,i)=>`<div class="vrow"><b>${i+1}巻</b><span>第${i?ends[i-1]+1:1}話～第</span><input class="ve" data-i="${i}" type="text" inputmode="numeric" maxlength="3" value="${b}" aria-label="${i+1}巻の最後の話数"><span>話</span>${i===ends.length-1&&i?`<button class="vdel" data-act="volDel" aria-label="${i+1}巻を消す">×</button>`:''}</div>`).join('')}</div>
<button class="addvol" data-act="volAdd">＋ 次の巻を追加</button><div class="row"><span class="sp"></span><button data-act="volCancel">キャンセル</button><button class="pri" data-act="volOk">この区切りで小計</button></div>`)},
volAdd:()=>{volRead();const l=VE[VE.length-1]||0;VE.push(l+(VE.length>1?VE[VE.length-1]-VE[VE.length-2]:l)||l+5);A.volUI()},
volDel:()=>{volRead();VE.pop();A.volUI()},
volCancel:()=>{VE=null;close()},
volOk:()=>{volRead();const bad=VE.findIndex((v,i)=>!(v>0)||(i&&v<=VE[i-1]));if(bad>=0)return toast(`${bad+1}巻の最後の話数は、前の巻より大きい数字にしてください`);const w=cur.w;w.vols=VE.slice();w.vm=true;w.ns=false;VE=null;save(true);close();route()},
dupWork:b=>{if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='もう一度押す';toast('もう一度押すと本棚に複製します');clearTimeout(b._t);b._t=setTimeout(()=>{b.classList.remove('arm');b.textContent='複製'},4000);return}clearTimeout(b._t);const w=cur.w,c=JSON.parse(JSON.stringify(w));c.id=uid();delete c.sample;delete c.upd;c.title=w.title.replace(/（サンプル）$/,'')+'（コピー）';c.at=Date.now();
c.eps.forEach(e=>{e.id=uid();const mp=new Map();e.pages.forEach(p=>{const n=uid();mp.set(p.pid,n);p.pid=n});e.pages.forEach(p=>{if(p.sp)p.sp=mp.get(p.sp)||''})});
norm(c);D.works.splice(D.works.indexOf(w)+1,0,c);save(true);go('shelf');setTimeout(()=>toast(`「${c.title}」を本棚に追加しました`),50)},
cut:()=>{if(cut._drag){cut._drag=false;return}const t=lastTa&&document.contains(lastTa)?lastTa:null;if(t)split(+t.dataset.i,t.selectionStart);else{cur.e.pages.push(NP(''));save();pages([cur.e.pages.length-1,0])}}
};
document.addEventListener('click',ev=>{if(!ev.target.closest('.bw'))document.querySelectorAll('.bubble').forEach(b=>{b.hidden=true;b.previousElementSibling.setAttribute('aria-expanded','false')});const b=ev.target.closest('[data-act]');if(b&&!b.disabled){A[b.dataset.act]&&A[b.dataset.act](b,ev);return}if(ev.target.id==='modal')close()});
const cut=$('#cut');['#cut','#nxep','#mgep'].forEach(q=>$(q).addEventListener('pointerdown',ev=>ev.preventDefault()));
const mob=matchMedia('(pointer:coarse)').matches;
let cpos=null,cst=null;try{cpos=JSON.parse(localStorage.getItem(KEY+'-cut'))}catch(x){}
const vv=()=>window.visualViewport||{offsetTop:0,offsetLeft:0,width:innerWidth,height:innerHeight};
function place(){if(!cut.classList.contains('fl')||cut.hidden)return;const v=vv(),w=cut.offsetWidth,h=cut.offsetHeight;
if(!cpos)cpos={x:v.width-w-16,y:v.height*.45};
const x=Math.min(Math.max(cpos.x,8),v.width-w-8),y=Math.min(Math.max(cpos.y,8),v.height-h-8);
cut.style.left=(v.offsetLeft+x)+'px';cut.style.top=(v.offsetTop+y)+'px'}
if(mob){document.body.append(cut);cut.classList.add('fl');cut.hidden=true;
if(window.visualViewport){visualViewport.addEventListener('resize',place);visualViewport.addEventListener('scroll',place)}
addEventListener('scroll',place);
cut.addEventListener('pointerdown',ev=>{const v=vv();cst={px:ev.clientX,py:ev.clientY,x:parseFloat(cut.style.left)-v.offsetLeft,y:parseFloat(cut.style.top)-v.offsetTop,m:false};try{cut.setPointerCapture(ev.pointerId)}catch(x){}});
cut.addEventListener('pointermove',ev=>{if(!cst)return;const dx=ev.clientX-cst.px,dy=ev.clientY-cst.py;if(!cst.m&&Math.hypot(dx,dy)<8)return;cst.m=true;cut.classList.add('drag');cpos={x:cst.x+dx,y:cst.y+dy};place()});
const end=()=>{if(!cst)return;if(cst.m){cut._drag=true;cut.classList.remove('drag');try{localStorage.setItem(KEY+'-cut',JSON.stringify(cpos))}catch(x){}setTimeout(()=>{cut._drag=false},50)}cst=null};
cut.addEventListener('pointerup',end);cut.addEventListener('pointercancel',end)}
document.addEventListener('input',ev=>{const t=ev.target;
if(t.matches('#pages textarea')){const pg=cur.e.pages[+t.dataset.i];pg.t=t.value;if(t.value.trim())TYPED.add(pg);fit(t);save();foot()}
else if(t.id==='sub'){cur.e.sub=t.value;save()}
else if(t.id==='q'){F.q=t.value;shelf()}});
document.addEventListener('change',ev=>{const t=ev.target;
if(t.id==='fl'){F.label=t.value;shelf()}
else if(t.dataset.unit){if(t.dataset.unit==='n'){cur.w.ns=t.checked;save();route();return}cur.w.ns=false;if(t.dataset.unit==='v'){if(t.checked){t.checked=false;A.volSet()}else{cur.w.vm=false;save();route()}return}cur.w.vm=false;if(t.dataset.unit==='c'){const v=parseInt($('#cuv').value);if(t.checked&&v>0){cur.w.unit=Math.min(99,v)}else if(t.checked){t.checked=false;$('#cuv').focus();toast('何話ごとか数字を入れてください');return}else cur.w.unit=5}else cur.w.unit=+t.dataset.unit;save();route()}
else if(t.id==='cuv'){cur.w.vm=false;cur.w.ns=false;const v=parseInt(t.value);if(v>0){cur.w.unit=Math.min(99,v);save();route()}}
else if(t.id==='keepOn'){const st=gdSt();st.keep=t.checked;gdSave(st);toast(t.checked?'次からもログインしたままになります':'次に開いたときはログアウトした状態になります')}
else if(t.id==='entsw'){cur.w.ent=t.checked;save();t.parentNode.lastChild.textContent='Enter区切り'+(t.checked?'ON':'OFF');toast(t.checked?'Enter2回で区切れます':'Enter区切りをOFFにしました（Ctrl/⌘+Enterや区切るボタンは使えます）')}
else if(t.id==='file'&&t.files[0]){const r=new FileReader();r.onload=()=>{let d;try{d=JSON.parse(r.result)}catch(x){}t.value='';
if(!d||!Array.isArray(d.works))return toast('MATTPLOのバックアップではありません');
ask(`${d.works.length}作品を読み込みます。同じ作品は上書きされます。`,'読み込む',()=>{d.works.forEach(w=>{norm(w);const i=D.works.findIndex(x=>x.id===w.id);i<0?D.works.push(w):D.works[i]=w});save(true);toast('復元しました');route()})};r.readAsText(t.files[0])}});
document.addEventListener('focusout',ev=>{const t=ev.target;if(t.matches&&t.matches('#pages textarea')&&cur.e&&!t.value.trim()&&TYPED.has(cur.e.pages[+t.dataset.i]||{})){const i=+t.dataset.i;setTimeout(()=>{if(cur.e&&cur.e.pages[i]&&!cur.e.pages[i].t.trim()&&document.activeElement!==document.querySelector(`#pages textarea[data-i="${i}"]`))dropEmpty(i,false)},0)}});
document.addEventListener('focusin',ev=>{if(ev.target.matches('#pages textarea')){lastTa=ev.target;const pg=cur.e&&cur.e.pages[+ev.target.dataset.i];if(pg&&ev.target.value.trim())TYPED.add(pg)}});
document.addEventListener('keydown',ev=>{const t=ev.target;
if(ev.key==='Escape'&&!$('#modal').hidden)return close();
if(!t.matches||!t.matches('#pages textarea')||ev.isComposing)return;const i=+t.dataset.i;
if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){ev.preventDefault();split(i,t.selectionStart)}
else if(ev.key==='Backspace'&&i>0&&t.selectionStart===0&&t.selectionEnd===0){ev.preventDefault();if(!t.value.trim())dropEmpty(i,true);else merge(i)}});
addEventListener('resize',()=>document.querySelectorAll('#pages textarea').forEach(fit));
/* ===== かきおろし・小説モード・台本モード ===== */
const MN={manga:'漫画',novel:'小説',script:'台本'};
const DOUJIN='同人誌用の印刷・電子書籍にする際は、別のアプリケーションに本文をコピペして調整していただくことをおすすめします。';
const NF={M:['BIZ UDPMincho','明朝'],G:['Noto Sans JP','ゴシック'],R:['Zen Maru Gothic','丸ゴシック']};
const KINDS=[['h','柱'],['a','ト書き'],['d','セリフ'],['b','幕間']];
const PH={h:'場所・時間（例：公園・夕方）',a:'ト書き（動き・状況）',d:'セリフ',b:'幕間のメモ（任意）'};
const BK=(k,n,t)=>({k,n:n||'',t:t||'',c:false});
const clean=t=>(t||'').replace(/｜/g,'').replace(/《[^《》\n]*》/g,'');
const cn=t=>clean(t).replace(/\n/g,'').length;
const shn=t=>{if(!cn(t))return 0;let L=0;clean(t).split('\n').forEach(l=>{L+=l.length?Math.ceil(l.length/20):1});return Math.round(L/20*10)/10};
const cstat=t=>`${cn(t).toLocaleString()}字（400字詰め原稿用紙 約${shn(t)}枚）`;
const scRaw=sc=>sc.map(b=>b.t).join('\n');
const scText=sc=>sc.map(b=>b.k==='h'?'◯'+b.t:b.k==='b'?'――幕間'+(b.t?'：'+b.t:'')+'――':b.k==='d'?(b.n||'')+'「'+b.t.replace(/\n/g,'\n　')+'」':'　'+b.t.replace(/\n/g,'\n　')).join('\n');
function scSplit(t){const out=[];let rest=t;for(;;){const m=rest.match(/[「『]/);if(!m)break;const i=m.index,cl=m[0]==='「'?'」':'』',j=rest.indexOf(cl,i+1);if(j<0)break;
let pre=rest.slice(0,i);const q=rest.slice(i+1,j);rest=rest.slice(j+1);let name='';const pt=pre.replace(/^[ 　]+|[ 　]+$/g,'');
if(pt&&pt.length<=8&&!/[。、！？!?…―\s　]/.test(pt)&&!/[はがをにとでもへのや]$/.test(pt)){name=pt;pre=''}
if(pre.trim())out.push(BK('a','',pre.replace(/^[ 　]+|[ 　]+$/g,'')));out.push(BK('d',name,q))}
if(rest.trim())out.push(BK('a','',rest.replace(/^[ 　]+/,'')));return out}
function scParse(s){const out=[],L=s.split('\n');for(let i=0;i<L.length;i++){const l=L[i];if(!l.trim())continue;let m;
if(/^[◯○〇◎]/.test(l))out.push(BK('h','',l.slice(1).trim()));
else if(m=l.match(/^[―－-]+\s*幕間[：:\s]*(.*?)[―－-]*$/))out.push(BK('b','',m[1]));
else if(m=l.match(/^([^　\s「」『』（）()]{1,12})[「『](.*)$/)&&!/[」』]\s*$/.test(l)){let t=m[2];while(!/[」』]\s*$/.test(t)&&i+1<L.length&&/^　/.test(L[i+1]))t+='\n'+L[++i].replace(/^　/,'');out.push(BK('d',m[1],t.replace(/[」』]\s*$/,'')))}
else if(/[「『][^」』]*[」』]/.test(l))out.push(...scSplit(l));
else out.push(BK('a','',l.replace(/^[ 　]+/,'')))}return out.length?out:[BK('h')]}
function snAuto(t){const i=+t.dataset.i,b=cur.e.sc[i],m=t.value.match(/^([^「『]*)[「『]([\s\S]*)$/);if(!b||!m)return;b.n=m[1].trim();b.t=(b.t?b.t:'')+m[2].replace(/[」』]\s*$/,'');save();scr({i,f:'t',end:true})}
function scAuto(t){const i=+t.dataset.i,e=cur.e,b=e.sc[i];if(!b)return;
if(b.k==='d'){const m=b.t.match(/^[「『]([\s\S]*)[」』]$/);if(m){b.t=m[1];t.value=b.t;fitS(t)}return}
if(b.k!=='a'||!/[「『][^」』]*[」』]/.test(b.t))return;const parts=scSplit(b.t);if(parts.length===1&&parts[0].k==='a')return;
parts[0].c=b.c;if(parts[parts.length-1].k==='d')parts.push(BK('a'));e.sc.splice(i,1,...parts);save();scr({i:i+parts.length-1,f:'t',end:true});toast('「」をセリフに分けました')}
const getT=(e,m)=>m==='manga'?e.pages.map(p=>p.t).join('\n'):m==='novel'?e.nv:scText(e.sc);
const setT=(e,m,src,w)=>{if(m==='manga')e.pages=[NP(src)];else if(m==='novel')e.nv=nvNorm(src,w.nv.vert);else e.sc=scParse(src)};
const synBar=m=>`<div class="syn"><span>他のモードの本文を取り込む：</span>${['manga','novel','script'].filter(x=>x!==m).map(x=>`<button data-act="sync" data-m="${x}">${MN[x]}モードの最新内容を適用</button>`).join('')}</div>`;
const NE=m=>{D.profile=D.profile||{};const p=D.profile.ne=D.profile.ne||{};return p[m]=Object.assign({enc:'utf8',dir:'v',size:10.5},p[m]||{})};
const profSync=()=>save(true);
const neHtml=m=>{const ne=NE(m),ch=(k,v,n)=>`<button type="button" class="chip${String(ne[k])===String(v)?' on':''}" data-act="ne" data-m="${m}" data-k="${k}" data-v="${v}">${n}</button>`;return`<div class="f">PDFの書き方向<div class="chips">${ch('dir','v','縦書き（A4横）')}${ch('dir','h','横書き（A4縦）')}</div></div><div class="f">PDFの文字サイズ<div class="chips">${[10.5,11,11.5,12].map(n=>ch('size',n,n+'pt')).join('')}</div></div><div class="f">テキストの文字コード<div class="chips">${ch('enc','utf8','UTF-8')}${ch('enc','sjis','Shift-JIS')}</div></div>`};
const chipOn=b=>b.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));
/* 小説の入力補正 */
const FW=c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0),HW=c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0);
const NOIND=/^[「『（(〈【〔“‘"\[]/;
const MK=String.fromCharCode(0xE000),DS='[―—─]';
const DRX=new RegExp(DS+'(?:'+MK+'?'+DS+')*','g'),ER=new RegExp('…(?:'+MK+'?…)*','g'),LS=new RegExp('^['+MK+' 　]+');
const dblL=l=>l.replace(ER,m=>m.split(MK).join('').length===1?m+'…':m).replace(DRX,m=>m.split(MK).join('').length===1?m.replace(/[—─]/,'―')+'―':m);
function lnFix(l,vert){if(vert){l=l.replace(/[0-9０-９]+/g,m=>m.length===1?(m<'０'?FW(m):m):m.replace(/[０-９]/g,HW));l=l.replace(/[A-Za-z]+/g,m=>m.replace(/[A-Za-z]/g,FW))}
l=dblL(l);const raw=l.split(MK).join('');if(!raw.trim())return l.includes(MK)?MK:'';
const b=l.replace(LS,x=>x.includes(MK)?MK:'');return NOIND.test(b.split(MK).join(''))?b:'　'+b}
function nvNorm(s,vert){return rbClean(s||'').split('\n').map(l=>lnFix(l,vert)).join('\n')}
function nvFix(t,all){const vert=cur.w.nv.vert,s=t.value,pos=t.selectionStart;
if(all){const n=nvNorm(s.slice(0,pos)+MK+s.slice(pos),vert),q=n.indexOf(MK),v=n.split(MK).join('');if(v!==s){t.value=v;t.setSelectionRange(q,q)}return}
const a=s.lastIndexOf('\n',pos-1)+1,b0=s.indexOf('\n',pos),b=b0<0?s.length:b0,line=s.slice(a,b),nl=lnFix(line.slice(0,pos-a)+MK+line.slice(pos-a),vert),q=nl.indexOf(MK),v=nl.split(MK).join('');
if(v!==line){t.value=s.slice(0,a)+v+s.slice(b);t.setSelectionRange(a+q,a+q)}}
function nvFit(){const t=$('#nvt');if(!t)return;if(cur.w.nv.vert){t.style.height=''}else{t.style.height='auto';t.style.height=Math.max(t.scrollHeight,innerHeight*.6)+'px'}}
const nvStat=()=>{const x=$('#nvst');if(x)x.innerHTML=esc(cstat(cur.e.nv))+'<br><span style="opacity:.8">ルビ：文字を選ぶとボタンが出ます（漢字《かんじ》の形で入ります）</span>'};
function nvDone(t){cur.e.nv=t.value;nvFit();nvStat();save()}
function editorN(w,e){cur={w,e};SEL.clear();hideUndo();UNDO=null;selUI();const n=epLb(w,e),v=w.nv.vert;document.title=`${n} | ${w.title}`;e.nv=nvNorm(e.nv,v);
app.innerHTML=`<header class="top"><button class="back" data-act="openWork" data-id="${w.id}">‹ ${esc(w.title)}</button><div class="tools one"><button class="hl" data-act="epOut">この話を書き出し</button><button data-act="delEp">この話を削除</button><button class="bear aa" data-act="nvSet" aria-label="表示設定" title="縦書き・横書き／フォント">Aa</button><button class="bear hq" data-act="hhelp" data-k="novel" aria-label="使い方" title="使い方">？</button></div></header>
<div class="ehead"><span class="epno${e.ara?' ar':e.kaki?' kk':''}">${n}</span><input id="sub" placeholder="サブタイトル" value="${esc(e.sub)}"><button class="eset" data-act="epSet">話の設定</button></div>
${synBar('novel')}<div class="nvrow"><div class="nvstat" id="nvst"></div><span class="eptools">${w.eps.indexOf(e)>0?'<button class="mgb" data-act="mergeEp">前の話と結合</button>':''}<button class="nxb" data-act="splitEp">→ ここから次の話</button></span></div><textarea id="nvt" class="${v?'v ':''}f${w.nv.font}" spellcheck="false" placeholder="ここに本文を書く…"></textarea><button id="rubybtn" data-act="ruby" hidden>選んだ文字にルビをふる</button>`;
const t=$('#nvt');t.value=e.nv;nvFit();nvStat();const rb=$('#rubybtn');rb.addEventListener('pointerdown',ev=>ev.preventDefault());rb.addEventListener('mousedown',ev=>ev.preventDefault())}
/* 台本 */
let SCI=0;
function scStat(){const e=cur.e,x=$('#scst');if(!x)return;const c=e.sc.filter(b=>b.c).length,t=e.sc.length;x.textContent=`${cstat(scRaw(e.sc))}・ブロック${t}・ピック${c}（${pct(c,t)}%）`}
const KN=Object.fromEntries(KINDS);
const fitV=t=>{t.style.width='0px';t.style.width=Math.max(t.scrollWidth,34)+'px'};
const fitS=t=>cur.w&&cur.w.sv.vert?fitV(t):fit(t);
function scr(f){const e=cur.e,L=$('#scl'),V=cur.w.sv.vert;
L.innerHTML=e.sc.map((b,i)=>{const nb=`<button class="nb${b.c?' c':''}" data-act="scPick" data-i="${i}" aria-pressed="${b.c}" aria-label="${i+1} ピック切替">${i+1}</button>`,ta=`<textarea class="sbta" data-i="${i}" rows="1" placeholder="${PH[b.k]}"></textarea>`,tr=`<button class="tr" data-act="scDel" data-i="${i}" aria-label="このブロックを削除" title="削除">${TR}</button>`;
return V?`<div class="sb v k${b.k}" data-i="${i}"><div class="tp">${nb}<button class="kd" data-act="scKind" data-i="${i}" title="種類を切り替え">${KN[b.k]}</button>${b.k==='d'?`<textarea class="sn" data-i="${i}" rows="1" placeholder="役名">${esc(b.n)}</textarea>`:''}</div>${ta}${tr}</div>`
:`<div class="sb k${b.k}" data-i="${i}">${nb}<select class="sk" data-i="${i}" aria-label="種類">${KINDS.map(([k,n])=>`<option value="${k}"${b.k===k?' selected':''}>${n}</option>`).join('')}</select><div class="sbody">${b.k==='d'?`<input class="sn" data-i="${i}" list="roles" value="${esc(b.n)}" placeholder="役名">`:''}${ta}</div>${tr}</div>`}).join('');
L.querySelectorAll('.sbta').forEach(t=>{t.value=e.sc[+t.dataset.i].t;fitS(t)});scBar();scStat();
if(f){const el=L.querySelector(f.f==='n'?`.sn[data-i="${f.i}"]`:`.sbta[data-i="${f.i}"]`)||L.querySelector(`.sbta[data-i="${f.i}"]`);if(el){el.focus();if(el.setSelectionRange){const p=f.end?el.value.length:0;el.setSelectionRange(p,p)}SCI=f.i}}}
function scBar(){const e=cur.e,rs=[...new Set(e.sc.filter(b=>b.k==='d'&&b.n.trim()).map(b=>b.n.trim()))];
$('#scadd').innerHTML=KINDS.map(([k,n])=>`<button data-act="scAdd" data-k="${k}">＋${n}</button>`).join('')+rs.map(r=>`<button class="rl" data-act="scAdd" data-k="d" data-n="${esc(r)}">${esc(r)}</button>`).join('')+`<datalist id="roles">${rs.map(r=>`<option value="${esc(r)}">`).join('')}</datalist>`}
function editorS(w,e){cur={w,e};SEL.clear();hideUndo();UNDO=null;selUI();const n=epLb(w,e);document.title=`${n} | ${w.title}`;if(!e.sc.length)e.sc=[BK('h')];
app.innerHTML=`<header class="top"><button class="back" data-act="openWork" data-id="${w.id}">‹ ${esc(w.title)}</button><div class="tools one"><button class="hl" data-act="epOut">この話を書き出し</button><button data-act="delEp">この話を削除</button><button class="bear aa" data-act="svSet" aria-label="表示設定" title="縦書き・横書き／フォント">Aa</button><button class="bear hq" data-act="hhelp" data-k="script" aria-label="使い方" title="使い方">？</button></div></header>
<div class="ehead"><span class="epno${e.ara?' ar':e.kaki?' kk':''}">${n}</span><input id="sub" placeholder="サブタイトル" value="${esc(e.sub)}"><button class="eset" data-act="epSet">話の設定</button></div>
${synBar('script')}<div class="nvrow"><div class="nvstat" id="scst"></div><span class="eptools">${w.eps.indexOf(e)>0?'<button class="mgb" data-act="mergeEp">前の話と結合</button>':''}<button class="nxb" data-act="splitEp">→ ここから次の話</button></span></div><div id="scwrap"></div>`;SCI=0;scMode()}
function scMode(f){const w=cur.w,x=$('#scwrap');if(!x)return;
x.innerHTML=`<div id="scl" class="${w.sv.vert?'v ':''}f${w.sv.font}"></div><div class="scadd" id="scadd"></div>`;scr(f)}
/* アクション */
Object.assign(A,{
epSet:()=>{const e=cur.e;modal(`<h3>話の設定</h3><p class="hint">「かきおろし」と「あらすじ」には話数の番号がつきません。ほかの話の番号は、これらを飛ばして振られます。</p><div class="stack"><button data-act="setSp" data-k="kaki">${e.kaki?'「かきおろし」を解除して話数の番号に戻す':'この話を「かきおろし」にする'}</button><button data-act="setSp" data-k="ara">${e.ara?'「あらすじ」を解除して話数の番号に戻す':'この話を「あらすじ」にする'}</button></div><div class="row"><span class="sp"></span><button data-act="close">閉じる</button></div>`)},
setSp:b=>{const e=cur.e,k=b.dataset.k,v=!e[k];e.kaki=false;e.ara=false;e[k]=v;save(true);close();route()},
sync:b=>{const{w,e}=cur,from=b.dataset.m,to=w.mode,src=getT(e,from);
if(!src.trim())return toast(`${MN[from]}モードにはまだ本文がありません`);
if(to==='manga'&&(e.pages.length>1||e.pages.some(p=>p.c||p.s)))return toast('漫画モードに区切り線・見開き・ピックがあるため、適用できません');
ask(`${MN[from]}モードの本文を、この話の${MN[to]}モードに上書きします。（区切り線などの編集内容は引き継がれません）`,'適用する',()=>{setT(e,to,src,w);save(true);route();toast('適用しました')})},
nvSet:()=>{const w=cur.w;modal(`<h3>表示設定</h3><div class="f">書き方向<div class="chips">${[[1,'縦書き'],[0,'横書き']].map(([v,n])=>`<button type="button" class="chip${+w.nv.vert===v?' on':''}" data-act="nvv" data-v="${v}">${n}</button>`).join('')}</div></div><div class="f">フォント<div class="chips">${Object.entries(NF).map(([k,[f,n]])=>`<button type="button" class="chip${w.nv.font===k?' on':''}" data-act="nvf" data-k="${k}" style="font-family:'${f}'">${n}</button>`).join('')}</div></div><p class="hint">この作品の小説モード全体に同じ設定が使われます。縦書きのときは、1桁の数字・アルファベットは全角、2桁以上の数字は半角にそろえます。</p><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`)},
nvv:b=>{const w=cur.w;w.nv.vert=b.dataset.v==='1';cur.e.nv=nvNorm(cur.e.nv,w.nv.vert);save(true);chipOn(b);const t=$('#nvt');t.className=(w.nv.vert?'v ':'')+'f'+w.nv.font;t.value=cur.e.nv;nvFit();nvStat()},
nvf:b=>{const w=cur.w;w.nv.font=b.dataset.k;save(true);chipOn(b);$('#nvt').className=(w.nv.vert?'v ':'')+'f'+w.nv.font;nvFit()},
ne:b=>{NE(b.dataset.m||cur.w.mode)[b.dataset.k]=b.dataset.k==='size'?+b.dataset.v:b.dataset.v;profSync();chipOn(b)},
nvOutSet:()=>{const w=cur.w;
modal(`<h3>${MN[w.mode]}の書き出し設定</h3>${neHtml(w.mode)}<p class="hint">この設定は${MN[w.mode]}モードの全作品で共通です（アカウント画面の設定と連動します）。</p><p class="hint">PDFのヘッダーには作品名・作家名・通し番号（n/N）が入り、1ページ目には文字数（400字詰め原稿用紙の換算枚数）も入ります。ルビはテキストでは 漢字《かんじ》、PDFでは文字の横に小さく出ます。</p><p class="hint">${DOUJIN}</p><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`)},
ruby:()=>{const t=$('#nvt');if(!t)return;const a=t.selectionStart,b=t.selectionEnd;if(b<=a)return;const sel=t.value.slice(a,b);if(/[《》｜\n]/.test(sel))return toast('その範囲にはルビをふれません');RB={a,b};
modal(`<h3>ルビをふる</h3><p>「<b>${esc(sel)}</b>」</p><label class="f">ふりがな<input id="rbv" placeholder="ひらがななど" autocomplete="off"></label><div class="row"><span class="sp"></span><button data-act="close">キャンセル</button><button class="pri" data-act="rubyOk">つける</button></div>`);const i=$('#rbv');i.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();A.rubyOk()}})},
rubyOk:()=>{const v=($('#rbv').value||'').trim().replace(/[《》｜\n]/g,''),t=$('#nvt');close();if(!v||!RB)return;const{a,b}=RB,s=t.value,sel=s.slice(a,b)
t.value=s.slice(0,a)+sel+'《'+v+'》'+s.slice(b);nvDone(t);t.focus()},
svSet:()=>{const w=cur.w;modal(`<h3>表示設定</h3><div class="f">書き方向<div class="chips">${[[1,'縦書き'],[0,'横書き']].map(([v,n])=>`<button type="button" class="chip${+w.sv.vert===v?' on':''}" data-act="svv" data-v="${v}">${n}</button>`).join('')}</div></div><div class="f">フォント<div class="chips">${Object.entries(NF).map(([k,[f,n]])=>`<button type="button" class="chip${w.sv.font===k?' on':''}" data-act="svf" data-k="${k}" style="font-family:'${f}'">${n}</button>`).join('')}</div></div><p class="hint">この作品の台本モード全体に同じ設定が使われます。縦書きでは、横の罫線より上に役名、下にセリフやト書きが入ります。種類のボタンをタップすると 柱→ト書き→セリフ→幕間 と切り替わります。PDFの縦横は「書き出し設定」で選べます。</p><div class="row"><span class="sp"></span><button class="pri" data-act="close">閉じる</button></div>`)},
svv:b=>{cur.w.sv.vert=b.dataset.v==='1';save(true);chipOn(b);scMode()},
svf:b=>{cur.w.sv.font=b.dataset.k;save(true);chipOn(b);scMode()},
scKind:b=>{const x=cur.e.sc[+b.dataset.i],o=KINDS.map(k=>k[0]);x.k=o[(o.indexOf(x.k)+1)%o.length];save();scr({i:+b.dataset.i,f:'t',end:true})},
scPick:b=>{const x=cur.e.sc[+b.dataset.i];x.c=!x.c;b.classList.toggle('c',x.c);b.setAttribute('aria-pressed',x.c);save();scStat()},
scDel:b=>{const e=cur.e,i=+b.dataset.i;if(e.sc.length>1)e.sc.splice(i,1);else e.sc[0]=BK('h');save();scr()},
scAdd:b=>{const e=cur.e,i=Math.min(SCI,e.sc.length-1);const nb=BK(b.dataset.k,b.dataset.n||'','');e.sc.splice(i+1,0,nb);save();scr({i:i+1,f:nb.k==='d'&&!nb.n?'n':'t'})}
});
let RB=null;
/* 入力まわり */
document.addEventListener('input',ev=>{const t=ev.target;if(!t.classList&&t.id!=='nvt')return;
if(t.id==='nvt'){if(ev.isComposing){cur.e.nv=t.value;nvStat();save();return}const it=ev.inputType||'';if(it.startsWith('insert')){const dl=t.value.split('\n').length-(cur.e.nv||'').split('\n').length;nvFix(t,/Paste|Drop|Replacement/.test(it)||dl>1||(dl===1&&!/LineBreak|Paragraph/.test(it)))}nvDone(t)}
else if(t.classList.contains('sbta')){cur.e.sc[+t.dataset.i].t=t.value;fitS(t);save();scStat();if(!ev.isComposing)scAuto(t)}
else if(t.classList.contains('sn')){cur.e.sc[+t.dataset.i].n=t.value;save();if(!ev.isComposing)snAuto(t)}});
document.addEventListener('compositionend',ev=>{const t=ev.target;if(t.id==='nvt'){nvFix(t,false);nvDone(t)}else if(t.classList&&t.classList.contains('sbta')){cur.e.sc[+t.dataset.i].t=t.value;scAuto(t)}else if(t.classList&&t.classList.contains('sn')){cur.e.sc[+t.dataset.i].n=t.value;snAuto(t)}});
document.addEventListener('change',ev=>{const t=ev.target;if(t.classList&&t.classList.contains('sk')){cur.e.sc[+t.dataset.i].k=t.value;save();scr({i:+t.dataset.i,f:'t'})}else if(t.classList&&t.classList.contains('sn'))scBar()});
let lastSc=null;document.addEventListener('focusin',ev=>{const t=ev.target;if(t.classList&&(t.classList.contains('sbta')||t.classList.contains('sn')))SCI=+t.dataset.i;if(t.classList&&t.classList.contains('sbta'))lastSc=t});
document.addEventListener('pointerdown',ev=>{if(ev.target.closest&&ev.target.closest('.eptools button'))ev.preventDefault()});
document.addEventListener('selectionchange',()=>{const b=$('#rubybtn');if(!b)return;const t=document.activeElement;b.hidden=!(t&&t.id==='nvt'&&t.selectionEnd>t.selectionStart&&!/\n/.test(t.value.slice(t.selectionStart,t.selectionEnd)))});
function caretLine(t){const cs=getComputedStyle(t),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.6,pt=parseFloat(cs.paddingTop),pb=parseFloat(cs.paddingBottom),bw=parseFloat(cs.borderTopWidth)||0;const m=document.createElement('div');
m.style.cssText=`position:absolute;visibility:hidden;left:-9999px;top:0;white-space:pre-wrap;overflow-wrap:break-word;word-break:${cs.wordBreak};box-sizing:border-box;width:${t.offsetWidth}px;padding:${cs.padding};border:${bw}px solid transparent;font:${cs.font};letter-spacing:${cs.letterSpacing}`;
const v=t.value,pos=t.selectionStart;m.textContent=v.slice(0,pos);const sp=document.createElement('span');sp.textContent='​';m.append(sp,document.createTextNode(v.slice(pos)+'​'));document.body.append(m);
const ln=Math.round((sp.offsetTop-pt-bw)/lh),tot=Math.round((m.scrollHeight-pt-pb-2*bw)/lh);m.remove();return{ln,tot:Math.max(1,tot)}}
function navArrow(ev,t){if((ev.key!=='ArrowUp'&&ev.key!=='ArrowDown')||ev.shiftKey||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing)return;
if(t.tagName!=='TEXTAREA'||t.selectionStart!==t.selectionEnd||getComputedStyle(t).writingMode.startsWith('vertical'))return;const sel=t.matches('#pages textarea')?'#pages textarea':t.matches('.sbta')?'.sbta':null;if(!sel)return;
const all=[...document.querySelectorAll(sel)],k=all.indexOf(t),up=ev.key==='ArrowUp',nx=all[k+(up?-1:1)];if(!nx)return;
const li=caretLine(t);if(up?li.ln>0:li.ln<li.tot-1)return;
ev.preventDefault();const v=t.value,pos=t.selectionStart,col=pos-(v.lastIndexOf('\n',pos-1)+1);nx.focus();const nv=nx.value;let g;
if(up){g=Math.min(nv.length,nv.lastIndexOf('\n')+1+col)}else{const e1=nv.indexOf('\n');g=Math.min(e1<0?nv.length:e1,col)}nx.setSelectionRange(g,g)}
document.addEventListener('keydown',ev=>{const t=ev.target;if(!t.classList||ev.isComposing)return;
if(t.classList.contains('sbta')){const i=+t.dataset.i,e=cur.e,b=e.sc[i];
if(ev.key==='Enter'&&!ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ev.preventDefault();const pos=t.selectionStart,tail=t.value.slice(t.selectionEnd);b.t=t.value.slice(0,pos);const nk=b.k==='d'?'d':'a';e.sc.splice(i+1,0,BK(nk,'',tail));save();scr({i:i+1,f:nk==='d'&&!tail?'n':'t'});return}
if(ev.key==='Backspace'&&t.selectionStart===0&&t.selectionEnd===0&&!t.value&&e.sc.length>1&&!(b.k==='d'&&b.n)){ev.preventDefault();e.sc.splice(i,1);save();scr({i:Math.max(0,i-1),f:'t',end:true});return}}
else if(t.classList.contains('sn')&&ev.key==='Enter'){ev.preventDefault();const x=document.querySelector(`.sbta[data-i="${t.dataset.i}"]`);x&&x.focus()}
navArrow(ev,t)});
/* 書き出し（小説・台本） */
const hdr=(w,e,t)=>`${w.title} ${epLb(w,e)}${e.sub?'「'+e.sub+'」':''}\n${cstat(t)}\n\n`;
const rbClean=t=>t.replace(/｜([^｜《》\n]+)《(?=[^《》\n]+》)/g,'$1《');
const nvTextOut=(w,e)=>{const t=rbClean(nvNorm(e.nv,w.nv.vert));return hdr(w,e,t)+t};
const scTextOut=(w,e)=>hdr(w,e,scRaw(e.sc))+scText(e.sc);
let SJM=null;
function sjEnc(s){if(!SJM){SJM=new Map();const d=new TextDecoder('shift_jis');for(let b=0;b<0x80;b++)SJM.set(String.fromCharCode(b),[b]);for(let b=0xA1;b<=0xDF;b++){const c=d.decode(new Uint8Array([b]));if(!SJM.has(c))SJM.set(c,[b])}
for(let h=0x81;h<=0xFC;h++){if(h>0x9F&&h<0xE0)continue;for(let l=0x40;l<=0xFC;l++){if(l===0x7F)continue;const c=d.decode(new Uint8Array([h,l]));if(c.length===1&&c!==String.fromCharCode(0xFFFD)&&!SJM.has(c))SJM.set(c,[h,l])}}}
const out=[];let miss=0;for(const ch of s){if(ch==='\n'){out.push(13,10);continue}const v=SJM.get(ch);if(v)out.push(...v);else{out.push(63);miss++}}return{bytes:new Uint8Array(out),miss}}
function dlTxt(name,text){const w=cur.w;if(w.mode!=='manga'&&NE(w.mode).enc==='sjis'){const r=sjEnc(text);dl(name,r.bytes,'text/plain');if(r.miss)setTimeout(()=>toast(`Shift-JISにない文字${r.miss}個を「?」にしました`),700);return}dl(name,text,'text/plain')}
function pdfX(eps){const w=cur.w,f=w.mode==='novel'?NF[w.nv.font][0]:PF[pfk()][0],P=$('#print');P.style.fontFamily=`${f==='Zen Maru Gothic'?'"MPpunc",':''}"${f}",sans-serif`;
const txt=[...new Set(eps.map(e=>w.title+e.sub+(w.mode==='novel'?e.nv:scText(e.sc))).join('')+'0123456789第話字枚（）／400詰原稿用紙約かきおろし')].join('')+((D.profile&&D.profile.name)||'');
let done=false;const go=()=>{if(!done){done=true;nvPdf(eps)}};
try{Promise.all([document.fonts.load(`400 16px "${f}"`,txt),document.fonts.load(`700 16px "${f}"`,txt)]).then(go,go);setTimeout(go,4000)}catch(x){go()}}
function units(line,vert){const out=[];const plain=s=>{if(vert){s.split(/((?<!\d)\d{2}(?!\d))/).forEach((p,k)=>{if(k%2)out.push(`<span class="tcy">${p}</span>`);else for(const ch of p)out.push(esc(ch))})}else for(const ch of s)out.push(esc(ch))};
const re=/｜([^｜《》\n]+)《([^《》\n]+)》|([一-龥々〆ヶ]+|[ァ-ヴー]+|[ぁ-ゖー]+|[A-Za-zＡ-Ｚａ-ｚ0-9０-９]+)《([^《》\n]+)》/g;let last=0,m;
while(m=re.exec(line)){plain(line.slice(last,m.index));out.push(`<ruby>${esc(m[1]||m[3])}<rt>${esc(m[2]||m[4])}</rt></ruby>`);last=m.index+m[0].length}plain(line.slice(last));return out}
function nvPdf(eps){const w=cur.w,P=$('#print'),au=(D.profile&&D.profile.name)||'',nov=w.mode==='novel',vert=NE(w.mode).dir==='v',H=(vert?209:296)*96/25.4,fs=(NE(w.mode).size||10.5)+'pt';pgSize(vert);P.innerHTML='';P.classList.add('meas');
eps.forEach(e=>{const lb=epLb(w,e),raw=nov?nvNorm(e.nv,vert):scRaw(e.sc),ttl=`${w.title} ${lb}${e.sub?'「'+e.sub+'」':''}`,stat=cstat(raw),pages=[];
const mk=first=>{const d=document.createElement('section');d.className='pe';d.style.height=H+'px';if(vert)d.style.width='297mm';d.style.setProperty('--fs',fs);
d.innerHTML=(first?`<div class="hb"><span class="hn">${esc(lb)}</span><div class="ht">${e.sub?`<small>${esc(w.title)}</small><b>${esc(e.sub)}</b>`:`<b>${esc(w.title)}</b>`}</div><div class="hm">${esc(au)}${au?'<br>':''}${esc(stat)}　<span class="pno"></span></div></div>`:`<div class="hs"><span>${esc(ttl)}</span><span>${esc(au)}</span><span class="pno"></span></div>`)+`<div class="pb ${nov?'nv':'sc'}${vert?' v':''}"></div>`;P.append(d);pages.push(d);return d};
let pg=mk(true),pb=pg.querySelector('.pb');const over=()=>pb.scrollWidth>pb.clientWidth+1||pb.scrollHeight>pb.clientHeight+1;
const next=()=>{pg=mk(false);pb=pg.querySelector('.pb')};
if(nov){raw.split('\n').forEach(l=>{let rest=l===''?[]:units(l,vert);for(;;){const p=document.createElement('p');pb.append(p);p.innerHTML=rest.join('')||'<br>';if(!over())break;
let lo=0,hi=rest.length;while(lo<hi){const mid=(lo+hi+1)>>1;p.innerHTML=rest.slice(0,mid).join('');if(over())hi=mid-1;else lo=mid}
if(lo===0){if(pb.children.length>1){p.remove();next();continue}lo=1}
p.innerHTML=rest.slice(0,lo).join('')||'<br>';rest=rest.slice(lo);if(!rest.length)break;next()}})}
else{e.sc.map(b=>b.k==='h'?`<div class="sch">◯${esc(b.t)}</div>`:b.k==='a'?`<div class="sca">${esc(b.t).replace(/\n/g,'<br>')}</div>`:b.k==='d'?`<div class="scd"><b>${esc(b.n)}</b><span>「${esc(b.t)}」</span></div>`:`<div class="scb">幕間${b.t?'：'+esc(b.t):''}</div>`).forEach(h=>{const t=document.createElement('div');t.innerHTML=h;const el=t.firstElementChild;pb.append(el);if(over()&&pb.children.length>1){el.remove();next();pb.append(el)}})}
pages.forEach((d,i)=>{d.querySelector('.pno').textContent=`${i+1}/${pages.length}`})});
P.classList.remove('meas');try{window.print()}catch(x){toast('PDF書き出しできませんでした')}}


/* データ保護：保存の保護申請・バックアップのお知らせ */
const BKK=KEY+'-bk',BKS=KEY+'-bksnooze',DAY=864e5;
const lsN=k=>{try{return+localStorage.getItem(k)||0}catch(x){return 0}};
function bkDone(){try{localStorage.setItem(BKK,Date.now());localStorage.removeItem(BKS)}catch(x){}const b=$('#bkb');if(b)b.remove()}
function bkBanner(){const has=D.works.some(w=>!w.sample);if(!has)return'';const last=lsN(BKK),now=Date.now();if(lsN(BKS)>now)return'';
let first=lsN(KEY+'-since');if(!first){first=now;try{localStorage.setItem(KEY+'-since',now)}catch(x){}}
const base=last||first,d=Math.floor((now-base)/DAY);if(d<7)return'';
return`<div class="bkb" id="bkb"><span>${last?`最後のバックアップから${d}日たっています。`:'まだバックアップをとっていません。'}作品はこの端末のブラウザだけに保存されているので、ときどきファイルに残しておくと安心です。</span><div><button class="pri" data-act="backupAll">今すぐバックアップ</button><button data-act="bkLater">あとで</button></div></div>`}
Object.assign(A,{bkLater:()=>{try{localStorage.setItem(BKS,Date.now()+3*DAY)}catch(x){}const b=$('#bkb');if(b)b.remove()}});
let PST=null;function persistAsk(){try{if(!navigator.storage||!navigator.storage.persist)return;navigator.storage.persisted().then(v=>{PST=v;if(!v)return navigator.storage.persist().then(r=>{PST=r})}).catch(()=>{})}catch(x){}}
persistAsk();document.addEventListener('pointerdown',function f(){document.removeEventListener('pointerdown',f);if(!PST)persistAsk()});
route();gdInit();
}
