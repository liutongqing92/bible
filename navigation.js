'use strict';
function replaceRoute(s){history.replaceState(null,'','#'+s)}
function go(s){
  if(popup.open)popup.close();
  if(location.hash==='#'+s)route();else location.hash=s;
}
function read(k,h=k){go('read/'+k+(k!==h?'/'+h:''))}
function route(){
  if(popup.open)popup.close();
  const [next,id,hi]=location.hash.slice(1).split('/');
  if(page==='map')atlas.leave();
  if(page==='time'&&$('#river'))scrollTime=$('#river').scrollTop;
  if(page==='read'&&$('#scroll'))readingTop=$('#scroll').scrollTop;
  const prev=page;
  page=['read','progress','time','graph','map'].includes(next)?next:'read';
  root.className=page;header();theme();
  document.title=({progress:'读经进度',time:'事件编年史',graph:'人物关系图',map:'圣经地图'})[page]+' · 圣经研读';
  if(page==='time')renderTime(id);
  else if(page==='progress')renderProgress();
  else if(page==='graph')renderGraph(people[+id]?+id:0);
  else if(page==='map')atlas.enter();
  else {
    const k=+id||prefs.key;
    renderReader(k,+hi||k,prev!=='read'&&k===prefs.key&&readingTop>0&&!hi);
    if(!id)replaceRoute('read/'+k)
  }
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-do]');
  if(!ev.target.closest('#suggest,.field')&&$('#suggest'))$('#suggest').innerHTML='';
  if(!el){
    const row=ev.target.closest('.verse');
    if(row&&window.getSelection().isCollapsed)selectVerse(chapterKey()+Number(row.id.slice(1)));
    return;
  }
  const [cmd,a,h]=el.dataset.do.split(':');
  switch(cmd){
    case 'home':go('read/'+prefs.key);break;
    case 'geo':atlas.open(a,h);break;
    case 'tab':if(a!==page)go(a==='read'?'read/'+prefs.key:a==='time'&&opened?'time/'+opened:a==='graph'&&chosen?'graph/'+chosen:a);break;
    case 'close':popup.close();break;
    case 'test':nt=!!+a;expanded=nt===(b>=40)?b:0;aside();$('.books').scrollTop=0;break;
    case 'book':expanded=expanded===+a?0:+a;aside();$('.book.open')?.scrollIntoView({block:'nearest'});if($('.book.open')?.offsetTop>$('.books').scrollTop+$('.books').clientHeight-145)$('.book.open').scrollIntoView({block:'start'});break;
    case 'sidebar':case 'choose':
      if(narrow())root.classList.toggle('drawer');
      else {hideSide=cmd==='choose'?false:!hideSide;root.classList.toggle('collapsed',hideSide)}
      if(cmd==='choose'){nt=b>=40;expanded=b;aside();$('.selected')?.scrollIntoView({block:'center'})}break;
    case 'focus':{
      const on=root.classList.toggle('focused');
      el.innerHTML=icon(on?'Minimize':'Maximize');el.title=on?'退出专注阅读':'专注阅读';break}
    case 'font':settings();break;
    case 'size':prefs.size=Math.min(32,Math.max(15,prefs.size+(+a)));save();theme();settings();break;
    case 'space':prefs.space=[1.55,1.96,2.4][+a];save();theme();settings();break;
    case 'night':prefs.night=!prefs.night;save();theme();header();break;
    case 'info':info();break;
    case 'editions':editionMenu();break;
    case 'edition':changeEdition(a);break;
    case 'mark':toggleMark(chapterKey());break;
    case 'remove':toggleMark(+a,+h||+a);marks();break;
    case 'marks':marks();break;
    case 'note':modal(label(+a),edition.text.notes[a].map(t=>'<p>'+esc(t)+'</p>').join(''));break;
    case 'verse':selectVerse(+a);break;
    case 'keep':if(verseSelection)toggleMark(...verseSelection.range);break;
    case 'cancelPick':selectVerse(null);break;
    case 'finish':adjustCount(chapterKey(),1);break;
    case 'tile':
      if(ev.detail&&$('#chartFrame').classList.contains('compact'))zoomToTile(el);
      else showChapter(+a);
      break;
    case 'adjust':adjustCount(+a,+h);break;
    case 'scaleChart':sizeChart(+a);break;
    case 'prev':case 'next':turn(cmd==='prev'?-1:1);break;
    case 'search':search();break;
    case 'more':resultLimit+=40;searchResults();break;
    case 'read':read(+a,+h||+a);break;
    case 'event':go('time/'+a);break;
    case 'person':
      if(page==='graph'&&!popup.open){
        if(chosen!==+a){replaceRoute('graph/'+a);drawGraph(+a)}
      }else go('graph/'+a);
      break;
    case 'era':scrollPeriod(+a);break;
    case 'lanes':switchLanes();break;
    case 'toggle':toggleEvent(el,a,+h);break;
    case 'clear':clearPerson();break;
    case 'zoom':scaleAt(+a>0?1.3:1/1.3);break;
    case 'fit':fit();break;
    case 'center':fit(true);break;
    case 'showAll':changeGroup(allIndex);break;
    case 'directory':peopleDirectory();break;
  }
});
window.onhashchange=route;
window.onresize=()=>{
  if(page==='graph')resizeGraph();
  if(page==='progress')sizeChart();
};
popup.onclick=ev=>{if(ev.target===popup)popup.close()};
document.onkeydown=ev=>{
  if(ev.key==='Escape'&&!popup.open){
    if(page==='read'&&verseSelection){selectVerse(null);return}
    root.classList.remove('drawer');
    if(root.classList.contains('focused'))$('.focusBtn').click();
    if(page==='graph')clearPerson();
  }
  if(ev.target.matches('input, select, textarea')||popup.open)return;
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();search()}
  if(page==='read'&&['ArrowLeft','ArrowRight'].includes(ev.key))turn(ev.key==='ArrowRight'?1:-1);
};
route();
