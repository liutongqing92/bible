'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const root=$('#main'), popup=$('#popup'), body=document.body;
const {names}=CUV, {eras,events,people,edges}=STUDY;
const editions={
  cus:{title:'和合本',text:CUS,nicodemus:'尼哥底母'},
  cunp:{title:'新标点和合本',text:CUV,nicodemus:'尼哥德慕'}
};
let edition,books;
const byID=new Map(events.map(e=>[e.id,e]));
const personIDs=Object.keys(people).map(Number).sort((a,b)=>people[b][3].length-people[a][3].length);
const aliases={58:'亚伯兰',2473:'撒莱',682:'以色列',2745:'西门彼得 矶法',2479:'扫罗',905:'耶稣基督 弥赛亚',1324:'耶和华',1679:'约翰',2210:'诺亚',1760:'犹大',1216:'以东',2204:'尼哥底母'};
const translationNote=i=>i===2204?'另译「'+aliases[i]+'」 · ':'';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=(n,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${(ICON[n]||[]).map(([tag,a])=>`<${tag} ${Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')}/ >`.replace('/ >','/>')).join('')}</svg>`;
const tool=(a,i,label,c='',disabled=false)=>`<button class="tool ${c}" data-do="${a}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${icon(i)}</button>`;
const narrow=()=>matchMedia('(max-width: 760px)').matches;
const splitRef=k=>[Math.floor(k/1000000),Math.floor(k/1000)%1000,k%1000];
const code=(b,c,v=0)=>b*1000000+c*1000+v;
const label=(k,h=k)=>{const [b,c,v]=splitRef(k);return names[b-1]+' '+c+(v?':'+v:'')+(h>k?'–'+h%1000:'')};
const refBtn=(k,h=k)=>`<button class="ref" data-do="read:${k}:${h}">${label(k,h)}${icon('ArrowUpRight',14)}</button>`;
const verse=k=>{const [b,c,v]=splitRef(k);return books[b-1]?.[c-1]?.find(([l,h])=>l<=v&&v<=h)};
const variants=new Set([40018011,40023014,41007016,41015028,42017036,42023017,43005004,44008037,44015034,44024007,44028029]);
const pname=p=>esc(people[p][0]);
const chip=p=>`<button class="chip" title="${esc(people[p][1])}" data-do="person:${p}">${icon('UserRound',14)}${pname(p)}</button>`;
const digits='零一二三四五六七八九';
const cn=n=>n<10?digits[n]:n<100?(n>=20?digits[Math.floor(n/10)]:'')+'十'+(n%10?digits[n%10]:''):'一百'+(n===100?'':(n<110?'零':n<120?'一':'')+cn(n-100));
let prefs={key:1001000,marks:[],ranges:[],readCounts:{},size:20,space:1.96,night:false,lanes:false};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('scripture-v1'))||{})}catch{}
function useEdition(key){
  prefs.edition=key==='cunp'?'cunp':'cus';
  edition=editions[prefs.edition];
  books=edition.text.books;
  people[2204][0]=edition.nicodemus;
  aliases[2204]=edition===editions.cus?editions.cunp.nicodemus:editions.cus.nicodemus;
  byID.get('274').title=edition.nicodemus+'夜访耶稣';
}
useEdition(prefs.edition);
function changeEdition(key){
  const scroller=$('#scroll'),top=scroller.getBoundingClientRect().top;
  const first=$$('.verse').find(row=>row.getBoundingClientRect().bottom>top);
  const offset=first?.getBoundingClientRect().top-top;
  const focused=root.classList.contains('focused');
  const [,current,hi]=location.hash.split('/');
  popup.close();
  if(key===prefs.edition)return;
  useEdition(key);
  renderReader(+current||prefs.key,+hi||+current||prefs.key);
  if(focused){
    $('.focusBtn').innerHTML=icon('Minimize');
    $('.focusBtn').title='退出专注阅读';
  }
  if(first&&offset<80){
    const row=verse(code(b,c,Number(first.id.slice(1))));
    if(row)$('#scroll').scrollTop=$('#v'+row[0]).offsetTop-offset;
  }
}
function save(){try{localStorage.setItem('scripture-v1',JSON.stringify(prefs))}catch{notify('此浏览器无法保存本地偏好')}}
let page='read', b=1,c=1,v=0,end=0,nt=false,expanded=1,hideSide=false,readingTop=0;
let timer;
function notify(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').classList.add('show');timer=setTimeout(()=>$('#toast').classList.remove('show'),1800)}
function theme(){
  body.classList.toggle('night',prefs.night);
  body.style.setProperty('--size',prefs.size+'px');
  body.style.setProperty('--space',prefs.space);
}
function header(){
  const tabs=[['read','BookOpen','读经'],['progress','CalendarDays','读经进度'],['time','History','事件编年史'],['graph','Network','人物关系图'],['map','Map','圣经地图']];
  $('#top').innerHTML=`<button class="brand" data-do="home"><img src="assets/logo.svg" alt="">圣经研读</button>
  <nav>${tabs.map(([k,i,t])=>`<button data-do="tab:${k}" class="${page===k?'active':''}" ${page===k?'aria-current="page"':''}>${icon(i,20)}${t}</button>`).join('')}</nav>
  <div class="actions">${tool('search','Search','搜索')}${tool('marks','BookMarked','我的收藏')}<i></i>${tool('night',prefs.night?'Sun':'Moon',prefs.night?'日间模式':'夜间模式')}</div>`;
}
function aside(){
  const el=$('#catalog'), scroll=el?.querySelector('.books')?.scrollTop||0;
  el.innerHTML=`<div class="sidehead"><h2>圣经目录</h2>${tool('sidebar',narrow()?'X':'PanelLeftClose','收起目录')}</div>
  <div class="seg"><button data-do="test:0" class="${nt?'':'on'}">旧约</button><button data-do="test:1" class="${nt?'on':''}">新约</button></div>
  <div class="books">${names.map((name,n)=>{
    if((n>=39)!==nt)return '';
    const current=b===n+1,open=expanded===n+1;
    return `<button class="book ${current?'current':''} ${open?'open':''}" aria-expanded="${open}" data-do="book:${n+1}"><span>${name}</span><small>${books[n].length} 章</small>${icon(open?'ChevronDown':'ChevronRight',15)}</button>
    ${open?`<div class="chapters">${books[n].map((_,j)=>`<button class="${current&&j+1===c?'selected':''}" data-do="read:${code(n+1,j+1)}">${j+1}</button>`).join('')}</div>`:''}`
  }).join('')}</div>`;
  $('.books').scrollTop=scroll;
}
const chapterKey=()=>code(b,c);
function chapterNav(bottom=false){
  return `<div class="${bottom?'bottomNav':'arrows'}">${tool('prev','ChevronLeft','上一章','',b===1&&c===1)}${bottom?'<span>'+names[b-1]+' · 第 '+c+' 章</span>':''}${tool('next','ChevronRight','下一章','',b===66&&c===22)}</div>`;
}
function renderReader(k,h=k,restore=false){
  verseSelection=null;
  const noteKey=edition===editions.cunp&&variants.has(k)?k-1:0;
  if(noteKey){k=noteKey;if(h===noteKey+1)h=k}
  if(k===43007053)k=h=43008001;
  [b,c,v]=splitRef(k);
  end=h;
  if(!books[b-1]?.[c-1])return go('read/1001000');
  nt=b>=40;expanded=b;prefs.key=k;save();
  const full=names[b-1], title='第'+cn(c)+(b===19?'篇':'章');
  const marked=prefs.marks.includes(chapterKey());
  document.title=full+' '+title+' · '+edition.title+' · 圣经研读';
  root.innerHTML=`<aside id="catalog"></aside><button class="shade" data-do="sidebar" aria-label="关闭目录"></button>
  <section class="reader"><div class="bar">
    <div class="crumb">${tool('sidebar','PanelLeft','打开目录','opencat')}<span>${nt?'新约':'旧约'}</span>${icon('ChevronRight',14)}<button data-do="choose">${full}</button>${icon('ChevronRight',14)}<button data-do="choose">第 ${c} ${b===19?'篇':'章'}</button></div>
    <div class="actions"><button class="version" data-do="editions" title="切换译本" aria-haspopup="dialog">${edition.title}${icon('ChevronDown',14)}</button><i></i><button class="tool aa" data-do="font" title="阅读设置" aria-label="阅读设置">A<small>a</small></button>${tool('mark','Bookmark',marked?'移除本章书签':'收藏本章',marked?'marked':'')}${tool('focus','Maximize','专注阅读','focusBtn')}<i></i>${chapterNav()}</div>
  </div>
  <div id="scroll"><article>
    <div class="banner" title="${bookArt[b-1][1]}"><div>${full}</div><h1>${title}</h1></div>
    <div class="text">${passage()}<div class="finish">${finishChapter()}</div>${chapterNav(true)}</div>
  </article></div><div id="selection" hidden></div></section>`;
  $('.banner').style.backgroundImage='url("'+bookArt[b-1][0]+'")';
  $('[data-do=mark]').insertAdjacentHTML('beforebegin',tool('geo:read','Map','本章地图'));
  paintVerses();
  aside();
  root.classList.toggle('collapsed',hideSide);
  root.classList.remove('drawer');
  const active=$('.selected');
  active?.scrollIntoView({block:'nearest'});
  if(restore)$('#scroll').scrollTop=readingTop;
  else if(v)requestAnimationFrame(()=>$('.verse.lit')?.scrollIntoView({block:'center'}));
  if(noteKey)modal(label(noteKey+1)+' · 新标点和合本脚注',`<p>${esc(edition.text.notes[noteKey].join(' '))}</p>`);
}
function passage(){
  const sections={1001:{1:'天地的创造'},1002:{1:'第七日',4:'伊甸园'},1003:{1:'人违背命令'},1004:{1:'该隐和亚伯'},1005:{1:'亚当的后代'},1006:{1:'世人的罪恶',9:'挪亚的方舟'},1007:{1:'洪水泛滥'},1008:{1:'洪水退去'},1009:{1:'神与挪亚立约'},1011:{1:'巴别塔'},40001:{1:'耶稣基督的家谱',18:'耶稣基督降生'},43001:{1:'道成肉身'},66022:{1:'生命水的河'}};
  const bc=b*1000+c;
  sections[43003]={1:'耶稣与'+edition.nicodemus};
  const {headings,notes}=edition.text;
  return (headings[bc]?`<p class="psalm">${esc(headings[bc])}</p>`:'')+books[b-1][c-1].map(([l,h,t])=>{
    const key=code(b,c,l),note=notes[key],title=sections[bc]?.[l];
    return (title?`<h3 class="subhead"><span></span>${title}</h3>`:'')+
    `<div class="verse ${v&&l<=end%1000&&v<=h?'lit':''}" id="v${l}"><button title="选择第 ${l===h?l:l+'–'+h} 节收藏" data-do="verse:${key}">${l===h?l:l+'–'+h}</button><p>${esc(t)}${note?`<button class="note" title="经文注释" data-do="note:${key}">〔注〕</button>`:''}</p></div>`
  }).join('');
}
function turn(dir){
  let book=b,ch=c+dir;
  if(!ch){if(b===1)return;ch=books[--book-1].length}
  if(ch>books[b-1].length&&dir>0){if(b===66)return;book++;ch=1}
  read(code(book,ch));
}
function modal(title,html){
  popup.innerHTML=`<div class="dialogHead"><h2>${title}</h2>${tool('close','X','关闭')}</div><div class="dialogBody">${html}</div>`;
  if(!popup.open)popup.showModal();
}
function settings(){
  modal('阅读设置',`<div class="setting">字号<div>${tool('size:-1','Minus','缩小字号','',prefs.size<=15)}<b>${prefs.size}</b>${tool('size:1','Plus','放大字号','',prefs.size>=32)}</div></div>
  <div class="setting">行距<div class="seg">${['紧凑','适中','宽松'].map((t,i)=>`<button class="${prefs.space===[1.55,1.96,2.4][i]?'on':''}" data-do="space:${i}">${t}</button>`).join('')}</div></div>
  <button class="link" data-do="info">${icon('Info',16)}版本与资料来源</button>`);
}
function editionMenu(){
  modal('选择译本',Object.entries(editions).map(([key,e])=>`<button class="choice" data-do="edition:${key}" aria-pressed="${e===edition}">
    ${icon('BookOpen',20)}<span>${e.title}<small>约翰福音 3:1 · ${e.nicodemus}</small></span>${e===edition?icon('Check'):''}</button>`).join('')+
    `<button class="link" data-do="info">${icon('Info',16)}版本与资料来源</button>`);
}
function info(){
  modal('版本与资料来源',`<p>当前译本 · ${edition.title}（简体） · 66 卷 · 1,189 章</p>
  <p>《和合本》取自 GetBible 标为公版的 Union Simplified（CUS 3.1），数据来源为信望爱圣经资源中心。约翰福音 3:1 使用“尼哥底母”。引号按简体中文习惯排版。</p>
  <p>《新标点和合本》取自 eBible.org 的 cmn-cu89s，保留异文注释。约翰福音 3:1 使用「尼哥德慕」。两版的小标题均为阅读辅助。</p>
  <p>编年与人物资料根据 Robert Rouse 等贡献者的 Theographic Bible Metadata 整理，按 CC BY-SA 4.0 共享。现收录 ${events.length} 条事件和专题、${personIDs.length} 条人物记录，仍在校订。</p><p>排列参考叙事次序，年份采用参考年表中的约数。书信和异象单列。部分专名按中英文经文自动匹配，同名人物请结合原文出处辨认。事件与人物之间的关联包括经文中提及的人物。</p>`);
}
function search(){
  modal('搜索',`<div class="field">${icon('Search')}<input id="query" placeholder="搜索经文、书卷、事件或人物" type="search" autocomplete="off"></div><div id="results"></div>`);
  $('#query').focus();$('#query').oninput=searchResults;searchResults();
}
function findPeople(q){q=q.toLowerCase();return personIDs.filter(i=>[people[i][0],people[i][1],aliases[i]||''].join(' ').toLowerCase().includes(q)).sort((a,b)=>(people[b][0]===q)-(people[a][0]===q))}
const personHit=i=>`<button class="hit" data-do="person:${i}">${pname(i)} <small>${translationNote(i)}${esc(people[i][1])} · ${label(people[i][3][0])}</small></button>`;
let resultLimit=10;
function searchResults(ev){
  if(ev)resultLimit=10;
  const q=$('#query').value.trim(),out=$('#results');
  if(!q){out.innerHTML='<h4>快速定位</h4>'+[1001001,19023001,40005001,43003016,66022001].map(k=>refBtn(k)).join('');return}
  const matches=[];
  const pattern=q.replace(/\s|第|章|篇|节/g,'').replace('：',':');
  names.forEach((n,i)=>{
    if(n.includes(q))matches.push(`<button class="hit" data-do="read:${code(i+1,1)}">${n} <small>${books[i].length} 章</small></button>`);
    if(pattern.startsWith(n)){
      const [,ch,r]=pattern.slice(n.length).match(/^(\d+)(?::(\d+))?$/)||[];
      const k=code(i+1,+ch,+r||0);
      if(books[i][ch-1]&&(!r||verse(k)||variants.has(k)||k===43007053))matches.unshift(refBtn(k));
    }
  });
  const scriptureQuery=q.replaceAll(aliases[2204],people[2204][0]);
  const peopleHits=findPeople(q),timelineHits=events.filter(e=>(e.title+e.summary).includes(scriptureQuery));
  const verseHits=[];
  for(let a=0;a<66;a++)books[a].forEach((chapter,j)=>chapter.forEach(([l,h,t])=>{
    if(t.includes(scriptureQuery))verseHits.push([code(a+1,j+1,l),t])
  }));
  const group=(t,arr,fn)=>arr.length?`<h4>${t} · ${arr.length}</h4>${arr.slice(0,resultLimit).map(fn).join('')}`:'';
  out.innerHTML=matches.join('')+group('人物',peopleHits,personHit)+group('事件',timelineHits,e=>`<button class="hit" data-do="event:${e.id}">${e.title}<small>${eras[e.era]}</small></button>`)+
    group('经文',verseHits,([k,t])=>`<button class="hit" data-do="read:${k}"><b>${label(k)}</b> ${esc(t).replaceAll(esc(scriptureQuery),'<mark>'+esc(scriptureQuery)+'</mark>')}</button>`)+
    (Math.max(peopleHits.length,timelineHits.length,verseHits.length)>resultLimit?'<button data-do="more" class="link">显示更多</button>':'')||'<div class="empty">没有找到匹配的内容</div>';
}
