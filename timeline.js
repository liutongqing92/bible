'use strict';
const periods=['起初至巴别塔','亚伯拉罕至约瑟','摩西时期','约书亚至撒母耳','约前 11 至 10 世纪','约前 10 至 7 世纪','约前 7 至 5 世纪','约前 5 年至公元初','约公元 26 至 30 年','约公元 30 年','约公元 30 至 45 年','约公元 45 至 62 年','公元 1 世纪','拔摩岛异象'];
const sections=eras.map((_,i)=>events.filter(e=>e.era===i));
const tints=['#528671','#b18748','#53869f','#9271a4','#ba7558','#6d9151','#6d7bb2'];
const bookOf=k=>Math.floor(k/1000000);
let activeEra=0,opened='',lane=0,scrollTime=0;
function story(e){
  const t=verse(e.quote)[2];
  const [l,h]=e.refs.find(([l,h])=>l<=e.quote&&h>=e.quote);
  const sample=[l,Math.round((l+h)/2),h];
  const snippet=e.summary||[...new Set(sample.map(k=>verse(k)[2]))].join(h-l>2?' …… ':'');
  return `<div class="story"><h4>${e.summary?'情节介绍':'情节摘录'}</h4><p>${esc(snippet)}</p>
  ${e.people.length?'<h4>相关人物</h4><div>'+e.people.map(chip).join('')+'</div>':''}
  <button class="link" data-do="geo:event:${e.id}">${icon('MapPin',16)}事件地图</button>
  <h4>描述经文</h4><div>${e.refs.map(([l,h])=>refBtn(l,h)).join('')}</div>
  ${e.summary&&!e.summary.includes(t)?`<blockquote>${esc(t)}<button data-do="read:${e.quote}">${label(e.quote)}</button></blockquote>`:''}</div>`;
}
function eventCard(e,col=0){
  const isOpen=e.id===opened&&lane===col;
  const first=e.refs.find(([k])=>!col||bookOf(k)===col);
  return `<div class="event ${isOpen?'expanded':''}" data-id="${e.id}" data-book="${col}">
  <button class="eventHead" data-do="toggle:${e.id}:${col}" aria-expanded="${isOpen}"><span class="eventTitle">${e.title}</span>
  <span class="when">${icon('Clock3',14)}${e.when}</span><span class="vref">${icon('BookOpen',14)}${label(...first)}${!col&&e.refs.length>1?' 等':''}</span>${icon(isOpen?'ChevronDown':'ChevronRight',18)}</button>
  ${isOpen?story(e):''}</div>`;
}
function period(evs,i){
  const columns=[...new Set(evs.flatMap(e=>e.refs.map(([k])=>bookOf(k))))].sort((a,b)=>a-b);
  const layout=prefs.lanes?`<div class="board" tabindex="0">${columns.map(col=>`<div class="lane"><h3>${icon('BookOpen',16)}${names[col-1]}</h3>${evs.filter(e=>e.refs.some(([k])=>bookOf(k)===col)).map(e=>eventCard(e,col)).join('')}</div>`).join('')}</div>`:
    `<div class="flow">${evs.map(e=>eventCard(e)).join('')}</div>`;
  return `<section class="period" id="era${i}" style="--tone:${tints[i%7]}"><div class="periodTitle"><h2>${eras[i]}</h2><span>${periods[i]}</span></div>${layout}</section>`
}
function setEra(i){
  activeEra=i;
  $$('.era').forEach((item,n)=>item.classList.toggle('on',n===i));
  const btn=$('.era.on');
  if(!btn)return;
  const list=btn.parentElement;
  if(narrow())list.scrollLeft=btn.offsetLeft-list.clientWidth/2+btn.offsetWidth/2;
  else if(btn.offsetTop<list.scrollTop||btn.offsetTop+btn.clientHeight>list.scrollTop+list.clientHeight)list.scrollTop=btn.offsetTop-50;
}
function scrollPeriod(i){
  const item=$('#era'+i),el=$('#river');
  el.scrollTop+=item.getBoundingClientRect().top-el.getBoundingClientRect().top;
  setEra(i);
}
function showEvent(id,col){
  const el=$('.event.expanded');
  if(!el)return;
  const pane=$('#river'),board=el.closest('.board');
  if(board){
    board.scrollLeft=el.offsetLeft-14;
    board.scrollTop=el.offsetTop-60;
    pane.scrollTop+=board.getBoundingClientRect().top-pane.getBoundingClientRect().top-10;
  }else pane.scrollTop+=el.getBoundingClientRect().top-pane.getBoundingClientRect().top-24;
  setEra(byID.get(id).era);
}
function renderTime(id){
  const e=byID.get(id);
  opened=e?.id||'';
  lane=e&&prefs.lanes?bookOf(e.refs[0][0]):0;
  root.innerHTML=`<aside class="outline"><h2>时间大纲</h2><div class="eras">${eras.map((title,i)=>`<button class="era" style="--tone:${tints[i%7]}" data-do="era:${i}"><em></em>${title}<small>${sections[i].length}</small></button>`).join('')}</div></aside>
  <div class="chronicle"><div class="bar"><h2>事件编年史</h2><div class="actions">${tool('search','Search','搜索事件')}<i></i><button class="switch" role="switch" aria-checked="${prefs.lanes}" data-do="lanes">按书卷排布<span></span></button></div></div>
  <div id="river">${sections.map(period).join('')}</div></div>`;
  const pane=$('#river'),els=$$('.period');
  pane.onscroll=()=>{
    const i=els.findLastIndex(el=>el.offsetTop<=pane.scrollTop+98);
    if(i>=0&&activeEra!==i)setEra(i);
  };
  if(e)showEvent(id,lane);
  else {pane.scrollTop=scrollTime;setEra(activeEra)}
}
function toggleEvent(el,id,col){
  const card=el.closest('.event'),old=$('.event.expanded');
  const top=card.getBoundingClientRect().top;
  opened=card===old?'':id;lane=col;
  if(old&&old!==card)old.outerHTML=eventCard(byID.get(old.dataset.id),Number(old.dataset.book));
  $('#river').scrollTop+=card.getBoundingClientRect().top-top;
  card.outerHTML=eventCard(byID.get(id),col);
  if(opened&&(col||$('.expanded').getBoundingClientRect().top>innerHeight*.45))showEvent(id,col);
  replaceRoute('time'+(opened?'/'+opened:''));
}
function switchLanes(){
  const pane=$('#river'),top=pane.getBoundingClientRect().top;
  let anchor=$('.event.expanded');
  if(!anchor||anchor.getBoundingClientRect().bottom<top||anchor.getBoundingClientRect().top>innerHeight)
    anchor=$$('#era'+activeEra+' .event').find(el=>el.getBoundingClientRect().top>=top-15);
  const id=anchor?.dataset.id,before=anchor?.getBoundingClientRect().top-top;
  prefs.lanes=!prefs.lanes;save();renderTime(opened);
  if(id===opened&&opened){showEvent(id,lane);return}
  if(id){
    const fresh=$('.event[data-id="'+id+'"]');
    const board=fresh.closest('.board');
    if(board){
      board.scrollLeft=fresh.offsetLeft-12;
      board.scrollTop=fresh.offsetTop-60;
      $('#river').scrollTop+=board.getBoundingClientRect().top-top-10;
    }else $('#river').scrollTop+=fresh.getBoundingClientRect().top-top-before;
  }else scrollPeriod(activeEra);
}
