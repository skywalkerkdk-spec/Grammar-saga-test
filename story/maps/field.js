// The embedded overview remains available even when the full map is offline.
window.showWorldOverview=function(position,targets=[],travel){
  const map=window.chapterFields.world;
  const dlg=document.createElement('dialog');
  dlg.className='c2-dialog c2-atlas';
  dlg.setAttribute('aria-label','그래머 대륙 전체 지도');
  const header=document.createElement('header');
  const close=document.createElement('button');
  close.type='button';close.className='btn-s';close.textContent='닫기';close.onclick=()=>dlg.close();
  header.append('그래머 대륙',close);
  const paper=document.createElement('div');
  const img=document.createElement('img');
  img.alt='그래머 대륙 월드맵';img.src=window.worldPreview||map.image;
  paper.append(img);
  dlg.append(header,paper);
  const mark=(p,label,cls)=>{
    const dot=document.createElement('span');
    dot.textContent=label;dot.className=cls;
    dot.style.left=(p[0]+.5)*100/map.tiles[0].length+'%';
    dot.style.top=(p[1]+.5)*100/map.tiles.length+'%';
    paper.append(dot);
  };
  if(position)mark(position,'현재 위치','here');
  else mark(map.points.d4,'신택스베리','here');
  if(travel){
    const select=document.createElement('select');
    select.setAttribute('aria-label','전체 지도 목적지');
    select.add(new Option('목적지를 골라 위치 확인',''));
    for(const t of targets)select.add(new Option(t.label,t.id));
    const go=document.createElement('button');
    go.className='btn-s';go.textContent='걸어가기';go.disabled=true;
    select.onchange=()=>{
      paper.querySelector('.there')?.remove();
      go.disabled=!select.value;
      if(select.value)mark(map.points[select.value],'목적지','there');
    };
    go.onclick=()=>{dlg.close();travel(select.value)};
    dlg.append(select,go);
  }
  dlg.onclose=()=>dlg.remove();
  document.body.append(dlg);dlg.showModal();
};
/* Walkable illustrated fields for Chapter II. Movement is local to the open map. */
window.openChapterField = function(container, map, hero, targets, options={}) {
  const live={};
  const directions=[[0,1],[-1,0],[1,0],[0,-1]];
  const keys=['ArrowDown','ArrowLeft','ArrowRight','ArrowUp'];
  const size=map.displaySize??map.tileSize??46;
  const duration=map.stepMs ?? ((map.tileSize ? map.tileSize * 4.5 : 155) / 0.7);
  const world=document.createElement('div');
  world.className='c2-field-world';
  world.style.width=map.tiles[0].length*size+'px';
  world.style.height=map.tiles.length*size+'px';
  const isWorld=map===window.chapterFields?.world&&!!map.image;
  if(isWorld&&window.worldPreview){
    world.style.backgroundImage='url("'+window.worldPreview+'")';
    const original=new Image();
    original.onload=()=>{world.style.backgroundImage='url("'+original.src+'")';};
    original.src=map.image+'?v=ui23';
  }else world.style.backgroundImage=`url(${map.image})`;
  if (map.displaySize) world.style.backgroundSize='100% 100%';
  const viewport=document.createElement('div');
  viewport.className='c2-field-viewport';
  viewport.append(world);
  const actor=document.createElement('div');
  actor.className='c2-field-hero';
  actor.style.backgroundImage=`url(story/maps/wk_${hero}_walk8.webp)`;
  world.append(actor);
  const controls=document.createElement('div');
  controls.className='c2-field-controls';
  const instructions=document.createElement('p');
  instructions.textContent='조이스틱을 밀거나, 길을 누르거나, 화면을 누른 채 끌어서 이동하세요.';
  const destinations=document.createElement('select');
  destinations.setAttribute('aria-label','탐험 목적지');
  destinations.add(new Option('목적지 선택',''));
  for (const target of targets) destinations.add(new Option(target.label,target.id));
  destinations.onchange=event=>{
    const target=targets.find(item=>item.id===destinations.value);
    if (target) moveTo(...live[target.id],target.id,event.detail);
    destinations.value='';
  };
  const zoomBar=document.createElement('div');
  zoomBar.className='c2-field-zoom';
  for (const [label,delta] of [['－ 축소',-.25],['＋ 확대',.25]]) {
    const b=document.createElement('button');
    b.type='button';b.className='btn-s';b.textContent=label;
    b.onclick=()=>setZoom(zoom+delta);
    zoomBar.append(b);
  }
  if (typeof G!=='undefined' && G.dev && window.c2Dev) {
    const dev=document.createElement('div');
    dev.className='c2-field-dev';
    const go=document.createElement('select');
    go.setAttribute('aria-label','개발자 이동');
    go.add(new Option('🛠️ 이동…',''));
    for (const [id,label] of window.c2Dev.places()) go.add(new Option(label,id));
    go.onchange=()=>{if (go.value) window.c2Dev.go(go.value);};
    const enc=document.createElement('button');
    enc.type='button';enc.className='btn-s';
    const paint=()=>{enc.textContent=window.c2Dev.encOn()?'⚔️ 적 조우 ON':'🚫 적 조우 OFF';};
    enc.onclick=()=>{window.c2Dev.toggleEnc();paint();};
    paint();
    const story=document.createElement('button');
    story.type='button';story.className='btn-s';
    const paintStory=()=>{story.textContent=window.c2Dev.storyOn()?'📖 스토리 진행 ON':'📖 스토리 진행 OFF';};
    story.onclick=()=>{window.c2Dev.toggleStory();paintStory();};
    paintStory();
    dev.append(go,enc,story);
    container.append(dev);
  }
  container.append(destinations,viewport,zoomBar,controls,instructions);
  let [x,y,initialFace]=options.position||map.spawn;
  if(isWorld){
    const overview=document.createElement('button');
    overview.type='button';overview.className='btn-s';overview.textContent='전체 지도';
    overview.onclick=()=>window.showWorldOverview([x,y],targets,id=>moveTo(...live[id],id));
    zoomBar.append(overview);
  }
  let face=initialFace??0;

  // ---- 주민 배치 검증: 주인공이 주민 칸에 올라가지 못하므로, 주민이 길목을 막아 다른 곳을 못 가게 만들지 않게 합니다 ----
  const isNpc=t=>!!(t.image||t.walk||t.caption);
  const keyOf=(a,b)=>a+','+b;
  function reach(sx,sy,blocked) {
    const seen=new Set([keyOf(sx,sy)]);
    const queue=[[sx,sy]];
    for (const [cx,cy] of queue) {
      for (const [dx,dy] of directions) {
        const nx=cx+dx,ny=cy+dy,k=keyOf(nx,ny);
        if (seen.has(k)||map.tiles[ny]?.[nx]!=='.'||blocked.has(k)) continue;
        seen.add(k);
        queue.push([nx,ny]);
      }
    }
    return seen;
  }
  const componentSize=new Map();
  function layoutOK(npcTiles,sx,sy) {
    const blocked=new Set(npcTiles.map(([a,b])=>keyOf(a,b)));
    blocked.delete(keyOf(sx,sy));
    const comp=componentSize.get(keyOf(sx,sy))||(()=>{const c=reach(sx,sy,new Set());componentSize.set(keyOf(sx,sy),c);return c;})();
    let blockedInside=0;
    for (const k of blocked) if (comp.has(k)) blockedInside++;
    const seen=reach(sx,sy,blocked);
    if (seen.size!==comp.size-blockedInside) return false;
    return npcTiles.every(([a,b])=>{
      for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) if ((dx||dy)&&seen.has(keyOf(a+dx,b+dy))) return true;
      return false;
    });
  }
  {
    const points={...map.points};
    const npcs=targets.filter(isNpc);
    const others=targets.filter(t=>!isNpc(t)).map(t=>points[t.id]);
    const placed=[];
    for (const t of npcs) {
      const home=points[t.id];
      const order=[];
      const seen=new Set([keyOf(...home)]);
      const queue=[home];
      for (const [cx,cy] of queue) {
        order.push([cx,cy]);
        for (const [dx,dy] of directions) {
          const nx=cx+dx,ny=cy+dy;
          if (seen.has(keyOf(nx,ny))||map.tiles[ny]?.[nx]!=='.') continue;
          seen.add(keyOf(nx,ny));queue.push([nx,ny]);
        }
        if (order.length>80) break;
      }
      const taken=new Set([...placed,...others,[x,y]].map(([a,b])=>keyOf(a,b)));
      const pick=order.find(c=>!taken.has(keyOf(...c))&&layoutOK([...placed,c],x,y));
      const chosen=pick||home;
      points[t.id]=chosen;
      placed.push(chosen);
    }
    map={...map,points};
  }
  const canStand=(id,nx,ny,pending=[])=>{
    const tiles=targets.filter(t=>isNpc(t)&&t.id!==id).map(t=>live[t.id]||map.points[t.id]);
    return layoutOK([...tiles,...pending,[nx,ny]],x,y);
  };
  let segment=null;
  let route=[];
  // Keep only the destination. A rebuilt field must use its own pins and callbacks.
  let trip=null;
  let held=null;
  let requested=null;
  const pressedKeys=[];
  let frame=0;
  let began=null;

  function floor(x,y) {
    return map.tiles[y]?.[x]==='.';
  }

  // 주인공은 주민·표지가 서 있는 칸에는 들어가지 않습니다(옆 칸까지 가서 말을 겁니다).
  function walkable(x,y) {
    if (!floor(x,y)) return false;
    for (const id in live) if (live[id][0]===x && live[id][1]===y) return false;
    return true;
  }

  let zoom=window.__c2FieldZoom||1,lastPaint=null;
  function setZoom(value) {
    zoom=Math.min(2.6,Math.max(.6,value));
    window.__c2FieldZoom=zoom;
    world.style.zoom=zoom;
    if (lastPaint) paint(...lastPaint);
  }
  function paint(px,py,step) {
    const left=(px+.5)*size;
    const top=(py+.72)*size;
    actor.style.left=left+'px';
    actor.style.top=top+'px';
    actor.style.zIndex=String(10+Math.floor(py*10));
    actor.style.backgroundPosition=`${step/7*100}% ${face/3*100}%`;
    lastPaint=[px,py,step];
    viewport.scrollLeft=left*zoom-viewport.clientWidth/2;
    viewport.scrollTop=top*zoom-viewport.clientHeight/2;
  }

  function schedule() {
    if (!frame) frame=requestAnimationFrame(tick);
  }

  function tick(now) {
    frame=0;
    if (!world.isConnected) return;
    let start=now;
    if (segment && now<segment.start+duration && requested!==null) {
      const current=segment.returning ? 3-segment.direction : segment.direction;
      const reverse=3-current;
      if (requested===reverse) {
        const elapsed=Math.max(0,Math.min(duration,now-segment.start));
        segment.start=now-(duration-elapsed);
        segment.returning=!segment.returning;
        face=requested;
        requested=null;
      } else if (requested===current) requested=null;
    }
    if (segment && now>=segment.start+duration) {
      const completed=!segment.returning;
      if (completed) {x=segment.x;y=segment.y;}
      start=Math.max(now-30,segment.start+duration);
      segment=null;
      if (completed && options.onStep) {
        const paused=trip;
        if (options.onStep([x,y,face],paused,()=>{
          if (paused && trip===paused && world.isConnected) schedule();
        })) return;
      }
    }
    if (!segment) {
      const queued=requested??route.shift();
      let direction=queued??held?.direction;
      if (held?.token===stick && direction===held.direction && fallback!==null) {
        const [dx,dy]=directions[direction];
        if (!walkable(x+dx,y+dy)) direction=fallback;
      }
      requested=null;
      if (direction!==undefined) {
        const [dx,dy]=directions[direction];
        face=direction;
        if (walkable(x+dx,y+dy)) {
          segment={x:x+dx,y:y+dy,start,direction,returning:false};
          began??=start;
        }
      }
    }
    if (segment) {
      const progress=(now-segment.start)/duration;
      const t=segment.returning ? 1-progress : progress;
      paint(x+(segment.x-x)*t,y+(segment.y-y)*t,Math.floor((now-began)/(map.walkCycleMs?map.walkCycleMs/8:29))%8);
      schedule();
    } else {
      began=null;
      paint(x,y,2);
      const reached=trip;
      trip=null;
      if(reached?.id!=null){
        const target=targets.find(t=>t.id===reached.id);
        const ddx=reached.tx-x,ddy=reached.ty-y;
        if(ddx||ddy) face=Math.abs(ddx)>=Math.abs(ddy) ? (ddx<0?1:2) : (ddy<0?3:0);
        paint(x,y,2);
        target?.action(reached.detail);
      }
    }
  }

  function moveTo(tx,ty,id=null,detail) {
    const action=id!=null;
    const distanceLimit=action || !walkable(tx,ty) ? 1 : 0;
    const start=segment && !segment.returning ? {x:segment.x,y:segment.y} : {x,y};
    const queue=[{...start,path:[]}];
    const seen=new Set([start.x+','+start.y]);
    for (const current of queue) {
      const distance=action ? Math.max(Math.abs(current.x-tx),Math.abs(current.y-ty)) : Math.abs(current.x-tx)+Math.abs(current.y-ty);
      if (distance<=distanceLimit) {
        route=current.path;
        held=requested=null;
        trip={tx,ty,id,detail};
        schedule();
        return;
      }
      directions.forEach(([dx,dy],direction)=>{
        const nx=current.x+dx,ny=current.y+dy,key=nx+','+ny;
        if (!walkable(nx,ny)||seen.has(key)) return;
        seen.add(key);
        queue.push({x:nx,y:ny,path:[...current.path,direction]});
      });
    }
  }

  function move(direction,token) {
    route=[];
    trip=null;
    held=token ? {direction,token} : null;
    requested=direction;
    schedule();
  }

  function control(label,action) {
    const el=document.createElement('button');
    el.type='button';
    el.className='btn-s';
    el.textContent=label;
    el.onclick=action;
    return el;
  }

  const pins={};
  for (const target of targets) {
    const [tx,ty]=map.points[target.id];
    live[target.id]=[tx,ty];
    const pin=control('',()=>moveTo(...live[target.id],target.id));
    pins[target.id]=pin;
    pin.classList.add('c2-field-pin');
    pin.setAttribute('aria-label',target.label);
    pin.style.left=(tx+.5)*size+'px';
    pin.style.top=(ty+.72)*size+'px';
    pin.style.zIndex=String(10+ty*10);
    if (target.caption) pin.classList.add('c2-field-extra');
    if (target.art) pin.append(target.art());
    if (target.image) {
      const sprite=document.createElement('img');
      sprite.src=target.image;
      sprite.alt='';
      pin.append(sprite);
    }
    const label=document.createElement('span');
    if(target.job)label.append(Object.assign(document.createElement('small'),{textContent:target.job}));
    label.append(target.caption||target.label);
    pin.append(label);
    world.append(pin);
  }

  window.ChapterNpcWalk?.start({world,size,targets,live,pins,map,walkable,canStand,hero:()=>({x,y,target:segment?[segment.x,segment.y]:null})});
  const stick=control('',()=>{});
  stick.className='c2-field-stick';
  stick.setAttribute('aria-label','이동 조이스틱');
  const knob=document.createElement('span');
  knob.className='c2-field-knob';
  knob.setAttribute('aria-hidden','true');
  stick.append(knob);
  let pointer=null;
  let fallback=null;
  function aim(event) {
    const box=stick.getBoundingClientRect();
    const dx=event.clientX-box.left-box.width/2;
    const dy=event.clientY-box.top-box.height/2;
    const distance=Math.hypot(dx,dy);
    if (distance<9) {
      if (held?.token===stick) {held=null;requested=null;}
      fallback=null;
      knob.style.transform='';
      return;
    }
    const scale=Math.min(1,27/distance);
    knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
    const horizontal=dx<0?1:2;
    const vertical=dy<0?3:0;
    const horizontalFirst=Math.abs(dx)>Math.abs(dy);
    const direction=horizontalFirst?horizontal:vertical;
    fallback=Math.min(Math.abs(dx),Math.abs(dy))>=distance*.35 ? (horizontalFirst?vertical:horizontal) : null;
    if (held?.token!==stick || held.direction!==direction) move(direction,stick);
    else schedule();
  }
  stick.onpointerdown=event=>{
    if (event.button!==0 || pointer!==null) return;
    pointer=event.pointerId;
    stick.setPointerCapture(pointer);
    aim(event);
  };
  stick.onpointermove=event=>{if (event.pointerId===pointer) aim(event);};
  const release=event=>{
    if (event.pointerId!==pointer) return;
    pointer=null;
    if (held?.token===stick) held=null;
    fallback=null;
    knob.style.transform='';
  };
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=release;
  controls.append(stick);
  const interact=control('상호작용',()=>{
    const reach=item=>{const [tx,ty]=live[item.id]||map.points[item.id];return Math.max(Math.abs(x-tx),Math.abs(y-ty));};
    const target=targets.filter(item=>reach(item)<=1).sort((a,b)=>reach(a)-reach(b))[0];
    if (target && !segment) target.action();
  });
  interact.className='c2-field-act';
  interact.innerHTML='<span aria-hidden="true">✋</span><small>상호작용</small>';
  controls.append(interact);
  container.onkeydown=event=>{
    const direction=keys.indexOf(event.key);
    if (direction<0 || event.target===destinations) return;
    event.preventDefault();
    if (event.repeat || pressedKeys.includes(event.key)) return;
    pressedKeys.push(event.key);
    move(direction,event.key);
  };
  container.onkeyup=event=>{
    const index=pressedKeys.indexOf(event.key);
    if (index>=0) pressedKeys.splice(index,1);
    if (held?.token!==event.key) return;
    const previous=pressedKeys.at(-1);
    if (previous) move(keys.indexOf(previous),previous);
    else held=null;
  };
  container.onfocusout=event=>{
    if (!container.contains(event.relatedTarget)) {
      held=null;
      pressedKeys.length=0;
    }
  };
  // Press and hold on the map, then drag: the hero walks toward the finger like the joystick.
  let dragId=null,dragStart=null,dragging=false,dragSkipClick=false,dragTimer=0,lastPoint=null;
  viewport.style.touchAction='none';
  const steer=event=>{
    const box=actor.getBoundingClientRect();
    const dx=event.clientX-(box.left+box.width/2);
    const dy=event.clientY-(box.top+box.height/2);
    if (Math.hypot(dx,dy)<size*.6) {
      if (held?.token===viewport) {held=null;requested=null;}
      return;
    }
    const horizontalFirst=Math.abs(dx)>Math.abs(dy);
    const direction=horizontalFirst?(dx<0?1:2):(dy<0?3:0);
    if (held?.token!==viewport || held.direction!==direction) move(direction,viewport);
  };
  const beginDrag=()=>{dragging=true;dragSkipClick=true;if (lastPoint) steer(lastPoint);};
  viewport.addEventListener('pointerdown',event=>{
    if (event.button!==0 || dragId!==null || (event.target!==world && event.target!==actor)) return;
    dragId=event.pointerId;dragStart=[event.clientX,event.clientY];dragging=false;dragSkipClick=false;lastPoint=event;
    dragTimer=setTimeout(beginDrag,220);
  });
  viewport.addEventListener('pointermove',event=>{
    if (event.pointerId!==dragId) return;
    lastPoint=event;
    if (!dragging && Math.hypot(event.clientX-dragStart[0],event.clientY-dragStart[1])>10) {clearTimeout(dragTimer);beginDrag();}
    if (dragging) steer(event);
  });
  const endDrag=event=>{
    if (event.pointerId!==dragId) return;
    clearTimeout(dragTimer);dragId=null;dragging=false;
    if (held?.token===viewport) held=null;
    setTimeout(()=>{dragSkipClick=false;},0);
  };
  viewport.addEventListener('pointerup',endDrag);
  viewport.addEventListener('pointercancel',endDrag);
  world.onclick=event=>{
    if (dragSkipClick) {dragSkipClick=false;return;}
    if (event.target!==world) return;
    const box=world.getBoundingClientRect();
    moveTo(Math.floor((event.clientX-box.left)/(size*zoom)),Math.floor((event.clientY-box.top)/(size*zoom)));
  };
  // 두 손가락 핀치로 확대·축소, 컴퓨터는 Ctrl+휠
  const touches=new Map();let pinchBase=null;
  viewport.addEventListener('pointerdown',event=>{
    touches.set(event.pointerId,[event.clientX,event.clientY]);
    if (touches.size===2) {
      const [a,b]=[...touches.values()];
      pinchBase=[Math.hypot(a[0]-b[0],a[1]-b[1]),zoom];
      clearTimeout(dragTimer);dragId=null;dragging=false;dragSkipClick=true;
      if (held?.token===viewport) {held=null;requested=null;}
    }
  },true);
  viewport.addEventListener('pointermove',event=>{
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId,[event.clientX,event.clientY]);
    if (touches.size===2 && pinchBase) {
      const [a,b]=[...touches.values()];
      const dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (pinchBase[0]>10) setZoom(pinchBase[1]*dist/pinchBase[0]);
    }
  },true);
  const liftTouch=event=>{touches.delete(event.pointerId);if (touches.size<2) pinchBase=null;};
  viewport.addEventListener('pointerup',liftTouch,true);
  viewport.addEventListener('pointercancel',liftTouch,true);
  viewport.addEventListener('wheel',event=>{
    if (!event.ctrlKey) return;
    event.preventDefault();
    setZoom(zoom*(event.deltaY<0?1.1:.9));
  },{passive:false});
  world.style.zoom=zoom;
  const resume=options.resumeTrip;
  if(resume){
    if(resume.id==null) moveTo(resume.tx,resume.ty);
    else if(live[resume.id]) moveTo(...live[resume.id],resume.id,resume.detail);
  }
  schedule();
};
