'use strict';
const atlas=(()=>{
  const {places,people:life}=ATLAS;
  const ids=Object.keys(places).map(Number).sort((a,b)=>places[b].refs.length-places[a].refs.length);
  const priority=[636,878,274,634,218,266,1022,652,551,170,1093,1184,322,68,400,1013,362,151,899,1118,1032,653,1021,855,354];
  const byVerse=new Map(),eventSites=new Map(),atPlace=new Map();
  let map,labels,features,modern,clock,observer,view,readerRoute='',readerY=0;
  const s={mode:'places',query:'',place:0,period:8,periodOn:false,modern:false,en:false,
    tour:7,stop:0,all:true,alt:false,reading:0,scope:'chapter',event:'',person:0,split:true,
    anim:!matchMedia('(prefers-reduced-motion: reduce)').matches,topic:-1,section:0,limit:36};
  const trip=()=>atlasTours[s.tour],period=()=>atlasPeriods[s.period];
  const pos=i=>s.alt&&+i===855?atlasSinai[1]:places[i]?.xy;
  const title=i=>esc(s.en?places[i].en:(s.periodOn&&period().alias?.[i])||places[i].name);
  const unique=arr=>Array.from(new Set(arr));
  const eventsAt=k=>events.filter(e=>e.refs.some(([l,h])=>l<=k&&k<=h));
  const btn=(action,html,cls='')=>`<button type="button" class="${cls}" data-at="${action}">${html}</button>`;
  const ico=(act,img,name)=>`<button class="tool" title="${name}" aria-label="${name}" data-at="${act}">${icon(img,18)}</button>`;
  const heading=(t,sub='')=>`<h3>${t}</h3>${sub?'<small>'+sub+'</small>':''}`;
  const row=(i,note='')=>btn('loc:'+i,`${icon('MapPin',15)}<span>${title(i)}<small>${esc(note||places[i].en)}</small></span>`,'aRow'+(s.place===+i?' current':''));
  const verseSites=(l,h=l)=>{
    const arr=[];
    for(let k=l;k<=h;k++)arr.push(...(byVerse.get(k)||[]));
    return unique(arr);
  };
  function index(){
    for(const i of ids)for(const k of places[i].refs){
      if(!byVerse.has(k))byVerse.set(k,[]);
      byVerse.get(k).push(i);
    }
    for(const e of events){
      const direct=unique([...(ATLAS.events[e.id]||[]),...atlasTours.flatMap(t=>t.stops.filter(a=>String(a[3])===e.id).map(a=>a[0]))]);
      const mention=unique(e.refs.flatMap(([k,h])=>verseSites(k,h))).filter(i=>!direct.includes(i));
      eventSites.set(e.id,{direct,mention});
      for(const i of direct){
        if(!atPlace.has(i))atPlace.set(i,[]);
        atPlace.get(i).push(e);
      }
    }
  }
  function relatedTours(){
    return atlasTours.map((t,i)=>[t,i]).filter(([t])=>s.mode==='person'?t.person===s.person||t.stops.some(a=>a[4]===s.person):
      s.mode==='event'?t.events?.map(String).includes(s.event)||t.stops.some(a=>String(a[3])===s.event):
      s.place?t.stops.some(a=>a[0]===s.place):true);
  }
  function personSites(){
    const direct=unique([...(life[s.person]||[]).flat(),...atlasTours.flatMap(t=>t.stops.filter(a=>(a[4]??t.person)===s.person).map(a=>a[0]))]);
    const mention=unique(people[s.person][3].flatMap(k=>verseSites(k))).filter(i=>!direct.includes(i));
    return {direct,mention};
  }
  function readingSites(){
    const [book,ch]=splitRef(s.reading);
    if(s.scope==='all')return ids;
    if(s.scope==='verse')return verseSites(s.reading);
    const start=code(book,s.scope==='book'?0:ch);
    const end=start+(s.scope==='book'?1000000:1000);
    return ids.filter(i=>places[i].refs.some(k=>k>=start&&k<end));
  }
  function current(){
    if(s.mode==='tour')return trip().stops.map(a=>a[0]);
    if(s.mode==='study')return readingSites();
    if(s.mode==='person'||s.mode==='event'){
      const {direct,mention}=s.mode==='person'?personSites():eventSites.get(s.event);
      return direct.concat(mention);
    }
    if(s.mode==='history')return period().focus;
    if(!s.query)return unique(priority.concat(ids));
    const q=s.query.trim().toLowerCase();
    return ids.filter(i=>{
      const p=places[i];return [p.name,p.en,p.alias].join(' ').toLowerCase().includes(q);
    }).sort((a,b)=>Number(places[b].name===s.query)-Number(places[a].name===s.query));
  }
  function statusText(i){
    const p=places[i];
    return [p.kind,p.status,p.auto?'译名待校':''].filter(Boolean).join(' · ');
  }
  function open(mode,id){
    halt();
    s.place=0;s.query='';s.periodOn=false;s.mode=mode;s.topic=-1;s.limit=36;
    if(mode==='read'){
      readerRoute=location.hash.slice(1);readerY=$('#scroll').scrollTop;
      const top=$('#scroll').getBoundingClientRect().top;
      const first=$$('.verse').find(t=>t.getBoundingClientRect().bottom>top);
      s.reading=verseSelection?.range[0]||chapterKey()+(v||Number(first?.id.slice(1))||1);
      s.mode='study';s.scope=verseSelection?'verse':'chapter';s.split=true;
    }else if(mode==='event')s.event=id;
    else if(mode==='person')s.person=+id;
    view=null;
    go('map');
  }
  function leave(){
    halt();observer?.disconnect();
    if(!map)return;
    view={center:map.getCenter(),zoom:map.getZoom(),scroll:$('#aList').scrollTop,right:$('#aContent').scrollTop};
    map.remove();map=null;
  }
  function enter(){
    if(!byVerse.size)index();
    root.innerHTML=`<div class="atlas">
      <div class="aTop">
        ${ico('drawer','PanelLeft','地点和筛选')}
        <div class="aTabs">${[['places','MapPin','地点'],['tour','Route','行程'],['study','BookOpen','读经'],['history','History','历史'],['topics','Layers3','专题']].map(([k,i,n])=>btn('mode:'+k,icon(i,16)+n)).join('')}</div>
        <div class="aOptions">${btn('language','中 / EN') + ico('layers','Layers3','图层与设置')}</div>
      </div>
      <div class="aWorkspace">
        <aside id="aLeft"><div id="aHead"></div><div id="aList"></div></aside>
        <div class="aField"><div id="geo" aria-label="圣经地图"></div>
          <div class="aZoom">${ico('in','Plus','放大')+ico('out','Minus','缩小')+ico('fit','Expand','适应范围')+ico('world','Map','全图')}</div>
          <div class="aInfo">${btn('source','地形与资料来源')}</div>
          <div id="aLegend"></div>
        </div>
        <section id="aRight" hidden><div class="aHeadBar"><b id="aTitle"></b>${ico('hide','X','收起详情')}</div><div id="aContent"></div></section>
      </div>
      <div class="aTime">
        ${ico('prevEra','ChevronLeft','上一时期')}${btn('playEra','', 'tool') }${ico('nextEra','ChevronRight','下一时期')}
        <div id="aEras">${atlasPeriods.map((e,i)=>btn('period:'+i,e.name)).join('')}</div>
        <input id="aRange" type="range" min="0" max="9" step="1" aria-label="历史时期">
      </div></div>`;
    $('.atlas').onclick=handle;
    $('#aRange').oninput=e=>periodAt(+e.target.value);
    map=L.map('geo',{zoomControl:false,attributionControl:false,minZoom:4,maxZoom:13,zoomSnap:.1,zoomDelta:.6,zoomAnimation:false,fadeAnimation:false,
      maxBounds:TERRAIN.layers[0][1],maxBoundsViscosity:1,preferCanvas:true});
    const local={6:'assets/atlas/6.webp',8:'assets/atlas/8.webp',9:'assets/atlas/9.webp'};
    for(const [z,bounds] of TERRAIN.layers)L.imageOverlay(local[z],bounds,{className:'atlasBase',interactive:false}).addTo(map);
    modern=L.polyline(TERRAIN.borders,{color:'#334453',dashArray:'4 4',weight:1.6,opacity:.83,interactive:false});
    features=L.layerGroup().addTo(map);labels=L.layerGroup().addTo(map);
    L.control.scale({position:'bottomleft',imperial:false,maxWidth:95}).addTo(map);
    map.on('moveend',mark);
    map.on('click',()=>{$('.atlas').classList.remove('drawerOpen');if(s.place)act('hide')});
    map.setView(view?.center||[32.19,35.28],view?.zoom||9);
    update(!view);
    if(view){
      map.setView(view.center,view.zoom,{animate:false});
      $('#aList').scrollTop=view.scroll;$('#aContent').scrollTop=view.right;
    }
    observer=new ResizeObserver(()=>map?.invalidateSize({animate:false}));
    observer.observe($('#geo'));
    if(s.topic>=0)showTopic();
  }
  function fit(){
    const points=current().map(pos).filter(Boolean);
    if(s.mode==='tour')trip().stops.slice(1).forEach(([to],j)=>{
      points.push(...(atlasSeaLegs[trip().stops[j][0]+'-'+to]||[]));
    });
    if(s.mode==='history'){
      const [lat,lng,z]=period().center;
      map.setView([lat,lng],z+Math.log2(Math.min(map.getSize().x/740,map.getSize().y/650)),{animate:false});
    }else if(s.mode==='places'&&!s.query||!points.length){
      map.setView([32.16,35.29],9+Math.log2(Math.min(map.getSize().x/680,map.getSize().y/760)),{animate:false});
    }else map.fitBounds(L.latLngBounds(points),{maxZoom:10,padding:[40,40],animate:false});
  }
  function focus(i,station=false){
    const point=pos(i);
    if(point)map.setView(point,station?Math.max(8.5,Math.min(map.getZoom(),11)):Math.max(9.4,map.getZoom()),{animate:station&&s.anim,duration:.55});
  }
  function overlay(){
    features.clearLayers();
    if(s.modern)modern.addTo(map);else modern.remove();
    if(s.periodOn){
      period().regions.forEach(([n,points],j)=>{
        const color=['#aa592c','#4d619c','#8a452d','#3a7969','#89468c','#465e99'][j%6];
        const area=L.polygon(points,{color,weight:1.5,dashArray:'5 3',fillOpacity:.14,interactive:false}).addTo(features);
        area.atlasName=n;
      });
    }
    if(s.mode==='tour'){
      const stops=trip().stops;
      const palette={'战争':'#a72c24','宣教':'#873e26','航行':'#1f5770','迁徙':'#5d4375','逃亡':'#8a352d','传道':'#195949'};
      const drawn=new Set();
      for(let n=1;n<stops.length;n++){
        const start=stops[n-1][0],end=stops[n][0],key=start+'-'+end;
        if(drawn.has(end+'-'+start)||drawn.has(key))continue;
        drawn.add(key);
        const sea=atlasSeaLegs[key];
        const passed=!s.all&&n<=s.stop;
        L.polyline([pos(start),...(sea||[]),pos(end)],{color:passed?'#155551':sea?'#254f75':palette[trip().type],
          weight:passed?4:3,opacity:.86,dashArray:'6 7',interactive:false}).addTo(features);
      }
    }
    if(s.place===855||s.mode==='tour'&&s.tour===3){
      atlasSinai.forEach((p,j)=>L.circleMarker(p,{radius:10,weight:2,color:'#9f4319',dashArray:'3 2'}).on('click',()=>act('alt',String(j))).addTo(features));
    }
    if(places[s.place]?.status==='区域'&&pos(s.place))L.circle(pos(s.place),{radius:16000,color:'#7e583b',weight:1,fillOpacity:.16,interactive:false}).addTo(features);
    mark();
  }
  function mark(){
    if(!map||!map._loaded)return;
    labels.clearLayers();
    const size=map.getSize(),taken=[],bounds=map.getBounds().pad(.03);
    const hits=(x,y,w,h)=>taken.some(q=>x<q[2]&&x+w>q[0]&&y<q[3]&&y+h>q[1]);
    const add=(pt,html,cls,w,h,dx,dy,fn,name)=>{
      const marker=L.marker(pt,{keyboard:!!fn,interactive:!!fn,title:name,icon:L.divIcon({html,className:'geoTag '+cls,iconSize:[w,h],iconAnchor:[-dx,-dy]})});
      if(fn)marker.on('click',fn);
      marker.addTo(labels);
    };
    const fixed=(pt,t,cls)=>{
      const p=map.latLngToContainerPoint(pt),w=t.length*16+8;
      if(p.x<w/2||p.x>size.x-w/2||p.y<10||p.y>size.y-10||hits(p.x-w/2,p.y-12,w,24))return;
      taken.push([p.x-w/2,p.y-12,p.x+w/2,p.y+12]);add(pt,t,cls,w,24,-w/2,-12,null,t);
    };
    const route=s.mode==='tour',active=route&&!s.all?trip().stops[s.stop][0]:s.place;
    const list=unique([active,...current()]).filter(i=>pos(i)&&bounds.contains(pos(i)));
    const draw=i=>{
      const xy=pos(i),p=map.latLngToContainerPoint(xy),text=title(i);
      const w=Math.ceil([...text].reduce((n,c)=>n+(c.charCodeAt(0)>255?14:7.6),0))+10;
      const radius=route?12:6;
      if(p.x<2||p.x>size.x-2||p.y<2||p.y>size.y-2)return;
      if(i!==active&&hits(p.x-radius,p.y-radius,radius*2,radius*2))return;
      const index=route?(active===i&&!s.all?s.stop:trip().stops.findIndex(a=>a[0]===i)):-1;
      const dirs=[[radius+2,-12],[-w-radius-2,-12],[-w/2,-radius-25],[-w/2,radius+1]];
      const offset=dirs.find(([dx,dy])=>p.x+dx>1&&p.x+dx+w<size.x-1&&p.y+dy>0&&p.y+dy+24<size.y&&!hits(p.x+dx,p.y+dy,w,24));
      if(!offset&&i!==active&&!route)return;
      const handler=()=>route?act('station',String(index)):act('loc',String(i));
      const cls=(route?'routeDot ':places[i].status==='确址'?'':'tentative ')+(active===i?'hot':'');
      add(xy,route?String(index+1):'','geoDot '+cls,2*radius,2*radius,-radius,-radius,handler,text);
      taken.push([p.x-radius-3,p.y-radius-3,p.x+radius+3,p.y+radius+3]);
      if(offset){
        const [dx,dy]=offset;
        add(xy,text,'geoName '+(i===active?'hot':''),w,24,dx,dy,handler,text);
        taken.push([p.x+dx-3,p.y+dy-3,p.x+dx+w+3,p.y+dy+27]);
      }
    };
    if(active&&list.includes(active))draw(active);
    features.eachLayer(layer=>{if(layer.atlasName)fixed(layer.getCenter(),layer.atlasName,'geoRegion')});
    if(map.getZoom()>7.5){
      fixed([32.8,35.81],s.en?'Sea of Galilee':'加利利海','geoWater');
      fixed([31.5,35.66],s.en?'Dead Sea':'死海','geoWater');
      fixed([32.26,34.29],s.en?'Mediterranean':'地中海','geoWater');
      fixed([32.12,35.68],s.en?'Jordan':'约旦河','geoWater');
    }
    if(s.mode==='places'&&!s.query&&map.getZoom()>7){
      for(const [lat,lng,name,en] of [[32.98,35.32,'加利利','Galilee'],[32.35,35.26,'撒马利亚','Samaria'],[31.57,35,'犹太','Judea']])fixed([lat,lng],s.en?en:name,'geoRegion');
    }
    const density=map.getZoom()<7?15000:map.getZoom()<10?9000:5200;
    for(const i of list){
      if(!route&&taken.length>Math.max(10,2*size.x*size.y/density))break;
      const browsing=s.mode==='places'&&!s.query;
      if(browsing&&map.getZoom()>7.5&&[1032,1034,1029,1030,1021,653,493,433,657].includes(i))continue;
      if(i!==active&&(!browsing||map.getZoom()>=10||!places[i].auto&&places[i].name!==places[i].en))draw(i);
    }
  }

  const eventLink=e=>`<button class="aRow" data-do="event:${e.id}"><span>${esc(e.title)}<small>${e.when}</small></span>${icon('ChevronRight',14)}</button>`;
  const linkTour=([t,i])=>btn('tour:'+i,icon('Route',16)+t.title,'aRow');
  function filteredEvents(){
    return events.filter(e=>{
      if(!period().era.includes(e.era))return false;
      const n=Number(e.id);
      if(s.period===2)return n<134;
      if(s.period===3)return n>=134;
      if(s.period===6)return n>=220&&n<244;
      if(s.period===7)return n>=244;
      return true;
    });
  }
  function left(){
    const tabs=$$('.aTabs button');
    tabs.forEach(t=>t.classList.toggle('on',t.dataset.at==='mode:'+s.mode));
    let head='',list='';
    if(s.mode==='places'){
      head=`<div class="field">${icon('Search',16)}<input type="search" id="aFind" placeholder="搜索地名或别名" aria-label="搜索地名" value="${esc(s.query)}"></div>`;
      const entries=current();
      list=`<h4>${s.query?'匹配地点':'地点索引'} · ${entries.length.toLocaleString()}</h4>`+entries.slice(0,s.limit).map(i=>row(i)).join('')+
        (entries.length>s.limit?btn('more','显示更多','link'):'');
    }else if(s.mode==='tour'){
      head=`<select id="aTour" aria-label="选择行程">${atlasTours.map((t,i)=>`<option value="${i}" ${i===s.tour?'selected':''}>${t.title}</option>`).join('')}</select>
      <div class="aControls">${ico('prev','ChevronLeft','上一站')}${btn('play','播放','aPlay')}${ico('next','ChevronRight','下一站')}${btn('overview','总览')}</div>`;
      list=trip().stops.map(([i,k,t],j)=>btn('station:'+j,`<b>${j+1}</b><span>${title(i)}<small>${t}</small></span>`,'aRow'+(!s.all&&j===s.stop?' current':''))).join('');
    }else if(s.mode==='history'){
      head=heading(period().name,period().dates);
      list=`<p>${period().source}</p><small>参考区域 · 界线与年代均为概略</small><div>${refBtn(period().ref)}</div><h4>${s.period===9?'教会与传道地点':'主要地点'}</h4>`+
        period().focus.map(i=>btn('loc:'+i,title(i),'ref')).join('')+'<h4>同期事件</h4>'+filteredEvents().map(eventLink).join('');
    }else if(s.mode==='study'){
      const [book,ch,vs]=splitRef(s.reading);
      head=`<div class="aControls">${ico('ch:-1','ChevronLeft','上一章')}${btn('split',label(code(book,ch)))}${ico('ch:1','ChevronRight','下一章')}</div>
        <div class="aControls"><select id="aScope" aria-label="经文范围">${Object.entries({verse:'本节 · '+vs,chapter:'本章',book:'本卷',all:'全经'}).map(([k,t])=>`<option value="${k}" ${s.scope===k?'selected':''}>${t}</option>`).join('')}</select>
        ${btn('split',icon('Columns3',15)+'对读')}</div>`;
      const placesHere=current();
      list=btn('backRead',icon('ArrowLeft',15)+'返回读经','link')+topicLinks(book)+
        '<h4>经文地名 · '+placesHere.length+'</h4>'+placesHere.slice(0,s.limit).map(i=>row(i)).join('')+(placesHere.length>s.limit?btn('more','显示更多','link'):'');
    }else if(s.mode==='topics'){
      head=heading('专题地图','分期复原示意');
      list=atlasTopics.map((t,j)=>btn('topic:'+j,icon('Map',18)+`<span>${t.title}<small>${t.when}</small></span>`,'aRow')).join('');
    }else{
      const person=s.mode==='person',e=byID.get(s.event);
      const {direct,mention}=person?personSites():eventSites.get(s.event);
      const tours=relatedTours();
      head=heading(person?pname(s.person):esc(e.title),person?'人物足迹':'事件地图');
      const back=person?`<button class="link" data-do="person:${s.person}">返回人物图</button>`:eventLink(e);
      list=back+tours.map(linkTour).join('')+'<h4>'+(person?'生平与行程':'事件地点')+'</h4>'+
        (direct.map(i=>row(i,person?(life[s.person]?.[0].includes(i)?'出生地':life[s.person]?.[1].includes(i)?'离世地':'行程站点'):'事件资料关联')).join('')||'<small>尚无明确地点</small>')+
        '<h4>相关经文提及 · '+mention.length+'</h4><small>仅作经文索引，不能据此认定到访。</small>'+mention.map(i=>row(i)).join('');
    }
    $('#aHead').innerHTML=head;
    $('#aList').innerHTML=list;
    if($('#aFind'))$('#aFind').oninput=e=>{
      s.query=e.target.value;s.place=0;s.limit=36;
      const html=current();
      $('#aList').innerHTML='<h4>匹配地点 · '+html.length+'</h4>'+html.slice(0,s.limit).map(i=>row(i)).join('')+(html.length>s.limit?btn('more','显示更多','link'):'');
      right();mark();
    };
    if($('#aTour'))$('#aTour').onchange=e=>act('tour',e.target.value);
    if($('#aScope'))$('#aScope').onchange=e=>{s.scope=e.target.value;s.place=0;update(true)};
  }
  function candidates(){
    return `<h4>西奈山候选方案</h4>${['南西奈 · 摩西山','阿拉伯西北 · 劳兹山'].map((t,j)=>btn('alt:'+j,(j===+s.alt?icon('Check',15):'')+t,'aRow')).join('')}
      <p>摩西山沿用南西奈传统。劳兹山说依据对米甸范围和过海地点的另一种解读，两者均缺少定址证据。线路只连接候选站点。</p>${refBtn(2003001)}${refBtn(2019002)}`;
  }
  function placeDetail(i){
    const p=places[i],tours=atlasTours.map((t,j)=>[t,j]).filter(([t])=>t.stops.some(a=>a[0]===i));
    const persons=unique([...atlasTours.flatMap(t=>t.stops.filter(a=>a[0]===i).map(a=>a[4]??t.person)),...Object.keys(life).filter(n=>life[n].flat().includes(i)).map(Number)]).filter(n=>people[n]);
    const es=atPlace.get(i)||[];
    const summary=atlasNotes[i]||((p.refs[0]&&verse(p.refs[0]))?verse(p.refs[0])[2]:'');
    return `${heading(esc(p.name),esc(p.en)+' · '+statusText(i))}
      ${p.alias?'<p>又名 · '+esc(p.alias)+'</p>':''}
      ${pos(i)?'<small>'+pos(i).map(n=>n.toFixed(3)+'°').join('　')+'</small>':'<p>暂无可靠坐标</p>'}
      <p>${esc(summary)}</p>
      ${i===636?topicLinks(11):[855,576,844,1098].includes(i)?candidates():''}
      ${persons.length?'<h4>生平与行程</h4>'+persons.map(chip).join(''):''}
      ${tours.map(linkTour).join('')}
      ${es.length?'<h4>关联事件 · '+es.length+'</h4>'+es.map(eventLink).join(''):''}
      <h4>经文提及 · ${p.refs.length}</h4>
      ${p.refs.slice(0,48).map(k=>refBtn(k)).join('')}
      ${p.refs.length>48?btn('refs','展开全部经节','link'):''}
      <p><small>Theographic · 地点 #${i} · CC BY-SA 4.0</small></p>`;
  }
  function right(){
    let content='',caption='';
    if(s.place){
      caption='地点详情';content=placeDetail(s.place);
    }else if(s.mode==='tour'&&!s.all){
      const t=trip(),[i,k,n,event,pid]=t.stops[s.stop];
      caption=t.type+' · 第 '+(s.stop+1)+' / '+t.stops.length+' 站';
      const person=pid??t.person;
      content=heading(title(i),statusText(i))+'<p>'+esc(n)+'</p>'+btn('loc:'+i,'地点详情','ref')+
        (person?chip(person):'')+`<p class="aQuote">${esc(verse(k)?.[2]||'')}</p>${refBtn(k)}
        ${event?eventLink(byID.get(String(event))):eventsAt(k).slice(0,3).map(eventLink).join('')}
        ${s.tour===3?candidates():''}
        <div class="aControls">${btn('prev','上一站')+btn('play','播放')+btn('next','下一站')}</div>`;
    }else if(s.mode==='study'&&s.split){
      const [book,ch,vs]=splitRef(s.reading);
      caption=label(code(book,ch));
      content=`<div class="aControls">${ico('ch:-1','ChevronLeft','上一章')}${btn('edition',edition.title+icon('ArrowDownUp',15))}${ico('ch:1','ChevronRight','下一章')}</div>`+
        books[book-1][ch-1].map(([lo,hi,t])=>btn('verse:'+code(book,ch,lo),`<sup>${lo}</sup><span>${esc(t)}</span>`,'aVerse'+(lo<=vs&&vs<=hi?' active':''))).join('');
    }
    $('#aRight').hidden=!content;
    $('#aTitle').textContent=caption;
    $('#aContent').innerHTML=content;
    $('#aContent').scrollTop=0;
    const hit=$('.aVerse.active');
    if(hit)$('#aContent').scrollTop=Math.max(0,hit.offsetTop-100);
  }
  function update(refit=false){
    left();right();
    map.invalidateSize({animate:false});
    if(refit)fit();
    overlay();
    $('#aLegend').innerHTML=s.mode==='tour'?trip().type+' · 虚线为推测路径':s.periodOn?'历史范围示意 · '+period().name:'● 较确定　○ 推定或区域';
    $('#aRange').value=s.period;
    $$('#aEras button').forEach((el,j)=>el.classList.toggle('on',s.periodOn&&j===s.period));
    if(s.periodOn)$('#aEras .on')?.scrollIntoView({inline:'center',block:'nearest'});
    syncButtons();
  }
  function syncButtons(){
    const play=$('[data-at=playEra]');
    if(!play)return;
    play.title=clock&&s.mode==='history'?'暂停时间轴':'播放时间轴';
    play.setAttribute('aria-label',play.title);play.innerHTML=icon(clock&&s.mode==='history'?'Pause':'Play',16);
    $$('[data-at=play]').forEach(el=>el.textContent=clock?'暂停':'播放');
    $$('[data-at=prev]').forEach(el=>el.disabled=s.all||s.stop===0);
    $$('[data-at=next]').forEach(el=>el.disabled=!s.all&&s.stop===trip().stops.length-1);
    if(s.mode==='study'){
      const [book,ch]=splitRef(s.reading);
      $$('[data-at="ch:-1"]').forEach(el=>el.disabled=book===1&&ch===1);
      $$('[data-at="ch:1"]').forEach(el=>el.disabled=book===66&&ch===22);
    }
  }
  function halt(){clearInterval(clock);clock=null;syncButtons()}
  function station(j){
    s.stop=Math.max(0,Math.min(j,trip().stops.length-1));s.all=false;s.place=0;
    update();focus(trip().stops[s.stop][0],true);
    $('#aList .current')?.scrollIntoView({block:'nearest'});
  }
  function periodAt(j){
    s.mode='history';s.periodOn=true;s.place=0;s.period=Math.max(0,Math.min(9,j));
    update(true);$('#aList').scrollTop=0;
  }
  function play(history){
    if(clock){halt();return}
    if(history){
      periodAt(s.mode!=='history'||s.period===9?0:s.period);
    }else station(s.all||s.stop===trip().stops.length-1?0:s.stop);
    clock=setInterval(()=>{
      if(history){periodAt(s.period+1);if(s.period===9)halt()}
      else{station(s.stop+1);if(s.stop===trip().stops.length-1)halt()}
    },3400);
    syncButtons();
  }
  function topicLinks(book){
    const list=book>=2&&book<=5?[3]:[11,13,14].includes(book)?[0,2,1]:book>=40?[1,2]:[0,1,2,3];
    return '<div>'+list.map(j=>btn('topic:'+j,atlasTopics[j].title,'ref')).join('')+'</div>';
  }
  function showTopic(){
    const t=atlasTopics[s.topic],site=t.sites[s.section];
    const file=['assets/atlas/plan0.webp','assets/atlas/plan1.webp','assets/atlas/plan2.webp','assets/atlas/plan3.webp'][s.topic];
    modal(t.title,`<div class="aPlan"><img src="${file}" alt="${t.title}示意图">${t.sites.map(([name,x,y],i)=>`<button title="${name}" style="left:${x/6}%;top:${y/3.5}%" data-at="section:${i}" class="${i===s.section?'on':''}">${i+1}</button>`).join('')}</div>
      <div class="aSites">${t.sites.map(([name],j)=>btn('section:'+j,(j+1)+' '+name,j===s.section?'ref on':'ref')).join('')}</div>
      <p>${site[4]} ${refBtn(site[3])}</p><small>${t.when} · ${t.note}</small>`);
  }
  function layers(){
    modal('图层与设置',[
      ['modern','现代国界对照',s.modern],['periodOn','历史范围 · '+period().name,s.periodOn],
      ['en','英文地名',s.en],['anim','行程平移动画',s.anim]
    ].map(([k,t,on])=>`<label class="setting">${t}<input type="checkbox" data-layer="${k}" ${on?'checked':''}></label>`).join('')+
      btn('source','地形、地点与许可','link'));
  }
  function source(){
    modal('地图资料与范围',`<p>地形以现代高程为底，古代水位和海岸未逐期复原。地区阴影示意位置，范围线概略绘制。现代国界仅作地理参照。</p>
      <p>地点和经文索引采用 Theographic Bible Metadata（Robert Rouse 等，CC BY-SA 4.0），配合和合本专名整理。自动对齐的译名有待核实。行程选取经文中的主要站点，虚线为示意连接，无法据此确定实际路径。</p>
      <p>地形 · Mapzen Terrain Tiles，数据含 NASA SRTM 等。水系、海岸和现代国界 · Natural Earth 1:50m，公有领域。地图引擎 · Leaflet 1.9.4，BSD-2-Clause。</p>
      <p>地形来源及许可清单 · github.com/tilezen/joerd/blob/master/docs/attribution.md</p>
      <p>Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich.</p>`);
  }
  function handle(ev){
    const el=ev.target.closest('[data-at]');
    if(!el)return;
    const [a,b]=el.dataset.at.split(':');
    act(a,b);
  }
  popup.addEventListener('click',handle);
  popup.addEventListener('change',e=>{
    const key=e.target.dataset.layer;
    if(!key)return;
    s[key]=e.target.checked;update();
  });
  popup.addEventListener('close',()=>{if(page==='map')s.topic=-1});
  function act(cmd,value){
    if(cmd==='play'||cmd==='playEra')return play(cmd==='playEra');
    if(cmd!=='language')halt();
    const id=Number(value);
    if(cmd==='drawer')return $('.atlas').classList.toggle('drawerOpen');
    if(cmd==='more'){
      const y=$('#aList').scrollTop;s.limit+=60;left();$('#aList').scrollTop=y;return;
    }
    $('.atlas').classList.remove('drawerOpen');
    switch(cmd){
      case 'mode':
        s.mode=value;s.place=0;s.limit=36;s.query='';s.periodOn=value==='history';
        if(value==='tour')s.all=true;
        if(value==='study'){
          if(!s.reading)s.reading=prefs.key+(prefs.key%1000?0:1);
          s.split=true;
        }
        update(true);
        if(narrow()&&['topics','places','tour'].includes(value))$('.atlas').classList.add('drawerOpen');
        break;
      case 'in':map.zoomIn(.7);break;
      case 'out':map.zoomOut(.7);break;
      case 'fit':fit();break;
      case 'world':map.fitBounds([[23,10],[44,52]],{animate:false});break;
      case 'language':s.en=!s.en;update();break;
      case 'layers':layers();break;
      case 'source':source();break;
      case 'period':periodAt(id);break;
      case 'prevEra':periodAt(s.period-1);break;
      case 'nextEra':periodAt(s.period+1);break;
      case 'tour':
        s.mode='tour';s.stop=0;s.all=true;s.tour=id;s.periodOn=false;s.place=0;update(true);
        if(narrow())station(0);break;
      case 'overview':s.place=0;s.all=true;update(true);break;
      case 'station':station(id);break;
      case 'prev':station(s.stop-1);break;
      case 'next':station(s.all?0:s.stop+1);break;
      case 'hide':
        if(s.place)s.place=0;
        else if(s.mode==='tour')s.all=true;
        else s.split=false;
        update();break;
      case 'loc':{
        const y=$('#aList').scrollTop;s.place=id;update();$('#aList').scrollTop=y;
        if(pos(id))focus(id);
        if(id===855)map.fitBounds(atlasSinai,{padding:[60,50]});
        break;
      }
      case 'alt':
        s.alt=!!id;
        if(s.mode==='tour'&&s.tour===3)station(trip().stops.findIndex(([i])=>i===855));
        else{s.place=855;update();focus(855)}
        break;
      case 'refs':$('[data-at=refs]').outerHTML=places[s.place].refs.slice(48).map(k=>refBtn(k)).join('');break;
      case 'edition':
        useEdition(prefs.edition==='cus'?'cunp':'cus');save();update();break;
      case 'split':s.split=s.place?true:!s.split;s.place=0;update();break;
      case 'verse':
        s.reading=id;s.scope='verse';s.place=0;update(true);break;
      case 'ch':{
        let [book,ch]=splitRef(s.reading);ch+=id;
        if(ch>books[book-1].length){book++;ch=1}
        if(ch===0){book--;ch=books[book-1].length}
        s.reading=code(book,ch,1);s.place=0;readerRoute='';s.scope='chapter';update(true);break;
      }
      case 'backRead':
        if(readerRoute&&s.scope!=='verse'){readingTop=readerY;go(readerRoute)}
        else read(s.reading);break;
      case 'topic':s.topic=id;s.section=0;showTopic();break;
      case 'section':s.section=id;showTopic();break;
    }
  }
  return {enter,leave,open};
})();

