/* Chapter II uses the live town and clear records from index.html. */
(() => {
  'use strict';

  const modes = { literal:'직독직해', english:'영어 전용' };
  const preferencesKey = 'grammar-saga.chapter2.dialogue';
  let story;
  let naming;
  let episodes = new Map();
  let specialQuests = new Map();
  let specialPalette;
  let libraryData;
  let expansion;
  let serialReading;
  let chapterWorld;
  const hideoutDungeons=new Map();
  let dataReady=false;
  let dialogue;
  let reading = {mode:'literal', color:true, slash:true};
  try {
    const saved = JSON.parse(localStorage.getItem(preferencesKey) || '{}');
    if (Object.hasOwn(modes,saved.mode)) reading.mode=saved.mode;
    for (const key of ['color','slash']) if (typeof saved[key] === 'boolean') reading[key]=saved[key];
  } catch {}

  function displayName(english,korean) {
    return english ? english+' · '+korean : korean;
  }

  const titleFor=episode=>displayName(episode.title_en,episode.title);
  const townFor=episode=>{
    const site=window.chapterFields?.world?.sites?.[episode.id+'_t'];
    return site?.kind==='T'?displayName(site.en,site.ko):displayName(episode.town_en,episode.town);
  };

  function node(tag, value, className) {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (className) el.className = className;
    return el;
  }

  function button(label, action) {
    const el=node('button',label,'btn-s');
    el.type='button';
    el.addEventListener('click',action);
    return el;
  }

  function persistReading() {
    try { localStorage.setItem(preferencesKey,JSON.stringify(reading)); } catch {}
  }

  function closeDialogue() {
    window.speechSynthesis?.cancel();
    dialogue.close();
    dialogue.remove();
    dialogue=null;
  }

  function modeSelect() {
    const select=node('select');
    select.setAttribute('aria-label','대화 표시 모드');
    for (const [key,label] of Object.entries(modes)) select.add(new Option(label,key,key===reading.mode,key===reading.mode));
    return select;
  }

  function dialogueSettings(back) {
    const body=worldPanel('대화 설정',back,'닫기');
    const note=node('p','대화 표시 방식을 고르세요. 선택은 이 기기에 저장됩니다.');
    const rows=node('div',undefined,'c2-actions');
    const info=node('p','');
    info.setAttribute('role','status');
    const descriptions={literal:'영어를 먼저 읽고 회색 칸을 누르면 같은 색으로 짝지은 우리말 해석을 볼 수 있어요.',english:'영어 문장만 보여 줍니다.'};
    const refresh=()=>{
      for (const el of rows.querySelectorAll('[data-mode]')) el.setAttribute('aria-pressed',String(el.dataset.mode===reading.mode));
      const colorButton=rows.querySelector('[data-setting="color"]');
      colorButton.setAttribute('aria-pressed',String(reading.color));
      colorButton.disabled=reading.mode!=='literal';
      info.textContent=descriptions[reading.mode];
    };
    for (const [key,label] of Object.entries(modes)) {
      const choice=button(label,()=>{reading.mode=key;persistReading();refresh();});
      choice.dataset.mode=key;
      rows.append(choice);
    }
    const color=button('색상',()=>{reading.color=!reading.color;persistReading();refresh();});
    color.dataset.setting='color';
    rows.append(color);
    body.append(note,rows,info);
    refresh();
  }

  let nameRules=null;
  const nameRule=()=>{
    const chips=window.C2_NAME_CHIPS;
    if(!chips)return null;
    return nameRules ||= {
      en:new RegExp('\\b('+chips.en.join('|')+')\\b','g'),
      ko:new RegExp('('+chips.ko.join('|')+')(?=이에요|이야|이란|이라|이다|예요|에게|한테|[이가은는을를의과와도만에께아야]|[^가-힣]|$)','g'),
    };
  };
  // Put a box around people's names so they stand out inside dialogue.
  function withNames(parent,text,language) {
    const rule=nameRule()?.[language];
    if(!rule||!text){parent.append(text||'');return;}
    let last=0;
    for(const match of text.matchAll(rule)) {
      if(match.index>last)parent.append(text.slice(last,match.index));
      parent.append(node('span',match[0],'c2-name'));
      last=match.index+match[0].length;
    }
    if(last<text.length)parent.append(text.slice(last));
  }

  // Quest reward: update the save, play the fanfare and show what the player received.
  function grantQuestReward(reward,next) {
    let en,ko;
    if(reward.cry){
      SV.cry=(SV.cry||0)+reward.cry;
      en=reward.cry+' gems.';ko='💎 '+reward.cry+'개를';
    } else if(reward.stone){
      SV.stone=(SV.stone||0)+reward.stone;
      en='an upgrade stone.';ko='⚒️ 강화석 '+reward.stone+'개를';
    } else if(reward.pot&&POT[reward.pot]){
      SV.pot=SV.pot||{};SV.pot[reward.pot]=(SV.pot[reward.pot]||0)+1;
      en='a '+({hs:'small healing potion.',hm:'medium healing potion.',hl:'large healing potion.',cure:'cure potion.',rev:'revival potion.'}[reward.pot]);
      ko=POT[reward.pot].ic+' '+POT[reward.pot].nm+' 1개를';
    } else {next();return;}
    saveNow();
    try{sfx('fanfare');setTimeout(()=>sfx('coins'),450);}catch{}
    const full='Quest complete! You received '+en;
    show('퀘스트 보상',[{
      speaker:'이야기',speaker_en:'Narrator',speakerId:'Narrator',
      en:full,ko:'퀘스트 완료! '+ko+' 받았다.',
      chunks:[{en:full,ko:'퀘스트 완료! '+ko+' 받았다.'}],
      direct_chunks:[{en:'Quest complete!',ko:'퀘스트 완료!'},{en:'You received',ko:'너는 받았다'},{en:en,ko:ko}],
    }],next,null,{dock:true,skip:false,confirm:true,questTitle:'퀘스트 완료'});
  }

  // A standalone sentence (e.g. a quiz question) that follows the reading mode, colors and slashes.
  function chunkedLine(chunks,language,fallback) {
    const p=node('p',undefined,'c2-line');
    p.lang=language;
    if(reading.mode==='literal'&&chunks?.length) {
      const palette=story.palette;
      chunks.forEach((chunk,i)=>{
        if(i)p.append(' ');
        const span=node('span');
        withNames(span,chunk[language],language);
        if(reading.color)span.style.color=palette[i%palette.length];
        p.append(span);
      });
    } else withNames(p,fallback,language);
    return p;
  }

  // The concealed text stays outside the live region until explicitly requested.
  function translationCover(translation,opened,onChange){
    const cover=node('button',undefined,'c2-translation');
    cover.type='button';
    const label=node('span','한글 해석 보기','c2-reveal-label');
    const hide=node('span','다시 가리기','c2-reveal-hide');
    function paint(){
      cover.setAttribute('aria-expanded',String(opened));
      if(opened)cover.replaceChildren(translation,hide);
      else cover.replaceChildren(label);
    }
    cover.addEventListener('click',()=>{
      opened=!opened;
      onChange(opened);
      paint();
    });
    paint();
    return cover;
  }

  function show(title, lines, done, back, options = {}) {
    const docked=!!(options.field||options.dock);
    const field=docked ? dialogue : null;
    if (!field && dialogue?.open) closeDialogue();
    dialogue=node('dialog',undefined,docked?'c2-dialog c2-field-dialogue':'c2-dialog');
    if(docked&&options.questTitle)dialogue.classList.add('c2-quest-dialogue');
    dialogue.setAttribute('aria-label',docked ? displayName(lines[0].speaker_en,lines[0].speaker) : title);
    document.body.append(dialogue);
    let index=0;
    const dismiss=()=>{
      closeDialogue();
      if (field?.open) dialogue=field;
    };
    const finish=() => { dismiss(); done?.(); back?.(); };
    const leave=() => { dismiss(); (options.cancel||back)?.(); };
    dialogue.addEventListener('cancel', event => {
      event.preventDefault();
      if (docked && index===lines.length-1) finish();
      else leave();
    });
    if (docked) dialogue.addEventListener('click',event=>{
      if (event.target!==event.currentTarget) return;
      const {left,right,top,bottom}=event.currentTarget.getBoundingClientRect();
      if (event.clientX>=left && event.clientX<=right && event.clientY>=top && event.clientY<=bottom) return;
      if (index===lines.length-1) finish();
      else leave();
    });
    const section=node('div',undefined,'c2-body');
    dialogue.append(section);
    const speech = window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function';

    let translatedLine=null;
    function renderLine() {
      const line=lines[index];
      if(translatedLine!==index)translatedLine=null;
      options.onLine?.(index);
      const mode=reading.mode;
      const controls=node('div',undefined,'c2-actions');
      for (const [key,label] of [['color','색상']]) {
        const toggle=button(label,()=>{
          reading[key]=!reading[key];persistReading();renderLine();
          section.querySelector('[data-setting="'+key+'"]').focus();
        });
        toggle.dataset.setting=key;
        toggle.setAttribute('aria-pressed',String(reading[key]));
        toggle.disabled=mode!=='literal'&&!line.phrases;
        controls.append(toggle);
      }
      const content=node('div',undefined,'c2-lines');
      content.setAttribute('aria-live','polite');
      const speaker=node('strong',line.speakerName||displayName(line.speaker_en,line.speaker),'c2-speaker-name');
      if (docked||companionIds[line.speakerId]||companionIds[line.speaker_en]) {
        const partyKey=companionIds[line.speakerId]||companionIds[line.speaker_en];
        const isHero=!!(line.partyMember||partyKey);
        const header=node('div',undefined,'c2-field-speaker'+(isHero?' is-hero':''));
        const atlas=atlasFor(line.speakerId);
        const source=line.portrait || (partyKey ? (NBUST[partyKey] || (partyKey==='pet'?'face_modi.jpg':'mp_'+(isRpgM()?rhero():lhero())+'.webp'))
          : line.speakerId==='Narrator' ? null
          : atlas?.front?.ready ? atlas.front.sheet
          : options.field);
        if (source) {
          const portrait=node('img');
          const art=/art\/npc\/sprites\/(npc_[\w]+)\.webp$/.exec(source);
          portrait.src=art?'art/npc/face/'+art[1]+'.webp':source;
          portrait.alt=line.portrait?line.speaker:'';
          if(source==='art/fragment.webp')Object.assign(portrait.style,{objectFit:'cover',objectPosition:'top',transform:'scale(1.85)',transformOrigin:'57% 3%'});
          const frame=node('div',undefined,'c2-speaker-photo'+(art?' is-art':'')+(isHero?' is-hero-photo':''));
          if(line.portrait||partyKey)frame.classList.add('sb-portrait',isHero?'sb-party':'sb-local');
          frame.append(portrait);
          header.append(frame);
        }
        const identity=node('div',undefined,'c2-speaker-identity');
        identity.append(node('span',options.questTitle?'퀘스트 대화':'일반 대화','c2-talk-label'));
        if(options.questTitle)identity.append(node('span',options.questTitle,'c2-dialogue-quest-title'));
        // job label is shown on the map only
        identity.append(speaker);
        header.append(identity);
        content.append(header);
      } else content.append(speaker);
      const languages=mode==='english' ? ['en'] : ['en','ko'];
      for (const language of languages) {
        const p=node(language==='ko'?'span':'p',undefined,'c2-line');
        p.lang=language;
        if(line.phrases){
          const palette=story?.palette||['#F5CF83','#91C9FF','#9CE0AD','#D4B5FA','#F4A9B9'];
          line.phrases[language].forEach(({text,key},i)=>{
            if(i)p.append(' ');
            const span=node('span',text);
            if(reading.color)span.style.color=palette[key%palette.length];
            p.append(span);
          });
        }else if (mode==='literal') (line.direct_chunks||line.chunks).forEach((chunk,i)=>{
          if (i) p.append(' ');
          const span=node('span');
          withNames(span,chunk[language],language);
          if (reading.color) span.style.color=(options.palette||story.palette)[i%(options.palette||story.palette).length];
          p.append(span);
        });
        else withNames(p,line[language],language);
        if(language==='ko'){
          content.append(translationCover(p,translatedLine===index,open=>{translatedLine=open?index:null;}));
        }else content.append(p);
      }
      const actions=node('div',undefined,'c2-actions');
      const audio=button('영어 듣기',()=>{
        window.speechSynthesis.cancel();
        const utterance=new SpeechSynthesisUtterance(line.en);
        utterance.lang='en-US';
        window.speechSynthesis.speak(utterance);
      });
      audio.disabled=!speech;
      const previous=button('이전',()=>{index--;window.speechSynthesis?.cancel();renderLine();section.querySelector('[data-advance]').focus();});
      previous.disabled=index===0;
      const advance=button(index===lines.length-1?(docked&&!options.confirm?'닫기':'완료'):'다음',()=>{
        if (index===lines.length-1) finish();
        else {index++;window.speechSynthesis?.cancel();renderLine();section.querySelector('[data-advance]').focus();}
      });
      advance.dataset.advance='';
      actions.append(audio);
      if (!docked || lines.length>1) actions.append(previous);
      if(line.responses){
        line.responses.forEach(([label,reply],i)=>{
          const choice=button(label,()=>{reply();advance.click();});
          if(!i)choice.dataset.advance='';
          if(line.responses.length>2)choice.classList.add('sb-option');
          actions.append(choice);
        });
      }else actions.append(advance);
      if (options.skip!==false) actions.append(button('건너뛰기',finish));
      if (!docked || options.confirm || index<lines.length-1) actions.append(button('닫기',leave));
      if (docked) section.replaceChildren(content,controls,actions);
      else section.replaceChildren(node('h2',title),node('p',`${index+1} / ${lines.length}`),controls,content,actions);
      if (options.nextHint && index===lines.length-1) {
        const hint=node('p',options.nextHint,'c2-next-step');
        hint.setAttribute('aria-label','다음 이야기 안내');
        actions.before(hint);
      }
      if (options.art?.image) {
        const art=node('img',undefined,'c2-scene-art');
        art.alt='';
        art.src=options.art.image;
        controls.before(art);
      } else if (options.art?.mon) {
        const art=node('div',undefined,'c2-portrait');
        art.innerHTML=sp(options.art.mon,'','MON');
        controls.before(art);
        fill(art);
      }
    }
    renderLine();
    dialogue.showModal();
  }

  function progress() {
    return SV.chapter2 || {episodes:{}, seenEvents:{}};
  }

  function episodeState(id) {
    return progress().episodes?.[id] || {};
  }

  function update(id, changes) {
    const state=SV.chapter2 ||= {episodes:{}, seenEvents:{}};
    if (id) {
      const item=(state.episodes ||= {})[id] ||= {accepted:false,rewardClaimed:false,registered:false,seenEvents:{}};
      Object.assign(item,changes);
    } else Object.assign(state.seenEvents ||= {},changes);
    saveNow();
  }

  function rememberEpisode(id, event) {
    update(id,{seenEvents:{...episodeState(id).seenEvents,[event]:true}});
  }

  function registeredCount() {
    return [...episodes.keys()].filter(id=>episodeState(id).registered).length;
  }

  function hubPanel(title, back) {
    closeDialogueIfOpen();
    dialogue=node('dialog',undefined,'c2-dialog');
    dialogue.setAttribute('aria-label',title);
    const body=node('div',undefined,'c2-body');
    const leave=back || closeDialogue;
    dialogue.append(body);
    dialogue.addEventListener('cancel',event=>{event.preventDefault();leave();});
    document.body.append(dialogue);
    body.append(node('h2',title),button(back?'대도서관으로':'닫기',leave));
    dialogue.showModal();
    return body;
  }

  function conversationMenu(npc) {
    const field=dialogue;
    dialogue=node('dialog',undefined,'c2-dialog c2-field-dialogue c2-talk-menu');
    dialogue.setAttribute('aria-label',npc.en+' 대화 선택');
    const body=node('div',undefined,'c2-body');
    const close=()=>{
      closeDialogue();
      if(field?.open)dialogue=field;
    };
    const title=node('h2',npc.name,'c2-speaker-name');
    // job label is shown on the map only
    body.append(title,button('닫기',close));
    dialogue.append(body);
    dialogue.addEventListener('cancel',event=>{event.preventDefault();close();});
    document.body.append(dialogue);
    dialogue.showModal();
    return {body,close};
  }

  function worldProgress() {
    const world=SV.chapter2World ||= {version:1};
    world.flags ||= {};
    return world;
  }

  function worldFlag(id) {
    if (id==='sanctuary_of_silence_cleared') {
      return !!finaleDungeon && twCleared(finaleDungeon.id);
    }
    return !!worldProgress().flags?.[id];
  }

  function worldPanel(title,back,backLabel) {
    const body=hubPanel(title,back);
    if (backLabel) body.querySelector('button').textContent=backLabel;
    return body;
  }

  function saveWorld() {
    saveNow();
    try {
      return JSON.stringify(JSON.parse(lsg('sg_save_'+G.name)||'{}').chapter2World)===JSON.stringify(SV.chapter2World);
    } catch { return false; }
  }

  async function loadSerialReading() {
    const catalogues=await Promise.all([
      'LIBRARY_SERIAL_BOOKS','LIBRARY_SERIAL_EXPANSION_A','LIBRARY_SERIAL_EXPANSION_B',
    ].map(file=>loadData('story/'+file+'.json')));
    serialReading=window.createChapterReading({
      node,button,show,chunkedLine,library,panel:worldPanel,chapter:worldProgress,pages:registeredCount,
      recovered:twCleared,flag:worldFlag,save:saveWorld,player:()=>G.name,
      townName:id=>townFor(episodes.get(id)),
      field:(body,map,targets)=>window.openChapterField(body,map,isRpgM()?rhero():lhero(),targets),
    },catalogues);
  }

  async function loadChapterWorld() {
    const files=['TOWN_NETWORK','TOWN_EVENTS','TOWN_UNIQUE_EVENTS','TOWN_RELATIONSHIP_STORIES',
      'REGIONAL_STORIES_REVISED','RESIDENT_DAILY_DIALOGUE','DEMON_ARMY_INTRIGUE','DEMON_ARMY_RESOLUTIONS',
      'DEMON_ARMY_MAIN_ARC','COMPANION_AND_OFFICER_DEPTH','BOOK_SECRETS_AND_MERCHANTS',
      'CHAPTER2_CLOSURE_AND_EXPLORATION','CHAPTER2_FINAL_EXPANSION','CHAPTER2_REVIEW_AND_COMPANIONS','ROUTE_QUESTS','SYNTAXBURY_QUESTS'];
    const data=Object.fromEntries(await Promise.all(files.map(async key=>[key,await loadData('story/'+key+'.json')])));
    chapterWorld=window.createChapterWorld({
      node,button,show,chunkedLine,panel:worldPanel,save:saveWorld,reward:grantQuestReward,state:worldProgress,flag:worldFlag,
      recovered:twCleared,available:id=>mappedTown(id)&&wmUnlocked(id),visit:visitTown,shuffle,pages:registeredCount,
      speakerName:key=>naming.characters[key]||Object.values(naming.characters).find(name=>name.en===key)||
        (key==='Subject'?{en:G.name,ko:'모험가'}:null),
      townName:id=>id==='library'?'그래머 대도서관':(id==='sb'||id==='g2')?'Syntaxbury · 신택스베리':townFor(episodes.get(id)),
      companion:key=>{
        const unit=companionIds[key];
        return unit==='tank'||(unit==='pet'?!!PETS[SV.pet]:DUNGEONS.some(d=>twCleared(d.id)&&d.need?.includes(unit)));
      },
      volumeRead:id=>!!worldProgress().reading?.read?.[id],startHideout,
      field:(body,map,targets)=>window.openChapterField(body,map,isRpgM()?rhero():lhero(),targets),
      koreanVisible:()=>reading.mode!=='english',conversationMenu,portraitFor:extraPortrait,
      dungeonCleared:id=>(SV.cleared||[]).includes(id)||(SV.rcleared||[]).includes(id),
      enterDungeon:id=>{
        const dg=DUNGEONS.find(item=>item.id===id);
        if(!dg)return;
        closeDialogueIfOpen();
        G.dg=dg;G.mates=dg.need.slice();G.pets=1;G.rpg=false;G.clearPaid=false;G.fails=0;G.scr='formed';render();
      },
      monsterArt:townId=>{
        const mon=GRMAP[townId]?.boss?.mon;
        if(!mon)return null;
        const portrait=node('div',undefined,'c2-field-monster');
        portrait.innerHTML=sp(mon,'','MON');fill(portrait);return portrait;
      },
    },data);
    registerHideouts(data.CHAPTER2_FINAL_EXPANSION.lairs);
  }

  function library() {
    const title=libraryData ? displayName(libraryData.name_en,libraryData.name_ko) : '그래머 대도서관';
    const body=hubPanel(title);
    const seen=progress().seenEvents || {};
    const librarian=displayName(story.library_intro[0].speaker_en,'대사서 렉시온');
    body.append(node('p',librarian+' · 그라마티카 등록 '+registeredCount()+' / 18'));
    if (seen.finaleTitle && expansion) body.append(node('p',displayName(expansion.finale.reward.title_en,expansion.finale.reward.title_ko)));
    const menu=node('div',undefined,'c2-actions');
    menu.append(button(seen.intro?'오프닝 다시 보기':'Chapter II 오프닝',()=>show('The Lost Pages',story.intro,()=>update(null,{intro:true}),library)),
      button(seen.library?'렉시온 대화 다시 보기':'렉시온과 대화',()=>show(librarian,story.library_intro,()=>update(null,{library:true}),library)));
    for (const room of libraryData?.rooms || []) menu.append(button(displayName(room.en,room.ko),()=>libraryRoom(room.id)));
    if (serialReading) menu.append(button('대도서관 열람실',serialReading.readingRoom));
    body.append(menu);
  }

  function libraryLine(entry) {
    return {...entry,speaker:'대사서 렉시온',speaker_en:'Lexion',ko:entry.ko_direct};
  }

  function visitTown(id) {
    closeDialogue();
    if(id==='g2'||id==='sb'){syntaxburyField();return;}
    if(mappedTown(id))twOpen(id);
  }

  function libraryRoom(id) {
    const room=libraryData.rooms.find(item=>item.id===id);
    const body=hubPanel(displayName(room.en,room.ko),library);
    const back=()=>libraryRoom(id);
    const read=(title,lines)=>show(title,lines.map(libraryLine),null,back,{palette:libraryData.palette,gloss:'direct'});
    if (id==='grammatica') {
      body.append(node('p','그라마티카 등록 '+registeredCount()+' / 18'));
      const pending=libraryData.pages.filter(page=>episodeState(page.town_id).rewardClaimed && !episodeState(page.town_id).registered);
      if (pending.length) body.append(button('가져온 페이지 모두 등록',()=>{
        for (const page of pending) update(page.town_id,{registered:true});
        back();
      }));
      const pages=node('ol');
      for (const page of libraryData.pages) {
        const episode=episodes.get(page.town_id);
        const saved=episodeState(page.town_id);
        const item=node('li',displayName(page.en,page.ko)+' · '+(saved.registered?'등록됨':saved.rewardClaimed?'등록 가능':'미수집'));
        if (saved.registered) item.append(' ',button('회복 기록 보기',()=>show(displayName(page.en,page.ko),[episode.completion],null,back)));
        else if (saved.rewardClaimed) item.append(' ',button('등록',()=>{update(page.town_id,{registered:true});back();}));
        if(mappedTown(episode.id))item.append(' ',button(townFor(episode)+' 방문',()=>visitTown(episode.id)));
        else if(twCleared(episode.id)&&!saved.rewardClaimed)item.append(' ',button('던전 회복 기록과 보상 받기',()=>{
          show(titleFor(episode),[episode.completion],()=>{
            if(!episodeState(episode.id).rewardClaimed)update(episode.id,{accepted:true,rewardClaimed:true});
            back();
          });
        }));
        pages.append(item);
      }
      body.append(pages);
    } else if (id==='grammar') {
      const list=node('div',undefined,'c2-actions');
      function openTopic(item) {
        const topic=hubPanel(item.title_ko,back);
        topic.querySelector('button').textContent='문법 자료실로';
        topic.append(node('p',item.rule_ko),
          button('이중 언어 예문',()=>show(item.title_ko,item.examples.map(libraryLine),null,()=>openTopic(item),{palette:libraryData.palette,gloss:'direct'})));
        const field=taskField({question_en:item.review.question_en,question_ko:''});
        const feedback=feedbackBox();
        const choices=node('div',undefined,'c2-actions');
        item.review.options.forEach((option,i)=>choices.append(button(option,()=>{
          feedback.textContent=i===item.review.correct_index ? item.review.feedback_ko : '다시 골라 보세요.';
        })));
        field.append(choices,feedback);
        topic.append(field);
      }
      for (const item of libraryData.grammar) list.append(button(item.title_ko,()=>openTopic(item)));
      body.append(list);
    } else if (id==='world') {
      for (const item of libraryData.world) {
        const entry=node('details');
        entry.append(node('summary',displayName(item.name_en,item.name_ko)),node('p',item.grammar+' · '+item.quest_en));
        const residents=node('ul');
        for (const resident of item.residents) residents.append(node('li',displayName(resident.en,resident.ko)));
        entry.append(residents);
        if (SV.town?.[item.town_id]?.b || SV.town?.[item.town_id]?.h || twCleared(item.town_id)) {
          const premise=specialQuests.get(item.town_id)?.premise_ko;
          if (premise) entry.append(node('p',premise));
        }
        if(mappedTown(item.town_id))entry.append(button('마을 방문',()=>visitTown(item.town_id)));
        body.append(entry);
      }
    } else if (id==='monsters') {
      for (const item of libraryData.monsters) {
        const entry=node('details');
        const episode=episodes.get(item.town_id);
        entry.append(node('summary',townFor(episode)+' · '+(twCleared(item.town_id)?displayName(item.boss_en,item.boss_ko):'미확인')));
        if (twCleared(item.town_id)) {
          const live=GRMAP[item.town_id];
          const portrait=node('div',undefined,'c2-portrait');
          portrait.innerHTML=sp(live.boss.mon,'','MON');
          fill(portrait);
          const stats=estats(RT[item.town_id],true);
          entry.append(portrait,node('p',`RPG 보스 기본 능력치 · 체력 ${stats.hp} · 공격력 ${stats.atk}`),
            node('p','등장 몬스터 · '+live.mons.map(key=>MNAME[key]||key).join(', ')));
        } else entry.append(node('p','기존 던전을 클리어하면 기록이 열립니다.'));
        body.append(entry);
      }
    } else if (id==='journal') {
      body.append(button('특별 퀘스트 일지',()=>specialJournal(undefined,back)));
      if (serialReading) body.append(button('모험가의 수첩',()=>serialReading.notebook(back)));
      if (chapterWorld) body.append(button('이야기 일지',()=>chapterWorld.journal(back)));
      for (const companion of expansion?.companions || []) {
        const seen=episodeState(companion.quest.town_id).seenEvents?.['companion:'+companion.character_key];
        body.append(node('p',displayName(companion.character_key,companion.name_ko)+' · '+(seen?companion.quest.title_en:'동료 기록 미발견')));
      }
    } else if (id==='secret') {
      const count=registeredCount();
      const seen=progress().seenEvents || {};
      const eligible=libraryData.secrets.filter(record=>count>=record.registered_pages).sort((a,b)=>a.registered_pages-b.registered_pages);
      const next=eligible.find(record=>!seen['milestone'+record.milestone_ref]);
      for (const record of libraryData.secrets) {
        const title=displayName(record.title_en,record.title_ko);
        const key='milestone'+record.milestone_ref;
        if (seen[key] && count>=record.registered_pages) body.append(button(title+' 다시 보기',()=>read(title,[record.record])));
        else if (record===next) body.append(button(title,()=>show(title,story.milestones[record.milestone_ref],()=>update(null,{[key]:true}),back)));
        else body.append(node('p',record.registered_pages+' / 18 · 기록 잠김'));
      }
      if (twCleared(libraryData.optional_nova_card.source_dungeon)) {
        body.append(button('노바의 대출 카드 · 비밀 기록',()=>read('노바의 대출 카드',[libraryData.optional_nova_card.bonus_record])));
      }
      if (count===18 && expansion) {
        body.append(button('Sanctuary of Silence · 침묵의 성역',()=>startFinale(back)));
        if (seen.finaleEnding) body.append(button('Chapter II 엔딩 다시 보기',()=>showEnding(back)),
          node('p','다음 이야기 · '+expansion.finale.next_chapter.title_en));
      }
    }
  }

  function closeDialogueIfOpen() {
    if (dialogue?.open) closeDialogue();
  }

  const meadowId='g1';
  const drawEncounterDistance=()=>6+Math.floor(Math.random()*6);

  function originalResidentIdentity(resident) {
    const en=resident.name_en||resident.name;
    const boundary=en.lastIndexOf(' ');
    const job=en.slice(0,boundary);
    const label=boundary>0?window.C2_JOB_LABEL(job):'';
    return label?{name:en.slice(boundary+1),job:label}:{name:en};
  }

  function townDialogue(episode,resident,portrait,refresh) {
    if(episode.id==='tn'&&resident.index===0&&tnStep()==='bakery'){tnStory(refresh);return;}
    if(episode.id==='tn'&&resident.index===2&&tnStep()==='tick'){tnStory(refresh);return;}
    if(episode.id==='tn'&&resident.index===3&&letterPending()){
      const arc=SV.sbArc;
      show('내일 찍힌 소인',[
        sbLine('나','Are you Will?|We found this letter in Syntaxbury.', '1:윌 씨세요?|2:신택스베리에서 이 편지를 찾았어요.'),
        sbLine('우체부 윌','That’s my postmark.|But look at the date!', '1:제가 찍는 소인이 맞아요.|2:그런데 날짜를 보세요!'),
        sbLine('버벨라','Tomorrow?|How did it get here today?', '1:내일이라고요?|2:그런데 어떻게 오늘 여기 도착했죠?'),
        sbLine('우체부 윌','This seal will open tomorrow.|At least, I hope so.', '1:이 봉인은 내일 풀릴 거예요.|2:그래야 할 텐데요.'),
        sbLine('나','Why?|What happened?', '1:왜요?|2:무슨 일이 있었나요?'),
        sbLine('우체부 윌','Yesterday I delivered Pasty’s cake.|Today Preston says|he still needs flour!', '1:어제 패스티의 케이크를 배달했거든요.|2:그런데 오늘 프레스턴이|3:아직 밀가루가 필요하대요!'),
        sbLine('버벨라','Two cakes for one birthday?|Let’s ask Preston at the bakery.', '1:생일 한 번에 케이크가 두 개라고요?|2:빵집에 가서 프레스턴에게 물어봐요.')
      ],()=>{
        arc.letterDelivered=true;
        if(!episodeState('tn').accepted)update('tn',{accepted:true});
        saveNow();
        refresh?.();
      },null,{dock:true,questTitle:'내일 찍힌 소인',confirm:true,skip:false});
      return;
    }
    const recovered=twCleared(episode.id)||SV.town?.[episode.id]?.q?.[resident.index];
    const identity=originalResidentIdentity(resident);
    const line=recovered?resident.after_recovery:resident.before_problem;
    show(titleFor(episode),[{...line,speakerName:identity.name,speakerJob:identity.job}],()=>{
      if (!episodeState(episode.id).accepted) update(episode.id,{accepted:true});
      rememberEpisode(episode.id,`resident-${resident.index}-${recovered?'after':'before'}`);
    },undefined,{skip:false,field:portrait,dock:true});
  }

  function activeMeadow() {
    const state=G.c2Meadow;
    if (!state || state.rpg!==isRpgM()) return null;
    if (state.pending) return state;
    const run=state.rpg ? G.rp : G.run?.[0];
    return run?.c2Meadow===state ? state : null;
  }

  function meadowIndex(state) {
    return state.rpg ? G.rp.ei : G.ei;
  }

  function meadowEnemies(state) {
    return state.rpg ? G.rp.en : G.run;
  }

  function meadowRemaining(state) {
    if (!state || state.pending) return null;
    return meadowEnemies(state).slice(meadowIndex(state)).filter(enemy=>!enemy.boss).length;
  }

  function saveMeadow(state) {
    // RPG's standard run saver only runs in its battle screen.
    if (state.rpg) {
      const screen=G.scr;
      G.scr='rbattle';
      try {rpgSaveRun();} finally {G.scr=screen;}
    } else saveRun();
  }

  function beginMeadowFight(position, guardian) {
    const state=activeMeadow();
    if (guardian && (!state || meadowRemaining(state)!==0)) return false;
    closeDialogue();
    if (state) {
      state.position=position;
      state.onField=false;
      state.lastFight=meadowIndex(state);
      state.steps=drawEncounterDistance();
      G.scr=state.rpg?'rbattle':'battle';
      saveMeadow(state);
      render();
      return true;
    }
    const rpg=isRpgM();
    G.c2Meadow={rpg,pending:true,onField:false,lastFight:0,position,steps:drawEncounterDistance()};
    G.tw=null;
    const dungeon=DUNGEONS.find(d=>d.id===meadowId);
    if (rpg) rpgStart(dungeon);
    else {
      G.dg=dungeon;
      G.mates=dungeon.need.slice();
      G.pets=1;
      G.clearPaid=false;
      G.fails=0;
      G.scr='formed';
      render();
    }
    return true;
  }

  // 새 NPC 그림(art/npc)이 검사를 통과해 등록되어 있으면 그것을 쓰고, 없으면 기존 그림으로 대체합니다.
  function npcArt(episode,index) {
    return window.NPC_ATLAS?.[`${episode.id}_o${index}`]||null;
  }
  const artFront=e=>e?.front?.ready?e.front.sheet:null;
  const artWalk=e=>e?.walk?.ready?e.walk:null;

  function residentTargets(episode,portraitFor) {
    return episode.residents.map(resident=>{
      const art=npcArt(episode,resident.index);
      const image=artFront(art)||portraitFor(resident.index);
      const identity=originalResidentIdentity(resident);
      return {
        id:'npc'+resident.index,
        label:displayName(resident.name_en,resident.name),
        image,caption:identity.name,job:identity.job,
        walk:artWalk(art),
        action:()=>townDialogue(episode,resident,image),
      };
    });
  }

  function openTownField(episode) {
    if(!episode||!mappedTown(episode.id))return;
    const map=window.chapterFields?.villages?.[episode.id];
    if(map)villageField(episode,map);
  }

  function townTravel(current,back) {
    const list=worldPanel('다른 마을로 이동',back,'현재 마을로');
    for(const episode of episodes.values()){
      if(episode.id===current.id||!mappedTown(episode.id))continue;
      const access=wmUnlocked(episode.id);
      const entry=button(townFor(episode)+(access?'':' · 잠김'),()=>{
        if(!wmUnlocked(episode.id))return;
        closeDialogue();
        twOpen(episode.id);
        openTownField(episode);
      });
      entry.disabled=!access;
      list.append(entry);
    }
  }

  function townFieldActions(body,episode,back) {
    const actions=node('div',undefined,'c2-actions');
    if(chapterWorld)actions.append(button('다른 주민 만나기',()=>chapterWorld.town(episode.id,back)));
    actions.append(button('다른 마을로 이동',()=>townTravel(episode,back)),button('대화 설정',()=>dialogueSettings(back)));
    body.append(actions);
  }

  function showTownGuidance(body,episode) {
    const guide=chapterWorld?.guidance();
    if(!guide||!(mappedTown(guide.town)||['sb','g2','library'].includes(guide.town)))return;
    const notice=node('div',undefined,'c2-next-step');
    notice.append(node('strong',guide.title),node('p',guide.text));
    if(guide.locked)notice.append(node('p','이 마을을 개방하면 계속할 수 있어요.'));
    else if(guide.town===episode.id&&guide.npcId){
      notice.append(button('다음 주민에게 가기',()=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        if(!select)return;
        select.value=guide.npcId;
        select.dispatchEvent(new CustomEvent('change',{detail:{guide:true}}));
      }));
    }else if(guide.town==='library'){
      notice.append(button('대도서관으로',library));
    }else if(guide.town!==episode.id){
      const target=episodes.get(guide.town);
      if(target&&mappedTown(target.id))notice.append(button('다음 마을로 이동',()=>{
        if(!wmUnlocked(target.id))return;
        closeDialogue();twOpen(target.id);openTownField(target);
      }));
    }else notice.append(button('이야기 이어가기',()=>chapterWorld.town(episode.id,()=>openTownField(episode))));
    body.append(notice);
  }

  const AGENT_PORTRAIT={g1:'sj-1',g2:'ps-1',tn:'pf-2',md:'cp-1',rp:'rs-3',ps:'rs-1',pf:'pc-2',rv:'pc-0',pc:'ng-1',sj:'pn-1',cp:'pf-0',pn:'cp-2',ot:'sx-1',iv:'ot-2',pe:'rp-3',ng:'sx-2',rs:'sx-0',sx:'cp-3'};
  // Black Hand agents borrow a resident's art so they match the rest of the map (same sprite and walk sheet).
  function atlasFor(id) {
    const atlas=window.NPC_ATLAS;
    if (!atlas) return null;
    if (id && !atlas[id] && String(id).endsWith('_agent')) {
      const borrowed=AGENT_PORTRAIT[id.split('_')[0]];
      if (borrowed) atlas[id]=atlas[borrowed.replace('-','_o')]||atlas[id];
    }
    return atlas[id]||null;
  }
  function extraPortrait(id) {
    if (id.endsWith('_agent') && AGENT_PORTRAIT[id.split('_')[0]]) return 'story/maps/villages/'+AGENT_PORTRAIT[id.split('_')[0]]+'.webp';
    const [town,,number]=id.split('_');
    const portraits=['tn-0','g2-0','pf-0','sx-1','rp-2','ps-0','sj-1','ng-0','rs-0','cp-1','iv-1','ot-0','md-3','pe-0','pn-0','rv-0'];
    const available=portraits.filter(name=>!name.startsWith(town+'-'));
    return 'story/maps/villages/'+available[number?Number(number)-1:10]+'.webp';
  }

  function townResidentsOnMap(episode,map,targets,back) {
    if(!chapterWorld)return {map,targets};
    const points={...map.points};
    const choices=[];
    for(const [y,row] of map.tiles.entries())for(const [x,tile] of [...row].entries()){
      if(tile==='.' && [[0,1],[1,0],[0,-1],[-1,0]].filter(([dx,dy])=>map.tiles[y+dy]?.[x+dx]==='.').length>=2) choices.push([x,y]);
    }
    const residents=chapterWorld.residentsForTown(episode.id);
    const extras=[];
    // Keep existing actors and exits in place. Spread new actors across open ground.
    for(const npc of residents){
      const occupied=[map.spawn,...Object.values(points)];
      const distance=([x,y])=>Math.min(...occupied.map(([a,b])=>Math.hypot(x-a,y-b)));
      const point=choices.reduce((best,tile)=>distance(tile)>distance(best)?tile:best,choices[0]);
      if(!point||distance(point)===0)throw new Error('No resident placement for '+npc.id);
      points[npc.id]=point;
      const art=atlasFor(npc.id);
      const image=artFront(art)||extraPortrait(npc.id);
      extras.push({id:npc.id,label:npc.en+' · '+npc.ko,caption:npc.name,job:npc.job,image,walk:artWalk(art),
        action:detail=>chapterWorld.meetResident(npc.id,image,back,!!detail?.guide)});
    }
    return {map:{...map,points},targets:[...targets,...extras]};
  }

  // 마을·초원 걷기 화면: 지도를 전체 화면으로 쓰고, 마을 이름·이어질 의뢰·메뉴는 눌러서 여는 창에 담습니다.
  function fullscreenField(body,title,guided) {
    body.parentElement.classList.add('c2-fullfield');
    const info=node('div',undefined,'c2-field-info');
    info.hidden=true;
    const parts=[...body.querySelectorAll(':scope > .c2-actions, :scope > .c2-next-step')];
    info.append(node('h3',title),...parts,button('닫기',()=>{info.hidden=true;}));
    const toggle=button('📋 '+title,()=>{info.hidden=!info.hidden;});
    toggle.className='btn-s c2-field-infobtn';
    if (guided && parts.some(part=>part.classList.contains('c2-next-step'))) toggle.classList.add('has-news');
    body.append(toggle,info);
  }

  function villageField(episode,map) {
    const tense=episode.id==='tn'&&!!tnGoal();
    const leave=()=>{closeDialogueIfOpen();G.scr='dsel';render();overworldField();};
    const body=hubPanel(townFor(episode),tense?leave:closeDialogue);
    body.querySelector('button').textContent=tense?'월드맵으로 나가기':'마을 이야기로';
    townFieldActions(body,episode,()=>villageField(episode,map));
    const notice=node('div',undefined,'c2-next-step');
    let birthday;
    function refresh(){
      notice.replaceChildren();
      const step=tnStep();
      const goal=tnGoal();
      const toggle=body.querySelector('.c2-field-infobtn');
      if(toggle)toggle.textContent=goal?'📜 '+goal:'📋 '+townFor(episode);
      if(!goal)return;
      notice.append(node('strong',goal));
      const walk=id=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        if(!select)return;
        body.querySelector('.c2-field-info').hidden=true;
        select.value=id;select.dispatchEvent(new CustomEvent('change'));
      };
      const route=(label,action)=>notice.append(button(label,action));
      if(step==='will')route('우체부 윌에게 걸어가기',()=>walk('npc3'));
      if(step==='bakery')route('제빵사 프레스턴에게 걸어가기',()=>walk('npc0'));
      if(step==='meadow')route('비 초원으로 걸어가기',()=>overworldField('g1'));
      if(step==='cave')route('퀘스천 동굴로 걸어가기',()=>overworldField('g2'));
      if(step==='ribbon'||step==='flour')route('배송 사건 이어보기',()=>{body.querySelector('.c2-field-info').hidden=true;tnStory(refresh);});
      if(step==='tick')route('시계 할아버지 틱에게 걸어가기',()=>walk('npc2'));
      if(step==='plain')route('텐스 평원으로 걸어가기',()=>overworldField('tn'));
      if(step==='return')route('생일 종소리 다시 듣기',()=>{body.querySelector('.c2-field-info').hidden=true;tnStory(refresh,birthday);});
      if(step==='done'&&mappedTown('md'))route('모달밸리로 걸어가기',()=>overworldField('md_t'));
    }
    if(tense){
      if(SV.sbWalkBack&&tnReturning())delete SV.sbWalkBack;
      SV.sbArc.visitedTensefield=true;saveNow();
      body.append(notice);
    }else showTownGuidance(body,episode);
    const targets=residentTargets(episode,index=>`story/maps/villages/${episode.id}-${index}.webp`);
    if(tense)for(const target of targets){
      const resident=episode.residents.find(r=>'npc'+r.index===target.id);
      target.action=()=>townDialogue(episode,resident,target.image,refresh);
      if(resident.index===0||resident.index===2||resident.index===3)target.walk=null;
    }
    if (map.exits?.length) {
      const note=node('p','');
      note.setAttribute('role','status');
      body.append(note);
      map.exits.forEach((exit,index)=>targets.push({id:exit.id,label:exit.label,action:()=>{
        if (index===0) leave();
        else if(!chapterWorld?.openRoute(episode.id,exit.id,()=>villageField(episode,map)))
          note.textContent=exit.label+'은(는) 아직 갈 일이 없는 길입니다. 마을 사람들에게 의뢰를 받아 보세요.';
      }}));
    }
    fullscreenField(body,townFor(episode),true);
    if(tense)refresh();
    const layout=townResidentsOnMap(episode,map,targets,()=>villageField(episode,map));
    const positions=G.c2VillagePositions ||= {};
    if(tense&&tnStep()==='return')positions.tn=[98,74,0];
    window.openChapterField(body,layout.map,isRpgM()?rhero():lhero(),layout.targets,{
      position:positions[episode.id],
      onStep(position){positions[episode.id]=position;},
    });
    if(tense&&tnStep()==='return'){
      birthday=sbDirector(body,map,7);
      tnStory(refresh,birthday);
    }else if(tense&&tnReturning())tnStory(refresh);
  }

  // ---- 신택스베리(서쪽 왕국 시장 마을): 길드·상점·대장간·물약 가게가 있는 걷기 마을 ----
  // Syntaxbury: only a completed town scene releases the next dungeon.
  // Stages 0–6 use Syntaxbury's square. Stage 7 uses Tensefield's clock lane.
  // Scene actors have no collision and never replace an interactive resident.
  function sbDirector(body,map,stage){
    const world=body.querySelector('.c2-field-world');
    if(!world)return null;
    const vendor=(stage===3||stage===4)&&world.querySelector('.sb-vendor')?.closest?.('button');
    const view=world.parentElement, size=map.displaySize;
    const [centerX,centerY]=stage===7?[98,74]:[47,38];
    const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const scene=node('div',undefined,'sb-scene');
    const decor=node('div',undefined,'sb-decor');
    for(const layer of [decor,scene]){
      layer.setAttribute('aria-hidden','true');
      world.append(layer);
    }
    const put=(el,x,y)=>{
      el.style.left=(x+.5)*size+'px';
      el.style.top=(y+.72)*size+'px';
    };
    function prop(layer,kind,x,y){
      const el=node('div',undefined,'sb-prop sb-'+kind);
      put(el,x,y);layer.append(el);return el;
    }
    // Each cue specifies a line, a sprite or prop, and the start/end of a shot.
    const cues=[
      [[0,'g1_o1',45,41,45,38,'!'],[1,'cart',48,43,48,36,'…']],
      [[0,'g1_o0',46,34,46,37],[0,'g1_o1',45,41,45,37,'!'],[2,'curse',46,37,46,37]],
      [[0,'g1_o0',46,37,46,37],[0,'g1_o1',45,37,45,37],[2,'ps_o2',49,43,49,38,'!']],
      [[0,'ps_o1',48,42,48,37],[1,'crate',46,40,46,38,'?'],[2,'tn_o3',45,34,45,37]],
      [[0,'ps_o1',45,40,45,37],[2,'crystal',49,37,49,37],[3,'burst',49,37,49,37,'!']],
      [[0,'g1_o1',45,42,45,37],[1,'cart',46,42,46,37],[3,'g2_o0',49,34,49,38,'!']],
      [[0,'g1_o1',45,42,45,37,'!'],[1,'cart',46,42,46,37],[3,'g2_extra_4',49,34,49,38,'!']],
      [[0,'tn_o1',94,81,94,74,'…'],[1,'tn_o2',102,81,102,74],[6,'tn_o3',98,81,98,78,'!']]
    ][stage];
    let raf=0,active=false,origin,previous=-1;
    function frame(el,a,p,walking){
      const [,key,x,y,u,v]=a;
      const walk=atlasFor(key)?.walk;
      put(el,x+(u-x)*p,y+(v-y)*p);
      if(walk){
        const row=walking?(v<y?3:0):(u<centerX?2:1);
        const col=walking?Math.floor(p*Math.abs(v-y)*2)%walk.cols:walk.idle;
        el.style.backgroundPosition=(100*col/(walk.cols-1))+'% '+(100*row/3)+'%';
      }
    }
    function cue(index){
      if(index===previous)return;
      if(!active){
        const actor=world.querySelector('.c2-field-hero');
        const zoom=Number(world.style.zoom)||1;
        origin=actor&&actor.style.left?[view.scrollLeft,view.scrollTop]:
          [(map.spawn[0]+.5)*size*zoom-view.clientWidth/2,(map.spawn[1]+.72)*size*zoom-view.clientHeight/2];
        active=true;
        if(stage===5){
          world.classList.add('sb-dusk');
          for(const x of [43,45,49,51])for(const y of [35,40,45])prop(decor,'light',x,y);
        }
        if(vendor)vendor.style.visibility='hidden';
        body.classList.add('sb-playing');
      }
      cancelAnimationFrame(raf);
      scene.replaceChildren();
      if(stage===7){
        decor.replaceChildren();
        world.classList.add('sb-dusk');
        if(index>=1)for(const x of [91,105])for(const y of [74,78])prop(decor,'light',x,y);
        if(index===1&&previous<index&&typeof sfx==='function')sfx('bell');
        if(index===4&&previous<index&&typeof sfx==='function')sfx('fanfare');
      }
      const visible=cues.filter(a=>a[0]<=index);
      if(stage===5&&index>=2){
        visible[0]=[2,'g1_o1',46,37,46,35];
        visible[1]=[2,'cart',46,37,46,35];
      }
      const hero=world.querySelector('.c2-field-hero');
      const riding=stage===5&&index===2&&hero?.cloneNode;
      if(hero)hero.style.visibility=riding?'hidden':'';
      const actors=visible.map(a=>{
        const [,key,x,y]=a;
        const walk=atlasFor(key)?.walk;
        const el=prop(scene,walk?'guest':key,x,y);
        if(walk){
          el.style.backgroundImage='url('+walk.sheet+')';
          el.style.backgroundSize=walk.cols*100+'% 400%';
        }
        if(a[6]&&a[0]===index)el.append(node('b',a[6],'sb-emote'));
        if(stage===5&&index>=2&&key==='g1_o1'){
          el.style.marginTop='-18px';
          el.style.marginLeft=riding?'-13px':'';
          if(riding){
            const passenger=hero.cloneNode(false);
            Object.assign(passenger.style,{visibility:'visible',left:'54px',top:'47px',zIndex:'1'});
            el.append(passenger);
          }
        }
        return el;
      });
      const [line,key,x,y,u,v]=visible[visible.length-1];
      const zoom=Number(world.style.zoom)||1;
      const fromX=previous<0?origin[0]:view.scrollLeft,fromY=previous<0?origin[1]:view.scrollTop;
      const closeUp=index===line;
      const tx=((closeUp?u:centerX)+.5)*size*zoom-view.clientWidth*.5;
      const ty=((closeUp?v:centerY)+.5)*size*zoom-view.clientHeight*.29;
      const start=performance.now(),forward=index>previous;
      previous=index;
      if(forward&&!still&&key==='burst'&&closeUp){
        view.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.65) hue-rotate(65deg)'},{filter:'brightness(1)'}],{duration:650});
      }
      function paint(now){
        if(!active||!world.isConnected)return;
        const t=still?1:Math.min(1,Math.max(0,(now-start)/980));
        const pan=1-Math.pow(1-t,3);
        view.scrollLeft=fromX+(tx-fromX)*pan;
        view.scrollTop=fromY+(ty-fromY)*pan;
        visible.forEach((a,i)=>{
          const moving=forward&&a[0]===index&&a[3]!==a[5]&&t<1;
          frame(actors[i],a,moving?t:1,moving);
        });
        if(t<1)raf=requestAnimationFrame(paint);
      }
      // Wait for the field's first player-centering frame.
      raf=requestAnimationFrame(paint);
    }
    function end(){
      if(!active)return;
      cancelAnimationFrame(raf);active=false;previous=-1;
      const hero=world.querySelector('.c2-field-hero');
      if(hero)hero.style.visibility='';
      if(vendor)vendor.style.visibility='';
      decor.replaceChildren();world.classList.remove('sb-dusk');
      scene.replaceChildren();body.classList.remove('sb-playing');
      view.scrollLeft=origin[0];view.scrollTop=origin[1];
    }
    return {cue,end};
  }
  const sbScenes = [
    ["빈 수레", [
      ["아이", "Wait!|That’s|Dad’s horse!", "1:잠깐만요!|2:저거|3:아빠 말이에요!"],
      ["나", "Easy, girl.|Where’s your driver?", "1:워, 워.|2:혼자 왔어? 마부는 어디 갔지?"],
      ["아이", "Dad|tied|that red ribbon|on the cart|for me.", "3:저 빨간 리본,|1:아빠가|5:저 보라고|4:수레에|2:묶어 준 거예요."],
      ["버벨라", "When|did you last see him?", "2:아빠를 마지막으로 본 게|1:언제니?"],
      ["아이", "At breakfast.|He took|my little saw, too.", "1:아침 먹을 때요.|3:제 작은 톱도|2:빌려 가셨어요."],
      ["나", "Why|did he need|two saws?", "3:톱이 두 개나|1:왜|2:필요했대?"],
      ["아이", "He needed|thin branches|for the festival lanterns.", "3:축제 등불에 쓸|2:가느다란 나뭇가지가|1:필요하댔어요."],
      ["나", "Where|could he have gone|for branches like those?", "3:그런 가지를 구하려면|1:어디로|2:갔을까?"],
      ["버벨라", "There are willows|by the river|and in the Quiet Wood.", "1:버드나무라면|2:강가에도 있고|3:고요한 숲에도 있어요."],
      ["녹스", "The river bridge|is up.|I raised it|at dawn.", "1:강 쪽 다리는|2:들려 있어.|4:새벽에|3:내가 직접 올렸거든."],
      ["나", "Did you see|a cart|with a red ribbon?", "3:빨간 리본을 단|2:수레가|1:지나가는 걸 보셨나요?"],
      ["녹스", "Yes.|It went west.|The driver|waved a tiny saw at me.", "1:그래,|2:서문으로 나갔지.|3:마부가|4:작은 톱을 흔들며 인사하더군."],
      ["아이", "That’s how Dad waves|when his hands are full!", "2:양손에 짐이 있으면|1:아빠는 꼭 그렇게 인사해요!"],
      ["버벨라", "West of here,|the only willows grow|in the Quiet Wood.", "1:서문 밖에서|2:버드나무가 자라는 곳은|3:고요한 숲뿐이에요."],
      ["나", "Then|we’ll start there.|I’ll look for|your dad.", "1:그럼|2:거기부터 찾아보자.|4:아빠를|3:찾아올게."],
      ["아이", "He promised me the first ride.|What if he can’t find his way home?", "1:축제 때 저부터 태워 준댔는데…|2:아빠가 집에 오는 길을 못 찾으면요?"],
      ["버벨라", "I’ll bring|my bandages.|You take|the reins.", "2:붕대는|1:제가 챙길게요.|4:고삐를|3:잡아 주세요."],
      ["녹스", "I’ll stay with the little one.|Take|the west road.", "1:아이는 내가 돌볼게.|3:서쪽 길로|2:가게."]
    ]],
    ["아빠의 목소리", [
      ["아이", "Dad!|You came back!", "1:아빠!|2:돌아왔구나!"],
      ["나무꾼", "I heard|you calling|all the way from the gate.", "3:성문에서부터|2:네 목소리가|1:다 들리더라."],
      ["아이", "Dad,|your hand|is green.|Does it hurt?", "1:아빠,|2:손이|3:초록색이야.|4:아파?"],
      ["나무꾼", "I can’t feel it.|Am I turning into a slime?", "1:감각이 없어.|2:내가 슬라임이 되어 가는 건가?"],
      ["컴플리", "Ask him|something only your dad would know.", "2:너희 아빠만 아는 걸|1:물어보렴."],
      ["아이", "What did|we hide|under the seat?", "3:우리 수레 의자 밑에|1:뭐|2:숨겼지?"],
      ["나무꾼", "Two honey cakes.|Well…|one now.", "1:꿀빵 두 개.|2:음…|3:지금은 하나겠네."],
      ["아이", "Dad!|That one|was mine!", "1:아빠!|2:그거|3:내 거였잖아!"],
      ["버벨라", "He remembers.|When did|your fingers|go numb?", "1:기억은 그대로예요.|3:손끝이|2:언제부터|4:저렸어요?"],
      ["나무꾼", "I washed my hands|in the stream.|Then I dropped|the saw.", "2:개울에|1:손을 씻고 나서|4:톱을|3:떨어뜨렸어요."],
      ["녹스", "The washerwomen|have green hands, too.|They never went near the wood.", "1:빨래하던 사람들도|2:손이 초록색이야.|3:숲에는 가지도 않았는데."],
      ["컴플리", "Same stream,|different places.|Where does it start?", "2:장소는 달라도|1:같은 물이군.|3:그 개울은 어디서 시작하지?"],
      ["녹스", "It flows out of|the Slime Cave.", "2:슬라임 떼의 동굴에서|1:흘러나오지."],
      ["나", "Keep everyone away from the water.|We’ll check the cave.", "1:사람들이 물에 닿지 않게 해 주세요.|2:저희가 동굴을 살펴볼게요."],
      ["컴플리", "Stay behind my shield.|One splash is enough.", "1:내 방패 뒤에 붙어.|2:한 방울이라도 튀면 곤란하니까."]
    ]],
    ["빈 안장", [
      ["나무꾼", "I can feel|my fingers again!", "2:손끝에|1:감각이 돌아왔어!"],
      ["아이", "Good.|You can bake me another cake.", "1:잘됐다.|2:그럼 내 꿀빵 다시 만들어 줄 수 있겠네."],
      ["녹스", "Clear the gate!|That horse|has no rider!", "1:성문 앞을 비켜!|2:말이|3:혼자 달려온다!"],
      ["나", "Another runaway horse?|I’m getting good at this.", "1:또 말이야?|2:이젠 고삐 잡는 데 도가 트겠어."],
      ["녹스", "See those brass bells?|That’s the caravan’s lead horse.", "1:저 놋방울 보이지?|2:상인단의 선두마야."],
      ["오브", "The saddle|is torn.|Look at|the red dust|inside the tear.", "1:안장이|2:찢어졌어.|5:틈에 낀|4:붉은 가루를|3:봐."],
      ["나", "Red dust…|Could it be|from the brickworks?", "1:붉은 가루라…|3:벽돌 공장에서|2:묻었을까?"],
      ["녹스", "They use white clay.|The canyon walls are red, though.", "1:거긴 흰 점토를 써.|2:붉은 건 협곡의 바위지."],
      ["오브", "Five dents in a row.|That rock had fingers.", "1:움푹 팬 자국이 나란히 다섯 개야.|2:바위에 손가락이 달렸나 봐."],
      ["버벨라", "A golem?|Then|the merchants|may still be trapped there.", "1:골렘인가요?|2:그럼|3:상인들이|4:아직 거기 갇혀 있을지도 몰라요."],
      ["오브", "I know a ledge|above the road.|I can cover you|from there.", "2:길 위쪽에|1:발 디딜 곳을 알아.|4:거기서|3:엄호할게."],
      ["나", "Let’s get to|Golem Canyon|before dark.", "3:해가 지기 전에|2:골렘의 협곡으로|1:가자."]
    ]],
    ["받는 사람 없는 짐", [
      ["상인", "We made it!|Now,|who ordered|six sacks of flour?", "1:살았다!|2:자,|4:밀가루 여섯 포대|3:주문하신 분?"],
      ["넬", "Me!|But|you gave me twelve horseshoes.", "1:저요!|2:그런데|3:제게 말편자 열두 개를 주셨잖아요."],
      ["인디", "The names|are missing.|Someone|cut them out of the ledger.", "1:받는 사람 이름이|2:없어.|3:누가|4:장부에서 오려 냈어."],
      ["디렉", "Please stop shaking me.|I’m not a sack of flour.", "1:저 좀 그만 흔드세요.|2:전 밀가루 포대가 아니라고요."],
      ["넬", "Did that chest|just|talk?", "2:방금|1:저 상자가|3:말했어요?"],
      ["디렉", "Yes.|And I have excellent hearing.", "1:네.|2:귀도 아주 밝답니다."],
      ["나", "Does anyone have|a copy of the orders?", "2:주문서 사본을|1:가지고 계신 분은 없나요?"],
      ["상인", "The shopkeepers|keep one half.|We|carry the other.", "1:상점 주인들이|2:반쪽을 갖고,|3:저희가|4:나머지 반쪽을 가지고 다녀요."],
      ["인디", "Then|the torn edges|should fit together.", "1:그럼|2:찢어진 부분을|3:맞춰 보면 되겠네."],
      ["디렉", "You|find the person.|I’ll|check the package.", "1:인디는|2:받을 사람을 찾아요.|3:제가|4:물건을 확인할게요."],
      ["상인", "Meet me|at the stalls|between the guild and the pet shop.", "3:길드와 펫 가게 사이|2:좌판 앞에서|1:만나요."],
      ["상인", "Bring your half of the order.|I’ll take you to the market.", "1:주문서 반쪽을 가져오세요.|2:제가 상점가로 안내할게요."],
      ["넬", "Please hurry.|I can’t make bread|out of horseshoes.", "1:서둘러 줘요.|3:말편자로는|2:빵을 구울 수가 없거든요."]
    ]],
    ["공방에서 흘러온 보랏빛", [
      ["상인", "Every family|got the right parcel.|You saved the festival!", "1:집집마다|2:짐이 제대로 도착했어요.|3:덕분에 축제를 열 수 있겠어요!"],
      ["디렉", "I gave the boy|his cart wheels.|Listen!", "1:그 아이한테|2:수레바퀴도 줬어요.|3:들어 봐요!"],
      ["아이", "That’s not my cart.|It’s the fountain!", "1:제 수레 소리가 아니에요.|2:분수에서 나는 소리예요!"],
      ["나", "The water|just turned purple!", "1:물이|2:갑자기 보라색으로 변했어!"],
      ["옥시", "Look at that drop.|It turned|the grass|to glass.", "1:저 물방울 좀 봐.|3:풀을|4:유리로|2:바꿔 버렸어."],
      ["나", "Everyone,|step away from the water!", "1:다들|2:물에서 떨어져요!"],
      ["연금술사", "I shut off the pump.|Why is the water still flowing?", "1:펌프를 껐는데|2:왜 아직도 물이 나오지?"],
      ["옥시", "Which pipe|feeds the fountain?", "1:어느 관에서|2:분수로 물이 들어오죠?"],
      ["연금술사", "The copper one.|It runs straight from my workshop.", "1:구리관이요.|2:제 공방에서 바로 이어져요."],
      ["나", "What happened|just before the water changed?", "2:물이 변하기 직전에|1:무슨 일이 있었죠?"],
      ["연금술사", "A black crystal|fell into the tank.|Then the door turned to stone!", "1:검은 결정이|2:수조에 빠졌어요.|3:그러더니 문이 돌로 변했죠!"],
      ["옥시", "The crystal|is making|the water|dangerous.|We have to break it.", "1:그 결정이|3:물을|4:위험하게|2:만들고 있어.|5:결정을 깨야 해."],
      ["연금술사", "Try the side door.|It’s still wood.", "1:옆문으로 가 보세요.|2:아직 나무로 돼 있어요."],
      ["나", "Let’s head to the alchemist’s workshop.|Keep everyone away from the fountain.", "1:연금술사의 공방으로 가자.|2:분수에는 아무도 접근하지 못하게 해 주세요."]
    ]],
    ["다시 흐르는 분수와 첫 번째 승객", [
      ["연금술사", "You broke the crystal in my workshop!|The water is clear again.|Let the festival begin!", "1:공방의 결정을 깨 주셨군요!|2:물이 다시 맑아졌어요.|3:이제 축제를 시작합시다!"],
      ["아이", "Get in!|I saved you a seat.", "1:타세요!|2:자리 맡아 뒀어요!"],
      ["나", "I can see|the whole square|from up here!", "3:여기서 보니까|2:광장이|1:한눈에 들어오네!"],
      ["연금술사", "Excuse me.|I found|a note|inside the broken crystal.", "1:잠깐 실례할게요.|4:깨진 결정 속에서|3:쪽지를|2:찾았어요."],
      ["녹스", "That’s the seal of|the Dark Knight’s castle.", "2:다크나이트 성의|1:인장이군."],
      ["오브", "So|the Dark Knight|sent it?", "1:그럼|2:다크나이트가|3:보낸 거야?"],
      ["버벨라", "Wait.|Who|actually signed|the note?", "1:잠시만요.|4:쪽지에|3:직접 서명한|2:사람이 누구죠?"],
      ["연금술사", "Nobody.|It just says,|“Open before the festival.”", "1:아무도요.|3:‘축제 전에 열 것’이라고만|2:적혀 있어요."],
      ["인디", "Someone cut names out of a whole ledger.|A missing signature|matters.", "1:장부에서 이름만 골라 오린 자가 있었어.|2:서명이 없다는 게|3:마음에 걸려."],
      ["디렉", "Even a chest|knows|a label can be wrong.", "1:상자인 저도|3:이름표가 틀릴 수 있다는 건|2:알아요."],
      ["나", "Nox,|who|keeps|a record of the seals?", "1:녹스,|4:인장 사용 기록은|2:누가|3:관리하죠?"],
      ["녹스", "The keeper at the castle gate.|Every seal goes in his book.", "1:성문 관리인이지.|2:인장을 쓸 때마다 장부에 적어 둬."],
      ["컴플리", "Then|we go to the castle|and ask to see that book.", "1:그럼|2:성으로 가서|3:그 장부를 보여 달라고 하자."],
      ["아이", "Can we finish our ride first?|Just one more turn?", "1:그전에 수레 한 바퀴만 더 돌면 안 돼요?|2:딱 한 바퀴만요."],
      ["나", "One more turn.|Then|we leave|for the Dark Knight’s castle.", "1:한 바퀴만 더.|2:그러고 나서|4:다크나이트 성으로|3:출발하자."]
    ]],
    ["수레에 실린 마지막 편지", [
      ["아이","You’re back!|Did you find the last piece?", "1:돌아오셨네요!|2:마지막 조각을 찾았어요?"],
      ["나","We did.|Read the words on your cart.", "1:찾았지.|2:수레에 적힌 글을 읽어 봐."],
      ["아이","“Dad is home.”|Even the little dot is back!", "1:‘아빠가 돌아왔다.’|2:작은 마침표까지 돌아왔어요!"],
      ["녹스","You brought the gatekeeper’s book.|Did the Dark Knight send the crystal?", "1:성문 관리인의 장부를 가져왔구나.|2:그 결정을 보낸 게 다크나이트였니?"],
      ["버벨라","Look at the date.|His seal was stolen|the night before the festival.", "1:날짜를 보세요.|3:축제 전날 밤에|2:그의 인장을 도둑맞았어요."],
      ["나","Before he fell,|he told me one thing.", "1:쓰러지기 직전에|2:그가 한마디 했어요."],
      ["다크나이트","Find the letter|I never sent.|It bears my seal.", "2:내가 보낸 적 없는|1:편지를 찾아라.|3:거기 내 인장이 찍혀 있다."],
      ["아이","A letter?|I found one|under the seat!", "1:편지요?|3:의자 밑에서|2:한 통 찾았어요!"],
      ["인디","The same seal!|Who’s it for?", "1:같은 인장이야!|2:받는 사람이 누구지?"],
      ["아이","It says,|“To Will, the postman in Tensefield.”", "2:‘텐스필드의 우체부 윌에게’라고|1:쓰여 있어요."],
      ["녹스","Then go to Tensefield.|Ask Will|when he mailed this letter.", "1:그럼 텐스필드로 가거라.|3:이 편지를 언제 부쳤는지|2:윌에게 물어봐."],
      ["나","I’ll take it to him.|Can you look after the cart?", "1:제가 직접 전할게요.|2:수레를 잘 지켜 줄래?"],
      ["아이","Of course!|I’ll save you a seat|for the ride home.", "1:물론이죠!|3:돌아오실 때 타시게|2:자리 하나 비워 둘게요."]

    ]]
  ];
  function sbState(){
    if(SV.mode!=='story'||G.dev) return null;
    if(!SV.sbArc){
      // Grandfather older saves, but do not import future free-mode clears.
      if(SV.cleared.includes('d6')){SV.sbArc={stage:6,pending:true};saveNow();return SV.sbArc;}
      let n=0;
      while(n<5 && SV.cleared.includes('d'+(n+1))) n++;
      SV.sbArc={stage:n,pending:true};
      saveNow();
    }
    const s=SV.sbArc;
    if(s.stage===6&&!s.farewell&&!s.pending&&SV.cleared.includes('d6')){s.pending=true;saveNow();}
    return s.stage<6||s.stage===6&&s.pending?s:null;
  }
  function sbAllows(id){
    if(SV.mode==='story'&&!G.dev&&['g1','g2','tn','md'].includes(id)){
      const step=tnStep();
      const order=['will','bakery','meadow','ribbon','cave','flour','tick','plain','return','done','arrived'];
      return order.indexOf(step)>=order.indexOf({g1:'meadow',g2:'cave',tn:'plain',md:'done'}[id]);
    }
    if(!/^d[1-6]$/.test(id))return true;
    const s=sbState();
    return !s || Number(id.slice(1))<=s.stage+Number(!s.pending);
  }
  function sbWin(id){
    if(!G.owFight&&id&&id===tnDestination()){
      SV.sbArc.tense={g1:'ribbon',g2:'flour',tn:'return'}[id];
      return;
    }
    const s=sbState();
    if(!s||s.pending||G.owFight)return;
    if((id==='d4'||id==='d5')&&Number(id[1])<=s.stage){
      s.revisit=id;
      s.pending=true;
      return;
    }
    if(id!=='d'+(s.stage+1))return;
    s.stage++;
    s.pending=true;
  }
  // regional_1 from REGIONAL_STORIES_REVISED. The former towns are dungeon sites.
  function tnDestination(){return {meadow:'g1',cave:'g2',plain:'tn'}[tnStep()];}
  function tnReturning(id){
    const cleared={ribbon:'g1',flour:'g2',return:'tn'}[tnStep()];
    return !!cleared&&(!id||id===cleared);
  }
  function tnStep(){
    if(SV.mode!=='story'||G.dev||!SV.sbArc?.farewell)return '';
    const arc=SV.sbArc;
    return !arc.letterDelivered?'will':arc.tense||'bakery';
  }
  function tnGoal(){
    return ({
      will:'텐스필드의 우체부 윌에게 편지 전하기',
      bakery:'텐스필드 · 프레스턴에게 케이크 이야기 듣기',
      meadow:'비 초원에서 애쉬의 수레와 배송표 찾기',
      ribbon:'텐스필드로 돌아가 애쉬와 배송표 확인하기',
      cave:'퀘스천 동굴에서 빨간 리본이 묶인 상자 구하기',
      flour:'텐스필드로 돌아가 벨에게 밀가루 전하기',
      tick:'텐스필드 · 시계 할아버지 틱 만나기',
      plain:'텐스 평원에서 시제의 수문장 쓰러뜨리기',
      return:'텐스필드로 돌아가 생일 시계 확인하기',
      done:'모달밸리로 가서 다리의 경고문 확인하기'
    })[tnStep()]||'';
  }
  function tnStory(refresh,director){
    const arc=SV.sbArc,step=tnStep(),say=sbLine;
    let clue=arc.clue,lines,title;
    if(step==='bakery'){
      title='사라진 식재료';
      lines=[
        say('제빵사 프레스턴','Belle,|did you order carrots?', '1:벨,|2:당근을 주문했어요?'),
        say('제빵사 벨','No!|I ordered flour for Pasty’s cake.|These are for the restaurant.', '1:아뇨!|2:패스티 케이크에 쓸 밀가루를 주문했죠.|3:이건 식당에 갈 거예요.'),
        say('오브','Carrot cake?|I like carrot cake.', '1:당근 케이크?|2:난 당근 케이크 좋은데.'),
        say('컴플리','We still need flour.', '1:그래도 밀가루는 필요해.'),
        say('배달원 애쉬','It was raining in Be Meadow.|Both labels fell off.', '1:비 초원에 비가 내렸어요.|2:배송표가 둘 다 떨어졌죠.'),
        say('배달원 애쉬','I went back for them,|but monsters surrounded my cart.', '1:배송표를 주우러 돌아갔는데|2:괴물들이 수레를 에워쌌어요.'),
        say('나','Where did the second box go?', '1:두 번째 상자는 어디로 갔어요?'),
        say('배달원 애쉬','The next driver took it.|His route is on the back of the label.', '1:다른 마부가 가져갔어요.|2:그 마부의 경로는 배송표 뒷면에 있어요.'),
        say('버벨라','Then we need that label.|Let’s clear the road in Be Meadow.', '1:그럼 그 배송표가 필요하네.|2:비 초원으로 가서 길을 뚫자.')
      ];
    }else if(step==='ribbon'){
      title='빨간 리본의 행방';
      lines=[
        say('나','We found both labels under the cart.|Only one is still readable.', '1:수레 밑에서 배송표 두 장을 찾았어요.|2:한 장만 아직 읽을 수 있어요.'),
        say('배달원 애쉬','“These vegetables are for Chef Dot.”|That’s the box we have here!', '1:‘이 채소는 도트 요리사님께 갑니다.’|2:그럼 그게 여기 있는 상자잖아요!'),
        say('디렉','Turn it over.|“Kitchen supplies via Question Cave.”', '1:뒤집어 봐.|2:‘주방 물품은 퀘스천 동굴을 경유할 것.’'),
        say('종업원 바질','Our cart is stuck inside the cave.|The bats are back.|There are twenty boxes in there!', '1:우리 수레가 동굴 안에 갇혔어요.|2:박쥐들이 돌아왔거든요.|3:거기 상자가 스무 개나 돼요!'),
        say('나','How can we tell which box is ours?', '1:어떤 게 우리 상자인지 어떻게 알지?'),
        say('배달원 애쉬','Wait!|I tied a red ribbon around the flour box.|It was Pasty’s favorite color.', '1:잠깐만요!|2:밀가루 상자에 빨간 리본을 묶었어요.|3:패스티가 가장 좋아하는 색이었거든요.'),
        say('컴플리','Basil, take these vegetables to Dot.|We’ll get the box with the red ribbon from Question Cave.', '1:바질, 이 채소는 도트에게 전해 주세요.|2:우린 퀘스천 동굴에서 빨간 리본이 달린 상자를 찾아올게요.')
      ];
      lines[4].responses=[
        ['애쉬에게 포장을 묻는다',()=>{lines.splice(5,lines.length-7,say('나','Ash,|did you wrap the box yourself?', '1:애쉬,|2:상자를 직접 포장하셨나요?'));}],
        ['일행과 단서를 맞춰 본다',()=>{lines.splice(5,lines.length-7,say('옥시','There’s a red thread on the label.|Was it part of a ribbon?', '1:배송표에 빨간 실이 있어.|2:리본에서 나온 걸까?'));}]
      ];
    }else if(step==='flour'){
      title='한 조각 더';
      lines=[
        say('나','Here’s the box with the red ribbon.|Is this your flour?', '1:빨간 리본이 달린 상자예요.|2:이게 벨의 밀가루인가요?'),
        say('제빵사 벨','Yes!|Preston, heat the oven.|Ash, stay for the party.', '1:맞아요!|2:프레스턴, 오븐을 데워 주세요.|3:애쉬, 파티에 꼭 와요.'),
        say('배달원 애쉬','Me?|I thought everyone was angry with me.', '1:제가요?|2:다들 저한테 화난 줄 알았어요.'),
        say('패스티','I saved you a seat.|Can you tie that ribbon around my chair?', '1:제가 자리도 남겨 뒀어요.|2:그 리본을 제 의자에 묶어 주실래요?'),
        say('제빵사 프레스턴','There!|The cake is ready.|Who wants the first slice?', '1:자!|2:케이크 완성입니다.|3:첫 조각은 누가 먹을래요?'),
        say('오브','Me!|Wait…|Why is there flour on my fork?', '1:저요!|2:어라…|3:왜 포크에 밀가루가 묻어 있지?'),
        say('배달원 애쉬','The ribbon’s back on the box!|I just tied it to the chair!', '1:리본이 다시 상자에 달려 있어요!|2:방금 의자에 묶었는데요!'),
        say('버벨라','It happened when the bell rang.|That explains Will’s second delivery!', '1:종이 울릴 때 그렇게 됐어.|2:윌이 케이크를 두 번 배달하게 된 이유가 이거였구나!'),
        say('패스티','Grandpa Tick looks after that clock.|Let’s ask him before it rings again!', '1:그 시계는 틱 할아버지가 관리하세요.|2:다시 울리기 전에 가서 물어봐요!')
      ];
    }else if(step==='tick'){
      title='두 번 울린 생일 종';
      lines=[
        say('시계 할아버지 틱','Cover your ears.|The bell is about to ring again.', '1:귀를 막으렴.|2:종이 또 울릴 거야.'),
        say('패스티','That’s my birthday bell!|But my birthday is tomorrow.', '1:제 생일 종이에요!|2:그런데 제 생일은 내일인데요.'),
        say('제빵사 프레스턴','I just baked her cake.|Now the flour is back in the bag!', '1:방금 이 아이의 케이크를 구웠어요.|2:그런데 밀가루가 다시 자루 안에 있어요!'),
        say('나','Will’s letter says tomorrow, too.|Could his stamp be wrong?', '1:윌의 편지도 내일 날짜예요.|2:도장이 잘못된 걸까요?'),
        say('시계 할아버지 틱','Let’s test that.|What should we look at first?', '1:확인해 보자꾸나.|2:뭐부터 살펴볼까?'),
        say('옥시','Watch the shadow|of the clock on the plain.', '2:평원에 있는 시계의|1:그림자를 봐.'),
        say('나','The shadow is moving forward.|The hands are moving backward!', '1:그림자는 앞으로 움직이는데|2:시곗바늘은 거꾸로 돌고 있어!'),
        say('시계 할아버지 틱','The guardian turned the hourglass upside down.|Every time the bell rings,|yesterday comes back.', '1:수문장이 모래시계를 뒤집었구나.|2:종이 울릴 때마다|3:어제가 돌아오는 거야.'),
        say('패스티','If today keeps starting over,|will I ever turn twelve?', '1:오늘이 자꾸 처음부터 시작되면|2:저는 열두 살이 될 수 있을까요?'),
        say('나','Save me a slice.|We’ll stop the guardian|on the Tense Plain.', '1:케이크 한 조각 남겨 줘.|3:텐스 평원에서|2:우리가 수문장을 막을게.')
      ];
      const question=lines[4],tail=lines.slice(5);
      const paths={
        stamp:[
          say('나','I’ll stamp a blank page.|It says today.', '1:빈 종이에 도장을 찍어 볼게요.|2:오늘 날짜네요.'),
          say('우체부 윌','There goes the bell!|Look at the ink now.', '1:종이 울렸어요!|2:지금 잉크를 보세요.'),
          say('버벨라','It says yesterday!|The ink changed|after the bell rang.', '1:어제 날짜잖아요!|3:종이 울린 뒤에|2:잉크가 바뀌었어요.')
        ],
        cake:[
          say('제빵사 프레스턴','This is the order.|I just wrote “I baked the cake.”', '1:이게 주문서예요.|2:방금 ‘케이크를 구웠다’라고 썼어요.'),
          say('패스티','Ding!|There it goes again!', '1:땡!|2:또 울렸어요!'),
          say('버벨라','Now it says “I will bake the cake.”|The bell changed the tense!', '1:이제 ‘케이크를 구울 것이다’로 바뀌었어요.|2:종소리가 시제를 바꾼 거예요!')
        ]
      };
      const choose=key=>()=>{clue=key;lines.splice(5,lines.length-5,...paths[key],...tail);};
      question.responses=[['윌의 소인을 시험한다',choose('stamp')],['케이크 주문서를 읽는다',choose('cake')]];
    }else if(step==='return'){
      title='드디어 내일';
      lines=[
        say('패스티','Shh!|It’s almost midnight.', '1:쉿!|2:곧 자정이에요.'),
        say('시계 할아버지 틱','Eleven… twelve!|The hands are still moving forward.', '1:열한 번… 열두 번!|2:시곗바늘이 계속 앞으로 가는구나.'),
        clue==='cake'
          ?say('제빵사 프레스턴','“I baked the cake.”|This time the words stayed on the page!', '1:‘케이크를 구웠다.’|2:이번엔 글씨가 그대로예요!')
          :say('우체부 윌','I stamped the page again.|The date finally stayed put!', '1:다시 도장을 찍어 봤어요.|2:드디어 날짜가 바뀌지 않아요!'),
        say('나','Yesterday you were eleven.|How old are you today?', '1:어제는 열한 살이었지.|2:오늘은 몇 살이야?'),
        say('패스티','I’m twelve!|I’m finally twelve!', '1:열두 살이요!|2:드디어 열두 살이 됐어요!'),
        say('패스티','Here’s your slice.|I saved the one with the biggest strawberry.', '1:약속한 한 조각이에요.|2:딸기가 제일 큰 걸로 남겨 뒀어요.'),
        say('우체부 윌','Wait!|Today’s date matches the postmark.|The seal just broke!', '1:잠깐만요!|2:오늘 날짜가 소인과 일치해요.|3:봉인이 풀렸어요!'),
        say('우체부 윌','“You must not cross the bridge in Modalvale.”|Look!|The word “not” is fading!', '1:‘모달밸리의 다리를 건너면 안 됩니다.’|2:보세요!|3:not이 사라지고 있어요!'),
        say('컴플리','Without that word,|it tells everyone to cross!', '1:그 단어가 없으면|2:모두에게 건너라고 명령하는 거잖아!'),
        say('나','Will, warn the travelers.|We’ll go to Modalvale|and check the sign.', '1:윌, 여행객들에게 알려 주세요.|2:우리는 모달밸리로 가서|3:경고문을 확인할게요.')
      ];
    }else return;
    show(title,lines,()=>{
      director?.end();
      if(SV.sbArc!==arc||tnStep()!==step)return;
      if(step==='tick'){arc.clue=clue;arc.tense='plain';}
      else arc.tense={bakery:'meadow',ribbon:'cave',flour:'tick',return:'done'}[step];
      saveNow();refresh?.();
    },null,{dock:true,questTitle:title,confirm:true,skip:false,onLine:i=>director?.cue(i),cancel:director?.end});
  }
  function letterPending(){
    return SV.mode==='story'&&!!SV.sbArc?.farewell&&!SV.sbArc.letterDelivered;
  }
  function sbGoal(){
    const s=sbState();
    if(!s)return tnGoal();
    if(s.pending)return s.stage?'신텍스베리로 돌아가세요.':'신텍스베리 광장으로 가세요.';
    return ['고요한 숲에서 실종자 찾기','슬라임 떼의 동굴에서 물의 근원 조사','골렘의 협곡에서 상인단 구출','4형식 상점가 · 길드와 펫 가게 사이 좌판 상인 만나기','5형식 · 필드의 연금술사 공방에서 검은 결정 깨기','다크나이트 성에서 인장의 주인 만나기'][s.stage];
  }
  function sbLine(speaker,en,ko){
    const party={'나':'tank','버벨라':'healer','컴플리':'paladin','오브':'dealer','인디':'trader','디렉':'item','옥시':'shaman'};
    const town={'제빵사 벨':'g1_extra_6','배달원 애쉬':'g1_extra_9','종업원 바질':'g2_extra_5','경비대장 쿠든':'md_o3','패스티':'tn_o1','제빵사 프레스턴':'tn_o0','시계 할아버지 틱':'tn_o2','우체부 윌':'tn_o3','아이':'g1_o1','나무꾼':'g1_o0','녹스':'g2_extra_4','넬':'g2_extra_3','상인':'ps_o1','연금술사':'g2_o0'};
    // Each Korean segment starts with its matching English phrase number.
    const partyMember=party[speaker];
    const portrait=speaker==='다크나이트'?'art/fragment.webp':partyMember?NBUST[partyMember]:'art/npc/face/npc_'+town[speaker]+'.webp';
    const phrases={
      en:en.split('|').map((text,key)=>({text,key})),
      ko:ko.split('|').map(part=>({key:Number(part.split(':',1)[0])-1,text:part.slice(part.indexOf(':')+1)}))
    };
    const chunks=phrases.en.map(({text,key})=>({en:text,ko:phrases.ko.find(p=>p.key===key).text}));
    return {speaker,speakerName:speaker,speakerId:speaker==='나'?'Subject':undefined,partyMember,portrait,
      en:phrases.en.map(p=>p.text).join(' '),ko:phrases.ko.map(p=>p.text).join(' '),chunks,phrases};
  }
  function sbPlay(refresh,director){
    const say=sbLine;

    const s=sbState();
    if(!s?.pending)return;
    const stage=s.stage;
    const revisit=s.revisit;
    const [title,lines]=revisit==='d4'?['상점가에서 돌아온 길',[
      ['상인','Thanks for checking.|Everyone got the right parcel.','1:확인해 줘서 고마워요.|2:다들 자기 짐을 받았어요.'],
      ['인디','Good.|Let’s get back to our mission.','1:잘됐네.|2:우리 임무를 계속하자.']
    ]]:revisit==='d5'?['공방 점검 완료',[
      ['연금술사','The tank is clean.|The fountain is safe.','1:수조가 깨끗해요.|2:분수도 안전해요.'],
      ['나','Then|let’s check the seal at the castle.','1:그럼|2:성에서 인장을 확인하자.']
    ]]:sbScenes[stage];
    const script=lines.map(row=>say(...row));
    let promise=s.promise;
    if(stage===0){
      const question=script[7],decision=script[15];
      const automatic=script.slice(8,14);
      const routes=[
        ['다음',automatic],
        ['수레를 살핀다',[
          say('나','A slip of paper|is caught|under the seat.','3:의자 밑에|1:종이 한 장이|2:끼어 있어.'),
          say('버벨라','It’s a woodcutting permit.|It says|“Quiet Wood.”','1:벌목 허가증이야.|3:고요한 숲이라고|2:적혀 있어.'),
          say('아이','That’s my drawing|on the back!','2:뒷면에|1:제가 그린 그림도 있어요!'),
          say('버벨라','It’s dated today.|That’s where we should look first.','1:오늘 날짜네요.|2:그곳부터 찾아보는 게 좋겠어요.')
        ]],
        ['아이에게 더 묻는다',[
          say('나','Did your dad tell you|when he’d be back?','2:언제 돌아오실지|1:아빠가 얘기해 주셨니?'),
          say('아이','Before lunch.|He said he’d wave from the hill with the two windmills.','1:점심 전이요.|2:풍차 두 개가 있는 언덕에서 손을 흔들어 주신댔어요.'),
          say('녹스','Those mills|stand|at the entrance to the Quiet Wood.','1:그 풍차들은|3:고요한 숲 입구에|2:있어.'),
          say('버벨라','Then|we can follow the path|past the mills.','1:그렇다면|3:풍차를 지나|2:숲으로 이어지는 길부터 살펴봐요.')
        ]],
        ['경비병에게 물어본다',[
          say('나','Nox,|did you see|this cart|this morning?','1:녹스,|4:아침에|3:이 수레를|2:보셨나요?'),
          say('녹스','Yes.|I tied that ribbon back on|at the west gate.','1:그럼.|3:서문에서|2:내가 저 리본을 다시 묶어 줬거든.'),
          say('녹스','He asked|if the path to the Quiet Wood was clear.','2:고요한 숲으로 가는 길이 뚫렸냐고|1:묻더군.'),
          say('버벨라','That gives us|a place to start.','2:어디부터 찾아봐야 할지|1:알겠네요.')
        ]]
      ];
      question.responses=routes.map(([label,branch])=>[label,()=>{
        const at=script.indexOf(question)+1;
        script.splice(at,script.indexOf(decision)-at-1,...branch);
      }]);
      const reply=(key,en,ko)=>()=>{
        promise=key;
        script[script.indexOf(decision)+1]=say('나',en,ko);
      };
      script.splice(16,0,say('나','We’ll|help.','1:우리가|2:도와줄게.'));
      decision.responses=[
        ['같이 타자고 약속한다',reply('ride','Let’s ride together|when he comes back.','2:아빠가 돌아오시면|1:같이 타자.')],
        ['등불을 맡긴다',reply('lamp','Keep this light on.|Help us find our way home.','1:이 등불을 켜 두렴.|2:우리가 집을 찾을 수 있게.')]
      ];
    }
    if(stage===1&&promise==='lamp'){
      script[1]=say('나무꾼','I saw|your light|through the trees.','3:나무 사이로|2:네 등불이|1:보였단다.');
    }
    if(stage===1&&promise==='ride')script[1]=say('나무꾼','I hear|we need an extra seat!','2:수레에 자리가 하나 더|1:필요하다면서?');
    if(stage===6&&promise==='lamp')script[12]=say('아이','Of course!|I’ll keep the light on|until you come home.','1:물론이죠!|3:돌아오실 때까지|2:등불을 켜 둘게요.');
    if(stage===5&&!revisit){
      if(promise==='lamp')script[1]=say('아이','Look!|Our light|is on the cart!','1:보세요!|2:우리 등불을|3:수레에 달았어요!');
      if(promise==='ride')script[1]=say('아이','You promised!|Get in.|I saved your seat.','1:같이 타자고 약속했죠?|2:어서 타세요.|3:자리 맡아 놨어요.');
    }
    show(title,script,()=>{
      director?.end();
      if(SV.sbArc!==s||s.stage!==stage||s.revisit!==revisit||!s.pending)return;
      if(stage===0&&promise)s.promise=promise;
      if(stage===6)s.farewell=true;
      delete s.revisit;
      s.pending=false;
      saveNow();
      refresh();
    },null,{dock:true,questTitle:title,onLine:i=>director?.cue(stage===5&&i>3?3:i),cancel:director?.end,confirm:true,skip:false});
  }
  window.sbCampaign={allows:sbAllows,win:sbWin,goal:sbGoal,tense:tnStep,returning:tnReturning};
  function enterTensefield(){
    if(!mappedTown('tn')||!episodes.has('tn'))return;
    closeDialogueIfOpen();
    const pos=G.c2VillagePositions ||= {};
    if(!pos.world)pos.world=window.chapterFields.world.points.tn_t.slice();
    twOpen('tn');openTownField(episodes.get('tn'));
  }
  window.chapterTensefield={open:enterTensefield,resume(){
    if(tnStep()!=='arrived'){enterTensefield();return;}
    const pos=G.c2VillagePositions ||= {};
    pos.world=window.chapterFields.world.points.md_t.slice();
    twOpen('md');openTownField(episodes.get('md'));
  }};
  function syntaxburyField() {
    const map=window.chapterFields?.sb;
    if (!map || typeof window.openChapterField!=='function') return;
    if(SV.sbWalkBack){delete SV.sbWalkBack;saveNow();}
    const toWorld=()=>{closeDialogueIfOpen();overworldField();};
    const body=hubPanel('Syntaxbury · 신택스베리',toWorld);
    body.querySelector('button').textContent='🚶 필드로 돌아가기';
    // 폐기된 옛 마을(Queston·Perfect Oasis·Pronovia·Nounville)의 주민과 의뢰를 이 마을로 옮겨 왔습니다.
    const SB_TOWNS=['g2'];
    const spots=[[20,24],[34,24],[58,24],[76,24],[21,33],[36,33],[60,33],[75,33],[26,28],[68,28],[40,27],[56,34],[30,22],[46,22],[62,22],[50,34]];
    const points={...map.points,exit_east_b:[95,28],sb_vendor:[48,22]};
    const folks=[];
    const place=entry=>{const spot=spots[folks.length];if(!spot)return;points[entry.id]=spot;folks.push(entry);};
    const back=()=>syntaxburyField();
    for (const town of SB_TOWNS) {
      const episode=episodes.get(town);
      if (!episode) continue;
      const home=(townFor(episode)||'').split('·').pop().trim();
      for (const target of residentTargets(episode,i=>`story/maps/villages/${town}-${i}.webp`))
        place({...target,id:`sb_${town}_${target.id}`,label:target.label,action:()=>townDialogue(episode,episode.residents.find(r=>'npc'+r.index===target.id),target.image)});
      const extra=chapterWorld?.residentsForTown(town)||[];
      for (const npc of extra) {
        const art=atlasFor(npc.id);
        const image=artFront(art)||extraPortrait(npc.id);
        place({id:npc.id,label:`${npc.en} · ${npc.ko}`,caption:npc.name,job:npc.job,image,walk:artWalk(art),
          action:detail=>chapterWorld.meetResident(npc.id,image,back,!!detail?.guide)});
      }
    }
    const guide=chapterWorld?.guidance();
    const guideId=guide&&SB_TOWNS.includes(guide.town)&&guide.npcId?(folks.find(f=>f.id===guide.npcId||f.id===`sb_${guide.town}_${guide.npcId}`)?.id):null;
    if (guideId) {
      const notice=node('div',undefined,'c2-next-step');
      notice.append(node('strong',guide.title),node('p',guide.text),button('다음 주민에게 가기',()=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        if (!select) return;
        select.value=guideId;select.dispatchEvent(new CustomEvent('change',{detail:{guide:true}}));
      }));
      body.append(notice);
    }
    const hub=episodes.get(SB_TOWNS[0]);
    if (hub) townFieldActions(body,hub,back);
    let director;
    const noticeSB=node('div',undefined,'c2-next-step');
    const marketReady=()=>{
      const s=sbState();
      return s?.stage===3&&!s.pending;
    };
    // The quest shortcut expires, but the vendor keeps offering repeat battles.
    const marketCleared=()=>SV.mode==='story'&&!G.dev&&
      (SV.sbArc ? SV.sbArc.stage>=4 : SV.cleared.includes('d4')&&SV.cleared.includes('d6'));
    const meetVendor=()=>{
      const first=marketReady();
      const replay=marketCleared();
      const ready=first||replay;
      const line=first
        ?sbLine('상인','The edges match!|Shall I take you to the market?', '1:찢어진 자리가 딱 맞네요!|2:상점가로 안내해 드릴까요?')
        :replay
          ?sbLine('상인','We have new orders today.|Would you like to help us again?', '1:오늘은 새 주문이 들어왔어요.|2:한 번 더 도와주시겠어요?')
          :sbLine('상인','The stalls are quiet today.|We’re still waiting for the caravan.', '1:오늘은 좌판이 한산하죠.|2:아직 상인단을 기다리고 있어요.');
      let enter=false;
      if(ready)line.responses=[[replay?'상점가 전투 재도전 · 4형식':'상점가로 간다 · 4형식',()=>{enter=true;}],['나중에 갈게요',()=>{enter=false;}]];
      show('좌판 상인',[line],()=>{
        if(!enter||!(marketReady()||marketCleared()))return;
        closeDialogueIfOpen();
        G.owDungeon=true;G.owHome='sb';G.owAuto=false;wmEnter('d4');
      },null,{dock:true,skip:false,questTitle:ready?'상인의 상점가 · 4형식':undefined});
    };
    const walkToVendor=()=>{
      const select=body.querySelector('select[aria-label="탐험 목적지"]');
      if(!select||!marketReady())return;
      body.querySelector('.c2-field-info').hidden=true;
      select.value='sb_vendor';
      select.dispatchEvent(new CustomEvent('change',{detail:{guide:true}}));
    };
    const refresh=()=>{
      const current=sbState();
      noticeSB.replaceChildren();
      if(sbGoal())noticeSB.append(node('strong','📜 '+sbGoal()));
      if(!current&&tnGoal()&&mappedTown('tn')){
        const next=tnStep()==='done'?'md_t':'tn_t';
        noticeSB.append(button(next==='md_t'?'모달밸리로 걸어가기':'텐스필드로 걸어가기',()=>overworldField(next)));
      }
      if(current?.pending)noticeSB.append(button('이야기 이어보기',()=>sbPlay(refresh,director)));
      if(marketReady())noticeSB.append(button('좌판 상인에게 걸어가기',walkToVendor));
      if(current?.stage===4&&!current.pending)noticeSB.append(button('연금술사의 공방 · 5형식으로 걷기',()=>overworldField('d5')));
      const toggle=body.querySelector('.c2-field-infobtn');
      if(toggle)toggle.textContent=sbGoal()?'📜 '+sbGoal():'📋 신택스베리';
    };
    if(SV.mode==='story')body.append(noticeSB);
    fullscreenField(body,'Syntaxbury · 신택스베리',!!guideId||!!sbState());
    refresh();
    const go=(scr,extra)=>()=>{closeDialogueIfOpen();G.owDungeon=true;G.owHome='sb';G.owAuto=false;G.toast=null;Object.assign(G,{scr},extra||{});sfx('select');render();};
    // 길마다 받아 둔 의뢰가 있으면 그 길로, 없으면 월드맵 필드로 나갑니다.
    const leave=exitId=>{
      if (chapterWorld?.openRoute('sb',exitId,back)) return;
      toWorld();
    };
    const targets=[
      {id:'guild',label:'🏛️ 길드 (스토리 모드 허브)',action:go('dsel')},
      {id:'sb_vendor',label:'좌판 상인 · 상점가 안내',caption:'좌판 상인',job:'상점가 안내',action:meetVendor,
        art:()=>{
          const sprite=node('div',undefined,'c2-npc-sprite sb-vendor');
          const walk=atlasFor('ps_o1')?.walk;
          sprite.style.backgroundImage='url('+(walk?.sheet||'art/npc/sprites/npc_ps_o1_walk.webp')+')';
          sprite.style.backgroundSize='400% 400%';
          sprite.style.backgroundPosition='33.333% 0';
          return sprite;
        }},
      {id:'shop',label:'🐾 펫 · 아이템 가게',action:go('shop',{shopTab:'adopt'})},
      {id:'smith',label:'⚒️ 대장간',action:go('forge',{forgeView:'gear',stoneBoot:0,enhRes:null})},
      {id:'potion',label:'🧪 물약 가게',action:go('shop',{shopTab:'potion'})},
      {id:'exit_south',label:'🚪 남쪽 문 (필드)',action:()=>leave('exit_south')},
      {id:'exit_west',label:'⬅️ 서쪽 길 (필드)',action:()=>leave('exit_west')},
      {id:'exit_east',label:'➡️ 동쪽 다리 (필드)',action:()=>leave('exit_east')},
      {id:'exit_east_b',label:'➡️ 동쪽 강변길 (필드)',action:()=>leave('exit_east_b')},
    ];
    const positions=G.c2VillagePositions ||= {};
    if(sbState()?.pending)positions.sb=map.spawn.slice();
    window.openChapterField(body,{...map,points},isRpgM()?rhero():lhero(),[...targets,...folks],{position:positions.sb,onStep(pos){positions.sb=pos;}});
    const stage=sbState()?.stage;
    if(stage!=null&&sbState().pending){
      if(!sbState().revisit)director=sbDirector(body,map,stage);
      sbPlay(refresh,director);
    }
  }
  window.chapterSyntaxbury={open:syntaxburyField};

  // ---- 월드맵 걷기: 큰 대륙 지도를 걸어 다니며 마을·던전 아이콘으로 들어갑니다 ----
  const OW_TOWNS={tn_t:'tn',md_t:'md',rp_t:'rp',ps_t:'ps',rv_t:'rv',sj_t:'sj',cp_t:'cp'};
  function mappedTown(id){
    const world=window.chapterFields?.world;
    const key=id+'_t';
    return OW_TOWNS[key]===id&&world?.sites?.[key]?.kind==='T'&&!!world.points[key];
  }
  window.sbCampaign.mappedTown=mappedTown;
  function overworldField(destination) {
    const map=window.chapterFields?.world;
    if (!map || typeof window.openChapterField!=='function') return;
    const body=hubPanel('월드맵 · 그래머 대륙');
    body.parentElement.classList.add('c2-world','c2-fullfield');
    const panel=node('div',undefined,'c2-world-confirm');
    body.append(panel);
    const sites=map.sites;
    if(tnReturning()){
      const guide=button('🏘️ 텐스필드로 걸어가기',()=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        if(select){select.value='tn_t';select.dispatchEvent(new CustomEvent('change'));}
      });
      guide.classList.add('c2-field-infobtn');body.append(guide);
    }
    const targets=Object.keys(map.points).map(id=>{
      const m=sites[id]||{};
      const town=OW_TOWNS[id];
      const episode=town&&episodes.get(town);
      return {id,label:town&&episode?townFor(episode):(id==='d4'?'🏘️ Syntaxbury · 신택스베리':(m.ko||id)),action:()=>askSite(id)};
    });
    const siteAt=new Map(Object.entries(map.points).map(([id,p])=>[p[0]+','+p[1],id]));
    let ignore=null;
    function askSite(id) {
      panel.replaceChildren();
      const town=OW_TOWNS[id];
      const m=sites[id]||{};
      if (town&&mappedTown(town)) {
        panel.append(node('b','🏘️ '+(townFor(episodes.get(town))||m.ko)));
        if(town==='md'&&tnStep()&&!['done','arrived'].includes(tnStep())){
          panel.append(node('span',tnGoal()),button('계속 걷기',()=>panel.replaceChildren()));
          return;
        }
        panel.append(button('마을에 들어가기',()=>{
          if(town==='tn'&&tnStep()){enterTensefield();return;}
          closeDialogueIfOpen();twOpen(town);
          if(town==='md'&&['done','arrived'].includes(tnStep())){
            openTownField(episodes.get(town));
            if(tnStep()==='done'){
              show('사라진 한 단어',[
                sbLine('버벨라','There’s the bridge!|What does the sign say?', '1:저기 다리예요!|2:표지판에 뭐라고 쓰여 있죠?'),
                sbLine('나','“You must cross the bridge.”|Will was right.|The word “not” is gone!', '1:‘다리를 건너야 합니다.’|2:윌의 말이 맞았어.|3:not이 사라졌어!'),
                sbLine('경비대장 쿠든','Stop!|The bridge is unsafe.|Help me warn the others!', '1:멈추세요!|2:다리가 위험합니다.|3:사람들에게 알릴 수 있게 도와주세요!')
              ],()=>{SV.sbArc.tense='arrived';saveNow();},null,{dock:true,questTitle:'사라진 한 단어',confirm:true,skip:false});
            }
          }
        }));
      } else {
        if (id==='d4') {
          panel.append(node('b','🏘️ Syntaxbury · 신택스베리'));
          panel.append(node('span','신택스 왕국의 시장 마을입니다. 길드·상점·대장간·물약 가게가 있어요.'));
          panel.append(button('마을에 들어가기',()=>{closeDialogueIfOpen();syntaxburyField();}));
          panel.append(button('계속 걷기',()=>{panel.replaceChildren();}));
          return;
        }
        if (id==='cv') {
          const shopAt=(tab)=>()=>{closeDialogueIfOpen();G.owDungeon=true;G.owHome=null;G.owAuto=false;G.toast=null;Object.assign(G,{scr:'shop',shopTab:tab});sfx('select');render();};
          panel.append(node('b',"🛒 Merchants' Caravan · 상인의 카라반"));
          panel.append(node('span','길을 오가는 상인들의 마차 야영지입니다. 펫과 물약을 살 수 있어요.'));
          panel.append(button('🐾 펫 · 아이템 보기',shopAt('adopt')));
          panel.append(button('🧪 물약 사기',shopAt('potion')));
          panel.append(button('계속 걷기',()=>{panel.replaceChildren();}));
          return;
        }
        const unlocked=wmUnlocked(id);
        const d=typeof wmDg==='function'?wmDg(id):null;
        panel.append(node('b',(unlocked?'⚔️ ':'🔒 ')+(d?.name||m.ko||id)));
        if (d?.desc) panel.append(node('span',d.desc.replace(/<[^>]+>/g,'')));
        if (unlocked) panel.append(button(id==='TEMPLE'?'신전에 들어가기':'던전에 들어가기',()=>{closeDialogueIfOpen();G.owDungeon=true;G.owHome=null;wmEnter(id);}));
        else panel.append(node('span',!sbAllows(id)?(sbGoal()||'신택스베리 사건부터 해결하세요.'):'아직 잠겨 있습니다. 앞 단계의 던전을 먼저 클리어하세요.'));
      }
      panel.append(button('계속 걷기',()=>{panel.replaceChildren();}));
    }
    const positions=G.c2VillagePositions ||= {};
    const poolSites=Object.keys(map.points).filter(id=>typeof GRMAP!=='undefined'&&GRMAP[id]&&GQD[GRMAP[id].pool]?.length);
    const nearestPool=([x,y])=>{
      let best=null,gap=Infinity;
      for (const id of poolSites) {
        const [px,py]=map.points[id];
        const d=(px-x)**2+(py-y)**2;
        if (d<gap) {gap=d;best=id;}
      }
      return best;
    };
    // 화면(주변)에 보이는 던전들의 몬스터를 거리 가중치로 섞어서 만난다.
    const mixedSite=([x,y])=>{
      const near=poolSites.map(id=>{const [px,py]=map.points[id];return {id,d:Math.hypot(px-x,py-y)};}).filter(o=>o.d<=26);
      if (!near.length) return nearestPool([x,y]);
      const weights=near.map(o=>1/(o.d+5));
      let roll=Math.random()*weights.reduce((a,b)=>a+b,0);
      for (let i=0;i<near.length;i++) {roll-=weights[i];if (roll<=0) return near[i].id;}
      return near[0].id;
    };
    const encounterDistance=()=>8+Math.floor(Math.random()*7);
    function fightInBattleScreen(id) {
      const dungeon=wmDg(id);
      const mobs=dungeon?genRunG({id}).filter(item=>!item.boss):[];
      if (!mobs.length) return false;
      const keep={};
      for (const key of ['scr','dg','mates','pets','run','ei','hp','deaths','streak','done','first','b','pick','sel','ok','tot','okw','totw','wrongs','goldRun','clearPaid','fails','t0','maxCmb','cmb','rpg']) keep[key]=G[key];
      const finish=()=>{
        G.owFight=null;
        Object.assign(G,keep);
        render();
        overworldField();
      };
      closeDialogueIfOpen();
      Object.assign(G,{rpg:false,dg:dungeon,mates:dungeon.need.slice(),pets:1,run:[pick(mobs)],ei:0,hp:3,deaths:0,streak:0,done:false,first:true,b:null,pick:null,sel:null,ok:0,tot:0,okw:0,totw:0,wrongs:[],goldRun:0,clearPaid:false,fails:0,t0:Date.now(),maxCmb:0,cmb:0,owFight:{finish},scr:'battle'});
      sfx('formed');
      render();
      return true;
    }
    function encounter(at) {
      const id=mixedSite(at);
      if (!id) return false;
      if (!isRpgM() && fightInBattleScreen(id)) return true;
      const X=GRMAP[id];
      const all=GQD[X.pool].map(gqItem);
      const level=LV();
      const by=n=>all.filter(item=>item.lv===n);
      let bag=level==='expert'?by(3):level==='beginner'?by(1):by(2);
      if (bag.length<5) bag=all;
      const item=pick(bag);
      const monster=pick(X.mons);
      const variant=pick(VAR[monster]||[['','']]);
      const name=(variant[0]||'')+(MNAME[monster]||monster);
      panel.replaceChildren();
      panel.dataset.answer=item.ans;
      const portrait=node('div',undefined,'c2-field-monster');
      portrait.innerHTML=sp(monster,'','MON');
      fill(portrait);
      if (variant[1]) portrait.style.filter=variant[1];
      panel.append(portrait,node('b','⚔️ '+name+'이(가) 나타났다!'),node('span',item.s.replace(/____/g,'＿＿＿')));
      const done=button('계속 걷기',()=>{panel.replaceChildren();delete panel.dataset.answer;});
      for (const option of shuffle(item.o)) {
        const choice=button(option,()=>{
          panel.querySelectorAll('button').forEach(b=>{b.disabled=true;});
          let message;
          if (option===item.ans) {
            const today=new Date().toISOString().slice(0,10);
            const record=SV.owEnc?.d===today?SV.owEnc:(SV.owEnc={d:today,n:0});
            if (record.n<10) {record.n++;SV.cry+=2;saveNow();message='물리쳤다! 💎 +2';}
            else message='물리쳤다! (오늘 보상은 모두 받았어요)';
          } else message='아쉽다, 놓쳤다… 정답: '+item.ans;
          panel.append(node('span',message+' · '+item.ko),node('span',item.why.replace(/<[^>]+>/g,'')),done);
        });
        panel.append(choice);
      }
      return true;
    }
    window.openChapterField(body,map,isRpgM()?rhero():lhero(),targets,{
      position:positions.world||SV.sbWalkBack,
      onStep(next) {
        positions.world=next;
        if(SV.sbWalkBack)SV.sbWalkBack=next.slice();
        const id=siteAt.get(next[0]+','+next[1]);
        if (!id) ignore=null;
        else if (ignore!==id) {
          ignore=id;
          askSite(id);
          return true;
        }
        if (map.zones[next[1]]?.[next[0]]==='.') return false;
        G.c2OwSteps=(G.c2OwSteps??encounterDistance())-1;
        if (G.c2OwSteps>0) return false;
        G.c2OwSteps=encounterDistance();
        if (G.dev&&G.devNoEnc) return false;
        return encounter(next);
      },
    });
    if((destination==='d5'&&sbAllows('d5'))||(destination==='tn_t'&&mappedTown('tn')&&tnGoal())||(destination&&destination===tnDestination())||(destination==='md_t'&&tnStep()==='done'&&mappedTown('md'))){
      const select=body.querySelector('select[aria-label="탐험 목적지"]');
      if(select){select.value=destination;select.dispatchEvent(new CustomEvent('change',{detail:{guide:true}}));}
    }
  }
  window.chapterOverworld={open:overworldField};
  // 개발자 모드 전용: 마을·월드맵 바로 이동, 적 조우 켜기/끄기
  window.c2Dev={
    places:()=>[['__world','🗺️ 월드맵'],['d4','🏘️ 신택스베리'],...Object.keys(TOWN).filter(mappedTown).map(id=>[id,'🏘️ '+townFor(episodes.get(id))])],
    go(id) {
      closeDialogueIfOpen();
      G.owDungeon=false;
      if (id==='__world') overworldField();
      else if (id==='d4') syntaxburyField();
      else if(mappedTown(id))twOpen(id);
    },
    encOn:()=>!G.devNoEnc,
    toggleEnc() {G.devNoEnc=!G.devNoEnc;return !G.devNoEnc;},
  };
  document.addEventListener('click',event=>{
    if (event.target.closest?.('#wmwalk')) overworldField();
  });

  function meadowField() {
    const map=window.chapterFields?.meadow;
    if(!map||typeof window.openChapterField!=='function')return;
    const episode=episodes.get(meadowId);
    const state=activeMeadow();
    const remaining=meadowRemaining(state);
    const leave=()=>{closeDialogueIfOpen();G.scr='dsel';render();overworldField();};
    const body=hubPanel('Be Meadow · 비 초원',leave);
    body.querySelector('button').textContent='월드맵으로 돌아가기';
    const start=map.spawn;
    const position=state?.position;
    let at=position||start;
    let steps=G.c2MeadowSteps??(G.c2MeadowSteps=drawEncounterDistance());
    const status=node('p',remaining===null?'초원 길을 걷다 보면 몬스터와 만납니다.':remaining?
      `남은 일반 몬스터 ${remaining}마리 · 계속 탐험하세요.`:'일반 몬스터를 모두 쓰러뜨렸습니다. 수호자 제단으로 가세요.');
    status.setAttribute('role','status');
    body.append(status);
    const targets=[
      {id:'town',label:'월드맵 출구',action:leave},
      {id:'guardian',label:displayName(episode.boss_en,episode.boss),art:()=>{
        const portrait=node('div',undefined,'c2-field-monster');
        portrait.innerHTML=sp(GRMAP.g1.boss.mon,'','MON');
        fill(portrait);
        return portrait;
      },action:()=>{
        if (!beginMeadowFight(at,true)) status.textContent='수호자는 아직 길을 막고 있습니다. 초원을 더 탐험하세요.';
      }},
    ];
    fullscreenField(body,'Be Meadow · 비 초원',false);
    window.openChapterField(body,map,state?.rpg||isRpgM()?rhero():lhero(),targets,{
      position,
      onStep(next) {
        at=next;
        if (state) state.position=next;
        if (remaining===0 || Math.abs(next[0]-start[0])+Math.abs(next[1]-start[1])<=2) return false;
        if (G.dev&&G.devNoEnc) return false;
        if (state) return --state.steps<=0 && beginMeadowFight(next,false);
        G.c2MeadowSteps=--steps;
        return steps<=0 && beginMeadowFight(next,false);
      },
    });
  }

  function meadowBeforeRender() {
    if (G.dg?.id!==meadowId || G.rvm) return false;
    const rpg=G.scr==='rbattle';
    if (!rpg && G.scr!=='battle') return false;
    const source=rpg?G.rp:G.run?.[0];
    if (!source) return false;
    let state=G.c2Meadow;
    if (state?.pending && state.rpg===rpg) {
      state.pending=false;
      source.c2Meadow=state;
      saveMeadow(state);
      return false;
    }
    if (!source.c2Meadow) return false;
    state=G.c2Meadow=source.c2Meadow;
    const advanced=meadowIndex(state)>state.lastFight;
    const previous=meadowEnemies(state)[state.lastFight];
    if (!state.onField && (!advanced || !previous || previous.boss)) return false;
    state.onField=true;
    state.lastFight=meadowIndex(state);
    if (state.steps<=0) state.steps=drawEncounterDistance();
    G.scr='c2meadow';
    syncBgm();
    saveMeadow(state);
    meadowField();
    return true;
  }

  function decorateTown(episode) {
    const cards=document.querySelectorAll('#app .twn');
    const saved=episodeState(episode.id);
    const cleared=twCleared(episode.id);
    const representative=episode.residents.find(resident=>(resident.name_legacy||resident.name)===(episode.completion.speaker_legacy||episode.completion.speaker));
    const heading=document.querySelector('#app .speaker');
    if (heading) heading.textContent=townFor(episode);
    for (const resident of episode.residents) {
      const card=cards[resident.index];
      if (!card) continue;
      const name=card.querySelector('.twh b');
      if (name) name.textContent=displayName(resident.name_en,resident.name);
      card.append(button('스토리 대화',()=>townDialogue(episode,resident)));
    }
    const map=mappedTown(episode.id)&&window.chapterFields?.villages?.[episode.id];
    if (map && typeof window.openChapterField==='function') {
      const entry=button('마을 탐험',()=>villageField(episode,map));
      document.querySelector('#app .speaker')?.after(entry);
    }
    if (chapterWorld) {
      const residents=button('다른 주민 만나기',()=>chapterWorld.town(episode.id,closeDialogue));
      document.querySelector('#app .speaker')?.after(residents);
    }
    townEvents(episode,cleared);
    if (!cleared || !representative) return;
    cards[representative.index].append(button(saved.rewardClaimed?'마을 완료 대화 다시 보기':'페이지와 기념품 받기',()=>{
      if (!twCleared(episode.id)) return;
      const position=story.episodes.indexOf(episode);
      const prior=story.episodes[position-1];
      const canLink=prior ? episodeState(prior.id).rewardClaimed : true;
      const allOthers=[...episodes.keys()].every(id=>id===episode.id||episodeState(id).rewardClaimed);
      const hasAnotherPage=[...episodes.keys()].some(id=>id!==episode.id&&episodeState(id).rewardClaimed);
      const relevantClear=hasAnotherPage ? episode.boss_clear : episode.boss_clear.filter(line=>!line.en.includes('another page'));
      const lines=[...relevantClear,episode.completion];
      const next= !episodeState(episode.id).seenEvents?.nextDialogue &&
        ((episode.next_id&&canLink)||(!episode.next_id&&allOthers));
      if (next) lines.push(episode.next_dialogue);
      show(titleFor(episode),lines,()=>{
        if (!episodeState(episode.id).rewardClaimed && twCleared(episode.id)) {
          update(episode.id,{accepted:true,rewardClaimed:true});
        }
        rememberEpisode(episode.id,'completion');
        if (next) rememberEpisode(episode.id,'nextDialogue');
        render();
      });
    }));
  }

  function decorate() {
    if (G.scr==='title') {
      const container=document.querySelector('#app #go')?.parentElement;
      if(container&&!container.querySelector('#c2-dialogue-settings')){
        const entry=button('⚙️ 대화 설정',()=>dialogueSettings());
        entry.id='c2-dialogue-settings';
        entry.style.marginTop='10px';
        container.append(entry);
      }
    }
    if(dataReady&&!worldOpen()&&G.scr==='town'&&G.tw?.id==='tn'&&SV.sbArc?.farewell){
      const title=document.querySelector('#app .speaker');
      if(title&&!document.querySelector('#tn-entry')){
        const episode=episodes.get('tn');
        title.textContent=townFor(episode);
        const entry=button('텐스필드 마을 탐험',()=>openTownField(episode));
        entry.id='tn-entry';title.after(entry);
        document.querySelectorAll('#app .twn .twh b').forEach((label,i)=>{
          const resident=episode.residents[i];
          if(resident)label.textContent=displayName(resident.name_en,resident.name);
        });
      }
    }
    if (!dataReady || !worldOpen()) return;
    decorateSpecial();
    const app=document.getElementById('app');
    decorateFinale(app);
    recordHideoutClear();
    if (G.scr==='dsel' && !app.querySelector('#c2-library')) {
      const entry=button('Chapter II · 그래머 대도서관',library);
      entry.id='c2-library';
      const host=app.querySelector('.card') || app;
      host.prepend(entry);
      if (serialReading) entry.after(button('모험가의 수첩',()=>serialReading.notebook()));
    }
    const episode=episodes.get(G.scr==='town' ? G.tw?.id : G.dg?.id);
    if (!episode || app.querySelector('[data-c2]')) return;
    if (G.scr==='town') {
      decorateTown(episode);
      app.querySelector('.twn')?.setAttribute('data-c2','');
    }
    const boss=G.scr==='battle' ? G.run?.[G.ei]?.boss : G.scr==='rbattle' && G.rp?.en?.[G.rp.ei]?.boss;
    if (boss && !G.rvm) {
      const entry=button(episodeState(episode.id).seenEvents?.boss?'보스 대화 다시 보기':'보스 대화',
        ()=>show(titleFor(episode),[...episode.boss_intro,...sceneLines(scenesByTown.get(episode.id)?.boss.lines||[])],
          ()=>rememberEpisode(episode.id,'boss'),null,{art:sceneArt(episode,true)}));
      entry.dataset.c2='';
      const caption=node('span',displayName(episode.boss_en,episode.boss));
      const item=node('div',undefined,'c2-actions');
      item.append(caption,entry);
      (app.querySelector('.card') || app).prepend(item);
    }
  }

  function specialState(townId) {
    return SV.specialQuests?.[townId] || {};
  }

  function saveSpecial(townId, changes) {
    const quests=SV.specialQuests ||= {};
    quests[townId]={...quests[townId],...changes};
    saveNow();
  }

  function clueAvailable(townId,index) {
    return twCleared(townId) || !!SV.town?.[townId]?.q?.[index];
  }

  function readClue(quest,index,back,collect) {
    const townId=quest.town_id;
    show(specialTitle(quest),[quest.clues[index]],()=>{
      if (collect && clueAvailable(townId,index) && !specialState(townId).clues?.[index]) {
        saveSpecial(townId,{clues:{...specialState(townId).clues,[index]:true}});
      }
    },back,{palette:specialPalette,gloss:true,skip:!collect});
  }

  function specialTitle(quest) {
    return displayName(quest.title_en,quest.title_ko);
  }

  const caseBoards = {
    identity_match:'안내소의 이름표와 위치', order_builder:'주문표와 확인 질문',
    safety_plan:'통행 경로와 안전 장비', suspect_match:'수색 대상과 목격 기록',
    detective:'용의자와 책의 회수 장소', memory_archive:'편지의 인물과 사건',
    manuscript_decode:'발견자와 비문의 내용', wish_solution:'소원과 해결 방법',
    lost_found:'분실물에 주인 연결하기', goal_match:'여행 목표와 활동',
    witness_board:'목격한 일과 느낀 일', festival_setup:'축제 물품과 안전 표지',
    seal_puzzle:'문을 연 열쇠와 필요한 덕목',
  };

  function saveAnswers(quest, correct) {
    const townId=quest.town_id;
    const saved=specialState(townId);
    if (!quest.clues.every((_,i)=>saved.clues?.[i])) return;
    const answers={...saved.answers};
    for (const task of correct) answers[task.id]=true;
    const complete=quest.tasks.every(task=>answers[task.id]);
    saveSpecial(townId,{answers,...(complete?{completionFlag:quest.reward.id}:{})});
  }

  function taskField(task) {
    const field=node('fieldset',undefined,'c2-task');
    const english=node('legend',task.question_en);
    english.lang='en';
    field.append(english);
    if (reading.mode!=='english' && task.question_ko) field.append(node('p',task.question_ko));
    return field;
  }

  function feedbackBox() {
    const feedback=node('p',undefined,'c2-feedback');
    feedback.setAttribute('role','status');
    return feedback;
  }

  function caseBoard(quest,saved,back) {
    const board=node('section',undefined,'c2-case');
    const feedback=feedbackBox();
    const selected=new Map();
    const slots=[];
    const allDone=quest.tasks.every(task=>saved.answers?.[task.id]);
    board.append(node('h4',caseBoards[quest.interaction_type] ||
      (quest.interaction_type==='ranking'?'시상대 배치':'사건 기록')));
    if (!allDone) board.append(node('p','각 칸에 후보를 놓고 제출하세요.'));
    for (const [index,task] of quest.tasks.entries()) {
      const field=taskField(task);
      field.classList.add('c2-slot');
      if (saved.answers?.[task.id]) {
        field.append(node('p',task.options[task.correct_index],'c2-placement'));
      } else {
        const placement=node('p','비어 있음','c2-placement');
        placement.setAttribute('aria-live','polite');
        const options=node('div',undefined,'c2-actions');
        const choices=task.options.map((choice,i)=>{
          const option=button(choice,()=>{
            selected.set(task.id,i);
            placement.textContent=choice;
            placement.lang='en';
            choices.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));
            updateSubmit();
          });
          option.lang='en';
          option.setAttribute('aria-pressed','false');
          return option;
        });
        options.append(...choices);
        field.append(placement,options);
        slots.push({task,field});
      }
      if (quest.interaction_type==='ranking') {
        field.classList.add('c2-podium');
        field.dataset.place=String(index+1);
      }
      board.append(field);
    }
    const submit=button('배치 제출',()=>{
      const correct=slots.filter(({task})=>selected.get(task.id)===task.correct_index);
      const wrong=slots.filter(slot=>!correct.includes(slot));
      if (!wrong.length) {saveAnswers(quest,correct.map(slot=>slot.task));back();return;}
      if (correct.length) {
        saveAnswers(quest,correct.map(slot=>slot.task));
        for (const {field,task} of correct) {
          field.querySelector('.c2-actions').remove();
          field.querySelector('.c2-placement').textContent=task.options[task.correct_index];
        }
        slots.splice(0,slots.length,...wrong);
      }
      feedback.textContent=wrong.map(({task})=>task.retry_ko).join(' ');
      updateSubmit();
    });
    function updateSubmit() {
      const choices=quest.tasks.map(task=>saved.answers?.[task.id]?task.options[task.correct_index]:task.options[selected.get(task.id)]);
      const duplicate=quest.interaction_type==='ranking' && choices[0] && choices[0]===choices[1];
      submit.disabled=!!duplicate || slots.some(({task})=>!selected.has(task.id));
      if (duplicate) feedback.textContent='1위와 2위에는 서로 다른 선수를 놓아야 합니다.';
      else if (feedback.textContent==='1위와 2위에는 서로 다른 선수를 놓아야 합니다.') feedback.textContent='';
    }
    if (!allDone) {
      updateSubmit();
      board.append(submit,feedback);
    }
    return board;
  }

  function chronology(task) {
    const order=['Baking bread','Buying apples','Delivering the cake'].map(event=>task.options.indexOf(event));
    return order[0]===task.correct_index && order.every(index=>index>=0) ? order : null;
  }

  function timelineTask(quest,task,back,sequence) {
    const field=taskField(task);
    field.append(node('p','위·아래 버튼으로 이른 사건부터 순서대로 배치하세요.'));
    const order=task.options.map((_,index)=>index);
    const list=node('ol',undefined,'c2-timeline');
    const feedback=feedbackBox();
    function renderOrder(focusIndex,direction) {
      list.replaceChildren(...order.map((index,position)=>{
        const row=node('li');
        const event=node('span',task.options[index]);
        event.lang='en';
        const controls=node('div',undefined,'c2-actions');
        for (const delta of [-1,1]) {
          const move=button(delta<0?'↑':'↓',()=>{
            const other=position+delta;
            [order[position],order[other]]=[order[other],order[position]];
            feedback.textContent='';
            renderOrder(other,delta);
          });
          move.setAttribute('aria-label',task.options[index]+(delta<0?' 위로':' 아래로'));
          move.dataset.delta=delta;
          move.disabled=position+delta<0 || position+delta>=order.length;
          controls.append(move);
        }
        row.append(event,controls);
        return row;
      }));
      if (focusIndex!==undefined) {
        const row=list.children[focusIndex];
        (row.querySelector('[data-delta="'+direction+'"]:not(:disabled)') || row.querySelector('button:not(:disabled)')).focus();
      }
    }
    renderOrder();
    field.append(list,button('시간표 제출',()=>{
      if (order.some((index,i)=>index!==sequence[i])) {feedback.textContent=task.retry_ko;return;}
      saveAnswers(quest,[task]);
      back();
    }),feedback);
    return field;
  }

  function choiceTask(quest,task,back, map) {
    const field=taskField(task);
    const feedback=feedbackBox();
    const options=node('div',undefined,map?'c2-map c2-map-'+quest.town_id:'c2-actions');
    if (map) field.append(node('p','약도에서 단서와 일치하는 지점을 선택하세요.'));
    task.options.forEach((choice,index)=>{
      const option=button(choice,()=>{
        if (index!==task.correct_index) {feedback.textContent=task.retry_ko;return;}
        saveAnswers(quest,[task]);
        back();
      });
      option.lang='en';
      if (map) option.classList.add('c2-map-point');
      options.append(option);
    });
    field.append(options,feedback);
    return field;
  }

  function renderSpecialTasks(body,quest,saved,back) {
    const type=quest.interaction_type;
    if (Object.hasOwn(caseBoards,type) || type==='ranking') {
      body.append(caseBoard(quest,saved,back));
      return;
    }
    const map=['map_search','navigation','message_restore'].includes(type);
    for (const [i,task] of quest.tasks.entries()) {
      const sequence=i===0 && type==='timeline' ? chronology(task) : null;
      if (saved.answers?.[task.id]) {
        const field=taskField(task);
        field.append(node('p','해결 완료'));
        body.append(field);
      } else if (sequence) {
        body.append(timelineTask(quest,task,back,sequence));
      } else {
        body.append(choiceTask(quest,task,back,map&&i===0));
      }
    }
  }

  function specialJournal(townId, exit) {
    closeDialogueIfOpen();
    const quest=specialQuests.get(townId);
    const title='특별 퀘스트 일지';
    dialogue=node('dialog',undefined,'c2-dialog');
    dialogue.setAttribute('aria-label',title);
    document.body.append(dialogue);
    const body=node('div',undefined,'c2-body');
    dialogue.append(body);
    dialogue.addEventListener('cancel',event=>{event.preventDefault();closeDialogue();});
    body.append(node('h2',title));
    const back=()=>specialJournal(townId,exit);
    const navigation=node('div',undefined,'c2-actions');
    if (quest) navigation.append(button('퀘스트 목록',()=>specialJournal(undefined,exit)));
    else if (exit) navigation.append(button('대도서관으로',exit));
    navigation.append(button('닫기',closeDialogue));
    body.append(navigation);
    if (quest) {
      const saved=specialState(townId);
      const count=quest.clues.filter((_,i)=>saved.clues?.[i]).length;
      body.append(node('h3',specialTitle(quest)),node('p',quest.premise_ko),
        node('p',`수집한 단서 ${count} / ${quest.clues.length}${saved.completionFlag?' · 사건 해결 완료':''}`));
      const evidence=node('ol',undefined,'c2-evidence');
      quest.clues.forEach((clue,i)=>{
        const row=node('li');
        if (saved.clues?.[i]) row.append(button(clue.speaker+' · 단서 다시 보기',()=>readClue(quest,i,back,false)));
        else row.append(node('span',clue.speaker+' · 미수집'));
        evidence.append(row);
      });
      body.append(evidence);
      if (count<quest.clues.length) {
        body.append(node('p','마을에서 주민의 말을 고치거나 관련 던전을 클리어한 후, 주민에게 단서를 들을 수 있어요.'));
        if (mappedTown(townId)&&(G.scr!=='town' || G.tw?.id!==townId)) {
          body.append(button('마을 방문',()=>{closeDialogue();twOpen(townId);}));
        }
      } else {
        renderSpecialTasks(body,quest,saved,back);
      }
      if (saved.completionFlag && !episodeState(townId).seenEvents?.nextDialogue &&
          (!quest.next_id ? [...episodes.keys()].every(id=>episodeState(id).rewardClaimed) : true)) {
        body.append(button('후속 대화',()=>show(specialTitle(quest),[quest.next_dialogue],
          ()=>rememberEpisode(townId,'nextDialogue'),back)));
      }
    } else {
      const list=node('ul');
      for (const item of specialQuests.values()) {
        const saved=specialState(item.town_id);
        const count=item.clues.filter((_,i)=>saved.clues?.[i]).length;
        const row=node('li');
        row.append(button(`${item.town_en} · ${item.title_ko} · ${saved.completionFlag?'해결 완료':count+' / '+item.clues.length}`,
          ()=>specialJournal(item.town_id,exit)));
        list.append(row);
      }
      body.append(list);
    }
    dialogue.showModal();
  }

  function decorateSpecial() {
    if (!specialQuests.size) return;
    const app=document.getElementById('app');
    if (app.querySelector('[data-special-quest]')) return;
    if (G.scr==='dsel') {
      const entry=button('특별 퀘스트 일지',()=>specialJournal());
      entry.dataset.specialQuest='';
      (app.querySelector('.card') || app).prepend(entry);
    } else if (G.scr==='town') {
      const quest=specialQuests.get(G.tw?.id);
      if (!quest) return;
      const entry=button('특별 퀘스트 일지',()=>specialJournal(quest.town_id));
      entry.dataset.specialQuest='';
      (app.querySelector('.card') || app).prepend(entry);
      const cards=app.querySelectorAll('.twn');
      quest.clues.forEach((_,i)=>{
        const collected=specialState(quest.town_id).clues?.[i];
        const clue=button(collected?'단서 다시 보기':'특별 퀘스트 단서',()=>readClue(quest,i,()=>{
          render();
          specialJournal(quest.town_id);
        },!collected));
        clue.disabled=!clueAvailable(quest.town_id,i) && !collected;
        if (clue.disabled) clue.title='주민 교정 또는 던전 클리어 후 열립니다.';
        cards[i]?.append(clue);
      });
    }
  }

  function validateSpecial(data) {
    if (!Array.isArray(data.palette) || !data.palette.every(c=>/^#[0-9a-f]{6}$/i.test(c))) throw new Error('Invalid special quest palette');
    const ids=new Set();
    for (const quest of data.quests) {
      const episode=episodes.get(quest.town_id);
      if (!episode || ids.has(quest.town_id) || quest.clues.length!==4 || quest.tasks.length!==2 ||
          quest.town_en!==episode.town_en || quest.reward.type!=='completion_flag' ||
          quest.clues.some((line,i)=>line.speaker!==episode.residents.find(r=>r.index===i)?.name_en ||
            !line.chunks.length || line.chunks.length>12 ||
            !line.chunks.every(chunk=>typeof chunk.en==='string' && typeof chunk.ko==='string')) ||
          quest.tasks.some(task=>task.options.length!==3 || !Number.isInteger(task.correct_index) ||
            task.correct_index<0 || task.correct_index>=task.options.length ||
            !task.evidence_indices.length || task.evidence_indices.some(i=>!Number.isInteger(i)||!quest.clues[i]))) {
        throw new Error('Invalid special quest: '+quest.town_id);
      }
      ids.add(quest.town_id);
    }
    if (ids.size!==episodes.size) throw new Error('Incomplete special quest coverage');
  }

  const companionIds={Subject:'tank',Verbella:'healer',Comple:'paladin',Ob:'dealer',Oxy:'shaman',Indy:'trader',Direct:'item',Modi:'pet'};
  let scenesByTown=new Map();
  let finaleDungeon;

  function sceneLines(lines) {
    return lines.map(line=>({...line,speaker:line.speaker||({
      Narrator:'내레이션',Lexion:'렉시온',Subject:'서브젝',Verbella:'버벨라',Comple:'컴플리',
      Ob:'오브',Oxy:'옥시',Indy:'인디',Direct:'디렉',Modi:'모디',Silentius:'사일렌티우스',Corectus:'코렉투스',Miscom:'미스콤',Communus:'콤무누스','Dark Knight':'다크나이트',
    }[line.speaker_en]||line.speaker_en)}));
  }

  function sceneArt(episode,boss=false) {
    if (boss) return {mon:GRMAP[episode.id].boss.mon};
    return {image:'nb_'+DUNGEONS.find(d=>d.id===episode.id).bg+'.jpg'};
  }

  function townEvents(episode,cleared) {
    const scene=scenesByTown.get(episode.id);
    if (!scene) return;
    const hub=document.querySelector('#app .card');
    if (!hub) return;
    const options=node('div',undefined,'c2-actions');
    const sections=[['entry','마을 도착 장면']];
    if (cleared) sections.push(['recovery','마을 회복 장면']);
    if (specialState(episode.id).completionFlag) sections.push(['special_complete','특별 퀘스트 해결 장면']);
    for (const [key,title] of sections) {
      const saved=episodeState(episode.id).seenEvents?.[key];
      options.append(button(title+(saved?' 다시 보기':''),()=>show(title,sceneLines(scene[key].lines),
        ()=>{rememberEpisode(episode.id,key);render();},null,{art:sceneArt(episode)})));
    }
    for (const companion of expansion.companions.filter(item=>item.quest.town_id===episode.id)) {
      if (!cleared) continue;
      const key='companion:'+companion.character_key;
      const unit=companionIds[companion.character_key];
      const party=G.dg?.id===episode.id && G.tw?.cont ? G.mates : DUNGEONS.find(d=>d.id===episode.id).need;
      const available=unit==='tank' || (unit==='pet' ? !!PETS[SV.pet] : Array.isArray(party)&&party.includes(unit));
      const title=companion.quest.title_en;
      const saved=episodeState(episode.id).seenEvents?.[key];
      const action=button(title+(saved?' 다시 보기':''),()=>show(title,sceneLines(companion.quest.dialogue),
        ()=>companionActivity(episode,companion,key),null,{art:sceneArt(episode)}));
      action.disabled=!available;
      if (!available) action.title='이 동료가 함께할 때 열립니다.';
      options.append(action);
    }
    hub.insertBefore(options,hub.querySelector('.twn'));
  }

  function companionActivity(episode,companion,key) {
    const body=hubPanel(companion.quest.title_en,()=>{closeDialogue();render();});
    body.querySelector('button').textContent='마을로';
    const quest=specialQuests.get(episode.id);
    const clues=quest?.clues.filter((_,i)=>specialState(episode.id).clues?.[i]) || [];
    const back=()=>companionActivity(episode,companion,key);
    if (clues.length) body.append(button('수집한 단서 복습',()=>show(companion.quest.title_en,clues,null,back,{palette:specialPalette,gloss:true})));
    else body.append(node('p','수집한 단서는 마을의 특별 퀘스트 일지에서 복습할 수 있습니다.'));
    body.append(button('동료 기록 남기기',()=>{rememberEpisode(episode.id,key);closeDialogue();render();}));
  }

  function registerHideouts(lairs) {
    for (const lair of lairs) {
      const townIds=lair.unlock.all_verified.map(rule=>rule.split('_')[0]);
      const source=GRMAP[townIds[0]];
      if (!source || DUNGEONS.some(d=>d.id===lair.id)) throw new Error('Invalid hideout '+lair.id);
      const dungeon={id:lair.id,name:displayName(lair.title_en,lair.title_ko),
        mon:source.boss.mon,bg:source.bg,mix:true,full:true,open:false,
        need:['healer','paladin','dealer','shaman','trader','item'],enc:true,
        size:townIds.length,form:'1~5',storyRewardOnly:true,
        formed:'확인한 단서를 지키고 간부를 물리치세요.',
        sample:lair.boss.name_en,next:'대도서관 이야기 일지에서 귀환 보고를 할 수 있습니다.',
      };
      DUNGEONS.push(dungeon);
      hideoutDungeons.set(lair.id,{lair,dungeon,townIds});
    }
    const previous=genRun;
    genRun=function(dungeon){
      const entry=hideoutDungeons.get(dungeon.id);
      if(!entry)return previous.apply(this,arguments);
      return entry.townIds.map((id,i)=>{
        const question=genRunG({id}).find(item=>item.type==='gq'&&!item.boss);
        return {...question,boss:true,big:true,mon:dungeon.mon,
          mname:displayName(entry.lair.boss.name_en,entry.lair.boss.name_ko),
          hp0:Math.round(100*(1-i/entry.townIds.length)),
          hp1:Math.round(100*(1-(i+1)/entry.townIds.length)),talk:'',taunt:'',kill:''};
      });
    };
  }

  const hideoutArt=['nbg_05.webp','nbg_11.webp','nbg_04.webp','nbg_24.webp','nbg_12.webp'];

  function startHideout(id,back) {
    const entry=hideoutDungeons.get(id);
    if(!entry||!worldFlag(id+'_briefing_complete')||!entry.lair.unlock.all_verified.every(worldFlag))return;
    const body=worldPanel(entry.dungeon.name,back,'이야기 일지로');
    const running=peekRun();
    if(running?.id===id)body.append(button('던전 이어서 하기',()=>{closeDialogue();if(loadRun())render();}));
    else if(running)body.append(node('p','기존 던전의 이어하기 기록이 있습니다.'));
    else body.append(button('던전에 들어가기',()=>{
      const room=worldPanel(entry.dungeon.name,back,'이야기 일지로');
      const map={
        image:hideoutArt[[...hideoutDungeons.keys()].indexOf(id)],spawn:[8,7],points:{boss:[8,3]},
        tiles:['#################','#################','#################','######.....######',
          '######.....######','#####.......#####','####.........####','####.........####','#################'],
      };
      window.openChapterField(room,map,isRpgM()?rhero():lhero(),[{
        id:'boss',label:entry.lair.boss.name_en+' · '+entry.lair.boss.name_ko,
        art:()=>{
          const portrait=node('div',undefined,'c2-field-monster');
          portrait.innerHTML=sp(entry.dungeon.mon,'','MON');fill(portrait);return portrait;
        },
        action:()=>{
          closeDialogue();
          G.dg=entry.dungeon;G.mates=G.dg.need.slice();G.pets=1;
          G.rpg=false;G.clearPaid=false;G.fails=0;G.scr='formed';render();
        },
      }]);
    }));
  }

  function recordHideoutClear() {
    if(G.scr!=='clear'||!G.clearPaid)return;
    const entry=hideoutDungeons.get(G.dg?.id);
    if(!entry||worldFlag(entry.lair.reward.id))return;
    worldProgress().flags[entry.lair.reward.id]=true;
    saveWorld();
  }

  function startFinale(back) {
    if (!finaleDungeon || registeredCount()!==18) return;
    const finale=expansion.finale;
    const ready=hubPanel('Sanctuary of Silence · 침묵의 성역',back);
    ready.lastElementChild.textContent='비밀 기록실로';
    ready.append(node('p','네 단계에서 열여덟 문법 영역을 사용합니다.'));
    const savedRun=peekRun();
    if (savedRun?.id===finaleDungeon.id) {
      ready.append(button('성역 이어서 하기',()=>{closeDialogue();if (loadRun()) render();}));
    } else if (savedRun) {
      ready.append(node('p','기존 던전의 이어하기 기록이 남아 있습니다. 해당 모험을 끝낸 뒤 성역에 입장할 수 있습니다.'));
      return;
    }
    ready.append(button('성역 입장',()=>show(finaleDungeon.name,[...sceneLines(finale.opening),...(chapterWorld?.finaleOpening()||[]),...sceneLines(finale.confrontation)],()=>{
      G.dg=finaleDungeon;
      G.mates=finaleDungeon.need.slice();
      G.pets=1;
      G.clearPaid=false;
      G.rpg=false;
      G.scr='formed';
      render();
    },null,{art:{mon:finaleDungeon.mon}})));
  }

  function showEnding(back) {
    const finale=expansion.finale;
    const title=displayName(finale.reward.title_en,finale.reward.title_ko);
    show(title,[...sceneLines(finale.ending),...(chapterWorld?.finaleClosing()||[]),...sceneLines(finale.epilogue)],()=>{if (!progress().seenEvents?.finaleEnding) update(null,{finaleEnding:true,finaleTitle:finale.reward.title_en});},back,{art:{image:'end2.jpg'}});
  }

  function registerFinale() {
    const finale=expansion.finale;
    const existing=DUNGEONS.find(d=>d.id===finale.id);
    if (existing) throw new Error('Finale dungeon collision');
    const mon=EXMAP.d18.boss.mon;
    if (!MON[mon]) throw new Error('Finale fallback monster missing');
    finaleDungeon={
      id:finale.id,name:'Sanctuary of Silence · 침묵의 성역',mon,
      size:8,form:'1~5',full:true,mix:true,open:false,bg:'d6',storyRewardOnly:true,
      need:['healer','paladin','dealer','shaman','trader','item'],enc:true,
      formed:'열여덟 문법 영역을 사용해 미스콤의 오해를 풀어 주세요.',
      sample:'Voices of Identity → Chains of Connection → Freedom of Choice → The Final Voice',
      next:'대도서관 비밀 기록실에서 Chapter II 엔딩을 다시 볼 수 있습니다.',
    };
    DUNGEONS.push(finaleDungeon);
    const existingRun=genRun;
    genRun=function(d) {
      if (d.id!==finaleDungeon.id) return existingRun.apply(this,arguments);
      const questions=[];
      for (const [index,phase] of finale.phases.entries()) for (const id of phase.town_ids) {
        const question=genRunG({id}).find(item=>item.type==='gq'&&!item.boss);
        questions.push({...question,phase:phase.title_en,phaseLine:id===phase.town_ids[0]?chapterWorld?.finalePhase(index):null});
      }
      return questions.map((question,i)=>({
        ...question,mon,mname:displayName(finale.villain.name_en,finale.villain.name_ko),
        talk:'',kill:'',taunt:'',big:true,boss:true,filter:'',
        hp0:Math.round((1-i/questions.length)*100),
        hp1:Math.round((1-(i+1)/questions.length)*100),
      }));
    };
  }

  function decorateFinale(app) {
    if (!finaleDungeon || G.dg?.id!==finaleDungeon.id) return;
    const host=app.querySelector('.card') || app;
    if (G.scr==='battle' && !G.rvm && G.run?.[G.ei]?.phase && !app.querySelector('[data-c2-phase]')) {
      const phase=node('p',G.run[G.ei].phase,'c2-phase');
      phase.dataset.c2Phase='';
      const line=G.run[G.ei].phaseLine;
      if (line) phase.append(' ',button('단계 대화',()=>show(G.run[G.ei].phase,[line])));
      host.prepend(phase);
    }
    if (G.scr==='clear' && G.clearPaid && !app.querySelector('[data-c2-ending]')) {
      const ending=button(progress().seenEvents?.finaleEnding?'엔딩 다시 보기':'Chapter II 엔딩 보기',()=>showEnding(null));
      ending.dataset.c2Ending='';
      host.prepend(ending);
    }
  }

  function expansionReady(data) {
    const known=[...episodes.keys()];
    const checkCoverage=(items,label)=>{
      const ids=items.map(x=>x.town_id);
      if (ids.length!==known.length || known.some(id=>!ids.includes(id))) throw new Error('Invalid '+label+' town coverage');
    };
    checkCoverage(data.cutscenes,'scene');
    checkCoverage(data.finale.phases.flatMap(p=>p.town_ids.map(id=>({town_id:id}))),'finale');
    if (data.finale.phases.length!==4 || data.finale.unlock.registered_unique_pages!==18 ||
        data.companions.some(c=>!companionIds[c.character_key] || !episodes.has(c.quest.town_id)) ||
        known.some(id=>!GQD[GRMAP[id]?.pool]?.length)) throw new Error('Invalid expansion');
    expansion=data;
    scenesByTown=new Map(data.cutscenes.map(scene=>[scene.town_id,scene]));
    registerFinale();
  }

  function libraryReady(data) {
    const roomIds=['grammatica','grammar','world','monsters','journal','secret'];
    if (data.rooms.length!==roomIds.length || roomIds.some(id=>!data.rooms.some(room=>room.id===id)) ||
        data.existing_dungeon_id!=='d16' || data.pages.length!==18 ||
        new Set(data.pages.map(page=>page.id)).size!==18 ||
        data.pages.some(page=>episodes.get(page.town_id)?.page_id!==page.id)) throw new Error('Invalid library');
    for (const section of ['grammar','world','monsters']) {
      if (data[section].length!==18 || new Set(data[section].map(item=>item.town_id)).size!==18 ||
          data[section].some(item=>!episodes.has(item.town_id))) throw new Error('Invalid library '+section);
    }
    for (const item of data.world) {
      const episode=episodes.get(item.town_id);
      if (item.name_en!==episode.town_en || item.residents.length!==4 ||
          item.residents.some(resident=>episode.residents.find(r=>r.index===resident.index)?.name_en!==resident.en)) {
        throw new Error('Invalid library residents: '+item.town_id);
      }
    }
    libraryData=data;
  }

  function validate(data,registry) {
    if (!Array.isArray(data.palette) || !data.palette.every(c=>/^#[0-9a-f]{6}$/i.test(c))) throw new Error('Invalid palette');
    const validateLine=line=>{
      if (!line || !['speaker','en','ko'].every(k=>typeof line[k]==='string') ||
          !Array.isArray(line.chunks) || !line.chunks.length || line.chunks.length>12 ||
          !line.chunks.every(chunk=>typeof chunk.en==='string'&&typeof chunk.ko==='string')) throw new Error('Invalid dialogue');
    };
    const legacyTown=value=>value?.replace(/\s+/g,'');
    const ids=new Set(), pages=new Set();
    for (const episode of data.episodes) {
      const town=TOWN[episode.id];
      const names=registry.episodes[episode.id];
      const boss=GRMAP[episode.id]?.boss;
      if (!names || legacyTown(town?.nm) !== legacyTown(episode.town_legacy) || boss?.mname !== episode.boss_legacy ||
          names.town.en !== episode.town_en || names.boss.en !== episode.boss_en ||
          episode.residents.some(resident=>{
            const named=names.residents.find(row=>row.index===resident.index);
            return named?.legacy!==resident.name_legacy || named?.en!==resident.name_en;
          })) throw new Error('Naming registry mismatch: '+episode.id);
      if (!town || ids.has(episode.id) || pages.has(episode.page_id) || town.n.length!==episode.residents.length ||
          new Set(episode.residents.map(r=>r.index)).size!==town.n.length ||
          episode.residents.some(r=>town.n[r.index]?.who!==(r.name_legacy||r.name))) throw new Error('Town mismatch: '+episode.id);
      ids.add(episode.id);
      pages.add(episode.page_id);
      [...episode.boss_intro,...episode.boss_clear,episode.completion,episode.next_dialogue,
        ...episode.residents.flatMap(r=>[r.before_problem,r.after_recovery])].forEach(validateLine);
    }
    if (ids.size!==18 || Object.keys(TOWN).some(id=>!ids.has(id))) throw new Error('Expected 18 episodes');
    [...data.intro,...data.library_intro,...data.finale,...Object.values(data.milestones).flat()].forEach(validateLine);
  }

  // Keep monotonic story flags from both devices using the existing save conflict rule.
  function mergeChapter(local, online = {}) {
    const merged={episodes:{...online.episodes},seenEvents:{...online.seenEvents,...local.seenEvents}};
    for (const [id,item] of Object.entries(local.episodes||{})) {
      const previous=merged.episodes[id]||{};
      merged.episodes[id]={
        accepted:!!(previous.accepted||item.accepted),
        rewardClaimed:!!(previous.rewardClaimed||item.rewardClaimed),
        registered:!!(previous.registered||item.registered),
        seenEvents:{...previous.seenEvents,...item.seenEvents},
      };
    }
    return merged;
  }

  function mergeSpecial(local, online = {}) {
    const merged={...online};
    for (const [id,item] of Object.entries(local)) {
      const previous=merged[id]||{};
      merged[id]={...previous,...item,clues:{...previous.clues,...item.clues},answers:{...previous.answers,...item.answers}};
      const quest=specialQuests.get(id);
      if (quest && quest.clues.every((_,i)=>merged[id].clues[i]) && quest.tasks.every(task=>merged[id].answers[task.id])) {
        merged[id].completionFlag ||= quest.reward.id;
      }
    }
    return merged;
  }

  function mergeWorld(local, online={}) {
    const reading={...online.reading,...local.reading,
      lettersPermission:!!(online.reading?.lettersPermission||local.reading?.lettersPermission),
      read:{...online.reading?.read,...local.reading?.read}};
    const entries={...online.notebook?.entries};
    const deleted={...online.notebook?.deleted};
    for (const [id,time] of Object.entries(local.notebook?.deleted||{})) {
      deleted[id]=Math.max(deleted[id]||0,time);
    }
    for (const [id,note] of Object.entries(local.notebook?.entries||{})) {
      if (!entries[id] || note.updated>=entries[id].updated) entries[id]=note;
    }
    for (const [id,time] of Object.entries(deleted)) {
      if (entries[id]?.updated<=time) delete entries[id];
    }
    const stages={...online.stages};
    for (const [id,stage] of Object.entries(local.stages||{})) {
      stages[id]=Math.max(stages[id]||0,stage);
    }
    return {...online,...local,reading,stages,notebook:{version:1,entries,deleted},
      flags:{...online.flags,...local.flags},souvenirs:{...online.souvenirs,...local.souvenirs}};
  }

  const baseMergeSave=mergeSave;
  mergeSave=function(name,remote) {
    const key='sg_save_'+name;
    let local;
    try { local=JSON.parse(lsg(key)||'null'); } catch {}
    const localNewer=baseMergeSave.call(this,name,remote);
    if (!local || !remote) return localNewer;
    const chosen=JSON.parse(lsg(key)||'null');
    if (!chosen) return localNewer;
    let added=false;
    for (const [field,merge] of [['chapter2',mergeChapter],['specialQuests',mergeSpecial],['chapter2World',mergeWorld]]) {
      if (!local[field]) {
        if (localNewer && remote[field]) chosen[field]=remote[field];
        continue;
      }
      chosen[field]=merge(local[field],remote[field]);
      if (JSON.stringify(chosen[field])!==JSON.stringify(remote[field])) added=true;
    }
    if (added || localNewer) lss(key,JSON.stringify(chosen));
    return localNewer||added;
  };

  const originalRender=render;
  render=function() {
    if (G.dg?.id===meadowId && ['clear','rresult','fail'].includes(G.scr)) {
      G.c2Meadow=null;
      G.c2MeadowSteps=null;
    }
    if (dataReady && meadowBeforeRender()) return;
    const result=originalRender.apply(this,arguments);
    decorate();
    if (G.c2Meadow?.pending && !G.c2Meadow.rpg && G.scr==='formed' && G.dg?.id===meadowId) {
      document.getElementById('enter')?.click();
    }
    return result;
  };

  function loadData(path) {
    return fetch(new URL(path,document.baseURI),{cache:'no-cache'})
      .then(response=>{if (!response.ok) throw new Error(path+' unavailable');return response.text();})
      // 퀘스턴 마을은 없어지고 그 주민이 신택스베리에 살므로, 대화 속 마을 이름도 신택스베리로 바꿉니다.
      .then(text=>JSON.parse(text
        .replace(/퀘스턴(은|이(?!라|다|에|었)|을|과|으로)/g,(m,p)=>'신택스베리'+({'은':'는','이':'가','을':'를','과':'와','으로':'로'}[p]))
        .replace(/퀘스턴/g,'신택스베리').replace(/Queston/g,'Syntaxbury')
        .replace(/비빌/g,'비 초원').replace(/Beville/g,'Be Meadow')));
  }

  Promise.all([loadData('story/STORY_DATA.json'),loadData('story/NAMING_REGISTRY.json')])
    .then(([data,registry])=>{
      validate(data,registry);
      story=data;
      naming=registry;
      episodes=new Map(data.episodes.map(episode=>[episode.id,episode]));
      const parts=[
        ['SPECIAL_QUESTS.json',special=>{
          validateSpecial(special);
          specialPalette=special.palette;
          specialQuests=new Map(special.quests.map(quest=>[quest.town_id,quest]));
        }],
        ['LIBRARY_DATA.json',libraryReady],
        ['CHAPTER2_EXPANSION.json',expansionReady],
        ['serial catalogues',loadSerialReading],
        ['world narratives',loadChapterWorld],
      ];
      return Promise.allSettled(parts.map(async ([file,apply])=>{
        if (file==='serial catalogues'||file==='world narratives') await apply();
        else apply(await loadData('story/'+file));
      })).then(results=>{
        results.forEach((result,i)=>{
          if (result.status==='rejected') console.error('Chapter II:',parts[i][0],result.reason);
        });
        dataReady=true;
        decorate();
      });
    })
    .catch(error=>console.error('Chapter II:',error));
})();
