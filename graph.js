'use strict';
const adjacency=new Map(personIDs.map(p=>[p,[]]));
for(const [a,z,r] of edges){
  adjacency.get(a).push([z,r,true]);adjacency.get(z).push([a,r,false]);
}
const groups=[
  ['列祖家族',[2841,58,2473,1830,1348,616,2401,630,1216,682,1813,2386,1803,1751,1820,1710,463,2429,2741,1928,1206]],
  ['起初与洪水',[78,1231,533,13,2504,1191,1193,534,1885,730,1192,2042,1809,2210,2613,1359,726,914]],
  ['出埃及',[2108,1,2087,242,1645,3095,2431,2331,1727,537,593,1062,1795,387,1114]],
  ['大卫家族',[2450,519,903,994,2478,2469,1692,1327,416,2762,59,1617,2153,26,2973,97,2412]],
  ['耶稣与门徒',[905,1938,1715,1676,1152,2971,1677,717,2745,264,2344,2851,1971,1760,1939,1937,1812,1943,2365]],
  ['初代教会',[2479,1722,2740,2863,1679,1836,2745,1677,2347,2869,719,1941,905]],
  ['全部人物',null]
];
let groupIndex=0,chosen=0,zoom=1,tx=0,ty=0,moved=false,visibleIDs=[],pos=new Map();
let groupOnly=false;
const allIndex=groups.findIndex(([,members])=>members===null);
const overview=[905,1938,2745,1677,2479,1676,1715,717,1722,58,616,682,1751,1710,2108,1,1727,2469,994,2762,1131,975,2210,78,1231];
// Inclusive scripture keys for censuses, genealogies and lists of returnees.
// One narrative reference is enough to keep a person out of this category.
const registers=[
  [1005001,1005032],[1010001,1010032],[1011010,1011026],[1025012,1025018],
  [1036001,1036043],[1046008,1046027],[2001001,2001005],[2006014,2006025],
  [4001005,4001046],[4002003,4002034],[4003014,4003039],[4004034,4004049],
  [4007012,4007083],[4013004,4013016],[4026005,4026056],[4026058,4026062],
  [4034017,4034028],[8004018,8004022],[10023024,10023039],
  [13001001,13004008],[13004011,13004038],[13005001,13005017],[13006001,13007019],
  [13007030,13009044],[13011026,13011047],[13012001,13012037],[13023006,13027034],
  [15002001,15002067],[15008001,15008014],[15010018,15010044],
  [16007006,16007069],[16010001,16010027],[16011003,16012026],
  [40001001,40001017],[42003023,42003038]
];
const rosterOnly=new Set(personIDs.filter(id=>{
  const refs=people[id][3];
  return refs.length>0&&refs.every(k=>registers.some(([lo,hi])=>lo<=k&&k<=hi));
}));
const colors=['#367665','#b78046','#577da1','#916588','#7a874c'];
const explicit=r=>!['同一事件','同节提及','同章提及'].includes(r);
function asRelation(other,relation,outgoing){
  if(outgoing&&['父亲','母亲','养父'].includes(relation))return people[other][4]?'女儿':'儿子';
  const directional={师徒:['门徒','老师'],叔侄:['侄儿','叔父'],婆媳:['婆婆','儿媳'],传承:['继任者','前任'],膏立:['受膏者','膏立者'],施洗:['受洗者','施洗者'],创造:['受造者','创造者'],呼召:['蒙召者','呼召者']};
  return directional[relation]?.[outgoing?0:1]||relation;
}
const family=r=>['父亲','母亲','配偶','手足','养父','叔侄','婆媳'].includes(r);
const rank=r=>family(r)?0:explicit(r)?1:2;
function connections(id){
  return adjacency.get(id).slice().sort((a,b)=>rank(a[1])-rank(b[1]));
}
function relationList(id,all){
  const total=adjacency.get(id).length;
  const heading=groupOnly?`本组关系 · ${all.size} / ${total}`:`人物关系 · ${all.size}`;
  return `<h4>${heading}${groupOnly?'<button class="allRelations" data-do="showAll">全部关系'+icon('ChevronRight',14)+'</button>':''}</h4>
    <div class="relations" id="familyList">${Array.from(all,([x,r])=>`<button data-do="person:${x}" title="${esc(people[x][1])} · ${label(people[x][3][0])}">${pname(x)} <small>${r}</small></button>`).join('')||'<small>'+(groupOnly?'本组暂无直接关联':'暂无直接关联')+'</small>'}</div>`;
}
function profile(id,all){
  const [name,en,bio,refs]=people[id];
  const related=events.filter(e=>e.people.includes(id));
  const mentions=events.filter(e=>!e.people.includes(id)&&e.refs.some(([l,h])=>refs.some(k=>k>=l&&k<=h)));
  const excerpt=refs.find(k=>verse(k)[2].includes(name))||refs[0];
  return `<div class="who"><div><h2>${pname(id)}</h2><small>${translationNote(id)}${esc(en)}</small></div>${tool('clear','X','关闭人物介绍')}</div>
    <p>${bio?esc(bio):esc(verse(excerpt)[2])}</p>${refBtn(excerpt)}
    <button class="link" data-do="geo:person:${id}">${icon('Route',16)}人物足迹</button>
    <section id="relationPanel">${relationList(id,all)}</section>
    <h4>关联事件 · ${related.length+mentions.length}</h4>
    ${[...related,...mentions].map(e=>`<button class="related" data-do="event:${e.id}"><small>${eras[e.era]} · ${e.when}</small><span>${e.title}${icon('ChevronRight',15)}</span></button>`).join('')||'<small>暂无已编目的事件</small>'}
    <h4>经文出处 · ${refs.length}</h4><div class="relations">${refs.slice(0,200).map(k=>refBtn(k)).join('')}</div>`
}
function changeGroup(index){
  groupIndex=index;
  $('#group').value=String(index);
  drawGraph(chosen,!!chosen&&index!==allIndex);
}
function peopleDirectory(){
  modal('人物目录',`<div class="field">${icon('Search',17)}<input id="directoryFind" type="search" placeholder="搜索姓名" autocomplete="off"></div>
    <div class="seg" id="directoryFilter"><button>全部人物</button><button>名册与家谱</button></div>
    <div id="directoryPages"></div><div id="directoryEntries"></div>`);
  const input=$('#directoryFind'),filters=$$('#directoryFilter button');
  let onlyRegisters=false;
  const perPage=24;
  const show=(page=0)=>{
    const q=input.value.trim();
    const ids=(q?findPeople(q):personIDs).filter(p=>!onlyRegisters||rosterOnly.has(p));
    const count=Math.ceil(ids.length/perPage);
    filters.forEach((el,i)=>{el.classList.toggle('on',!!i===onlyRegisters);el.setAttribute('aria-pressed',!!i===onlyRegisters)});
    $('#directoryPages').innerHTML=`<small>共 ${ids.length} 人</small>${tool('dirPrev','ChevronLeft','上一页','',!page)}
      <small>${count?page+1:0} / ${count}</small>${tool('dirNext','ChevronRight','下一页','',page+1>=count)}`;
    $('#directoryPages button:first-of-type').onclick=()=>show(page-1);
    $('#directoryPages button:last-of-type').onclick=()=>show(page+1);
    const list=$('#directoryEntries');
    list.innerHTML=ids.slice(page*perPage,(page+1)*perPage).map(personHit).join('')||'<div class="empty">没有找到人物</div>';
    list.scrollTop=0;
  };
  filters.forEach((el,i)=>el.onclick=()=>{onlyRegisters=!!i;show()});
  input.oninput=()=>show();
  show();
}
function renderGraph(id=0){
  if(id&&id!==chosen&&groupIndex!==allIndex&&!groups[groupIndex][1].includes(id)){
    const index=groups.findIndex(([,ids])=>ids?.includes(id));
    if(index>=0)groupIndex=index;
  }
  root.innerHTML=`<section class="graph"><div class="bar"><h2>人物关系图</h2><div class="actions">
    <select id="group" aria-label="人物分组">${groups.map(([name],i)=>`<option value="${i}" ${i===groupIndex?'selected':''}>${name}</option>`).join('')}</select>
    <div class="field">${icon('Search',17)}<input id="find" placeholder="查找人物" autocomplete="off"></div></div></div>
    <div id="suggest"></div><div id="overviewBar" hidden><span>人物总览 · ${overview.length} 人</span>
    <button data-do="directory">${icon('BookOpen',16)}人物目录 · ${personIDs.length}${icon('ChevronRight',14)}</button></div>
    <div class="graphContent"><div id="canvas"><div id="world"></div>
    <div class="zoom">${tool('zoom:1','Plus','放大')}${tool('zoom:-1','Minus','缩小')}${tool('fit','Expand','适应画布')}${tool('center','LocateFixed','回到选中人物')}</div>
    <div class="legend"><span>亲属</span><span>其他关系</span><span>经文关联</span></div></div>
    <aside id="profile"></aside></div></section>`;
  $('#group').onchange=ev=>changeGroup(+ev.target.value);
  $('#find').oninput=ev=>{
    const q=ev.target.value.trim(),picks=findPeople(q);
    $('#suggest').innerHTML=q?(picks.slice(0,120).map(personHit).join('')||'<div class="empty">没有找到人物</div>'):'';
  };
  const canvas=$('#canvas');
  let drag;
  canvas.onpointerdown=e=>{
    moved=false;
    if(e.target.closest('button'))return;
    drag=[e.clientX-tx,e.clientY-ty,e.clientX,e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    if(Math.hypot(e.clientX-drag[2],e.clientY-drag[3])>4)moved=true;
    if(moved){tx=e.clientX-drag[0];ty=e.clientY-drag[1];transform()}
  };
  canvas.onpointerup=e=>{if(drag&&!moved)clearPerson();drag=null};
  canvas.onpointercancel=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();const r=canvas.getBoundingClientRect();scaleAt(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)};
  drawGraph(id,id===chosen&&groupOnly);
}
function transform(){$('#world').style.transform=`translate(${tx}px,${ty}px) scale(${zoom})`}
function scaleAt(f,x=$('#canvas').clientWidth/2,y=$('#canvas').clientHeight/2){
  const next=Math.max(.02,Math.min(3,zoom*f));
  tx=x-(x-tx)*next/zoom;ty=y-(y-ty)*next/zoom;zoom=next;transform()
}
// Keep each relationship attached to its endpoint. Compact screens use square
// rings so the eight innermost labels fit around the selected person.
function placeFocus(id,neighbors,context,compact){
  pos.clear();
  pos.set(id,[0,0,0]);
  let ring=1;
  function surround(ids){
    for(let i=0;i<ids.length;ring++){
      const count=Math.min(8*ring,ids.length-i);
      for(let k=0;k<count;k++){
        let x,y;
        if(compact){
          const slot=Math.round(k*8*ring/count),side=Math.floor(slot/(2*ring)),step=slot%(2*ring)-ring;
          x=[step,ring,-step,-ring][side]*138;
          y=[-ring,step,ring,-step][side]*104;
        }else{
          const angle=(k+(ring%2?0:.5))*2*Math.PI/count-Math.PI/2;
          x=Math.cos(angle)*ring*226;
          y=Math.sin(angle)*ring*152;
        }
        pos.set(ids[i++],[x,y,ring]);
      }
    }
  }
  surround(neighbors);
  surround(context);
}
function placeGraph(ids){
  pos.clear();
  if(groupIndex===0&&ids.length===21&&ids[0]===2841){
    const coords=[[504,55],[470,175],[280,175],[755,110],[700,206],[405,305],[593,305],[820,310],[264,422],[478,422],[665,422],[844,422],[854,270],[324,550],[457,550],[718,550],[875,550],[58,550],[191,550],[640,664],[794,664]];
    ids.forEach((p,i)=>pos.set(p,[...coords[i],i===0?0:i<5?1:i<8?2:i<13?3:i<19?4:5]));
    return;
  }
  let j=0,level=0;
  while(j<ids.length){
    const count=level===0?1:Math.min(ids.length-j,level*8);
    const radius=level*175;
    for(let k=0;k<count;k++){
      const theta=k*Math.PI*2/count-1.57+level*.42;
      pos.set(ids[j++],[Math.cos(theta)*radius*1.24,Math.sin(theta)*radius*.83,level]);
    }
    level++;
  }
}
let compactLayout=false;
function resizeGraph(){
  if(chosen&&compactLayout!==narrow())drawGraph(chosen,groupOnly);
  else fit(!!chosen);
}
function fit(center=false){
  const canvas=$('#canvas');
  if(!canvas||!pos.size)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const points=[...pos.values()];
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(center&&chosen){
    const rings=Math.min(compactLayout?1:2,Math.max(1,Math.ceil((Math.sqrt(1+$$('.node.near').length)-1)/2)));
    const width=(compactLayout?276:452)*rings+134;
    const height=(compactLayout?208:304)*rings+92;
    zoom=Math.min(1.1,Math.max(compactLayout?.63:.78,Math.min((w-16)/width,(h-70)/height)));
    tx=w/2;ty=(h-(compactLayout?40:52))/2;
  }else{
    zoom=Math.min(1.25,(w-20)/(x1-x0+188),(h-75)/(y1-y0+98));
    if(!chosen&&narrow()&&visibleIDs.length<100)zoom=Math.max(.63,zoom);
    tx=w/2-zoom*(x0+x1)/2;ty=h/2-zoom*(y0+y1)/2-23;
  }
  transform();
}
function focusPeople(id,home,restrict=false){
  const near=connections(id).filter(([p])=>!restrict||!home||home.includes(p));
  const relations=new Map(near.map(([p,r,out])=>[p,asRelation(p,r,out)]));
  const neighbors=[...relations.keys()];
  const background=home||[];
  const context=background.filter(p=>p!==id&&!relations.has(p));
  return {relations,neighbors,context};
}
function drawGraph(id=0,restrict=false){
  const samePerson=id===chosen&&!!$('#relationPanel');
  chosen=Number(id);
  compactLayout=narrow();
  const home=groups[groupIndex][1];
  groupOnly=!!(chosen&&home&&restrict);
  let relations=new Map();
  if(chosen){
    const focus=focusPeople(chosen,home,groupOnly);
    relations=focus.relations;
    placeFocus(chosen,focus.neighbors,focus.context,compactLayout);
    visibleIDs=[...pos.keys()];
  }else{
    visibleIDs=home||overview;
    placeGraph(visibleIDs);
  }
  if(samePerson)$('#relationPanel').innerHTML=relationList(chosen,relations);
  else{
    $('#profile').innerHTML=chosen?profile(chosen,relations):'';
    $('#profile').scrollTop=0;
  }
  $('#suggest').innerHTML='';$('#find').value='';
  $('#canvas').classList.toggle('hasFocus',!!chosen);
  $('#canvas').classList.toggle('dense',relations.size>24);
  $('#overviewBar').hidden=!!chosen||!!home;
  const connected=new Set(visibleIDs.filter(p=>adjacency.get(p).some(([q,r])=>pos.has(q)&&explicit(r))));
  let lines='',active='';
  for(const a of visibleIDs)for(const [b,r,outgoing] of adjacency.get(a)){
    if(!outgoing||!pos.has(b))continue;
    const hit=a===chosen||b===chosen;
    // During selection keep the background sparse and draw direct edges last.
    if(chosen&&!hit&&(relations.has(a)||relations.has(b)))continue;
    if(!hit&&!explicit(r)&&connected.has(a)&&connected.has(b))continue;
    const [x,y]=pos.get(a),[u,v]=pos.get(b);
    const other=a===chosen?b:a;
    const color=family(r)?'#689784':explicit(r)?'#bc8951':'#8e9eae';
    const description=hit?`${pname(chosen)}的${relations.get(other)} · ${pname(other)}`:`${pname(a)} · ${r} · ${pname(b)}`;
    const path=`<path class="edge ${hit?'hot':chosen?'dim':''} ${explicit(r)?'':'textual'}" ${hit?'data-other="'+other+'"':''} d="M${x} ${y} Q${(x+u)/2+(v-y)*.08} ${(y+v)/2} ${u} ${v}" stroke="${color}"><title>${description}</title></path>`;
    if(hit)active+=path;else lines+=path;
  }
  $('#world').innerHTML=`<svg width="1" height="1" class="links">${lines}${active}</svg>`+visibleIDs.map(p=>{
    const [x,y,i]=pos.get(p),relation=relations.get(p);
    const cls=p===chosen?'picked':relation?(rosterOnly.has(p)?'near register':'near'):chosen?'dim':'';
    const color=relation?(family(relation)||['儿子','女儿','侄儿','叔父','婆婆','儿媳'].includes(relation)?colors[0]:explicit(relation)?colors[1]:colors[2]):colors[i%colors.length];
    const tip=[pname(p),relation,esc(people[p][1]),label(people[p][3][0])].filter(Boolean).join(' · ');
    return `<button class="node ${cls}" style="left:${x}px;top:${y}px;--node:${color}" data-do="person:${p}" title="${tip}">${relation?'':'<i></i>'}${pname(p)}${relation?`<small>${relation}</small>`:''}</button>`
  }).join('');
  fit(!!chosen);
}
function clearPerson(){
  if(!chosen)return;
  drawGraph(0);replaceRoute('graph');
}

