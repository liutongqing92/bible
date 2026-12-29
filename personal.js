'use strict';

// Keep chapter and single-verse keys compatible with existing bookmarks.
let verseSelection=null;
function bookmarks(){
  return [...prefs.marks.map(k=>[k,k]),...prefs.ranges].sort(([a,b],[c,d])=>a-c||b-d);
}
function paintVerses(){
  const start=chapterKey();
  const spans=bookmarks().filter(([k])=>start<k&&k<start+1000);
  books[b-1][c-1].forEach(([l,h])=>{
    const row=$('#v'+l);
    const intersects=([from,to])=>from<=start+h&&to>=start+l;
    const picked=!!verseSelection&&intersects(verseSelection.range);
    row.classList.toggle('savedVerse',spans.some(intersects));
    row.classList.toggle('picked',picked);
    row.firstElementChild.setAttribute('aria-pressed',picked);
  });
}
function selectVerse(k){
  const panel=$('#selection');
  if(!k){
    verseSelection=null;
    panel.hidden=true;
    panel.replaceChildren();
  }else{
    const anchor=verseSelection?.anchor||k;
    const lo=chapterKey()+verse(Math.min(anchor,k))[0],hi=chapterKey()+verse(Math.max(anchor,k))[1];
    verseSelection={anchor,range:[lo,hi]};
    const exists=bookmarks().some(([a,z])=>lo===a&&hi===z);
    panel.hidden=false;
    panel.innerHTML=`<span aria-live="polite">${label(lo,hi)}</span>
      <button class="solid" data-do="keep">${icon(exists?'BookMarked':'Bookmark',16)}${exists?'移除收藏':'收藏'}</button>${tool('cancelPick','X','取消选择')}`;
  }
  paintVerses();
}
function toggleMark(k,h=k){
  const exists=bookmarks().some(([a,z])=>k===a&&h===z);
  if(k===h)prefs.marks=exists?prefs.marks.filter(x=>x!==k):[k,...prefs.marks];
  else if(exists)prefs.ranges=prefs.ranges.filter(([a,z])=>a!==k||z!==h);
  else prefs.ranges.push([k,h]);
  if(page==='read'){
    if(k===chapterKey()){
      const button=$('[data-do=mark]');
      button.classList.toggle('marked',!exists);
      button.title=exists?'收藏本章':'移除本章书签';
      button.setAttribute('aria-label',button.title);
    }
    selectVerse(null);
  }
  notify(exists?'已移除收藏':'已加入收藏');
  save();
}

const shortBooks=('创 出 利 民 申 书 士 得 撒上 撒下 王上 王下 代上 代下 拉 尼 斯 伯 诗 箴 传 歌 赛 耶 哀 结 但 何 珥 摩 俄 拿 弥 鸿 哈 番 该 亚 玛 太 可 路 约 徒 罗 林前 林后 加 弗 腓 西 帖前 帖后 提前 提后 多 门 来 雅 彼前 彼后 约一 约二 约三 犹 启').split(' ');
// [column, row, chapter columns] in each testament. Leave one track between books.
const wideChart={old:48,new:18,rows:34,blocks:[
  [0,0,5],[6,0,4],[12,0,6],[19,0,8],[12,6,8],
  [21,6,6],[29,0,8],[29,4,2],[32,4,5],[38,0,9],[38,4,4],[43,4,4],
  [0,12,4],[6,12,5],[0,21,7],[12,12,4],[17,12,4],[12,18,9],
  [23,12,15],[40,12,7],[40,18,3],[44,18,3],
  [0,24,8],[9,24,11],[21,24,2],[24,24,12],[9,30,5],
  [15,30,6],[22,30,2],[25,30,4],[30,30,2],[33,30,3],[37,24,2],
  [40,24,3],[44,24,3],[40,27,3],[44,27,3],[37,30,6],[44,30,3],
  [0,0,5],[6,0,3],[0,8,9],[11,0,6],[11,5,6],
  [0,12,4],[0,18,4],[5,12,8],[5,15,3],[10,15,3],[5,19,2],[8,19,2],
  [11,19,2],[14,12,3],[14,15,3],[14,19,3],[0,24,2],[0,28,2],
  [3,24,8],[3,27,3],[8,27,3],[0,31,3],[4,31,4],[9,31,2],[12,24,2],
  [15,24,2],[12,28,5]
]};
const tallChart={old:27,new:11,rows:62,blocks:[
  [0,0,5],[6,0,4],[12,0,3],[17,0,8],[17,6,8],
  [0,12,3],[4,12,10],[4,16,2],[7,16,7],[15,12,3],[19,12,7],[19,17,7],
  [0,22,7],[8,22,8],[0,28,7],[8,28,8],[17,22,9],[17,25,9],
  [0,31,15],[18,31,7],[18,37,3],[22,37,3],
  [0,43,7],[9,43,8],[9,51,7],[18,43,8],[18,51,8],
  [0,54,3],[5,54,3],[5,57,3],[9,54,2],[9,57,2],[13,54,4],
  [18,54,2],[21,54,2],[24,54,2],[13,58,2],[16,58,6],[23,58,3],
  [0,0,10],[0,6,4],[0,13,4],[5,6,5],[5,13,5],
  [0,21,4],[5.5,21,4],[0,28,4],[5,28,2],[0,34,3],[4,34,3],[8,28,2],
  [8,33,2],[0,39,2],[3,39,3],[7,39,3],[0,43,3],[5,43,2],
  [0,47,4],[5,47,2],[8,47,2],[0,52,3],[0,55.5,4],[0,59,2],
  [5,52,2],[8,52,2],[5,56,5]
]};
const readColors=['#d9ecdc','#f9d9d6','#f7b8b3','#f1948b','#e46d65','#ca4648','#b33c56','#9e315e','#88295f','#701c52','#550e40'];
let chartStep=0;
const tileTitle=(k,n)=>chapterName(k)+' · '+(n?'已读 '+n+' 遍':'未读');
function tileStyle(n){
  return 'background:'+readColors[Math.min(10,n)]+';color:'+(n>=5?'#fff':n?'#532423':'#2b5446');
}
function updateTile(k){
  const el=$('[data-do="tile:'+k+'"]'),n=readCount(k);
  el.style.cssText=tileStyle(n);
  el.title=tileTitle(k,n);
  el.setAttribute('aria-label',el.title);
}
function chartBook(i){
  const chapters=books[i];
  return `<div role="group" aria-label="${names[i]}" class="chartBook" id="bk${i+1}">
    ${chapters.map((_,j)=>{
      const k=code(i+1,j+1),n=readCount(k),title=tileTitle(k,n);
      const text=j===0?shortBooks[i]:String(j+1);
      return `<button class="tile" data-do="tile:${k}" title="${title}" aria-label="${title}" style="${tileStyle(n)}"><span class="len${text.length}">${text}</span></button>`;
    }).join('')}</div>`;
}
function progressTotals(){
  let old=0,recent=0;
  for(const key of Object.keys(prefs.readCounts)){
    if(+key<40000000)old++;else recent++;
  }
  $('#oldSum').textContent=old+' / 929';
  $('#newSum').textContent=recent+' / 260';
  $('#progressSum').innerHTML=`已读 <b>${old+recent}</b> / 1,189 章 <strong>${+((old+recent)/1189*100).toFixed(1)}%</strong>`;
}
function renderProgress(){
  chartStep=0;
  const blocks=books.map((_,i)=>chartBook(i));
  root.innerHTML=`<div class="progressBar"><h2>读经进度</h2><span id="progressSum"></span>
    <div class="chartTools"><select id="locateBook" aria-label="定位书卷"><option value="">定位书卷</option>
      ${names.map((name,i)=>`<option value="${i+1}">${name}</option>`).join('')}</select>
      ${tool('scaleChart:-1','ZoomOut','缩小')+tool('scaleChart:0','Expand','全图')+tool('scaleChart:1','ZoomIn','放大')}
    </div></div>
    <div id="chartView"><div id="chartFrame">
      <div class="testament"><h3>旧约 <small id="oldSum"></small></h3><div class="mosaic">${blocks.slice(0,39).join('')}</div></div>
      <div class="testament"><h3>新约 <small id="newSum"></small></h3><div class="mosaic">${blocks.slice(39).join('')}</div></div>
    </div></div>
    <div class="readLegend">${readColors.map((color,n)=>`<span><i style="background:${color}"></i>${n===0?'未读':n===10?'10+':n}</span>`).join('')} 遍</div>`;
  progressTotals();
  sizeChart();
  $('#locateBook').onchange=ev=>{
    const id=ev.target.value;
    if(!id)return;
    const group=$('#bk'+id);
    zoomToTile(group.firstElementChild);
    ev.target.value='';
  };
}
function zoomToTile(tile){
  chartStep=Math.max(1,chartStep);
  sizeChart();
  tile.scrollIntoView({block:'center',inline:'center'});
  tile.focus({preventScroll:true});
}
function sizeChart(change){
  const view=$('#chartView'),frame=$('#chartFrame');
  const x=(view.scrollLeft+view.clientWidth/2)/view.scrollWidth;
  const y=(view.scrollTop+view.clientHeight/2)/view.scrollHeight;
  if(change===0)chartStep=0;
  else if(change)chartStep=Math.max(0,Math.min(3,chartStep+change));
  const portrait=view.clientWidth<view.clientHeight*1.15;
  const layout=portrait?tallChart:wideChart;
  if(frame.dataset.layout!==String(portrait)){
    frame.dataset.layout=String(portrait);
    frame.classList.toggle('vertical',portrait);
    frame.style.setProperty('--old',layout.old);
    frame.style.setProperty('--new',layout.new);
    frame.style.setProperty('--rows',layout.rows);
    layout.blocks.forEach(([x,y,w],i)=>{
      // Step around the colour wheel so neighbouring books have contrasting outlines.
      const hue=(167+i*137.5)%360;
      $('#bk'+(i+1)).style.cssText=`left:${x}em;top:${y}em;--cols:${w};--hue:${hue}`;
    });
  }
  const base=Math.min((view.clientWidth-12)/(layout.old+layout.new+1),(view.clientHeight-42)/layout.rows);
  const unit=chartStep?Math.max(base,28)*[1,1.25,1.65,2.1][chartStep]:base;
  frame.style.fontSize=Math.max(4,unit)+'px';
  frame.classList.toggle('compact',!chartStep&&unit*.9<16);
  view.scrollTo(view.scrollWidth*x-view.clientWidth/2,view.scrollHeight*y-view.clientHeight/2);
  $('[data-do="scaleChart:-1"]').disabled=chartStep===0;
  $('[data-do="scaleChart:1"]').disabled=chartStep===3;
}
function showChapter(k){
  const n=readCount(k);
  modal(chapterName(k),`<div class="setting">已读遍数<div>${tool('adjust:'+k+':-1','Minus','减少一遍','',!n)}<b aria-live="polite">${n}</b>${tool('adjust:'+k+':1','Plus','增加一遍')}</div></div>
    <button class="link" data-do="read:${k}">${icon('BookOpen',18)}阅读本章${icon('ArrowRight',15)}</button>`);
}
function marks(){
  const entries=bookmarks();
  let group=0,html='';
  for(const [k,h] of entries){
    const [book,ch,v]=splitRef(k);
    if(group!==book){
      group=book;
      html+=`<h3 class="markGroup">${names[book-1]}</h3>`;
    }
    const text=books[book-1][ch-1].filter(([l,r])=>!v||v<=r&&l<=h%1000).map(row=>row[2]).join('');
    const note=edition===editions.cunp&&variants.has(k)?edition.text.notes[k-1].join(' '):'';
    const preview=note+text||(k===43007053?verse(43008001)[2]:'');
    const action=k===h?k:k+':'+h;
    const ref=ch+(v?':'+v+(h>k?'–'+h%1000:''):(book===19?' 篇':' 章'));
    html+=`<div class="saved"><button data-do="read:${action}"><strong>${icon('Bookmark',15)}${ref}</strong>
      <span>${esc(preview.slice(0,100))}${preview.length>100?'…':''}</span></button>
      ${tool('remove:'+action,'X','移除 '+label(k,h))}</div>`;
  }
  modal('我的收藏 <small>'+entries.length+' 条</small>',html||'<div class="empty">还没有收藏的经文</div>');
}

const readCount=k=>prefs.readCounts[k]||0;
const chapterName=k=>label(k)+(splitRef(k)[0]===19?' 篇':' 章');
function finishChapter(){
  return `<button class="solid" data-do="finish">${icon('Check',18)}读完本章</button>
    <button class="countLink" data-do="tab:progress">${icon('CalendarDays',17)}本章已读 ${readCount(chapterKey())} 遍</button>`;
}
function adjustCount(k,delta){
  const count=Math.max(0,readCount(k)+delta);
  if(count)prefs.readCounts[k]=count;
  else delete prefs.readCounts[k];
  if(page==='read'){
    $('.finish').innerHTML=finishChapter();
    notify('本章已读 '+count+' 遍');
  }else{
    updateTile(k);
    progressTotals();
    showChapter(k);
  }
  save();
}
