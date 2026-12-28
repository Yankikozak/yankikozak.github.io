(function () {
'use strict';
function startupError(error){
 const panel=document.getElementById('panel');
 if(!panel)return;
 const title=document.createElement('h2');
 const detail=document.createElement('p');
 title.textContent='Oyun ba\u015flat\u0131lamad\u0131';
 detail.textContent=error && error.message ? error.message : String(error);
 panel.replaceChildren(title,detail);
 document.getElementById('overlay').classList.remove('hidden');
}
function startPortal(){
 if(window.portalStarted)return;
 try{initialize();}catch(error){startupError(error);}
}
function initialize(){
const cvs=document.getElementById('gameCanvas');
if(!cvs)throw new Error('Oyun alan\u0131 y\u00fcklenemedi. Sayfay\u0131 yenileyin.');
if(!cvs.getContext('2d'))throw new Error('Taray\u0131c\u0131 2B \u00e7izim alan\u0131n\u0131 a\u00e7amad\u0131.');
const ctx=cvs.getContext('2d',{alpha:false}),W=1120,H=630,FLOOR=534,GRAVITY=2100;
const baseDPR=Math.min(2,window.devicePixelRatio||1);
let renderDPR=baseDPR,qualityChecked=false,fpsAcc=0,fpsFrames=0;
function applyRenderScale(){const d=renderDPR;cvs.width=Math.round(W*d);cvs.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);}
if(baseDPR>1)applyRenderScale();
const coarseInput=window.matchMedia?window.matchMedia('(pointer:coarse)'):{matches:false};
const inGameModes=['playing','paused','dialogue','win','over'];
const $=id=>document.getElementById(id), overlay=$('overlay'),panel=$('panel');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const worldNames=['Z\u00dcMR\u00dcT ORMAN','BUZ KR\u0130STALLER\u0130','KIZIL KANYON','G\u00d6K \u015eEH\u0130R','YILDIZ GE\u00c7\u0130D\u0130'];
const theme=[
 {sky:'#081d31',low:'#185469',back:'#155257',hill:'#236d64',ground:'#1e514c',edge:'#69f2ba',shine:'#8af6cf',flora:'#359c7f'},
 {sky:'#111e43',low:'#35769a',back:'#265f83',hill:'#4986a4',ground:'#31617b',edge:'#9cecff',shine:'#d0f6ff',flora:'#70d8e9'},
 {sky:'#29152e',low:'#aa5562',back:'#753d53',hill:'#a06555',ground:'#764052',edge:'#ffc08a',shine:'#ffdd8f',flora:'#d17d58'},
 {sky:'#142244',low:'#576cb2',back:'#324c88',hill:'#5a70aa',ground:'#354e82',edge:'#a7caff',shine:'#c6d7ff',flora:'#739ed5'},
 {sky:'#0a1236',low:'#40216c',back:'#261c59',hill:'#4c347d',ground:'#34265b',edge:'#bba6ff',shine:'#f4ceff',flora:'#7f68c5'}
];
const npcData=[
 {name:'LORA',role:'Orman\u0131n Koruyucusu',line:['Portallar\u0131n ilk par\u00e7as\u0131 bu ormanda uyuyor.','Elmaslar\u0131 topla, enerji anahtar\u0131n\u0131 \u00e7al\u0131\u015ft\u0131r ve ge\u00e7idi uyand\u0131r.','Eski bir a\u011fac\u0131n yan\u0131nda gizli bir \u00e7atlak da var.']},
 {name:'BORA',role:'Buz K\u00e2\u015fifi',line:['Buz ma\u011faralar\u0131na ho\u015f geldin. Her y\u00fczey g\u00f6r\u00fcnd\u00fc\u011f\u00fc kadar sa\u011flam de\u011fil.','Hareketli platformlar\u0131 iyi zamanla ve kristalleri ka\u00e7\u0131rma.','Yitik odalarda gizlenmi\u015f kadim an\u0131lar bulabilirsin.']},
 {name:'M\u0130RA',role:'Kanyon M\u00fchendisi',line:['Kanyonun makineleri uzun s\u00fcredir suskun.','Kilitli kap\u0131lar\u0131 a\u00e7mak i\u00e7in mavi enerji kollar\u0131n\u0131 etkinle\u015ftir.','Tehlikeleri a\u015fmadan \u00f6nce kontrol noktalar\u0131n\u0131 kullan.']},
 {name:'AREL',role:'G\u00f6ky\u00fcz\u00fc Gezgini',line:['Bulutlar\u0131n \u00fczerindeki adalar par\u00e7alan\u0131yor.','At\u0131lma yetene\u011fini do\u011fru zamanda kullan\u0131rsan bu yolu daha rahat ge\u00e7ersin.','\u0130lerle, g\u00f6k \u00e7ekirde\u011fi bizi son d\u00fcnyaya g\u00f6t\u00fcrecek.']},
 {name:'NEVA',role:'Y\u0131ld\u0131z Ar\u015fivcisi',line:['Y\u0131ld\u0131z Ge\u00e7idi b\u00fct\u00fcn k\u0131r\u0131k d\u00fcnyalar\u0131n bulu\u015ftu\u011fu yer.','Be\u015f \u00e7ekirde\u011fi tamamlad\u0131\u011f\u0131nda B\u00fcy\u00fck Portal yeniden a\u00e7\u0131lacak.','Son kristal yaln\u0131zca cesaretini de\u011fil, merak\u0131n\u0131 da s\u0131nayacak.']}
];
const upgradeDef={
 speed:{name:'Ko\u015fu Motoru',icon:'\u{1f45f}',max:4,base:70,desc:'Hareket h\u0131z\u0131 her seviyede %8 artar.'},
 jump:{name:'Yayl\u0131 Botlar',icon:'\u{1f998}',max:3,base:100,desc:'Daha y\u00fcksek z\u0131pla; dik platformlara eri\u015f.'},
 heart:{name:'Enerji Kalbi',icon:'\u2764\ufe0f',max:3,base:130,desc:'Azami can\u0131na +1 ekler.'},
 magnet:{name:'Kristal M\u0131knat\u0131s\u0131',icon:'\u{1f9f2}',max:3,base:85,desc:'Alt\u0131n ve kristalleri daha uzaktan \u00e7ek.'},
 shield:{name:'Koruyucu Kalkan',icon:'\u{1f6e1}\ufe0f',max:2,base:155,desc:'B\u00f6l\u00fcm ba\u015f\u0131na 1 ilave darbe engelle.'},
 dash:{name:'H\u0131zl\u0131 At\u0131lma',icon:'\u{1f4a8}',max:1,base:240,desc:'SHIFT ile ileriye k\u0131sa bir at\u0131lma yap.'},
 scan:{name:'Gizli Oda Radar\u0131',icon:'\u{1f50e}',max:1,base:145,desc:'Gizli ge\u00e7itlerin yerini ekranda g\u00f6ster.'}
};
const skinDef=[
 {id:'classic',name:'Turkuaz Gezgin',color:'#66eaf4',price:0,icon:'\u{1f916}',shape:'robot',desc:'Viz\u00f6rl\u00fc ke\u015fif robotu.'},
 {id:'violet',name:'Mor Y\u0131ld\u0131z',color:'#ae88ff',price:120,icon:'\u{1f6f8}',shape:'alien',desc:'Antenli bir uzay gezgini.'},
 {id:'sunset',name:'G\u00fcnbat\u0131m\u0131 Tilkisi',color:'#ffac84',price:260,icon:'\u{1f98a}',shape:'fox',desc:'Sivri kulakl\u0131 ve kabar\u0131k kuyruklu kanyon tilkisi.'},
 {id:'mint',name:'Ye\u015fim Ka\u015fif',color:'#7cf1ae',price:380,icon:'\u{1f33f}',shape:'leaf',desc:'Yaprak ba\u015fl\u0131kl\u0131 orman ka\u015fifi.'},
 {id:'gold',name:'Alt\u0131n Muhaf\u0131z',color:'#ffd676',price:650,icon:'\u{1f451}',shape:'guard',desc:'Ta\u00e7l\u0131 ve pelerinli portal muhaf\u0131z\u0131.'},
 {id:'ghost',name:'Bo\u015fluk Hayaleti',color:'#bce9ff',price:500,icon:'\u{1f47b}',shape:'ghost',offers:{coins:500,vases:2},desc:'Dalgalanan g\u00f6vdeli bir gizli d\u00fcnya sakini.'}
];
skinDef.push(
 {id:'crystal',name:'Kristal \u015e\u00f6valye',color:'#78caff',shape:'crystal',icon:'\u{1f48e}',desc:'Kristal omuzluklu \u015f\u00f6valye.',offers:{diamonds:18}},
 {id:'sun',name:'G\u00fcne\u015f Muhaf\u0131z\u0131',color:'#ffba56',shape:'sun',icon:'\u2600',desc:'G\u00fcne\u015f ta\u00e7l\u0131 ve \u0131\u015f\u0131kl\u0131 pelerinli muhaf\u0131z.',offers:{coins:550,diamonds:29}},
 {id:'mummy',name:'Vazo Bek\u00e7isi',color:'#f0daac',shape:'mummy',icon:'\u{1f3fa}',desc:'Sarg\u0131l\u0131 maskesiyle gizli oda bek\u00e7isi.',offers:{vases:3}},
  {id:'owl',name:'Gece Bayku\u015fu',color:'#bca8ff',shape:'owl',icon:'\u{1f989}',desc:'Yuvarlak g\u00f6zl\u00fc ve kanatl\u0131 k\u00e2\u015fif.',offers:{diamonds:35,vases:4}},
  {id:'ember',name:'Kor Ejderi',color:'#ff8a5c',shape:'dragon',icon:'\u{1f409}',desc:'Kanatlar\u0131 alev alev yanan gen\u00e7 ejder.',offers:{coins:680,diamonds:26}},
  {id:'nova',name:'S\u00fcpernova',color:'#d7a2ff',shape:'star',icon:'\u2728',desc:'Y\u0131ld\u0131z halesiyle \u0131\u015f\u0131ldayan g\u00f6k gezgini.',offers:{coins:950,diamonds:32,vases:3}},
  {id:'panda',name:'Bambu Sava\u015f\u00e7\u0131s\u0131',color:'#f2eee2',shape:'panda',icon:'\u{1f43c}',desc:'Bambu orman\u0131n\u0131n sakin ama \u00e7evik bek\u00e7isi.',offers:{coins:1150,diamonds:38,vases:4}},
  {id:'knight',name:'G\u00f6k \u015e\u00f6valyesi',color:'#8fb3ff',shape:'knight',icon:'\u{1f6e1}',desc:'Pelerini bulutlardan \u00f6r\u00fclm\u00fc\u015f portal muhaf\u0131z\u0131.',offers:{diamonds:54,vases:6}},
  {id:'shark',name:'Derin Y\u00fczge\u00e7',color:'#5fd6e6',shape:'shark',icon:'\u{1f988}',desc:'Kristal denizlerden gelen h\u0131zl\u0131 avc\u0131.',offers:{coins:1350,diamonds:44}},
  {id:'jelly',name:'Neon Denizanas\u0131',color:'#ff9de2',shape:'jelly',icon:'\u{1f30a}',desc:'I\u015f\u0131ldayan dokuna\u00e7lar\u0131yla gece yolcusu.',offers:{vases:8,diamonds:47}}
);
const walletItems={
 coins:{icon:'\u{1fa99}',label:'alt\u0131n'},diamonds:{icon:'\u{1f48e}',label:'elmas'},vases:{icon:'\u{1f3fa}',label:'vazo'}
};
const offersFor=skin=>skin.offers||{coins:skin.price};
function walletView(){
 return '<div class="wallet">'+Object.entries(walletItems).map(([key,item])=>
  '<span>'+item.icon+' <strong>'+save[key]+'</strong> '+item.label+'</span>').join('')+'</div>';
}
const quests=[
 {id:'core1',name:'\u0130lk I\u015f\u0131k',text:'\u0130lk d\u00fcnya \u00e7ekirde\u011fini uyand\u0131r.',icon:'\u{1f52e}',target:1,get:s=>s.cores.length,reward:90},
 {id:'talk4',name:'Sesleri Dinle',text:'D\u00f6rt farkl\u0131 gezginle konu\u015f.',icon:'\u{1f4ac}',target:4,get:s=>s.talked.length,reward:70},
 {id:'secret1',name:'Duvar\u0131n \u00d6tesi',text:'Bir gizli oda ke\u015ffet.',icon:'\u{1f50d}',target:1,get:s=>s.secrets.length,reward:80},
 {id:'collect65',name:'Hazine Avc\u0131s\u0131',text:'Toplam 65 alt\u0131n par\u00e7as\u0131 topla.',icon:'\u{1fa99}',target:65,get:s=>s.stats.collected,reward:100},
 {id:'skill3',name:'Usta Tamirci',text:'\u00dc\u00e7 yetenek y\u00fckseltmesi sat\u0131n al.',icon:'\u2699\ufe0f',target:3,get:s=>s.stats.upgrades,reward:110},
 {id:'level10',name:'\u0130ki D\u00fcnyan\u0131n Yolcusu',text:'10 b\u00f6l\u00fcm\u00fc tamamla.',icon:'\u{1f5fa}\ufe0f',target:10,get:s=>Object.keys(s.completed).length,reward:160},
 {id:'secret3',name:'Kay\u0131p Ar\u015fiv',text:'\u00dc\u00e7 ayr\u0131 gizli oda ke\u015ffet.',icon:'\u{1f4dc}',target:3,get:s=>s.secrets.length,reward:190},
 {id:'dash10',name:'R\u00fczg\u00e2r Gibi',text:'At\u0131lma yetene\u011fini 10 defa kullan.',icon:'\u{1f4a8}',target:10,get:s=>s.stats.dashes,reward:100},
 {id:'cores5',name:'Be\u015f Kadim \u00c7ekirdek',text:'Be\u015f d\u00fcnya \u00e7ekirde\u011fini topla.',icon:'\u{1f30c}',target:5,get:s=>s.cores.length,reward:350},
 {id:'collect250',name:'Alt\u0131n Seli',text:'Toplam 250 alt\u0131n par\u00e7as\u0131 topla.',icon:'\u{1f4b0}',target:250,get:s=>s.stats.collected,reward:240},
 {id:'secret8',name:'Sonsuz Ar\u015fiv',text:'Sekiz ayr\u0131 gizli oda ke\u015ffet.',icon:'\u{1f3fa}',target:8,get:s=>s.secrets.length,reward:320},
 {id:'level20',name:'Zirveye Yak\u0131n',text:'20 b\u00f6l\u00fcm\u00fc tamamla.',icon:'\u26f0\ufe0f',target:20,get:s=>Object.keys(s.completed).length,reward:400},
 {id:'finish25',name:'Ge\u00e7it Ustas\u0131',text:'T\u00fcm 25 b\u00f6l\u00fcm\u00fc tamamla.',icon:'\u{1f3c6}',target:25,get:s=>Object.keys(s.completed).length,reward:650}
];
const achievements=[
 {id:'firstClear',name:'\u0130lk Zafer',text:'\u0130lk b\u00f6l\u00fcm\u00fc tamamla.',icon:'\u{1f3c1}',reward:40,get:s=>Object.keys(s.completed).length>=1},
 {id:'world1',name:'Orman Kahraman\u0131',text:'Z\u00fcmr\u00fct Orman\u0131 d\u00fcnyas\u0131n\u0131n be\u015f b\u00f6l\u00fcm\u00fcn\u00fc bitir.',icon:'\u{1f33f}',reward:90,get:s=>[1,2,3,4,5].every(n=>s.completed[n])},
 {id:'stomp10',name:'Ezici G\u00fc\u00e7',text:'10 d\u00fc\u015fman\u0131 z\u0131playarak etkisiz hale getir.',icon:'\u{1f41b}',reward:80,get:s=>(s.stats.stomps||0)>=10},
 {id:'crystal50',name:'Kristal Ustas\u0131',text:'Toplam 50 kristal topla.',icon:'\u{1f48e}',reward:90,get:s=>(s.stats.crystals||0)>=50},
 {id:'fast30',name:'\u015eim\u015fek Ge\u00e7i\u015f',text:'Bir b\u00f6l\u00fcm\u00fc 30 saniyeden k\u0131sa s\u00fcrede bitir.',icon:'\u26a1',reward:110,get:s=>Object.values(s.completed).some(c=>c&&c.best<=30)},
 {id:'perfect',name:'Kusursuz',text:'Tam canla bir b\u00f6l\u00fcm\u00fc bitirip 3 y\u0131ld\u0131z kazan.',icon:'\u2b50',reward:100,get:s=>Object.values(s.completed).some(c=>c&&c.stars>=3)},
 {id:'secret5',name:'Ar\u015fiv Avc\u0131s\u0131',text:'Be\u015f gizli oda ke\u015ffet.',icon:'\u{1f50d}',reward:120,get:s=>s.secrets.length>=5},
 {id:'rich',name:'Alt\u0131n Koleksiyoncusu',text:'Toplam 200 alt\u0131n par\u00e7as\u0131 topla.',icon:'\u{1f4b0}',reward:150,get:s=>s.stats.collected>=200},
 {id:'cores5',name:'Be\u015f \u00c7ekirdek',text:'Be\u015f d\u00fcnya \u00e7ekirde\u011fini topla.',icon:'\u{1f30c}',reward:200,get:s=>s.cores.length>=5}
];
function vibratePulse(ms=12){try{if(coarseInput.matches&&navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
function checkAchievements(){
 let unlocked=0;
 for(const a of achievements){
  if(save.achievements.includes(a.id))continue;
  let ok=false;try{ok=Boolean(a.get(save));}catch(e){}
  if(!ok)continue;
  save.achievements.push(a.id);save.coins+=a.reward;save.xp+=Math.round(a.reward*.5);unlocked++;
  if(player&&stage)makeParticle(player.x+16,player.y+20,'#ffe08a',26);
  sound(990,.18);
  toast('\u{1f3c5} Ba\u015far\u0131m: '+a.name+' \u00b7 +'+a.reward+' alt\u0131n',3.8);
 }
 if(unlocked)persist(true);
 return unlocked;
}
const defaultSave=()=>({schema:3,updatedAt:0,unlocked:1,completed:{},coins:0,diamonds:0,vases:0,xp:0,cores:[],secrets:[],talked:[],claimed:[],upg:{speed:0,jump:0,heart:0,magnet:0,shield:0,dash:0,scan:0},skins:['classic'],skin:'classic',stats:{collected:0,upgrades:0,dashes:0,deaths:0,plays:0,stomps:0,crystals:0},settings:{sound:true,music:true,particles:true,performance:true,pace:'normal'},lastStage:1,achievements:[],lastDaily:0});
let save=defaultSave();
const mergeLoaded=raw=>{
 if(!raw||typeof raw!=='object')return;
 const next=defaultSave();
 Object.assign(next,raw);
 next.upg={...next.upg,...(raw.upg||{})};delete next.upg.double;next.stats={...next.stats,...(raw.stats||{})};next.settings={...next.settings,...(raw.settings||{})};
 for(const k of ['cores','secrets','talked','claimed','skins','achievements'])next[k]=Array.isArray(raw[k])?raw[k]:next[k];
 next.diamonds=clamp(Math.floor(Number(raw.diamonds)||0),0,1e8);
 next.vases=raw.vases==null?new Set(next.secrets).size:clamp(Math.floor(Number(raw.vases)||0),0,1e8);
 next.completed=(raw.completed&&typeof raw.completed==='object')?raw.completed:{};
 next.coins=clamp(Number(next.coins)||0,0,1e8);next.xp=clamp(Number(next.xp)||0,0,1e8);next.unlocked=clamp(Number(next.unlocked)||1,1,25);
 next.lastStage=clamp(Number(next.lastStage)||1,1,25);next.updatedAt=Number(next.updatedAt)||0;
 next.lastDaily=clamp(Math.floor(Number(next.lastDaily)||0),0,1e12);
 if(!['slow','normal','quick'].includes(next.settings.pace))next.settings.pace='normal';
 for(const [k,def] of Object.entries(upgradeDef))next.upg[k]=clamp(Number(next.upg[k])||0,0,def.max);
 save=next;
};
try{mergeLoaded(JSON.parse(localStorage.getItem('portal-ultimate-v2')||'null'));}catch(e){}
// Shiny yeni/esk\u0131 s\u00fcr\u00fcmlerde farkl\u0131 input fonksiyonlar\u0131 kullan\u0131r.
// Shiny bulunmasa bile oyun taray\u0131c\u0131 kayd\u0131n\u0131 kullanmaya devam eder.
function sendShinyInput(name,value){
 const shiny=window.Shiny;
 if(!shiny)return false;
 try{
   if(typeof shiny.setInputValue==='function'){
     shiny.setInputValue(name,value,{priority:'event'});return true;
   }
   if(typeof shiny.onInputChange==='function'){
     shiny.onInputChange(name,value);return true;
   }
 }catch(e){console.warn('Shiny input g\u00f6nderilemedi; taray\u0131c\u0131 kayd\u0131 aktif.',e);}
 return false;
}
let saveTimer=0;
function persist(immediate=false){save.updatedAt=Date.now();try{localStorage.setItem('portal-ultimate-v2',JSON.stringify(save));}catch(e){}
 const send=()=>sendShinyInput('ultimateSave',JSON.stringify(save));
 clearTimeout(saveTimer);if(immediate)send();else saveTimer=setTimeout(send,350);
 updateHUD();}
function restoreFromServer(payload){try{const obj=typeof payload==='string'?JSON.parse(payload):payload;if(obj&&(obj.updatedAt||0)>save.updatedAt){mergeLoaded(obj);try{localStorage.setItem('portal-ultimate-v2',JSON.stringify(save));}catch(e){}updateHUD();if(mode==='menu')showMenu();}else if(save.updatedAt)persist(true);}catch(e){console.warn('Kay\u0131t y\u00fcklenemedi:',e);}}
let shinyRegistered=false;
const registerShiny=()=>{
 const shiny=window.Shiny;
 if(!shiny||typeof shiny.addCustomMessageHandler!=='function')return false;
 if(!shinyRegistered){
   try{shiny.addCustomMessageHandler('ultimateRestore',restoreFromServer);shinyRegistered=true;}
   catch(e){console.warn('Shiny geri y\u00fckleme i\u015fleyicisi kullan\u0131lam\u0131yor.',e);return false;}
 }
 return sendShinyInput('ultimateReady',Date.now());
};
let mode='menu',panelReturn='menu',stage=null,player=null,run=null,camera=0,clock=0,prev=0,keys={left:false,right:false},jumpBuffer=0,interactQueued=false,dashQueued=false,gameTime=0,particles=[],toastUntil=0,returnRoom=null,dialogue=null,prevMode='menu',shake=0,flash=0,flashColor='#ffffff';
let audio=null,musicTimer=null,musicStep=0;
function ensureAudio(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio&&audio.state==='suspended'&&audio.resume){const p=audio.resume();if(p&&p.catch)p.catch(()=>{});}return audio;}catch(e){return null;}}
function sound(freq=530,dur=.10,type='sine'){if(!save.settings.sound)return;const ac=ensureAudio();if(!ac)return;try{const osc=ac.createOscillator(),vol=ac.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*.72,ac.currentTime+dur);vol.gain.setValueAtTime(.04,ac.currentTime);vol.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);osc.connect(vol);vol.connect(ac.destination);osc.start();osc.stop(ac.currentTime+dur);}catch(e){}}
function setupMusic(){
 if(musicTimer)return;
 musicTimer=setInterval(()=>{
  if(!save.settings.music||mode!=='playing'||document.hidden)return;
  const ac=ensureAudio();if(!ac)return;
  try{
   const base=[196,174.61,220,246.94,233.08][stage?stage.world:0]||196;
   musicStep=(musicStep+1)%16;
   const semis=[0,7,12,7,3,10,15,10,12,7,3,10,15,12,7,3][musicStep];
   const freq=base*Math.pow(2,semis/12);
   const osc=ac.createOscillator(),vol=ac.createGain(),filt=ac.createBiquadFilter();
   osc.type=musicStep%4===0?'triangle':'sine';
   osc.frequency.setValueAtTime(freq,ac.currentTime);
   filt.type='lowpass';filt.frequency.setValueAtTime(1200,ac.currentTime);
   const peak=musicStep%4===0?.024:.014;
   vol.gain.setValueAtTime(.0001,ac.currentTime);
   vol.gain.exponentialRampToValueAtTime(peak,ac.currentTime+.05);
   vol.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.9);
   osc.connect(filt);filt.connect(vol);vol.connect(ac.destination);
   osc.start();osc.stop(ac.currentTime+.95);
  }catch(e){}
 },760);
}
function toast(text,t=2.6){$('toast').textContent=text;$('toast').classList.add('on');toastUntil=performance.now()+t*1000;}
function makeParticle(x,y,color,n=12){if(!save.settings.particles)return;for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.3,s=45+Math.random()*150;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.55+Math.random()*.5,max:1,color,size:2+Math.random()*4});}if(particles.length>130)particles.splice(0,particles.length-130);}
const uniquePush=(list,val)=>{if(!list.includes(val)){list.push(val);return true;}return false;};
function rank(){return 1+Math.floor(Math.sqrt(save.xp/140));}
function maxHP(){return 3+save.upg.heart;}
function upgradePrice(key){const d=upgradeDef[key];return Math.round(d.base*Math.pow(1.68,save.upg[key]));}
function stageWorld(num){return Math.floor((num-1)/5);}
function difficulty(num){return '\u{1f525}'.repeat(clamp(Math.ceil(num/5),1,5))+(num%5===0?' \u{1f480}':'');}
// B\u00fct\u00fcn harita ve men\u00fcler 3.1 ile ayn\u0131d\u0131r; yaln\u0131zca b\u00f6l\u00fcm i\u00e7i zorluk s\u0131ra d\u00fczeni dengelenir.
const chapterNames=[
 '\u0130lk Ad\u0131mlar','Dikenli Yol','Hareketli Ta\u015flar','Orman Devriyesi','Orman Ge\u00e7idi',
 'Buzlu Patika','Donmu\u015f K\u00f6pr\u00fc','Buz Yolu','Kristal N\u00f6bet\u00e7iler','K\u0131\u015f\u0131n Kalbi',
 'K\u0131z\u0131l Toprak','Ate\u015fin \u0130zleri','Kanyon K\u00f6pr\u00fcs\u00fc','K\u0131z\u0131l Devriye','Kanyon \u00c7ekirde\u011fi',
 'Bulut Yolu','Y\u00fcksek Adalar','G\u00f6k Devriyesi','\u0130nce K\u00f6pr\u00fc','G\u00f6\u011f\u00fcn Anahtar\u0131',
 'Y\u0131ld\u0131z Tozu','Ge\u00e7it S\u0131nav\u0131','N\u00f6bet\u00e7i Koridoru','Kadim K\u00f6pr\u00fc','B\u00fcy\u00fck Portal'
];
function levelTitle(num){return chapterNames[num-1]||'Bilinmeyen Ge\u00e7it';}
// Her sat\u0131rda b\u00f6l\u00fcm\u00fcn ad\u0131, ilk \u00f6zg\u00fcn engeli, devam\u0131ndaki engeller ve rehber ipucu bulunur.
// 3.5: 11-25. b\u00f6l\u00fcmlerde yeni engeller (comet, hopper, zigzag, zap, crossfire, gauntlet, inferno) eklendi.
const courses=[
 ['Tek Diken','spikes','spikes','Diken s\u0131ras\u0131n\u0131 g\u00f6rd\u00fc\u011f\u00fcnde kenar\u0131na yakla\u015f ve \u00fczerinden z\u0131pla.'],
 ['\u00c7ift Diken','twins','piston spikes','\u0130ki diken aras\u0131nda k\u0131sa z\u0131pla; piston uyar\u0131nca bekle.'],
 ['D\u00fc\u015fen K\u00fct\u00fck','press','mine twins spikes','K\u00fct\u00fck kalk\u0131nca ko\u015f; yan\u0131p s\u00f6nen may\u0131nlara basma.'],
 ['Y\u00fczen K\u00f6pr\u00fc','lift','pendulum press spikes','Asans\u00f6r al\u00e7al\u0131nca z\u0131pla; sarkan dikenli k\u00fcreyi bekle.'],
 ['D\u00f6nen Tohum','lowOrb','twins press','Ye\u015fil k\u00fcre al\u00e7ald\u0131\u011f\u0131nda \u00fczerinden ge\u00e7.'],
 ['Buz Di\u015fleri','frost','sawLift lowOrb spikes','Buz di\u015fleri \u00e7ekilince ge\u00e7; testere s\u00fctunu inince ilerle.'],
 ['\u00c7ift Buz Tuza\u011f\u0131','frostPair','frost lift','\u0130ki buz tuza\u011f\u0131n\u0131n uyar\u0131lar\u0131 farkl\u0131 zamanda yanar. \u0130lkinden sonra dur.'],
 ['Buz Sark\u0131t\u0131','drop','frostPair lowOrb','Sark\u0131t\u0131n indi\u011fi b\u00f6lge i\u015faretli. Sark\u0131t kalk\u0131nca alt\u0131ndan ge\u00e7.'],
 ['Donmu\u015f Makas','frostGate','drop frost','Yukar\u0131dan sark\u0131t, a\u015fa\u011f\u0131dan diken geliyor. Turuncu i\u015faretler s\u00f6n\u00fcnce ge\u00e7.'],
 ['Kayan Basamaklar','shuttle','slam frostGate drop','Platform yakla\u015f\u0131nca atla; h\u0131zl\u0131 pres inince ko\u015f.'],
 ['Kanyon Testeresi','saw','press shuttle','Zemine yak\u0131n testere uzakla\u015f\u0131nca hareket et.'],
 ['Kuyruklu Top','comet','saw sawPair','Kuyruklu top h\u0131zl\u0131 gidip gelir. Uzakla\u015ft\u0131\u011f\u0131 anda hemen \u00fczerinden z\u0131pla.'],
 ['Z\u0131playan K\u00fcre','hopper','sawPair rail lift','Ye\u015fil k\u00fcre tavana \u00e7\u0131k\u0131nca alt\u0131ndan h\u0131zla ge\u00e7.'],
 ['Ate\u015f S\u00fctunu','flame','rail comet','Ate\u015f y\u00fckselmeden uyar\u0131 \u00e7izgisini g\u00f6r\u00fcrs\u00fcn. S\u00fctun s\u00f6n\u00fcnce ko\u015f.'],
 ['Zikzak Testere','zigzag','forge flame sawPair','Testereler s\u0131rayla gidip gelir. Aradaki bo\u015fluklarda dur, sonra at\u0131l.'],
 ['G\u00f6ky\u00fcz\u00fc Lazerleri','beam','sweeper forge hopper shuttle','Lazer s\u00f6nmeden ge\u00e7; al\u00e7ak bariyerden z\u0131pla.'],
 ['Elektrik Direkleri','zap','beam rail comet','Mavi direkler s\u0131rayla \u00e7arp\u0131yor. Biri s\u00f6nd\u00fc\u011f\u00fcnde ilerle.'],
 ['U\u00e7an N\u00f6bet\u00e7i','sentry','highLow zap hopperPair','N\u00f6bet\u00e7i yukar\u0131 \u00e7\u0131kt\u0131\u011f\u0131nda yoldan ge\u00e7ebilirsin.'],
 ['\u00c7apraz Ate\u015f','crossfire','sentry highLow beamSentry','Ate\u015f topu ve lazer birlikte gelir. \u00d6nce topu ge\u00e7, sonra lazeri bekle.'],
 ['Y\u00f6r\u00fcnge K\u00fcresi','orbit','beamPair hopperPair comet','Y\u0131ld\u0131z k\u00fcresinin y\u00f6r\u00fcngesini izle. Alt\u0131ndan ge\u00e7mek bazen daha kolayd\u0131r.'],
 ['Ayna K\u00fcreler','orbitPair','mineLine orbit crossfire beamPair','K\u00fcreler ters y\u00f6nde d\u00f6ner; may\u0131n \u015feridinin \u00fczerinden z\u0131pla.'],
 ['Meydan Okuma','gauntlet','orbitPair beamSentry zap','Diken, pres ve ate\u015f topu pe\u015f pe\u015fe geliyor. Ritmi yakala, acele etme.'],
 ['Cehennem Koridoru','inferno','dark gauntlet crossfire','Top, elektrik direi ve k\u00fcre s\u0131rayla geliyor. Her biri i\u00e7in ayr\u0131 zamanlama yap.'],
 ['Y\u0131ld\u0131z F\u0131rt\u0131nas\u0131','storm','dark inferno gauntlet beamPair','Ye\u015fil i\u015faretler yan\u0131nca \u00fc\u00e7 pres de kalkar. Durmadan kar\u015f\u0131ya ko\u015f.'],
 ['Portal Muhaf\u0131zlar\u0131','finale','storm inferno orbitPair dark','K\u00fcre, lazer ve \u00e7eki\u00e7 i\u00e7in ayr\u0131 ayr\u0131 zamanlama yap. G\u00fcvenli aralarda dur.']
];
const stageTips=courses.map(course=>course[3]);
// 3.5: Yan yana iki engel yerle\u015ftirilirken kullan\u0131lacak havuz ve geni\u015f engeller (ikinci engel eklenmez).
const extraPool=['spikes','piston','press','mine','sawLift','frost','pendulum','slam','saw','sweeper','flame','hopper','beam','zap','mineLine'];
const wideKinds=['gauntlet','inferno','finale','storm','zigzag','crossfire','dark'];

function addObstacle(field,kind,x,level,phase=0){
 const F=FLOOR,period=Math.max(1.8,3.65-level*.06),rate=1.25+level*.052;
 const timed=(kind,dx,w,h,top=F-h,shift=0)=>field.traps.push({kind,x:x+dx,w,h,top,period,phase:phase+shift});
 const moving=(kind,dx,y,range,height=0,shift=0,mul=1)=>field.drones.push({kind,x:x+dx,y,range,height,rate:rate*mul,phase:phase+shift});
 const spikes=(dx,w)=>field.spikes.push({x:x+dx,w});
 const bridge=(travel,vertical,w)=>field.movers.push({x:x-w/2,y:F-45,w,h:17,phase,travel,vertical,rate});
 switch(kind){
  case 'spikes': spikes(0,36+Math.min(level,12)*2);break;
  case 'twins': spikes(-18,31);spikes(80,32);break;
  case 'press': timed('press',12,43,90,F-117);break;
  case 'lift': bridge(0,29,88);break;
  case 'lowOrb': moving('orb',20,F-48,24,28);break;
  case 'frost': timed('frost',10,53,35);break;
  case 'frostPair': timed('frost',-20,36,29);timed('frost',82,40,38,undefined,period*.48);break;
  case 'drop': timed('press',8,54,117,F-133);break;
  case 'frostGate': timed('press',12,43,99,F-126);timed('frost',95,42,33,undefined,period*.46);break;
  case 'shuttle': bridge(25+level*.28,10,88);break;
  case 'saw': moving('saw',30,F-21,36+level*.7);break;
  case 'sawPair': moving('saw',-2,F-23,28);moving('saw',95,F-23,29,0,Math.PI);break;
  case 'rail': moving('saw',27,F-102,58,11);break;
  case 'flame': timed('flame',18,40,104);break;
  case 'forge': timed('press',-6,37,105,F-127);moving('saw',97,F-22,29);break;
  case 'beam': timed('beam',19,24,154);break;
  case 'highLow': timed('beam',-8,23,57,F-120);timed('beam',89,24,48,undefined,period*.49);break;
  case 'sentry': moving('orb',22,F-87,57,56);break;
  case 'beamSentry': timed('beam',-18,21,149);moving('orb',94,F-96,26,47);break;
  case 'beamPair': timed('beam',-19,22,151);timed('beam',99,22,163,undefined,period*.47);break;
  case 'orbit': moving('orb',44,F-88,64,50);break;
  case 'orbitPair': moving('orb',8,F-101,37,51);moving('orb',102,F-84,29,53,Math.PI);break;
  case 'dark': timed('press',-15,34,119,F-138);timed('flame',88,38,116,undefined,period*.47);break;
  // ---- 3.5 yeni engeller ----
  // comet: yere yak\u0131n, h\u0131zl\u0131 gidip gelen ate\u015f topu.
  case 'comet': moving('comet',-5,F-32,62+level*1.2,0,0,1.55);break;
  // hopper: dikey z\u0131playan k\u00fcre; tavandayken alt\u0131ndan ge\u00e7ilir.
  case 'hopper': moving('hopper',20,F-70,8,62,0,.9);break;
  case 'hopperPair': moving('hopper',-6,F-70,8,62,0,.9);moving('hopper',82,F-70,8,62,Math.PI,.9);break;
  // zigzag: \u00fc\u00e7 testere farkl\u0131 fazlarla gidip gelir.
  case 'zigzag': moving('saw',-6,F-23,26);moving('saw',58,F-23,26,0,Math.PI*.66);moving('saw',122,F-23,26,0,Math.PI*1.33);break;
  // zap: s\u0131rayla \u00e7arpan iki elektrik direi.
  case 'zap': timed('zap',-6,28,128,F-128);timed('zap',76,28,128,F-128,period*.5);break;
  // crossfire: ate\u015f topu + lazer birlikte.
  case 'crossfire': moving('comet',-12,F-32,52+level,0,0,1.4);timed('beam',112,22,150,undefined,period*.5);break;
  // gauntlet: diken, pres ve k\u0131sa menzilli ate\u015f topu pe\u015f pe\u015fe.
  case 'gauntlet': spikes(-10,40);timed('press',66,34,112,F-132,period*.3);moving('comet',142,F-32,34,0,0,1.5);break;
  // inferno: top, elektrik direi ve k\u00fcre.
  case 'inferno': moving('comet',-14,F-32,50,0,0,1.5);timed('zap',74,28,128,F-128,period*.25);moving('orb',150,F-92,26,46,Math.PI);break;
  case 'storm':
   // All three presses rise together. At the slowest running speed, the
   // shared opening is long enough to cross the full row from a standstill.
   for(let i=0;i<3;i++){
    timed('press',-26+i*75,27,111,F-133);
    Object.assign(field.traps[field.traps.length-1],{period:4.8,openUntil:.52,warnUntil:.66});
   }
   break;
  case 'finale': moving('orb',-14,F-90,29,44);timed('beam',57,22,156);timed('press',128,33,118,F-127,period*.48);break;
  // ---- 4.0 yeni engeller ----
  // piston: zeminden y\u00fckselen metal s\u00fctun; uyar\u0131dan sonra tamamen \u00e7\u0131kar.
  case 'piston': timed('piston',14,48,118,F-118);break;
  // mine: zemine g\u00f6m\u00fcl\u00fc, yan\u0131p s\u00f6nen may\u0131nlar.
  case 'mine': field.spikes.push({x:x+4,w:50,kind:'mine'});break;
  // pendulum: tavandan sarkan, sa\u011fa sola sal\u0131nan dikenli k\u00fcre.
  case 'pendulum': moving('pendulum',30,F-62,52+level*.8,24);break;
  // ---- 4.1 yeni engeller ----
  // sawLift: zeminden y\u00fckselen d\u00f6nen testere s\u00fctunu.
  case 'sawLift': timed('sawLift',12,64,104,F-104);break;
  // slam: k\u0131sa uyar\u0131yla h\u0131zla inen a\u011f\u0131r pres.
  case 'slam': {
   timed('slam',16,58,150,F-150);
   Object.assign(field.traps[field.traps.length-1],{period:Math.max(2.2,3.1-level*.04),openUntil:.5,warnUntil:.68});
   break;
  }
  // sweeper: al\u00e7ak y\u00fckseklikte sa\u011fa sola s\u00fcp\u00fcren enerji bariyeri.
  case 'sweeper':
   field.drones.push({kind:'sweeper',x:x+30,y:F-38,range:58+level*1.1,height:0,rate:rate*.9,phase,halfW:34,halfH:12});
   break;
  // mineLine: geni\u015f may\u0131n \u015feridi.
  case 'mineLine': field.spikes.push({x:x-28,w:118,kind:'mine'});break;
 }
}

function generate(num){
 const world=stageWorld(num),idx=(num-1)%5;
 const grounds=[],platforms=[],coins=[],crystals=[],spikes=[],drones=[],movers=[],traps=[],crawlers=[];
 const count=6+Math.floor((num-1)/2.5);
 const [title,signature,sequence]=courses[num-1];
 const followups=sequence.split(' ');
 const field={spikes,drones,movers,traps};
 let segment=0;
 const checkpointIndex=Math.floor(count*.5);
 const gateIndex=Math.floor(count*.68);
 let x=0;
 for(let i=0;i<count;i++){
  const layout=(num*41+i*67+num*i*19)%97;
  const size=i===0?530:395+layout+num;
  const safe=i===0||i===checkpointIndex||i===gateIndex||i===count-1;
  grounds.push({x,w:size,y:FLOOR});
  const salt=(num*137+i*131+num*i*43)%211;
  const platformX=46+(layout%40),platformY=FLOOR-64-(layout%40);
  if(i>0)platforms.push({x:x+platformX,y:platformY,w:110+(layout%34),h:18});
  coins.push({x:x+53+(salt%71),y:FLOOR-36,got:false},
   {x:x+size-45-(salt%62),y:FLOOR-36,got:false});
  if(i>0)coins.push({x:x+platformX+15+(salt%40),y:platformY-26,got:false});
  if(i===0||i===count-1||(i+num)%3!==0){
   const high=i>0&&i<count-1&&(i+num)%4<2;
   crystals.push({x:high?x+platformX+76+(salt%27):x+size-52-(salt%42),
    y:high?platformY-27:FLOOR-43-(salt%8),got:false});
  }
  if(num>=7&&i>0&&i<count-1&&(i+num)%Math.max(2,5-Math.floor(num/7))===0){
   const bonus={x:x+Math.max(158,platformX+158),y:platformY-37,w:75+(layout%18),h:18,
    vanishAfter:Math.max(.72,1.3-num*.021)};
   platforms.push(bonus);
   coins.push({x:bonus.x+bonus.w/2,y:bonus.y-29,got:false,value:4});
  }
  const first=segment===0;
  const kind=first?signature:followups[(segment-1)%followups.length]
  const bridge=kind==='lift'||kind==='shuttle';
  if(!safe){
   if(!bridge)addObstacle(field,kind,x+133,num,first?0:i*.39);
   // 4.0: Her b\u00f6l\u00fcmde en az bir ek engel; havuz b\u00fcy\u00fcdÃ¼k\u00e7e yeni t\u00fcrler devreye girer.
   if(!bridge&&num>=2&&size>=430&&!wideKinds.includes(kind)&&(num>=8||(i+num)%2===0)){
    const pool=extraPool.slice(0,Math.min(extraPool.length,4+Math.floor(num/2)));
    addObstacle(field,pool[(num+i*3)%pool.length],x+318,num,i*.53+1.1);
   }
   segment++;
  }
  x+=size;
  if(i<count-1){
   const gap=78+((i*7)%19)+num*3.0;
   const width=Math.max(76,gap*.66);
   if(!safe&&bridge)addObstacle(field,kind,x+gap/2,num,i*.7);
   else movers.push({x:x+(gap-width)/2,y:FLOOR-44,w:width,h:17,phase:i*1.7,
    travel:Math.min((gap-width)*.27,num*.60),rate:1.05+num*.032});
   x+=gap;
  }
 }
 if(num>=3){
  for(let i=1;i<count-1;i++){
   if(i===checkpointIndex||i===gateIndex)continue;
   if((i*5+num)%3!==0)continue;
   const g=grounds[i],minX=g.x+72,maxX=g.x+g.w-72;
   if(maxX-minX>70)crawlers.push({minX,maxX,speed:.55+num*.012,phase:i*1.9+num*.7,dead:false});
  }
 }
 const gateGround=grounds[gateIndex];
 const secretGround=grounds[checkpointIndex];
 const lastGround=grounds[count-1];
 return {num,world,idx,title,width:x,grounds,platforms,coins,crystals,spikes,drones,movers,traps,crawlers,
  required:3+Math.floor((num-1)/5),
  gate:{x:gateGround.x+gateGround.w-66,y:FLOOR-112,open:false},
  lever:{x:gateGround.x+115,y:FLOOR-53},
  secret:{x:secretGround.x+155+(num*23)%103,y:FLOOR-74,exists:true},
  checkpoint:grounds[checkpointIndex].x+55,checkpointReached:false,
  npc:{x:37,y:FLOOR-36,world},portal:{x:lastGround.x+lastGround.w-75,y:FLOOR-110},
  isSecret:false};
}
function platformState(platform,time){
 if(platform.touchedAt==null)return 'solid';
 const elapsed=time-platform.touchedAt;
 if(elapsed<platform.vanishAfter)return 'warning';
 if(elapsed<platform.vanishAfter+2.4)return 'hidden';
 platform.touchedAt=null;
 return 'solid';
}
function moverAt(m,t){
 return {...m,x:m.x+Math.sin(t*m.rate+m.phase)*m.travel,y:m.y+Math.cos(t*m.rate+m.phase)*(m.vertical??7)};
}
function droneAt(bot,t=gameTime){
 const phase=t*bot.rate+bot.phase;
 return {x:bot.x+Math.sin(phase)*bot.range,y:bot.y+Math.cos(phase)*(bot.height||0)};
}
function crawlerAt(c,t=gameTime){
 const span=Math.max(0,c.maxX-c.minX);
 const raw=((t*c.speed+c.phase)/Math.PI)%2;
 const k=raw<1?raw:2-raw;
 return {x:c.minX+span*k,y:FLOOR-22,dir:raw<1?1:-1};
}
function trapState(trap){
 const phase=((gameTime+trap.phase)%trap.period)/trap.period;
 return phase>=(trap.warnUntil??.6)?'active':phase>=(trap.openUntil??.43)?'warning':'idle';
}
// Separate room routes and collectible layouts for all 25 levels.
const rooms=[
 ['K\u00f6k Mahzeni','twins press'],
 ['Yosun Kuyusu','lowOrb spikes'],
 ['Kehribar Ar\u015fivi','press frostPair'],
 ['U\u00e7urum Seras\u0131','lift lowOrb press'],
 ['Diken Korusu','shuttle twins lowOrb'],
 ['K\u0131ra\u011f\u0131 Sarn\u0131c\u0131','frostGate lowOrb frost'],
 ['Buz Aynalar\u0131','frostPair rail drop'],
 ['Sark\u0131t T\u00fcneli','drop shuttle frostPair'],
 ['Cam \u00c7atlaklar\u0131','highLow frostGate saw'],
 ['Donmu\u015f Saat','beamPair drop orbit'],
 ['Bak\u0131r D\u00f6k\u00fcmhane','sawPair comet rail'],
 ['K\u00fcl Bacas\u0131','flame forge sentry'],
 ['K\u0131z\u0131l Di\u015fli Odas\u0131','rail hopper highLow forge'],
 ['Erimi\u015f K\u00f6pr\u00fc','shuttle comet forge zap'],
 ['Ocak Mahkemesi','storm sawPair forge flame'],
 ['Bulut \u0130skelesi','lift sentry beamPair highLow'],
 ['Y\u0131ld\u0131r\u0131m Deposu','highLow zap frostGate crossfire'],
 ['Yel N\u00f6beti','sentry shuttle beamPair orbit'],
 ['F\u0131rt\u0131na \u00c7emberi','crossfire orbit hopperPair beamPair'],
 ['G\u00f6\u011f\u00fcn \u00c7atla\u011f\u0131','dark beamPair sentry storm'],
 ['Tutulma Odas\u0131','orbit beamPair dark sentry'],
 ['Ters Y\u00f6r\u00fcnge','orbitPair gauntlet rail storm'],
 ['G\u00f6lge Ar\u015fivi','inferno orbitPair storm beamPair finale'],
 ['Kuyruklu Y\u0131ld\u0131z','storm shuttle inferno dark crossfire'],
 ['Son Ayna','finale inferno gauntlet storm dark']
];
function chamberPalette(num,world){
 const h=[144,198,20,230,280][world]+((num-1)%5)*6;
 const color=(s,l)=>'hsl('+h+', '+s+'%, '+l+'%)';
 return {sky:color(54,9),low:color(51,23),back:color(38,22),hill:color(63,32),
  ground:color(40,22),edge:color(90,71),shine:color(94,84),flora:color(65,49)};
}
function generateRoom(original){
 const {num,world,idx}=original;
 const [title,obstacles]=rooms[num-1],route=obstacles.split(' ');
 const room={num,world,idx,title,palette:chamberPalette(num,world),width:0,
  grounds:[],platforms:[],coins:[],crystals:[],spikes:[],drones:[],movers:[],traps:[],crawlers:[],
  required:0,gate:null,lever:null,secret:null,checkpoint:0,checkpointReached:false,
  spawn:68,npc:null,portal:null,isSecret:true,relic:null};
 let x=0;
 for(let i=0;i<route.length+2;i++){
  const last=i===route.length+1;
  const layout=(num*53+i*47+num*i*23)%89;
  const width=i===0?310+layout:415+layout;
  room.grounds.push({x,w:width,y:FLOOR});
  if(i===Math.ceil(route.length/2))room.checkpoint=x+42;
  const ledgeX=x+57+(layout%22),ledgeY=FLOOR-65-(layout%28);
  if(i>0&&!last){
   room.platforms.push({x:ledgeX,y:ledgeY,w:95+(layout%29),h:18});
   room.crystals.push({x:ledgeX+39+(layout%29),y:ledgeY-26,got:false});
  }
  if(num>=11&&i>0&&!last&&(i+num)%2===0){
   const bonus={x:ledgeX+144,y:ledgeY-34,w:77,h:18,vanishAfter:Math.max(.64,1.15-num*.018)};
   room.platforms.push(bonus);
   room.coins.push({x:bonus.x+37,y:bonus.y-27,got:false,value:5});
  }
  room.coins.push({x:x+width-66-(layout%30),y:FLOOR-34,got:false,value:3});
  if(num>=6&&i>0&&!last&&(i+num)%2===0){
   const cmin=x+82,cmax=x+width-82;
   if(cmax-cmin>70)room.crawlers.push({minX:cmin,maxX:cmax,speed:.6+num*.01,phase:i*1.3+num*.5,dead:false});
  }
  if(last){
   room.portal={x:x+width-64,y:FLOOR-110};
   room.relic={x:x+103+(layout%71),y:FLOOR-58,got:false};
   room.width=x+width;
   break;
  }
  const gap=112+num*1.95+((i*7)%17);
  const kind=route[i-1],bridge=kind==='lift'||kind==='shuttle';
  if(kind&&!bridge)addObstacle(room,kind,x+138,num+4,i*.49+idx*.11);
  const edge=x+width,deck=100+(layout%13);
  if(bridge)addObstacle(room,kind,edge+gap/2,num+4,i*.55);
  else room.movers.push({x:edge+(gap-deck)/2,y:FLOOR-42-(layout%9),w:deck,h:17,
   rate:1.25+num*.035,phase:i*1.3+idx*.37,travel:10+num*.27,vertical:9+(layout%11)});
  x=edge+gap;
 }
 return room;
}
function newPlayer(x=70,y=FLOOR-47){return{x,y,w:33,h:47,vx:0,vy:0,onGround:true,coyote:0,jumps:0,jumpUsed:false,facing:1,hp:maxHP(),shield:save.upg.shield,invuln:0,dashTime:0,dashCooldown:0,walk:0};}
function startStage(num){num=clamp(Number(num)||1,1,25);if(num>save.unlocked){toast('Bu b\u00f6l\u00fcm hen\u00fcz a\u00e7\u0131lmad\u0131.');return;}
 stage=generate(num);player=newPlayer();keys.left=false;keys.right=false;physicsRemainder=0;run={crystals:0,collected:0,falls:0,timer:0,cp:70,secret:false};returnRoom=null;camera=0;particles=[];jumpBuffer=0;dashQueued=false;interactQueued=false;gameTime=0;shake=0;flash=0;save.lastStage=num;save.stats.plays++;persist();mode='playing';hideOverlay();$('toast').classList.remove('on');toastUntil=0;
 const speaker=document.createElement('strong');
 speaker.textContent=npcData[stage.world].name;
 $('stageGuide').replaceChildren(speaker,document.createTextNode(stageTips[num-1]));
 updateHUD();sound(420,.13);cvs.focus();
 toast('\u26a0\ufe0f Yeni tehlike: '+courses[num-1][0]+' \u00b7 Zorluk '+difficulty(num),3.4);
 if(coarseInput.matches&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
  try{Promise.resolve(document.documentElement.requestFullscreen()).catch(()=>{});}catch(_){}
 }}
function hideOverlay(){overlay.classList.add('hidden');panel.classList.remove('gameover-card');}
function setPanel(html,narrow=false){panel.className='panel'+(narrow?' narrow':'');panel.innerHTML=html;overlay.classList.remove('hidden');}
function installPanelStyles(){
 if(document.getElementById('portal-panel-styles'))return;
 const styles=document.createElement('style');
 styles.id='portal-panel-styles';
 styles.textContent=`.panel.home-panel{width:min(870px,100%);background:#101a31;border-color:#6683ad}
.home-hero{padding:24px;border-radius:15px;border:1px solid #526c9a;background:radial-gradient(ellipse at 95% 50%,#6350a9 0,transparent 51%),linear-gradient(120deg,#193459,#1b2448)}
.home-hero h1{font-size:clamp(26px,4vw,46px);margin:0 0 8px;color:#f0f6ff}
.home-hero p{margin:0;color:#d3e4ff}
.home-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-top:13px}
.home-card{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;min-height:89px;text-align:left;padding:13px;border-radius:11px;background:#182847;border:1px solid #405a82;color:#eef5ff}
.home-card:hover{border-color:#82d9ff;background:#20365a}.home-card strong{font-size:15px}.home-card small{color:#bfd2ee}
.home-card.primary{background:#2b6490;border-color:#6ccaf1}.wallet{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.wallet span{padding:5px 11px;background:#192e4d;border:1px solid #405a83;border-radius:8px;color:#e2edff;font-size:13px}
.shop-actions{display:flex;gap:5px;flex-wrap:wrap}.shop-card.selected{border-color:#71dcd0}.shop-card{display:grid;grid-template-columns:110px minmax(0,1fr);align-items:center;gap:14px}
.shop-portrait{display:block;width:100%;height:auto;aspect-ratio:1;background:radial-gradient(ellipse at center,#304264,#14213c 72%);border:1px solid #425478;border-radius:12px}
.shop-card.selected .shop-portrait{border-color:#71dcd0}
@media(max-width:460px){.shop-card{grid-template-columns:76px minmax(0,1fr);gap:9px}}
@media(max-width:580px){.home-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.home-card{min-height:auto;padding:8px}.home-card small{font-size:10px}.home-hero{padding:12px}.home-hero p{display:none}}
.home-card strong,.home-card small{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
.home-card strong{color:#f0f6ff}.home-card:focus-visible{outline:2px solid #83daff;outline-offset:2px}
.home-card.primary:hover{background:#3278a5}
@media(max-width:350px){.home-grid{grid-template-columns:1fr}}

.skill-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:12px}
.skill-card{display:flex;flex-direction:column;gap:9px;background:#182944;border:1px solid #425c80;border-radius:12px;padding:14px;color:#f2f7ff}
.skill-card h3{font-size:17px;line-height:1.3;margin:0;color:#f2f7ff}
.skill-card p{margin:0;color:#d0dff6}
.skill-status{display:flex;justify-content:space-between;gap:8px;color:#dceaff;font-weight:700;font-size:12px}
.skill-meter{height:9px;background:#0b152a;border:1px solid #516887;border-radius:8px;overflow:hidden}
.skill-meter span{display:block;height:100%;background:linear-gradient(90deg,#60e0f3,#ad9fff)}
.skill-button{appearance:none;width:100%;padding:9px 11px;margin-top:auto;background:#ffca70;color:#1d170a;border:1px solid #ffd99c;border-radius:8px;font-weight:800;line-height:1.35}
.skill-button:hover:not(:disabled){background:#ffdc9b}
.skill-card .skill-button:disabled{opacity:1;background:#243656;color:#edf3fd;border-color:#607493;cursor:not-allowed}
.skill-note{display:block;margin-top:3px;color:inherit;font-weight:600;font-size:12px}
`;
 document.head.appendChild(styles);
}
function showMenu(){
 installPanelStyles();
 panelReturn='menu';mode='menu';
 const completed=Object.keys(save.completed).length;
 const now=new Date(),dayKey=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();
 const dailyReady=save.lastDaily!==dayKey;
 const cards=[
  ['play',completed?'Maceraya devam et':'Maceraya ba\u015fla','B\u00f6l\u00fcm '+save.lastStage],
  ['daily',dailyReady?'\u{1f381} G\u00fcnl\u00fck \u00f6d\u00fcl':'\u{1f381} G\u00fcnl\u00fck \u00f6d\u00fcl',dailyReady?'+50 alt\u0131n seni bekliyor':'Bug\u00fcn al\u0131nd\u0131, yar\u0131n tekrar gel'],
  ['map','D\u00fcnya Haritas\u0131',completed+'/25 b\u00f6l\u00fcm tamamland\u0131'],
  ['shop','Karakter Ma\u011fazas\u0131',save.skins.length+' karakter a\u00e7\u0131ld\u0131'],
  ['quests','G\u00f6revler','\u00d6d\u00fcllerini ve g\u00f6revlerini g\u00f6r'],
  ['skills','Yetenekler','Kahraman\u0131n\u0131 geli\u015ftir'],
  ['settings','Ayarlar','Ses, m\u00fczik, h\u0131z ve kontroller']
 ];
 const grid=cards.map(([id,title,detail])=>`<button class="home-card ${id==='play'?'primary':''}" data-act="${id}">
 <strong>${title}</strong><small>${detail}</small></button>`).join('');
 setPanel(`<header class="home-hero"><h1>K\u0131r\u0131k Portal</h1><p>Be\u015f d\u00fcnyay\u0131 onar, b\u00fcy\u00fck kap\u0131y\u0131 a\u00e7.</p></header>
 ${walletView()}<div class="home-grid">${grid}</div>`);
 const feedback=document.createElement('div');
 feedback.className='home-card';
 feedback.style.cssText='margin-top:12px;min-height:0;cursor:default';
 const feedbackTitle=document.createElement('strong');
 feedbackTitle.textContent='Geri bildirim';
 feedback.appendChild(feedbackTitle);
 const email=document.querySelector('meta[name="portal-feedback-email"]')?.content.trim();
 if(email){
  const link=document.createElement('a');
  link.href='mailto:'+email;
  link.textContent=email;
  link.style.cssText='color:#83daff;overflow-wrap:anywhere';
  feedback.appendChild(link);
 }
 panel.appendChild(feedback);
 panel.classList.add('home-panel');
}
function openPanel(){if(mode==='playing'||mode==='paused')panelReturn='playing';else if(mode!=='panel')panelReturn='menu';mode='panel';}
function showMap(){openPanel();let html=`<div class="panel-head"><div><div class="title-tag">KE\u015e\u0130F HAR\u0130TASI</div><h2>5 D\u00fcnya \u00b7 25 B\u00f6l\u00fcm</h2></div><button class="x-btn" data-act="close">\u00d7</button></div>`;
 worldNames.forEach((name,w)=>{const done=Object.keys(save.completed).filter(s=>stageWorld(+s)===w).length;html+=`<section class="world-block"><div class="world-head"><span class="world-name">${['\u{1f33f}','\u2744\ufe0f','\u{1f30b}','\u2601\ufe0f','\u{1f30c}'][w]} ${name}</span><small>${done}/5 \u00b7 ${save.cores.includes(w)?'\u{1f52e} \u00c7ekirdek al\u0131nd\u0131':'\u{1f512} \u00c7ekirdek bekliyor'}</small></div><div class="grid5">`;
 for(let i=1;i<=5;i++){const n=w*5+i,done=save.completed[n],locked=n>save.unlocked;html+=`<button class="level-btn ${done?'done':''} ${save.lastStage===n?'current':''}" data-stage="${n}" ${locked?'disabled':''} title="${levelTitle(n)} \u00b7 ${courses[n-1][0]} \u00b7 Zorluk ${difficulty(n)}">${locked?'\u{1f512}':n}<small>${done?'\u2605'.repeat(done.stars||1):locked?'Kilitli':levelTitle(n)}</small></button>`;}
 html+='</div></section>';});setPanel(html);}
function showShop(){
 installPanelStyles();
 openPanel();
 const cards=skinDef.map(skin=>{
  const owned=save.skins.includes(skin.id),selected=save.skin===skin.id;
  const buttons=owned
   ?`<button class="btn" data-skin="${skin.id}" ${selected?'disabled':''}>${selected?'Se\u00e7ili':'Karakteri se\u00e7'}</button>`
   :Object.entries(offersFor(skin)).map(([currency,price])=>{
    const item=walletItems[currency];
    return `<button class="btn gold" data-skin="${skin.id}" data-pay="${currency}" ${save[currency]<price?'disabled':''}>${item.icon} ${price} ${item.label}</button>`;
   }).join('');
  return `<article class="item shop-card ${selected?'selected':''}"><canvas class="shop-portrait" data-portrait="${skin.id}" width="220" height="220" role="img" aria-label="${skin.name}"></canvas>
   <div class="item-main"><h3>${skin.name}</h3><p>${skin.desc}</p><div class="shop-actions">${buttons}</div></div></article>`;
 }).join('');
 setPanel(`<div class="panel-head"><h2>Karakter Ma\u011fazas\u0131</h2><button class="x-btn" data-act="close" aria-label="Kapat">\u00d7</button></div>
 ${walletView()}<p>Fiyat d\u00fc\u011fmesine basarak karakteri sat\u0131n al ve se\u00e7. Vazolar\u0131 gizli odalar\u0131n sonunda bulabilirsin.</p>
 <div class="cards">${cards}</div><div class="actions"><button class="btn" data-act="skills">Yetenekler</button></div>`);
 const portraits=panel.querySelectorAll('[data-portrait]');
 for(const portrait of portraits){
  const skin=skinDef.find(candidate=>candidate.id===portrait.dataset.portrait);
  const drawing=portrait.getContext('2d');
  if(!drawing||!skin)continue;
  drawing.translate(110,76);
  drawing.scale(2.9,2.9);
  drawAvatar(drawing,skin);
 }
}
function showSkills(){
 installPanelStyles();openPanel();
 const cards=Object.entries(upgradeDef).map(([key,skill])=>{
  const level=save.upg[key],maxed=level>=skill.max;
  const price=upgradePrice(key),missing=Math.max(0,price-save.coins);
  const button=maxed?'En y\u00fcksek seviye':`\u{1fa99} ${price} alt\u0131n \u00b7 Geli\u015ftir`;
  return `<article class="skill-card">
   <h3><span aria-hidden="true">${skill.icon}</span> ${skill.name}</h3><p>${skill.desc}</p>
   <div class="skill-status"><span>Seviye</span><span>${level}/${skill.max}</span></div>
   <div class="skill-meter" role="progressbar" aria-label="${skill.name}" aria-valuemin="0" aria-valuemax="${skill.max}" aria-valuenow="${level}">
    <span style="width:${100*level/skill.max}%"></span></div>
   <button class="skill-button" data-upgrade="${key}" ${maxed||missing?'disabled':''}>${button}
    ${!maxed&&missing?`<small class="skill-note">${missing} alt\u0131n eksik</small>`:''}</button>
  </article>`;
 }).join('');
 setPanel(`<div class="panel-head"><h2>Yetenekler</h2><button class="x-btn" data-act="close" aria-label="Kapat">\u00d7</button></div>
 ${walletView()}<div class="skill-grid">${cards}</div>
 <div class="actions"><button class="btn" data-act="shop">Karakter Ma\u011fazas\u0131</button></div>`);
}
function showQuests(){openPanel();let html=`<div class="panel-head"><div><div class="title-tag">G\u00d6REV DEFTER\u0130</div><h2>\u{1f4dc} Ana Hik\u00e2ye & Yan G\u00f6revler</h2></div><button class="x-btn" data-act="close">\u00d7</button></div><div class="cards">`;
 for(const q of quests){const p=clamp(q.get(save),0,q.target),ready=p===q.target,claimed=save.claimed.includes(q.id);html+=`<article class="item"><div class="item-symbol">${q.icon}</div><div class="item-main"><h3>${q.name} ${claimed?'\u2705':''}</h3><p>${q.text}</p><div class="quest-line">${p}/${q.target} \u00b7 \u00d6d\u00fcl: \u{1fa99} ${q.reward}</div><div class="progress"><div style="width:${100*p/q.target}%"></div></div><button class="btn ${ready&&!claimed?'gold':''}" data-quest="${q.id}" ${!ready||claimed?'disabled':''}>${claimed?'\u00d6d\u00fcl al\u0131nd\u0131':ready?'\u00d6d\u00fcl\u00fc al':'Devam ediyor'}</button></div></article>`;}
 html+='</div>';
 html+=`<h2 style="margin-top:20px">\u{1f3c5} Ba\u015far\u0131mlar <span class="muted" style="font-size:13px;font-weight:600">${save.achievements.length}/${achievements.length}</span></h2><div class="cards">`;
 for(const a of achievements){
  const done=save.achievements.includes(a.id);
  html+=`<article class="item"${done?'':' style="opacity:.62"'}>`+
   `<div class="item-symbol">${done?'\u2705':a.icon}</div>`+
   `<div class="item-main"><h3>${a.name}</h3><p>${a.text}</p>`+
   `<div class="quest-line">\u00d6d\u00fcl: \u{1fa99} ${a.reward}${done?' \u00b7 Tamamland\u0131':''}</div></div></article>`;
 }
 html+='</div>';setPanel(html);}
function showStory(){openPanel();const chapters=[
 ['I \u00b7 Orman\u0131n \u00c7a\u011fr\u0131s\u0131','Bir gece be\u015f b\u00fcy\u00fck portal\u0131n \u0131\u015f\u0131\u011f\u0131 s\u00f6nd\u00fc. Koruyucu Lora, \u00e7ekirdeklerin par\u00e7alanm\u0131\u015f d\u00fcnyalara sa\u00e7\u0131ld\u0131\u011f\u0131n\u0131 g\u00f6rd\u00fc.'],
 ['II \u00b7 Buzun Haf\u0131zas\u0131','\u0130lk \u00e7ekirdek, donmu\u015f ar\u015fivlerin kap\u0131s\u0131n\u0131 a\u00e7t\u0131. Bora, eski haritalar\u0131n i\u00e7inde gizli bir mesaj buldu.'],
 ['III \u00b7 Kanyonun Sesi','Mira, devreleri yeniden ba\u011flad\u0131. \u00dc\u00e7\u00fcnc\u00fc \u00e7ekirdek ge\u00e7mi\u015ften gelen bir yank\u0131y\u0131 uyand\u0131rd\u0131.'],
 ['IV \u00b7 G\u00f6\u011f\u00fcn K\u0131r\u0131\u011f\u0131','Arel bulut k\u00f6pr\u00fclerinin da\u011f\u0131lmas\u0131n\u0131 \u00f6nledi. Son par\u00e7a i\u00e7in y\u0131ld\u0131zlara giden yol belirdi.'],
 ['V \u00b7 Yeni Ba\u015flang\u0131\u00e7','Neva, be\u015f \u00e7ekirde\u011fin as\u0131l s\u0131rr\u0131n\u0131 a\u00e7\u0131klad\u0131: Portal yaln\u0131zca cesaretle de\u011fil, dayan\u0131\u015fmayla a\u00e7\u0131l\u0131yordu.']];
 let html=`<div class="panel-head"><div><div class="title-tag">KAD\u0130M AR\u015e\u0130V</div><h2>\u{1f4d6} Hik\u00e2ye Defteri</h2></div><button class="x-btn" data-act="close">\u00d7</button></div>`;
 chapters.forEach(([title,desc],idx)=>{const open=idx===0||save.cores.includes(idx-1);html+=`<section class="world-block"><div class="world-name">${open?'\u{1f4d6}':'\u{1f512}'} ${title}</div><p>${open?desc:'\u00d6nceki d\u00fcnyan\u0131n \u00e7ekirde\u011fini buldu\u011funda bu b\u00f6l\u00fcm a\u00e7\u0131lacak.'}</p></section>`;});
 if(save.completed[25])html+='<div class="callout"><strong>SON:</strong> B\u00fct\u00fcn d\u00fcnyalar yeniden birle\u015fti. Efsane seninle devam ediyor! \u{1f3c6}</div>';
 setPanel(html);}
function showSettings(){openPanel();setPanel(`<div class="panel-head"><div><div class="title-tag">OYUN AYARLARI</div><h2>\u2699\ufe0f Tercihler</h2></div><button class="x-btn" data-act="close">\u00d7</button></div><div class="callout"><label class="check"><input id="optSound" type="checkbox" ${save.settings.sound?'checked':''}/> Ses efektleri</label><br><label class="check"><input id="optMusic" type="checkbox" ${save.settings.music?'checked':''}/> M\u00fczik</label><br><label class="check"><input id="optParticles" type="checkbox" ${save.settings.particles?'checked':''}/> Par\u00e7ac\u0131k efektleri</label><br><label class="check"><input id="optPerformance" type="checkbox" ${save.settings.performance?'checked':''}/> Performans i\u00e7in otomatik \u00e7\u00f6z\u00fcn\u00fcrl\u00fck</label></div><div class="callout"><strong>Karakter h\u0131z\u0131:</strong> <span class="muted">Oyunun ak\u0131c\u0131l\u0131\u011f\u0131n\u0131 de\u011fi\u015ftirmeden ko\u015fu h\u0131z\u0131n\u0131 ayarla.</span><div class="pace-row"><button class="btn pace-choice ${save.settings.pace==='slow'?'selected':''}" data-pace="slow" aria-pressed="${save.settings.pace==='slow'}">Yava\u015f</button><button class="btn pace-choice ${save.settings.pace==='normal'?'selected':''}" data-pace="normal" aria-pressed="${save.settings.pace==='normal'}">Dengeli (\u00f6nerilen)</button><button class="btn pace-choice ${save.settings.pace==='quick'?'selected':''}" data-pace="quick" aria-pressed="${save.settings.pace==='quick'}">Seri</button></div></div><p>\u0130lerleme bu cihazda taray\u0131c\u0131ya kaydedilir.</p><div class="actions"><button class="btn primary" data-act="save">\u{1f4be} \u015eimdi kaydet</button><button class="btn" data-act="controls">\u2328\ufe0f Kontroller</button><button class="btn" data-act="newgame">\u{1f5d1}\ufe0f Oyunu s\u0131f\u0131rla</button></div>`);}
function showControls(){openPanel();setPanel(`<div class="panel-head"><div><div class="title-tag">NASIL OYNANIR?</div><h2>\u2328\ufe0f Kontrol Rehberi</h2></div><button class="x-btn" data-act="close">\u00d7</button></div><div class="callout">A / D veya \u2190 / \u2192 h\u0131zl\u0131 hareket \u2022 SPACE / W / \u2191 yerdeyken bir kez z\u0131pla (bas\u0131l\u0131 tutunca y\u00fcksek, k\u0131sa bas\u0131nca al\u00e7ak) \u2022 E etkile\u015fim \u2022 SHIFT at\u0131lma (yetenek sat\u0131n al\u0131nm\u0131\u015fsa) \u2022 P duraklat \u2022 R kontrol noktas\u0131na d\u00f6n.</div>${coarseInput.matches?'<div class="callout"><strong>Dokunmatik:</strong> \u25c0 \u25b6 ile y\u00fcr\u00fc, ZIPLA ile z\u0131pla, E ile etkile\u015fime ge\u00e7, \u21e7 ile at\u0131l, sa\u011f \u00fcstteki \u275a\u275a d\u00fc\u011fmesiyle duraklat.</div>':''}<p>Her b\u00f6l\u00fcmde yeterli kristali topla, <b>mavi enerji kolunu E ile \u00e7al\u0131\u015ft\u0131r</b> ve b\u00f6l\u00fcm sonundaki portala gir. Belli b\u00f6l\u00fcmlerdeki tuhaf par\u0131lt\u0131l\u0131 duvarlar E ile gizli odaya ge\u00e7i\u015f sa\u011flar; her d\u00fcnyan\u0131n gizli odas\u0131n\u0131n kendine \u00f6zg\u00fc bir g\u00f6r\u00fcn\u00fcm\u00fc vard\u0131r. NPC'lerin yan\u0131na gidip E ile konu\u015fabilirsin. B\u00f6l\u00fcmler ilerledik\u00e7e yeni tehlikeler ortaya \u00e7\u0131kar ve zeminler daha kalabal\u0131k olur. Devriye b\u00f6ceklerinin \u00fczerine z\u0131playarak onlar\u0131 ezebilir, +4 alt\u0131n kazanabilirsin.</p><div class="actions"><button class="btn primary" data-act="close">Anlad\u0131m</button></div>`);}
function closePanel(){if(panelReturn==='playing'&&stage){mode='playing';hideOverlay();cvs.focus();}else showMenu();}
function pauseGame(){if(mode==='playing'){mode='paused';setPanel(`<div class="title-tag">OYUN DURAKLATILDI</div><h1>Biraz Mola</h1><p>\u0130lerlemen g\u00fcvende. Haz\u0131r oldu\u011funda kald\u0131\u011f\u0131n yerden devam edebilirsin.</p><div class="actions"><button class="btn primary" data-act="resume">\u25b6 Devam et</button><button class="btn" data-act="map">\u{1f5fa}\ufe0f Harita</button><button class="btn" data-act="menu">Ana men\u00fc</button></div>`,true);}else if(mode==='paused'){mode='playing';hideOverlay();cvs.focus();}}
function dialogueOpen(n){mode='dialogue';dialogue={npc:n,index:0};save.talked=save.talked||[];const who=npcData[n.world];if(uniquePush(save.talked,who.name))persist();renderDialogue();}
function renderDialogue(){const data=npcData[dialogue.npc.world],index=dialogue.index,lines=[stageTips[stage.num-1],...data.line];setPanel(`<div class="title-tag">${data.role}</div><h2 class="dialogue-person">\u{1f4ac} ${data.name}</h2><p class="dialogue-text">\u201c${lines[index]}\u201d</p><div class="actions"><button class="btn primary" data-act="nextDialogue">${index<lines.length-1?'Devam \u25b6':'Te\u015fekk\u00fcrler \u2713'}</button></div>`,true);}
function completeDialogue(){dialogue=null;mode='playing';hideOverlay();cvs.focus();}
function buyUpgrade(key){const d=upgradeDef[key];if(!d||save.upg[key]>=d.max)return;const p=upgradePrice(key);if(save.coins<p)return;save.coins-=p;save.upg[key]++;save.stats.upgrades++;
 if(key==='heart'&&player)player.hp++;
 if(key==='shield'&&player)player.shield++;
 persist(true);sound(700,.18);toast(d.name+' y\u00fckseltildi!');showSkills();}
function buySkin(id,currency){
 const skin=skinDef.find(candidate=>candidate.id===id);
 if(!skin)return;
 if(!save.skins.includes(id)){
  const offers=offersFor(skin);
  if(!Object.hasOwn(offers,currency)||save[currency]<offers[currency])return;
  save[currency]-=offers[currency];
  save.skins.push(id);
 }
 save.skin=id;persist(true);sound(630,.17);showShop();
}
function claimQuest(id){const q=quests.find(q=>q.id===id);if(!q||q.get(save)<q.target||save.claimed.includes(q.id))return;save.claimed.push(id);save.coins+=q.reward;save.xp+=Math.round(q.reward*.45);persist(true);sound(880,.2);showQuests();toast('G\u00f6rev \u00f6d\u00fcl\u00fc: +'+q.reward+' alt\u0131n');checkAchievements();}
function claimDaily(){const now=new Date(),dayKey=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();if(save.lastDaily===dayKey){toast('\u{1f381} G\u00fcnl\u00fck \u00f6d\u00fcl\u00fcn\u00fc bug\u00fcn zaten ald\u0131n.');return;}save.lastDaily=dayKey;save.coins+=50;save.xp+=20;persist(true);sound(880,.18);vibratePulse(20);toast('\u{1f381} G\u00fcnl\u00fck \u00f6d\u00fcl: +50 alt\u0131n \u00b7 +20 XP',3);checkAchievements();showMenu();}
function newGameDialog(){setPanel(`<div class="title-tag">D\u0130KKAT</div><h1>T\u00fcm ilerleme silinsin mi?</h1><p>B\u00fct\u00fcn b\u00f6l\u00fcmler, alt\u0131nlar, yetenekler, kay\u0131tlar ve g\u00f6revler s\u0131f\u0131rlanacak. Bu i\u015flem geri al\u0131namaz.</p><div class="actions"><button class="btn" data-act="settings">\u0130ptal</button><button class="btn gold" data-act="resetConfirm">Evet, ba\u015ftan ba\u015fla</button></div>`,true);}
function coreStory(world){const msg=['Orman \u00e7ekirde\u011fi yeniden \u0131\u015f\u0131ld\u0131yor. Yeni d\u00fcnyaya ge\u00e7it a\u00e7\u0131ld\u0131.','Donmu\u015f ar\u015fivlerden ikinci \u00e7ekirdek kurtar\u0131ld\u0131.','Kanyon makineleri \u00fc\u00e7\u00fcnc\u00fc \u00e7ekirdekle can buldu.','Bulut adalar\u0131 d\u00f6rd\u00fcnc\u00fc \u00e7ekirdekle birle\u015fti.','Be\u015f \u00e7ekirdek bir arada! Kadim portal yeniden a\u00e7\u0131ld\u0131.'];return msg[world];}
function finishStage(){if(mode!=='playing'||stage.isSecret)return;const n=stage.num,world=stage.world;
 const wasDone=Boolean(save.completed[n]);let stars=1;if(player.hp>=Math.max(1,maxHP()-1))stars++;if(run.timer<(55+world*15+stage.idx*10))stars++;
 const before=save.completed[n];save.completed[n]={stars:Math.max(stars,before?.stars||0),best:Math.min(run.timer,before?.best??Infinity)};
 if(!wasDone){save.coins+=25+world*10;save.xp+=70+world*28;}else{save.coins+=8;save.xp+=18;}
 save.unlocked=Math.max(save.unlocked,Math.min(25,n+1));save.lastStage=Math.min(25,n+1);
 let newCore=false;if(n%5===0){newCore=uniquePush(save.cores,world);if(newCore){save.coins+=120;save.xp+=130;}}
 persist(true);sound(930,.25);vibratePulse([20,30,20]);makeParticle(player.x,player.y,'#f8d68b',45);mode='win';
 let message=`B\u00f6l\u00fcm ${n} tamamland\u0131! ${newCore?coreStory(world):'Yeni bir ge\u00e7it a\u00e7\u0131ld\u0131; macera devam ediyor.'}`;
 const reward=!wasDone?25+world*10:8;
 setPanel(`<div class="title-tag">${newCore?'\u{1f52e} D\u00dcNYA \u00c7EK\u0130RDE\u011e\u0130 KAZANILDI':'GE\u00c7\u0130T A\u00c7ILDI'}</div><h1>${n===25?'\u{1f3c6} EVREN KURTARILDI!':'B\u00f6l\u00fcm Tamamland\u0131!'}</h1><p>${message}</p><div class="callout">${'\u2b50'.repeat(stars)} \u00b7 S\u00fcre: <strong>${run.timer.toFixed(1)} sn</strong> \u00b7 Alt\u0131n \u00f6d\u00fcl\u00fc: <strong>\u{1fa99} ${reward}${newCore?' + 120':''}</strong> \u00b7 Kristal: <strong>${run.crystals}</strong></div><div class="actions"><button class="btn primary" data-act="nextStage">${n===25?'\u{1f3c6} D\u00fcnya haritas\u0131':'\u25b6 Sonraki b\u00f6l\u00fcm'}</button><button class="btn" data-act="map">D\u00fcnyalar</button><button class="btn" data-act="menu">Ana men\u00fc</button></div>`,true);checkAchievements();updateHUD();}
function showGameOver(){
 if(stage.isSecret)exitSecret();
 mode='over';persist(true);
 setPanel(`<div class="title-tag">CANLAR T\u00dcKEND\u0130</div><h1>Bir Daha Dene!</h1><p>Bu b\u00f6l\u00fcm zorlay\u0131c\u0131yd\u0131. Elmaslar\u0131 toplayarak portala yeniden ula\u015fmay\u0131 dene. Alt\u0131nlar\u0131n ve geli\u015ftirmelerin korunuyor.</p><div class="gameover-stats">TOPLANAN KR\u0130STAL: ${run.crystals} / ${stage.required} \u00b7 B\u00d6L\u00dcM ${stage.num} / 25</div><div class="actions"><button class="btn primary" data-act="restart">B\u00f6l\u00fcm\u00fc Yeniden Ba\u015flat</button><button class="btn" data-act="map">B\u00f6l\u00fcmler</button></div>`,true);
 panel.classList.add('gameover-card');
}
const secretNames=['Z\u00fcmr\u00fct Ma\u011fara','Buz Ma\u011faras\u0131','Lav Odas\u0131','G\u00f6k Tap\u0131na\u011f\u0131','Y\u0131ld\u0131z Mahzeni'];
function enterSecret(){if(!stage.secret||!stage.secret.exists)return;returnRoom={stage,px:player.x,py:player.y,camera};stage=run.room??=generateRoom(stage);player.surface=null;player.dashTime=0;player.x=stage.spawn;player.y=FLOOR-47;player.vx=0;player.vy=0;player.onGround=false;player.jumpUsed=true;camera=0;run.secret=true;
 flash=1.15;flashColor='#d6b8ff';makeParticle(player.x,player.y,'#c9a8ff',40);
 toast('\u2726 '+secretNames[stage.world]+' \u00b7 '+stage.title+' \u00b7 Mavi elmaslar 8 alt\u0131n kazand\u0131r\u0131r. Emanet sonda.',3.4);sound(760,.16);}
function exitSecret(){if(!returnRoom)return;stage=returnRoom.stage;player.surface=null;player.x=returnRoom.px;player.y=returnRoom.py;player.vx=0;player.vy=0;player.onGround=false;player.jumpUsed=true;camera=returnRoom.camera;returnRoom=null;run.secret=false;flash=1;flashColor='#ffffff';toast('Ana d\u00fcnyaya d\u00f6nd\u00fcn.');sound(600,.14);}
function getInteractable(){if(!stage||!player)return null;const cx=player.x+player.w/2;
 if(stage.isSecret){if(cx<115)return {type:'return',label:'Giri\u015f ge\u00e7idinden geri d\u00f6n'};if(Math.abs(cx-(stage.portal.x+30))<112)return {type:'return',label:'Gizli odadan \u00e7\u0131k'};if(stage.relic&&!stage.relic.got&&Math.abs(cx-stage.relic.x)<70&&Math.abs(player.y-stage.relic.y)<150)return{type:'relic',label:'Kadim emaneti al'};return null;}
 if(stage.npc&&Math.abs(cx-stage.npc.x)<95)return{type:'npc',label:npcData[stage.world].name+' ile konu\u015f'};
 if(stage.secret?.exists&&Math.abs(cx-stage.secret.x)<94)return{type:'secret',label:'Gizemli duvar\u0131 incele'};
 if(stage.lever&&!stage.gate.open&&Math.abs(cx-stage.lever.x)<90)return{type:'lever',label:'Enerji kolunu \u00e7al\u0131\u015ft\u0131r'};
 if(Math.abs(cx-stage.portal.x)<105)return{type:'portal',label:run.crystals<stage.required?`Elmas gerekli: ${run.crystals}/${stage.required}`:!stage.gate.open?'\u00d6nce enerji kolunu etkinle\u015ftir':'Sonraki b\u00f6l\u00fcme ge\u00e7'};
 return null;
}
function interact(){if(mode!=='playing')return;const action=getInteractable();if(!action)return;
 switch(action.type){
 case'npc':dialogueOpen(stage.npc);sound(500,.1);break;
 case'secret':enterSecret();break;
 case'lever':stage.gate.open=true;makeParticle(stage.gate.x,FLOOR-130,'#6af7d3',30);toast('Enerji kap\u0131s\u0131 a\u00e7\u0131ld\u0131!');sound(770,.2);break;
 case'portal':if(run.crystals<stage.required)toast('\u00d6nce daha fazla kristal topla!');else if(!stage.gate.open)toast('Enerji kolunu \u00e7al\u0131\u015ft\u0131rman gerekiyor.');else finishStage();break;
 case'return':exitSecret();break;
 case'relic':collectRelic();break;
 }}
function collectRelic(){if(!stage?.isSecret||!stage.relic||stage.relic.got)return;stage.relic.got=true;const n=stage.num;
 if(uniquePush(save.secrets,n)){save.coins+=85;save.vases++;save.xp+=100;toast('\u{1f3fa} Kadim vazo bulundu! +1 vazo, +85 alt\u0131n \u00b7 +100 XP',3.5);}else toast('Daha \u00f6nce ke\u015ffetti\u011fin emanet.');persist(true);makeParticle(stage.relic.x,stage.relic.y,'#f4da88',38);sound(940,.22);}
function hurt(fall=false){if(mode!=='playing')return false;if(player.invuln>0){if(fall)respawn();return fall;}player.invuln=1.15;
 if(player.shield>0){player.shield--;shake=.18;toast('\u{1f6e1}\ufe0f Kalkan darbeyi engelledi!');sound(240,.14);if(fall)respawn();return fall;}
 player.hp--;run.falls++;save.stats.deaths++;vibratePulse(45);shake=.4;sound(175,.24,'sawtooth');makeParticle(player.x,player.y,'#ff648b',24);
 if(player.hp<=0){showGameOver();return true;}respawn();toast('Bir can kaybettin! Kontrol noktas\u0131na d\u00f6nd\u00fcn.');return true;}
function respawn(){jumpBuffer=0;player.surface=null;player.coyote=0;player.x=stage.isSecret?stage.spawn:run.cp;player.y=FLOOR-47;player.vx=0;player.vy=0;player.dashTime=0;player.onGround=false;player.jumpUsed=true;camera=clamp(player.x-290,0,Math.max(0,stage.width-W));}
function jump(){
 if(mode!=='playing'||!player||!player.onGround||player.jumpUsed)return false;
 // Karakterin aya\u011f\u0131 zemindeyken tek bir z\u0131plama. Havada ikinci z\u0131plama yasak.
 const p=player;p.jumpUsed=true;p.onGround=false;p.coyote=0;p.jumps=1;p.surface=null;
 p.vy=-(720+save.upg.jump*45);
 sound(540,.085);makeParticle(p.x+16,p.y+p.h,'#d6eaff',8);
 return true;
}
function dash(){if(mode!=='playing'||!player||!save.upg.dash||player.dashCooldown>0)return;player.dashTime=.19;player.dashCooldown=1.5;player.vy=Math.min(player.vy,30);save.stats.dashes++;persist();sound(290,.13,'triangle');}
function updateHUD(){const n=stage&&!stage.isSecret?stage.num:save.lastStage;$('hudWorld').textContent=stage?worldNames[stage.world]:worldNames[stageWorld(n)];$('hudStage').textContent=n+' / 25';$('hudGold').textContent=save.coins+' \u{1fa99}';$('hudRank').textContent=String(rank());$('hudHp').textContent=player?('\u2665 '.repeat(player.hp)+'\u2661 '.repeat(Math.max(0,maxHP()-player.hp))):'\u2665 '.repeat(maxHP());$('hudCrystal').textContent=stage&&!stage.isSecret?run.crystals+' / '+stage.required:'\u2014';$('lineLeft').textContent=stage?(stage.isSecret?'\u2726 '+secretNames[stage.world]+' \u2022 '+stage.title:stage.num+' \u2022 '+stage.title+' \u2022 '+difficulty(stage.num)):'5 D\u00dcNYA \u2022 25 B\u00d6L\u00dcM';$('lineRight').textContent=stage&&!stage.isSecret?`ELMASLAR ${run.crystals}/${stage.required} \u2022 ${stage.gate.open?'ENERJ\u0130 A\u00c7IK':'ENERJ\u0130 K\u0130L\u0130TL\u0130'}`:'E: ETK\u0130LE\u015e \u2022 P: DURAKLAT';
 const q=quests.find(q=>q.get(save)<q.target&&!save.claimed.includes(q.id));$('quickQuest').innerHTML=q?`<strong>${q.name}</strong> \u2014 ${q.text} <b>(${clamp(q.get(save),0,q.target)}/${q.target})</b>`:'<strong>Macera tamamland\u0131!</strong> Yeni oyunlar ve ke\u015fifler seni bekliyor.';}
// ---------- Fizik ----------
function step(dt){if(!stage||!player)return;gameTime+=dt;run.timer+=dt;const p=player;
 p.invuln=Math.max(0,p.invuln-dt);p.dashCooldown=Math.max(0,p.dashCooldown-dt);
 if(jumpBuffer>0)jumpBuffer=jump()?0:Math.max(0,jumpBuffer-dt);if(dashQueued){dash();dashQueued=false;}if(interactQueued){interact();interactQueued=false;if(mode!=='playing')return;}
 // Ilk oyundaki yumusak hizlanma hissi: varsayilan 280 px/sn (onceki 345 px/sn).
 const speed=({slow:250,normal:280,quick:310}[save.settings.pace]||280)*(1+save.upg.speed*.08);
 const d=(keys.right?1:0)-(keys.left?1:0);
 if(d){p.facing=d;p.walk+=dt*(11+Math.abs(p.vx)/100);}
 if(p.dashTime>0){p.vx=p.facing*950;p.dashTime-=dt;p.vy=Math.min(p.vy,25);}
 else{
   const target=d*speed;
   const acceleration=d?(p.onGround?2600:2300):3200;
   p.vx+=clamp(target-p.vx,-acceleration*dt,acceleration*dt);
   if(Math.abs(p.vx)<.3)p.vx=0;
   p.vy+=GRAVITY*dt;
 }
 if(p.surface){
  const now=moverAt(p.surface,gameTime),before=moverAt(p.surface,gameTime-dt);
  p.x+=now.x-before.x;p.y+=now.y-before.y;
 }
 const oldX=p.x,oldBottom=p.y+p.h;
 p.x=clamp(p.x+p.vx*dt,0,stage.width-p.w);
 if(stage.gate&&!stage.gate.open){const g=stage.gate;if(oldX+p.w<=g.x+7&&p.x+p.w>g.x&&p.y+p.h>g.y)p.x=g.x-p.w;if(oldX>=g.x+22&&p.x<g.x+22&&p.y+p.h>g.y)p.x=g.x+22;}
 const wasAir=!p.onGround,impactVy=p.vy;
 p.y+=p.vy*dt;
 const surfaces=[...stage.grounds.map(g=>({x:g.x,y:g.y,w:g.w})),...stage.platforms.filter(f=>platformState(f,gameTime)!=='hidden'),...stage.movers.map(m=>({...moverAt(m,gameTime),mover:m}))];
 let supported=false,bestY=1e9;p.surface=null;
 for(const b of surfaces){if(p.x+p.w>b.x+6&&p.x<b.x+b.w-6&&p.vy>=0&&oldBottom<=b.y+14&&p.y+p.h>=b.y&&b.y<bestY){bestY=b.y;supported=b;p.surface=b.mover||null;}}
 if(supported){if(supported.vanishAfter&&supported.touchedAt==null)supported.touchedAt=gameTime;p.y=bestY-p.h;p.vy=0;p.onGround=true;p.coyote=.105;p.jumps=0;p.jumpUsed=false;}else{p.onGround=false;p.coyote=Math.max(0,p.coyote-dt);}
 if(supported&&wasAir&&impactVy>520)makeParticle(p.x+p.w/2,p.y+p.h,'#d7ecff',Math.min(14,4+Math.floor(impactVy/180)));
 if(p.y>H+130){hurt(true);return;}
 if(!stage.checkpointReached&&p.x>stage.checkpoint&&p.onGround&&p.y+p.h>=FLOOR-1){stage.checkpointReached=true;if(stage.isSecret)stage.spawn=stage.checkpoint;else run.cp=stage.checkpoint;toast('\u2691 Kontrol noktas\u0131 etkin!');sound(710,.13);}
 for(const spike of stage.spikes){
  if(p.x+p.w>spike.x+7&&p.x<spike.x+spike.w-6&&p.y+p.h>FLOOR-23&&p.y<FLOOR&&hurt())return;
 }
 for(const trap of stage.traps){
  if(trapState(trap)==='active'&&p.x+p.w>trap.x+4&&p.x<trap.x+trap.w-4&&
    p.y+p.h>trap.top&&p.y<trap.top+trap.h&&hurt())return;
 }
 for(const bot of stage.drones){
  const {x,y}=droneAt(bot);
 if(bot.halfW){
  const rx=bot.halfW,ry=bot.halfH||12;
  if(p.x+p.w>x-rx&&p.x<x+rx&&p.y+p.h>y-ry&&p.y<y+ry&&hurt())return;
 }else{
  const nearestX=clamp(x,p.x,p.x+p.w),nearestY=clamp(y,p.y,p.y+p.h);
  if(Math.hypot(nearestX-x,nearestY-y)<17&&hurt())return;
 }
}
 for(const c of stage.crawlers||[]){
  if(c.dead)continue;
  const cr=crawlerAt(c);
  if(p.x+p.w>cr.x+2&&p.x<cr.x+28&&p.y+p.h>cr.y+2&&p.y<cr.y+20){
   if(p.vy>0&&oldBottom<=cr.y+12){
    const reward=4+Math.floor(stage.num/5);
    c.dead=true;save.stats.stomps=(save.stats.stomps||0)+1;save.coins+=reward;save.stats.collected++;save.xp+=5;
    p.vy=-540;p.onGround=false;p.jumpUsed=true;p.coyote=0;
    makeParticle(cr.x+15,cr.y+4,'#ffd27a',22);sound(320,.09,'square');vibratePulse(18);
    toast('\u{1f41b} B\u00f6cek ezildi! +'+reward+' alt\u0131n',1.6);
    updateHUD();persist();checkAchievements();
   }else if(hurt())return;
  }
 }
 const collect=(it,kind)=>{if(it.got)return;const dx=(p.x+p.w/2)-it.x,dy=(p.y+p.h/2)-it.y,reach=29+save.upg.magnet*25;if(dx*dx+dy*dy<reach*reach){it.got=true;makeParticle(it.x,it.y,kind==='coin'?'#ffd77e':'#76eaf5',10);sound(kind==='coin'?850:660,.065);if(kind==='coin'){save.coins+=it.value||1;save.stats.collected++;run.collected++;}else{save.diamonds++;save.stats.crystals=(save.stats.crystals||0)+1;if(stage.isSecret)save.coins+=8;else{run.crystals++;save.xp+=2;}persist();}checkAchievements();}};
 for(const coin of stage.coins)collect(coin,'coin');for(const cry of stage.crystals)collect(cry,'crystal');
 if(stage.isSecret&&stage.relic&&!stage.relic.got){const r=stage.relic;if(Math.hypot(p.x+p.w/2-r.x,p.y+p.h/2-r.y)<45)collectRelic();}
 const target=clamp(p.x+p.w/2-W*.44+p.facing*(p.onGround?54:76),0,Math.max(0,stage.width-W));camera+=(target-camera)*Math.min(1,dt*9);
 if(Math.floor(gameTime*2)!==Math.floor((gameTime-dt)*2))updateHUD();
}
// ---------- \u00c7izim motoru ----------
function rounded(x,y,w,h,r=8,target=ctx){
 target.beginPath();
 if(typeof target.roundRect==='function')target.roundRect(x,y,w,h,r);
 else target.rect(x,y,w,h);
}
function glow(x,y,r,color,target=ctx){const g=target.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');target.fillStyle=g;target.beginPath();target.arc(x,y,r,0,Math.PI*2);target.fill();}
const wrapX=(v,span)=>((v%span)+span)%span;
// 3.5: Gizli odalar\u0131n her d\u00fcnyaya \u00f6zel, tamamen farkl\u0131 arka plan\u0131.
function secretBackdrop(){
 const w=stage.world,T=gameTime,n=stage.num;
 const sky=[['#03120d','#0c5a43'],['#051430','#1c6a9c'],['#1f0604','#8a2a10'],['#0a0f33','#4656b8'],['#06021a','#44106c']][w];
 const accent=['#7affc0','#a6ecff','#ffb066','#c4d4ff','#e2a8ff'][w];
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,sky[0]);bg.addColorStop(1,sky[1]);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const rx=W*.62-camera*.04;
 glow(rx,205,230,accent+'26');
 ctx.save();ctx.translate(rx,205);ctx.rotate(T*.12);ctx.strokeStyle=accent;ctx.globalAlpha=.3;ctx.lineWidth=3;
 for(let r=0;r<3;r++){ctx.beginPath();const rad=70+r*42,sides=5+r*2;for(let i=0;i<=sides;i++){const a=i*Math.PI*2/sides+(r?T*.05*r:0);ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);}ctx.stroke();}
 ctx.restore();ctx.globalAlpha=1;
 if(w===0){
  for(let i=0;i<9;i++){const x=wrapX(i*151+n*37-camera*.35,W+180)-60,h=70+(i*53+n*17)%110;
   ctx.fillStyle='#0d3a2d';ctx.fillRect(x-4,H-h,8,h);
   glow(x,H-h,64,'#6dffc044');
   ctx.fillStyle=i%2?'#58f2b4':'#9cffd6';ctx.globalAlpha=.6;ctx.beginPath();ctx.ellipse(x,H-h,30,17,0,Math.PI,0);ctx.fill();ctx.globalAlpha=1;}
 }else if(w===1){
  for(let i=0;i<14;i++){const x=wrapX(i*97+n*29-camera*.3,W+120)-30,h=60+(i*47+n*13)%130;
   ctx.fillStyle=i%2?'#7fd6f5':'#c3f2ff';ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(x-18,0);ctx.lineTo(x,h);ctx.lineTo(x+18,0);ctx.fill();ctx.globalAlpha=1;}
  for(let i=0;i<7;i++){const x=wrapX(i*181+n*41-camera*.22,W+100)-30,y=H-90-(i*57)%110+Math.sin(T*1.4+i)*7;
   glow(x,y,48,'#9cecff33');ctx.fillStyle='#d4f7ff';ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(x,y-20);ctx.lineTo(x+12,y);ctx.lineTo(x,y+20);ctx.lineTo(x-12,y);ctx.fill();ctx.globalAlpha=1;}
 }else if(w===2){
  const lg=ctx.createLinearGradient(0,H-190,0,H);lg.addColorStop(0,'#ff6a1800');lg.addColorStop(1,'#ff6a18bb');ctx.fillStyle=lg;ctx.fillRect(0,H-190,W,190);
  for(let i=0;i<10;i++){const x=wrapX(i*131+n*19-camera*.28,W+120)-40,h=150+(i*67+n*23)%200;
   ctx.fillStyle=i%2?'#3a0f0a':'#2a0806';ctx.fillRect(x,H-h,52,h);ctx.fillStyle='#5a1a10';ctx.fillRect(x,H-h,52,7);}
  for(let i=0;i<26;i++){const x=wrapX(i*83-camera*.25+Math.sin(T+i)*14,W),y=H-wrapX(T*(40+i%5*14)+i*61,H+40);
   ctx.fillStyle='#ffb066';ctx.globalAlpha=.8;ctx.fillRect(x,y,3,3);ctx.globalAlpha=1;}
 }else if(w===3){
  for(let i=0;i<5;i++){const x=wrapX(i*257+n*47-camera*.12,W+300)-100;
   ctx.fillStyle='rgba(200,215,255,.08)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+60,0);ctx.lineTo(x+230,H);ctx.lineTo(x+90,H);ctx.fill();}
  for(let i=0;i<7;i++){const x=wrapX(i*173+n*31-camera*.3,W+160)-60;
   const cg=ctx.createLinearGradient(x,0,x+46,0);cg.addColorStop(0,'#2b3a7a');cg.addColorStop(.5,'#7a8ed8');cg.addColorStop(1,'#2b3a7a');
   ctx.fillStyle=cg;ctx.fillRect(x,H-380,46,380);ctx.fillStyle='#9fb2f0';ctx.fillRect(x-7,H-388,60,12);ctx.fillRect(x-7,H-16,60,16);}
 }else{
  glow(250-camera*.05,170,280,'#ff58c433');glow(900-camera*.05,330,320,'#5a7bff30');glow(560,520,260,'#8a4dff2a');
  const px=W*.2-camera*.03;glow(px,140,90,'#b27bff33');
  ctx.fillStyle='#5b3399';ctx.beginPath();ctx.arc(px,140,48,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#e3b9ff';ctx.lineWidth=4;ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(px,140,84,18,-.35,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  for(let i=0;i<70;i++){const x=wrapX(i*131-camera*.08,W),y=(i*53)%H;ctx.fillStyle='#ffffff';ctx.globalAlpha=.3+.6*(.5+.5*Math.sin(T*2+i));ctx.fillRect(x,y,i%7===0?3:2,i%7===0?3:2);}
  ctx.globalAlpha=1;
 }
 for(let i=0;i<34;i++){
  const x=wrapX(i*131+T*(8+i%4*5)-camera*.18,W),y=wrapX(i*67-T*(10+i%5*6),H);
  ctx.globalAlpha=.25+.35*(.5+.5*Math.sin(T*2+i));ctx.fillStyle=accent;ctx.fillRect(x,y,2+i%3,2+i%3);
 }
 ctx.globalAlpha=1;
 const vg=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);vg.addColorStop(0,'transparent');vg.addColorStop(1,'#000000a0');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function backdrop(){
 if(stage?.isSecret){secretBackdrop();return;}
 const t=theme[stage?stage.world:0],bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,t.sky);bg.addColorStop(1,t.low);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<60;i++){let x=((i*191+46)-(camera*.11))%(W+140);if(x<0)x+=W+140;const y=30+(i*59)%390;ctx.fillStyle=`rgba(231,247,255,${.10+(i%6)*.035})`;ctx.fillRect(x,y,i%8===0?3:1,i%8===0?3:1);}
 for(let layer=0;layer<3;layer++){ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+18;x+=18){let nx=x+(camera*(.12+layer*.10));let y=335+layer*51+Math.sin(nx/120+layer)*38+Math.sin(nx/61+layer*2.4)*18;ctx.lineTo(x,y);}ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=layer===0?t.back:layer===1?t.hill:t.ground;ctx.globalAlpha=layer===0?.5:layer===1?.65:.9;ctx.fill();ctx.globalAlpha=1;}
 const moonX=860-camera*.024;glow(moonX,140,150,'#b0e5ff15');ctx.fillStyle='#d3f1ffb9';ctx.beginPath();ctx.arc(moonX,135,39,0,Math.PI*2);ctx.fill();ctx.fillStyle=t.sky;ctx.beginPath();ctx.arc(moonX+15,126,35,0,Math.PI*2);ctx.fill();
}
function stageDraw(){if(!stage)return;const t=stage.isSecret?stage.palette:theme[stage.world];ctx.save();ctx.translate(-camera,0);
 const visible=(x,w=0,m=90)=>x+w>=camera-m&&x<=camera+W+m;
 // tematik \u00e7evre dekorlar\u0131
 for(let x=90;x<stage.width;x+=230){const y=FLOOR;ctx.globalAlpha=.25;ctx.fillStyle=t.flora;ctx.beginPath();if(stage.world===0){ctx.moveTo(x,y);ctx.lineTo(x+9,y-60);ctx.lineTo(x+18,y);ctx.closePath();}else{ctx.moveTo(x-16,y);ctx.lineTo(x,y-40-(x%40));ctx.lineTo(x+16,y);}ctx.fill();}ctx.globalAlpha=1;
 for(const g of stage.grounds){if(!visible(g.x,g.w))continue;ctx.fillStyle=t.ground;rounded(g.x,g.y,g.w,H-g.y+80,7);ctx.fill();ctx.fillStyle=t.edge;ctx.fillRect(g.x,g.y,g.w,8);ctx.fillStyle='#ffffff0f';for(let i=0;i<g.w;i+=53)ctx.fillRect(g.x+i+13,g.y+23+(i%5)*5,29,3);}
 const drawPlatform=(f,move=false)=>{if(!visible(f.x,f.w))return;const yy=f.y;ctx.fillStyle='#0c1c33bb';rounded(f.x+4,yy+10,f.w,15,5);ctx.fill();ctx.fillStyle=move?(['#ffc77f','#b5edff','#f9ae7d','#d2d5ff','#e0acff'][stage.world]):t.edge;rounded(f.x,yy,f.w,15,5);ctx.fill();ctx.fillStyle='#ffffff33';ctx.fillRect(f.x+9,yy+3,f.w-18,2);if(move)glow(f.x+f.w/2,yy,55,'#ffb04e30');};
 stage.platforms.forEach(f=>{
  const state=platformState(f,gameTime);
  if(!f.vanishAfter){drawPlatform(f);return;}
  if(!visible(f.x,f.w)||state==='hidden')return;
  ctx.fillStyle=state==='warning'?(Math.floor(gameTime*18)%2?'#fff392':'#ff863f'):'#cb88ff';
  rounded(f.x,f.y,f.w,15,5);ctx.fill();
  ctx.strokeStyle='#302043';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(f.x+f.w*.55,f.y);ctx.lineTo(f.x+f.w*.45,f.y+8);ctx.lineTo(f.x+f.w*.50,f.y+15);ctx.stroke();
 });stage.movers.forEach(m=>drawPlatform(moverAt(m,gameTime),true));
 for(const h of stage.spikes){if(!visible(h.x,h.w))continue;ctx.fillStyle=['#ff7294','#9beeff','#ffb26b','#bbd5ff','#d49bff'][stage.world];for(let i=0;i<3;i++){const sx=h.x+i*h.w/3;if(h.kind==='mine'){const cx=sx+h.w/6,blink=.45+.55*Math.abs(Math.sin(gameTime*5+i*1.7));glow(cx,FLOOR-7,20,'#ff5a6e33');ctx.fillStyle='#232a3d';rounded(cx-9,FLOOR-17,18,16,8);ctx.fill();ctx.strokeStyle='#8d99b8';ctx.lineWidth=2;rounded(cx-9,FLOOR-17,18,16,8);ctx.stroke();ctx.fillStyle='rgba(255,90,110,'+blink.toFixed(2)+')';ctx.beginPath();ctx.arc(cx,FLOOR-9,3.6,0,Math.PI*2);ctx.fill();for(let k=0;k<6;k++){const a=k*Math.PI/3;ctx.strokeStyle='#ff93a6';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*8,FLOOR-9+Math.sin(a)*7);ctx.lineTo(cx+Math.cos(a)*12,FLOOR-9+Math.sin(a)*11);ctx.stroke();}}else{ctx.beginPath();ctx.moveTo(sx,FLOOR);ctx.lineTo(sx+h.w/6,FLOOR-27);ctx.lineTo(sx+h.w/3,FLOOR);ctx.fill();}}if(h.kind!=='mine')glow(h.x+20,FLOOR-8,34,'#ff6b8530');}
 for(const trap of stage.traps){
  if(!visible(trap.x,trap.w))continue;
  const state=trapState(trap),{x,w,h,top,kind}=trap;
  const color={beam:'#f680ff',frost:'#80e8ff',flame:'#ff915a',press:'#f6af66',zap:'#7df9ff',piston:'#ffb266',sawLift:'#ff9b56',slam:'#ff7a7a'}[kind];
  const marker=kind==='press'||kind==='slam'?top-9:FLOOR-5;
  ctx.fillStyle=state==='warning'?'#ffbd55':state==='active'?color:trap.openUntil?'#72f5bd':'#526078';
  ctx.fillRect(x,marker,w,5);
  if(state==='warning'){
   ctx.strokeStyle='#ffbd55';ctx.setLineDash([4,5]);ctx.strokeRect(x,top,w,h);ctx.setLineDash([]);
  }
  if(state!=='active')continue;
  glow(x+w/2,top+h/2,56,color+'55');
  ctx.fillStyle=color;
  if(kind==='frost'||kind==='flame'){
   for(let i=0;i<4;i++){
    const tooth=x+i*w/4;
    ctx.beginPath();ctx.moveTo(tooth,top+h);ctx.lineTo(tooth+w/8,top);ctx.lineTo(tooth+w/4,top+h);ctx.fill();
   }
  }else if(kind==='zap'){
   ctx.beginPath();
   for(let yy=top;yy<=top+h;yy+=16){
    const jx=x+w/2+(((yy+Math.floor(gameTime*20)*7)%3)-1)*9;
    ctx.lineTo(jx,yy);
   }
   ctx.strokeStyle=color;ctx.lineWidth=11;ctx.globalAlpha=.32;ctx.stroke();
   ctx.strokeStyle='#effeff';ctx.lineWidth=4;ctx.globalAlpha=1;ctx.stroke();
  }else if(kind==='piston'){
   ctx.fillStyle='#39435d';ctx.fillRect(x,top,w,h);
   ctx.fillStyle=color;ctx.fillRect(x,top,w,14);
   ctx.fillStyle='#222b42';for(let yy=top+20;yy<top+h;yy+=22)ctx.fillRect(x+5,yy,w-10,7);
   ctx.fillStyle='#ffe0a8';ctx.fillRect(x+w*.3,top+2,w*.4,4);
   glow(x+w/2,top+10,48,'#ffb26633');
  }else if(kind==='sawLift'){
   ctx.fillStyle='#2c3550';ctx.fillRect(x+w/2-7,top,14,h);
   ctx.fillStyle=color;ctx.fillRect(x,top,w,9);
   for(const cy of [top+20,top+h-22]){
    ctx.save();ctx.translate(x+w/2,cy);ctx.rotate(gameTime*7);
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<18;i++){const a=i*Math.PI*2/18,r=i%2?28:19;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#3a2015';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();
    ctx.restore();
   }
   glow(x+w/2,top+h*.5,54,'#ff9b5633');
  }else if(kind==='slam'){
   ctx.fillStyle='#4a3550';ctx.fillRect(x,top,w,h);
   ctx.fillStyle=color;ctx.fillRect(x,top,w,16);
   ctx.fillStyle='#2a2038';for(let yy=top+22;yy<top+h-14;yy+=20)ctx.fillRect(x+6,yy,w-12,6);
   ctx.fillStyle='#ffd0c8';
   for(let i=0;i<4;i++){const tx=x+i*w/4;ctx.beginPath();ctx.moveTo(tx,top+h);ctx.lineTo(tx+w/8,top+h-13);ctx.lineTo(tx+w/4,top+h);ctx.fill();}
   glow(x+w/2,top+h-8,48,'#ff7a7a44');
  }else{
   ctx.fillRect(x,top,w,h);
   ctx.fillStyle='#fff4e5';ctx.fillRect(x+w*.37,top,w*.24,h);
   if(kind==='press'){
    ctx.fillStyle='#684332';
    for(let y=top+10;y<top+h;y+=20)ctx.fillRect(x,y,w,5);
   }
  }
 }
 for(const bot of stage.drones){
  if(!visible(bot.x,bot.range+24))continue;
  const {x,y}=droneAt(bot);
  const dc={saw:['#ff9b5655','#ffc080'],comet:['#5ff0ff66','#c8fbff'],hopper:['#7aff9a55','#c9ffd8'],orb:['#d081ff66','#d9adff'],pendulum:['#ff7a9b44','#ffc2d4'],sweeper:['#ff8a5c55','#ffd9a8']}[bot.kind]||['#d081ff66','#d9adff'];
  glow(x,y,45,dc[0]);
  if(bot.kind==='sweeper'){
   const hw=bot.halfW||34,hh=bot.halfH||12;
   ctx.fillStyle='#1b2942';rounded(x-hw,y-hh,hw*2,hh*2,8);ctx.fill();
   ctx.strokeStyle=dc[1];ctx.lineWidth=2;rounded(x-hw,y-hh,hw*2,hh*2,8);ctx.stroke();
   ctx.fillStyle=dc[1];ctx.fillRect(x-hw+6,y-3,hw*2-12,6);
   for(const side of [-1,1]){ctx.fillStyle='#ffb066';ctx.fillRect(x+side*(hw-13)-3,y-hh+2,6,hh*2-4);}
   ctx.fillStyle='#fff3d8';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();
   continue;
  }
  if(bot.kind==='pendulum'){
   const pivotY=bot.y-bot.height-140;
   ctx.strokeStyle='#d9c6a4';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bot.x,pivotY);ctx.lineTo(x,y);ctx.stroke();
   ctx.fillStyle=dc[1];ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#ffd7e2';ctx.lineWidth=3;
   for(let i=0;i<10;i++){const a=i*Math.PI*2/10;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*14,y+Math.sin(a)*14);ctx.lineTo(x+Math.cos(a)*21,y+Math.sin(a)*21);ctx.stroke();}
   ctx.fillStyle='#fff4f8';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
   continue;
  }
  if(bot.kind==='comet'){
   for(let k=5;k>=1;k--){const q=droneAt(bot,gameTime-k*.035);ctx.globalAlpha=.09*(6-k);ctx.fillStyle=dc[1];ctx.beginPath();ctx.arc(q.x,q.y,16-k*1.5,0,Math.PI*2);ctx.fill();}
   ctx.globalAlpha=1;ctx.fillStyle=dc[1];ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#2ac7ee';ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();
   continue;
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(gameTime*4);
  ctx.fillStyle=dc[1];ctx.beginPath();
  const teeth=bot.kind==='saw'?24:12;
  for(let i=0;i<teeth;i++){
   const a=i*Math.PI*2/teeth,r=i%2?14:20;
   ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffeefc';ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
 for(const c of stage.crawlers||[]){
  const cr=crawlerAt(c);
  if(c.dead||!visible(cr.x,30))continue;
  ctx.save();ctx.translate(cr.x+15,cr.y+13);ctx.scale(cr.dir,1);
  glow(0,2,32,'#ff9b5533');
  ctx.fillStyle='#2b2036';rounded(-15,-9,30,18,8);ctx.fill();
  ctx.fillStyle='#ffb066';rounded(-13,-7,26,13,6);ctx.fill();
  ctx.fillStyle='#ffd9a8';rounded(-11,-4,10,6,3);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(7,-2,3.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#152238';ctx.beginPath();ctx.arc(8,-2,1.5,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffcf9a';ctx.lineWidth=2;
  const wob=Math.sin(gameTime*12+c.phase)*3;
  for(const lx of [-11,-3,5]){ctx.beginPath();ctx.moveTo(lx,7);ctx.lineTo(lx+wob,12);ctx.stroke();}
  ctx.restore();
 }
 for(const c of stage.coins){if(c.got||!visible(c.x))continue;const y=c.y+Math.sin(gameTime*4+c.x*.015)*5;glow(c.x,y,30,'#ffdf6f44');ctx.fillStyle='#ffdc78';ctx.beginPath();ctx.ellipse(c.x,y,10,13,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffffff88';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#b47d23';ctx.fillRect(c.x-2,y-5,4,10);}
 for(const c of stage.crystals){if(c.got||!visible(c.x))continue;const y=c.y+Math.sin(gameTime*3+c.x*.03)*6;glow(c.x,y,37,'#64e5ff55');ctx.save();ctx.translate(c.x,y);ctx.rotate(gameTime*.7);ctx.fillStyle='#90f6ff';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,0);ctx.lineTo(0,15);ctx.lineTo(-11,0);ctx.closePath();ctx.fill();ctx.fillStyle='#ffffffa5';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,0);ctx.lineTo(0,3);ctx.closePath();ctx.fill();ctx.restore();}
 if(stage.gate&&visible(stage.gate.x)){const g=stage.gate;if(!g.open){glow(g.x+12,g.y+53,105,'#6b76ff22');ctx.fillStyle='#263b69';rounded(g.x,g.y,26,112,8);ctx.fill();ctx.strokeStyle='#8db2ff';ctx.lineWidth=2;rounded(g.x,g.y,26,112,8);ctx.stroke();for(let y=g.y+14;y<g.y+105;y+=20){ctx.fillStyle='#8ec6ffdd';ctx.fillRect(g.x+7,y,12,6);}}else{ctx.fillStyle='#6fe9b5a5';ctx.fillRect(g.x,g.y+80,4,32);}}
 if(stage.lever&&visible(stage.lever.x)){const l=stage.lever;glow(l.x,l.y,40,stage.gate.open?'#53ebae35':'#58bfff45');ctx.fillStyle='#314c75';rounded(l.x-14,l.y,28,44,5);ctx.fill();ctx.strokeStyle=stage.gate.open?'#67ffbf':'#7fc7ff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(l.x,l.y+18);ctx.lineTo(l.x+(stage.gate.open?10:-10),l.y+2);ctx.stroke();ctx.fillStyle='#d8edff';ctx.beginPath();ctx.arc(l.x+(stage.gate.open?10:-10),l.y+2,6,0,Math.PI*2);ctx.fill();}
 if(stage.secret?.exists&&visible(stage.secret.x)){const s=stage.secret;glow(s.x,s.y,save.upg.scan?105:38,save.upg.scan?'#ffc67a4a':'#ac86ff18');ctx.strokeStyle=save.upg.scan?'#dfb6ffad':'#8c75b34d';ctx.lineWidth=3;rounded(s.x-29,s.y-55,58,110,9);ctx.stroke();ctx.fillStyle=save.upg.scan?'#b4a9ff':'#8685b855';ctx.font='bold 26px Segoe UI';ctx.textAlign='center';ctx.fillText('\u2726',s.x,s.y+8);if(save.secrets.includes(stage.num)){ctx.font='15px Segoe UI';ctx.fillText('\u2713',s.x,s.y-25);}}
 if(stage.npc&&visible(stage.npc.x)){const n=stage.npc;glow(n.x,n.y+5,54,'#a2f4e52b');ctx.fillStyle='#b7dff3';rounded(n.x-15,n.y-11,30,37,9);ctx.fill();ctx.fillStyle='#182e53';ctx.fillRect(n.x-9,n.y,18,7);ctx.fillStyle='#ffdc8e';ctx.fillRect(n.x-4,n.y+3,8,3);ctx.fillStyle='#69e4d5';ctx.fillRect(n.x-17,n.y+27,34,6);ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#e5f9ff';ctx.fillText(npcData[n.world].name,n.x,n.y-30);}
 if(visible(stage.checkpoint)){
  const x=stage.checkpoint;
  ctx.fillStyle='#deebff';ctx.fillRect(x,FLOOR-49,3,49);
  ctx.fillStyle=stage.checkpointReached?'#74ffd2':'#f1c786';
  ctx.beginPath();ctx.moveTo(x+3,FLOOR-49);ctx.lineTo(x+31,FLOOR-42);
  ctx.lineTo(x+3,FLOOR-35);ctx.closePath();ctx.fill();
 }
 if(stage.isSecret&&visible(70)){
  glow(70,FLOOR-50,58,'#f08ed440');
  ctx.strokeStyle='#df8ff3';ctx.lineWidth=4;ctx.beginPath();
  ctx.ellipse(70,FLOOR-49,22,42,0,0,Math.PI*2);ctx.stroke();
 }
 const portal=stage.portal;if(portal&&visible(portal.x)){const x=portal.x,y=portal.y,pulse=Math.sin(gameTime*3)*4;const active=stage.isSecret||(stage.gate?.open&&run.crystals>=stage.required);glow(x,y+50,active?130:72,active?'#68f5ef44':'#8b7ff033');ctx.strokeStyle=active?'#90fff1':'#8da1bd';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(x,y+53,32+pulse,54+pulse,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle=active?'#65f1f631':'#a0a8f013';ctx.beginPath();ctx.ellipse(x,y+53,28,49,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ecffff';ctx.textAlign='center';ctx.font='bold 11px Segoe UI';ctx.fillText(stage.isSecret?'\u00c7IKI\u015e':active?'PORTAL':'K\u0130L\u0130TL\u0130',x,y-21);}
 if(stage.relic&&!stage.relic.got&&visible(stage.relic.x)){const r=stage.relic;glow(r.x,r.y,70,'#fff0a560');ctx.fillStyle='#ffe3a0';ctx.textAlign='center';ctx.font='36px Segoe UI';ctx.fillText('\u{1f3fa}',r.x,r.y+9);}
 ctx.restore();}
function drawPlayer(){if(!player||!stage)return;const p=player;if(p.invuln>0&&Math.floor(gameTime*15)%2)return;
 const x=p.x-camera,y=p.y,bob=p.onGround&&Math.abs(p.vx)>4?Math.sin(p.walk)*2:0;const skin=skinDef.find(s=>s.id===save.skin)||skinDef[0],{color}=skin;ctx.save();ctx.translate(x+16,y+bob);
 if(p.dashTime>0){glow(-20,20,70,color+'44');ctx.fillStyle=color+'33';rounded(-60,1,62,35,8);ctx.fill();}
 drawAvatar(ctx,skin,p.facing);
 if(p.shield>0){ctx.strokeStyle='#88d8ff8f';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,19,27,32,0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
function drawAvatar(target,{color,shape},facing=1){
 glow(0,24,44,color+'28',target);
 if(shape==='dragon'){
  target.fillStyle=color+'99';
  for(const side of [-1,1]){
   target.beginPath();target.moveTo(side*11,18);target.lineTo(side*35,2);target.lineTo(side*30,25);target.lineTo(side*17,35);target.closePath();target.fill();
  }
 }
 if(shape==='shark'){
  target.fillStyle='#2f8f9d';
  const side=facing===1?-1:1;
  target.beginPath();target.moveTo(side*27,32);target.lineTo(side*40,19);target.lineTo(side*30,9);target.closePath();target.fill();
 }
 if(shape==='panda'){
  target.fillStyle='#2b2b33';
  for(const x of [-12,9]){target.beginPath();target.arc(x,-3,8,0,Math.PI*2);target.fill();}
 }
 if(shape==='knight'){
  target.fillStyle='#ff6b7f';
  target.beginPath();target.ellipse(-2,-14,5,11,.25,0,Math.PI*2);target.fill();
 }
 const ears=shape==='fox'||shape==='alien'||shape==='owl'||shape==='dragon';
 if(ears){
  target.fillStyle=color;
  for(const side of [-1,1]){
   target.beginPath();target.moveTo(side*5,8);target.lineTo(side*15,-10);target.lineTo(side*17,10);target.fill();
  }
 }
 if(shape==='fox'||shape==='guard'||shape==='sun'||shape==='owl'){
  target.fillStyle=shape==='fox'?'#ed7654':'#963c69';
  rounded(facing===1?-30:10,17,22,24,8,target);target.fill();
 }
 target.fillStyle='#142b45';rounded(-17,8,34,38,9,target);target.fill();target.fillStyle=color;rounded(-15,0,30,32,9,target);target.fill();target.fillStyle='#142640';rounded(-11,8,22,13,4,target);target.fill();target.fillStyle='#f3feff';target.fillRect(facing===1?3:-8,12,5,5);target.fillStyle='#c1d3fa';target.fillRect(-11,34,9,12);target.fillRect(3,34,9,12);if(shape==='guard'){
 target.fillStyle='#ffe695';target.fillRect(-16,-5,32,8);
 for(const x of [-14,-3,8])target.fillRect(x,-11,6,8);
 }else if(shape==='leaf'){
 target.fillStyle='#d8ff86';target.beginPath();target.ellipse(4,-5,12,5,-.55,0,Math.PI*2);target.fill();
 }else if(shape==='ghost'){
 target.fillStyle=color;
 for(const x of [-12,0,12]){target.beginPath();target.ellipse(x,35,7,10,0,0,Math.PI*2);target.fill();}
 }else if(shape==='crystal'){
 target.fillStyle='#d0faff';
 for(const side of [-1,1]){
  target.beginPath();target.moveTo(side*13,22);target.lineTo(side*23,14);target.lineTo(side*22,30);target.lineTo(side*14,34);target.fill();
 }
}else if(shape==='sun'){
 target.strokeStyle='#ffe597';target.lineWidth=3;target.beginPath();target.ellipse(0,-2,15,8,0,0,Math.PI*2);target.stroke();
}else if(shape==='mummy'){
 target.fillStyle='#fff2cc';for(const y of [2,19,27])target.fillRect(-15,y,30,4);
}else if(shape==='owl'){
 target.fillStyle='#ffdca4';
 for(const x of [-6,6]){target.beginPath();target.arc(x,14,4,0,Math.PI*2);target.fill();}
}else if(shape==='star'){
 target.fillStyle='#fff3c2';
 for(const [sx,sy,s] of [[0,-17,7],[-13,-7,3.4],[13,-9,3]]){
  target.beginPath();target.moveTo(sx,sy-s);target.lineTo(sx+s*.34,sy-s*.34);target.lineTo(sx+s,sy);target.lineTo(sx+s*.34,sy+s*.34);target.lineTo(sx,sy+s);target.lineTo(sx-s*.34,sy+s*.34);target.lineTo(sx-s,sy);target.lineTo(sx-s*.34,sy-s*.34);target.closePath();target.fill();
 }
}else if(shape==='panda'){
 target.fillStyle='#2b2b33';
 target.beginPath();target.ellipse(-6,12,6,5,0,0,Math.PI*2);target.fill();
 target.beginPath();target.ellipse(7,12,6,5,0,0,Math.PI*2);target.fill();
 target.fillStyle='#ffffff';target.beginPath();target.arc(7,12,2.2,0,Math.PI*2);target.fill();
}else if(shape==='knight'){
 target.fillStyle='#3b4d7d';target.fillRect(-15,8,30,7);
 target.fillStyle='#cfd9ff';target.fillRect(-9,10,18,3);
}else if(shape==='shark'){
 target.strokeStyle='#d8fbff';target.lineWidth=2;
 for(const x of [-9,-4,1]){target.beginPath();target.moveTo(x,12);target.lineTo(x-1,18);target.stroke();}
}else if(shape==='jelly'){
 target.strokeStyle=color;target.lineWidth=3;
 for(const [ox,amp] of [[-9,4],[-3,6],[3,5],[9,3]]){target.beginPath();target.moveTo(ox,33);target.quadraticCurveTo(ox+amp,40,ox,49);target.stroke();}
}else if(shape==='robot'){target.fillStyle='#eafcff';target.fillRect(-16,-5,32,7);}
}
function drawForeground(){ctx.save();for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x-camera,p.y,p.size,p.size);}ctx.globalAlpha=1;ctx.restore();if(mode==='playing'){const inter=getInteractable();$('hint').textContent=inter?(coarseInput.matches?'\u270b ':'[ E ]  ')+inter.label:'';$('hint').classList.toggle('on',Boolean(inter));}else $('hint').classList.remove('on');
 if(stage&&!stage.isSecret){const t=theme[stage.world];ctx.fillStyle='#09122277';rounded(15,H-42,210,27,8);ctx.fill();ctx.fillStyle=t.edge;ctx.font='bold 12px Segoe UI';ctx.textAlign='left';ctx.fillText(`\u2691 ${stage.checkpointReached?'Kontrol noktas\u0131 aktif':'Kontrol noktas\u0131 bekliyor'}`,25,H-24);ctx.fillStyle='#09122299';rounded(W-290,H-42,275,27,8);ctx.fill();ctx.fillStyle='#c6dbf7';ctx.fillText(`\u23f1 ${run.timer.toFixed(1)} sn    \u{1f6e1} ${player.shield}${save.upg.dash?'    \u21e7 '+(player.dashCooldown>0?player.dashCooldown.toFixed(1)+' sn':'haz\u0131r'):''}`,W-280,H-24);}}
function draw(){ctx.clearRect(0,0,W,H);ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake*24,(Math.random()-.5)*shake*24);backdrop();if(stage){stageDraw();drawPlayer();drawForeground();}else{const t=gameTime;ctx.save();for(let i=0;i<5;i++){const x=180+i*180,y=375+Math.sin(t+i)*12;glow(x,y,100,theme[i].edge+'15');ctx.strokeStyle=theme[i].edge;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,y,31,70,0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
 ctx.restore();
 if(flash>0){ctx.globalAlpha=Math.min(1,flash);ctx.fillStyle=flashColor;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}}
// 120 Hz sabit fizik ad\u0131m\u0131: 60 / 120 Hz ekranlarda ayn\u0131 tepki ve \u00e7arp\u0131\u015fma hissi.
let physicsRemainder=0;
function animate(now){
 const dt=Math.min(.05,Math.max(0,(now-prev)/1000||0));prev=now;clock+=dt;
 shake=Math.max(0,shake-dt*1.6);flash=Math.max(0,flash-dt*2.2);
 if(mode==='playing'){
   physicsRemainder=Math.min(.06,physicsRemainder+dt);
   let iterations=0;
   while(physicsRemainder>=1/120&&iterations<7&&mode==='playing'){
     step(1/120);physicsRemainder-=1/120;iterations++;
   }
 }else{physicsRemainder=0;if(!stage)gameTime+=dt;}
 if(save.settings.performance&&!qualityChecked&&mode==='playing'&&renderDPR>1){
  fpsAcc+=dt;fpsFrames++;
  if(fpsFrames>=180){qualityChecked=true;if(fpsAcc/fpsFrames>.024){renderDPR=1;applyRenderScale();}}
 }
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=150*dt;p.life-=dt;}
 particles=particles.filter(p=>p.life>0);
 document.body.classList.toggle('in-game',inGameModes.includes(mode)||(mode==='panel'&&panelReturn==='playing'));
 document.body.classList.toggle('playing',mode==='playing');
 draw();
 $('stageGuide').hidden=!(mode==='playing'&&stage?.npc&&player.x<285&&run.timer<10);
 if(toastUntil&&now>toastUntil){$('toast').classList.remove('on');toastUntil=0;}
 requestAnimationFrame(animate);
}
// ---------- UI & giri\u015fler ----------
document.addEventListener('click',e=>{
 const stageBtn=e.target.closest('[data-stage]');if(stageBtn){startStage(+stageBtn.dataset.stage);return;}
 const upgrade=e.target.closest('[data-upgrade]');if(upgrade){buyUpgrade(upgrade.dataset.upgrade);return;}
 const skin=e.target.closest('[data-skin]');if(skin){buySkin(skin.dataset.skin,skin.dataset.pay);return;}
 const quest=e.target.closest('[data-quest]');if(quest){claimQuest(quest.dataset.quest);return;}
 const tab=e.target.closest('[data-tab]');if(tab){const v=tab.dataset.tab;if(v==='map')showMap();else if(v==='shop')showShop();else if(v==='quests')showQuests();else if(v==='skills')showSkills();else if(v==='story')showStory();else if(v==='settings')showSettings();return;}
 const paceButton=e.target.closest('[data-pace]');if(paceButton){const pace=paceButton.dataset.pace;if(['slow','normal','quick'].includes(pace)){save.settings.pace=pace;persist(true);showSettings();toast('Ko\u015fu h\u0131z\u0131: '+({slow:'Yava\u015f',normal:'Dengeli',quick:'Seri'}[pace]));}return;}
 const act=e.target.closest('[data-act]');if(!act)return;const v=act.dataset.act;
 if(v==='play')startStage(Math.min(save.lastStage,save.unlocked));
 else if(v==='daily')claimDaily();
 else if(v==='nextStage')stage&&stage.num<25?startStage(stage.num+1):showMap();
 else if(v==='restart')startStage(stage?.num||save.lastStage);
 else if(v==='resume'){mode='playing';hideOverlay();cvs.focus();}
 else if(v==='close')closePanel();else if(v==='menu')showMenu();
 else if(v==='map')showMap();else if(v==='quests')showQuests();else if(v==='shop')showShop();else if(v==='skills')showSkills();else if(v==='story')showStory();else if(v==='settings')showSettings();else if(v==='controls')showControls();
 else if(v==='save'){persist(true);toast('\u{1f4be} Oyun kaydedildi.');}
 else if(v==='newgame')newGameDialog();
 else if(v==='resetConfirm'){save=defaultSave();stage=null;player=null;run=null;returnRoom=null;persist(true);showMenu();toast('Yeni macera ba\u015fl\u0131yor.');}
 else if(v==='nextDialogue'){if(dialogue.index<npcData[dialogue.npc.world].line.length){dialogue.index++;renderDialogue();}else completeDialogue();}
});
$('saveBtn').addEventListener('click',()=>{persist(true);toast('\u{1f4be} \u0130lerleme kaydedildi.');});
document.addEventListener('change',e=>{
 if(e.target.id==='optSound'){save.settings.sound=e.target.checked;persist();}
 if(e.target.id==='optParticles'){save.settings.particles=e.target.checked;persist();}
 if(e.target.id==='optMusic'){save.settings.music=e.target.checked;persist();}
 if(e.target.id==='optPerformance'){save.settings.performance=e.target.checked;qualityChecked=true;if(!e.target.checked&&renderDPR<baseDPR){renderDPR=baseDPR;applyRenderScale();}persist();}
});
const shouldPrevent=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Shift'];
window.addEventListener('keydown',e=>{if(e.target&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;const k=e.key.toLowerCase();if(shouldPrevent.includes(e.key))e.preventDefault();
 if(k==='a'||k==='arrowleft')keys.left=true;if(k==='d'||k==='arrowright')keys.right=true;
 if(e.repeat)return;
 if(mode==='playing'&&(k===' '||k==='arrowup'||k==='w'))jumpBuffer=.12;
 if(k==='e'&&mode==='playing')interactQueued=true;
 if(k==='shift'&&mode==='playing')dashQueued=true;
 if(k==='p'||k==='escape'){if(mode==='playing'||mode==='paused')pauseGame();else if(mode==='panel')closePanel();}
 if(k==='r'&&mode==='playing'){player.invuln=1;respawn();toast('Kontrol noktas\u0131na d\u00f6n\u00fcld\u00fc.');}
});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')keys.left=false;if(k==='d'||k==='arrowright')keys.right=false;
 if((k===' '||k==='arrowup'||k==='w')&&player&&mode==='playing'&&player.vy< -220){player.vy*=.62;}});
window.addEventListener('blur',()=>{keys.left=false;keys.right=false;jumpBuffer=0;dashQueued=false;interactQueued=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.left=false;keys.right=false;jumpBuffer=0;dashQueued=false;interactQueued=false;if(mode==='playing')pauseGame();}});
window.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('.frame,.touch,.pause-btn'))e.preventDefault();});
for(const btn of document.querySelectorAll('[data-touch]')){const type=btn.dataset.touch;const down=e=>{e.preventDefault();if(type==='pause'){pauseGame();return;}if(type==='left'||type==='right')keys[type]=true;if(type==='jump')jumpBuffer=.12;if(type==='dash')dashQueued=true;if(type==='interact')interactQueued=true;btn.setPointerCapture?.(e.pointerId);};const up=e=>{e.preventDefault();if(type==='left'||type==='right')keys[type]=false;if(type==='jump'&&player&&mode==='playing'&&player.vy< -220)player.vy*=.62;};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);}
window.addEventListener('beforeunload',()=>{if(save.updatedAt)persist(true);});
 const unlockAudio=()=>{ensureAudio();window.removeEventListener('pointerdown',unlockAudio);window.removeEventListener('keydown',unlockAudio);};
 window.addEventListener('pointerdown',unlockAudio,{passive:true});window.addEventListener('keydown',unlockAudio);
 updateHUD();showMenu();draw();setupMusic();checkAchievements();window.portalStarted=true;requestAnimationFrame(animate);
 // Shiny ba\u011flant\u0131s\u0131 sonradan kurulsa da taray\u0131c\u0131daki oyun a\u00e7\u0131l\u0131r.
 if(window.jQuery){
  window.jQuery(document).on('shiny:connected',registerShiny);
  if(window.Shiny && window.Shiny.shinyapp?.$socket?.readyState===1)registerShiny();
 }else if(!registerShiny()){
  document.addEventListener('shiny:connected',registerShiny,{once:true});
 }
}
if(document.readyState==='loading'){
 document.addEventListener('DOMContentLoaded',startPortal,{once:true});
}else{
 startPortal();
}
})();
