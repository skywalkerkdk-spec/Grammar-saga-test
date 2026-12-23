/* Chapter II uses the live town and clear records from index.html. */
(() => {
  'use strict';
  // Slime King already faces right. Keep the original orientation in every scene.
  if(typeof MON!=='undefined' && MON.slimeking)MON.slimeking.lf=true;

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
    return site?.kind==='T'?displayName(site.en,({md:'모달베일',rp:'렐라우드',cp:'컴페어 힐스'})[episode.id]||site.ko):displayName(episode.town_en,episode.town);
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
      colorButton.disabled=false;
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
    if(typeof RCOL!=='undefined'&&typeof RK!=='undefined'){
      const legend=node('p','문장성분 색상  ');
      for(const [role,color] of Object.entries(RCOL)){
        const item=node('span',RK[role]+'  ');item.style.color=color;legend.append(item);
      }
      body.append(legend);
    }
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
    if(chunks?.length) {
      const palette=story.palette;
      chunks.forEach((chunk,i)=>{
        if(i)p.append(' ');
        const span=node('span');
        withNames(span,chunk[language],language);
        if(reading.color)span.style.color=roleColor(chunk.role,palette,i);
        p.append(span);
      });
    } else withNames(p,fallback,language);
    return p;
  }

  function roleColor(role,palette,index){
    if(role==='N')return '#efe5d5'; // vocative, interjection or standalone fragment
    if(role&&typeof RCOL!=='undefined'&&RCOL[role])return RCOL[role];
    return palette[index%palette.length];
  }
  // Keep the translation outside the live region until explicitly requested.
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

  function tnEvidence(proof){
    const strip=node('div',undefined,'tn-evidence '+proof.motion);
    const dial=node('span',undefined,'tn-dial');
    dial.setAttribute('aria-hidden','true');
    strip.append(dial);
    const page=node('div');
    page.append(node('small',proof.label));
    for(const parts of proof.rows){
      const row=node('div');
      for(const [role,txt] of parts){
        const word=node('span',txt);
        if(reading.color&&role)word.style.color=roleColor(role,story.palette,0);
        row.append(word);
      }
      page.append(row);
    }
    strip.append(page);
    return strip;
  }

  // Extra residents have only a role in the Korean field of TOWN_NETWORK.
  const residentReadings={
    Abel:'에이블', Ago:'어고', Aloe:'알로에', Amber:'앰버', Amy:'에이미',
    Anchor:'앵커', Apple:'애플', Arch:'아치', Arden:'아든', Aroma:'아로마',
    Ash:'애쉬', Atlas:'아틀라스', Axel:'액슬', Balm:'밤', Bark:'바크',
    Basil:'바질', Bastion:'배스천', Bay:'베이', Beacon:'비컨', Beam:'빔',
    Bean:'빈', Belle:'벨', Berry:'베리', Birch:'버치', Bran:'브랜',
    Brook:'브룩', Cheer:'치어', Chestnut:'체스넛', Chime:'차임', Clementine:'클레멘타인',
    Cliff:'클리프', Clover:'클로버', Coral:'코랄', Cove:'코브', Crag:'크래그',
    Crest:'크레스트', Crown:'크라운', Cue:'큐', Daisy:'데이지', Dash:'대시',
    Date:'데이트', Dawn:'돈', Dispatch:'디스패치', Dove:'도브', Dream:'드림',
    Dreama:'드리마', Dune:'듄', Dust:'더스트', Echo:'에코', Feather:'페더',
    Fern:'펀', Fernie:'퍼니', Ferry:'페리', Fest:'페스트', Fig:'피그',
    Finnick:'피닉', Fleet:'플리트', Flint:'플린트', Flintlock:'플린트록', Gate:'게이트',
    Gloss:'글로스', Goldie:'골디', Grace:'그레이스', Grant:'그랜트', Havenly:'헤이븐리',
    Hazel:'헤이즐', Hem:'햄', Herald:'헤럴드', Honey:'허니', Hope:'호프',
    Hour:'아워', Hull:'헐', Ivy:'아이비', Journey:'저니', Joy:'조이',
    June:'준', Keel:'킬', Kit:'킷', Knox:'녹스', Lake:'레이크',
    Lark:'라크', Leaf:'리프', Lex:'렉스', Lime:'라임', Locke:'로크',
    Loom:'룸', Marlin:'말린', Mason:'메이슨', Melody:'멜로디', Mercy:'머시',
    Merit:'메리트', Merry:'메리', Mint:'민트', Mist:'미스트', Moor:'무어',
    Moss:'모스', Nell:'넬', Net:'넷', North:'노스', Note:'노트',
    Oak:'오크', Oasis:'오아시스', Olive:'올리브', Order:'오더', Pace:'페이스',
    Page:'페이지', Palm:'팜', Parcel:'파슬', Patience:'페이션스', Peach:'피치',
    Peak:'피크', Pearl:'펄', Pebble:'페블', Pen:'펜', Pendle:'펜들',
    Penny:'페니', Pepper:'페퍼', Pike:'파이크', Pikeford:'파이크포드', Pip:'핍',
    Plum:'플럼', Portia:'포르시아', Possy:'포시', Proper:'프로퍼', Quest:'퀘스트',
    Quill:'퀼', Quinn:'퀸', Rain:'레인', Reed:'리드', Reedley:'리들리',
    Rest:'레스트', Ribbon:'리본', Ridge:'리지', Ridgeway:'리지웨이', Ring:'링',
    Ripple:'리플', Robin:'로빈', Rowan:'로완', Rumor:'루머', Rune:'룬',
    Rye:'라이', Sable:'세이블', Sage:'세이지', Sandor:'샌더', Seal:'실',
    Shade:'셰이드', Shell:'셸', Silk:'실크', Silver:'실버', Skipper:'스키퍼',
    Slate:'슬레이트', Spine:'스파인', Sprint:'스프린트', Star:'스타', Stitch:'스티치',
    Stone:'스톤', Strait:'스트레이트', Summit:'서밋', Sunny:'서니', Swiftly:'스위프틀리',
    Tag:'태그', Tempo:'템포', Thorn:'쏜', Thyme:'타임', Tide:'타이드',
    Trail:'트레일', Trek:'트렉', Trout:'트라우트', Vale:'베일', Valor:'밸러',
    Verba:'버바', Verse:'벌스', Vista:'비스타', Wake:'웨이크', Watch:'워치',
    Wax:'왁스', Whisper:'위스퍼', Willow:'윌로', Wishwell:'위시웰', Wren:'렌'
  };
  const storyNames={
    '서브젝':'Subject','버벨라':'Verbella','컴플리':'Comple','오브':'Ob','옥시':'Oxy','인디':'Indy','디렉':'Direct','모디':'Modi',
    '다크나이트':'Dark Knight','그래머 할아버지':'Grandpa Grammar','아이':'Child','상인':'Merchant','나무꾼':'Woodcutter',
    '연금술사':'Alchemist','녹스':'Knox','넬':'Nell','제빵사 벨':'Baker Belle','배달원 애쉬':'Courier Ash',
    '종업원 바질':'Waiter Basil','제빵사 프레스턴':'Baker Preston','패스티':'Pasty','우체부 윌':'Postman Will',
    '시계 할아버지 틱':'Grandpa Tick','경비대장 쿠든':'Captain Coulden'
  };
  function speakerLabel(line){
    const label=line.speakerName||line.speaker||'';
    if(line.speakerId==='Subject'||line.speaker==='나')return 'Subject · 서브젝';
    const en=line.speaker_en||storyNames[label]||(/^[A-Za-z]/.test(label)?label:'');
    const ko=/_extra_[0-9]+$/.test(line.speakerId||'')?residentReadings[label]||line.speaker:
      (/[가-힣]/.test(label)?label:line.speaker);
    return en&&ko&&en!==ko?en+' · '+ko:en||ko||label;
  }

  function show(title, lines, done, back, options = {}) {
    const docked=!!(options.field||options.dock);
    const field=docked ? dialogue : null;
    if (!field && dialogue?.open) closeDialogue();
    dialogue=node('dialog',undefined,docked?'c2-dialog c2-field-dialogue':'c2-dialog');
    dialogue.classList.add('c2-reader');
    if(docked&&options.questTitle)dialogue.classList.add('c2-quest-dialogue');
    dialogue.setAttribute('aria-label',docked ? speakerLabel(lines[0]) : title);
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
      if(docked)dialogue.setAttribute('aria-label',speakerLabel(line));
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
        toggle.disabled=false;
        controls.append(toggle);
      }
      const content=node('div',undefined,'c2-lines');
      content.setAttribute('aria-live','polite');
      const speaker=node('strong',speakerLabel(line),'c2-speaker-name');
      if (docked||companionIds[line.speakerId]||companionIds[line.speaker_en]) {
        const partyKey=companionIds[line.speakerId]||companionIds[line.speaker_en];
        const isHero=!!(line.partyMember||partyKey);
        const header=node('div',undefined,'c2-field-speaker'+(isHero?' is-hero':''));
        const atlas=atlasFor(line.speakerId);
        const source=line.portrait || (partyKey ? (NBUST[partyKey] || (partyKey==='pet'?'face_modi.jpg':'mp_'+(isRpgM()?rhero():lhero())+'.webp'))
          : line.speakerId==='Narrator' ? null
          : atlas?.front?.ready ? atlas.front.sheet
          : options.field);
        if(line.meadowArt){
          const frame=node('div',undefined,'c2-speaker-photo meadow-face');
          frame.append(meadowSprite(line.meadowArt));header.append(frame);
        }else if (source) {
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
        identity.append(node('span',line.aside?'혼잣말 · Aside':options.questTitle?'퀘스트 대화':'일반 대화','c2-talk-label'));
        if(options.questTitle)identity.append(node('span',options.questTitle,'c2-dialogue-quest-title'));
        // job label is shown on the map only
        identity.append(speaker);
        const words=new Set((line.en||'').match(/[A-Za-z]+/g));
        if(typeof episodes!=='undefined')for(const boss of episodes.values()){
          const name=boss.boss_en?.split(',')[0];
          if(name&&boss.boss&&words.has(name))identity.append(node('span',name+' ('+boss.boss+')','c2-boss-note'));
        }
        header.append(identity);
        content.append(header);
      } else content.append(speaker);
      const languages=mode==='english' ? ['en'] : ['en','ko'];
      for (const language of languages) {
        const p=node(language==='ko'?'span':'p',undefined,'c2-line');
        p.lang=language;
        const palette=options.palette||story.palette;
        const explicit=line.phrases?.[language];
        const chunks=explicit||[line.direct_chunks,line.chunks].filter(a=>a?.length)
          .sort((a,b)=>b.length-a.length)[0];
        if(chunks?.length)chunks.forEach((chunk,i)=>{
          if(i)p.append(' ');
          const parts=chunk.parts||[{text:explicit?chunk.text:chunk[language],role:chunk.role}];
          parts.forEach(({text,role,joined},j)=>{
            if(j&&!joined)p.append(' ');
            const span=node('span',explicit?text:undefined);
            if(!explicit)withNames(span,text,language);
            if(role)span.dataset.role=role;
            if(reading.color){
              span.style.color=roleColor(role,palette,chunk.key??i);
              if(role&&role!=='N'&&typeof RK!=='undefined')span.title=RK[role];
            }
            p.append(span);
          });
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
      const advance=button(line.advanceLabel||(index===lines.length-1?(docked&&!options.confirm?'닫기':'완료'):'다음'),()=>{
        if (index===lines.length-1) finish();
        else {index++;window.speechSynthesis?.cancel();renderLine();section.querySelector('[data-advance]').focus();}
      });
      advance.dataset.advance='';
      const primary=node('div',undefined,line.responses?'c2-advance has-choices':'c2-advance');
      actions.append(controls,audio);
      if (!docked || lines.length>1) actions.append(previous);
      if(line.responses){
        line.responses.forEach(([label,reply],i)=>{
          const choice=button(label,()=>{reply();advance.click();});
          if(!i)choice.dataset.advance='';
          if(line.responses.length>2)choice.classList.add('sb-option');
          primary.append(choice);
        });
      }else primary.append(advance);
      if (options.skip!==false) actions.append(button('건너뛰기',finish));
      if (!docked || options.confirm || index<lines.length-1) actions.append(button('닫기',leave));
      const scroll=node('div',undefined,'c2-reader-text');
      if(!docked)scroll.append(node('h2',title),node('p',`${index+1} / ${lines.length}`));
      if(line.proof)scroll.append(tnEvidence(line.proof));
      scroll.append(content);
      section.replaceChildren(scroll,primary,actions);
      if(line.proof)dialogue.scrollTop=0;
      if (options.nextHint && index===lines.length-1) {
        const hint=node('p',options.nextHint,'c2-next-step');
        hint.setAttribute('aria-label','다음 이야기 안내');
        scroll.append(hint);
      }
      if (options.art?.image) {
        const art=node('img',undefined,'c2-scene-art');
        art.alt='';
        art.src=options.art.image;
        content.before(art);
      } else if (options.art?.mon) {
        const art=node('div',undefined,'c2-portrait');
        art.innerHTML=sp(options.art.mon,'','MON');
        content.before(art);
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
        sbLine('나','V:Are S:you C:Will?|S:We V:found O:this letter M:in Syntaxbury.','1:C:윌 씨세요?|2:M:신택스베리에서 O:이 편지를 V:찾았어요.'),
        sbLine('우체부 윌','S:That’s C:my postmark.|N:But V:look at O:the date!','1:C:제가 찍는 소인이 V:맞아요.|2:N:그런데 O:날짜를 V:보세요!'),
        sbLine('버벨라','N:Tomorrow?|M:How V:did S:it V:get M:here today?','1:N:내일이라고요?|2:N:그런데 M:어떻게 오늘 여기 V:도착했죠?'),
        sbLine('우체부 윌','S:This seal V:will open M:tomorrow.|M:At least, S:I V:hope O:so.','1:S:이 봉인은 M:내일 V:풀릴 거예요.|2:V:그래야 할 텐데요.'),
        sbLine('나','M:Why?|S:What V:happened?','1:M:왜요?|2:S:무슨 일이 V:있었나요?'),
        sbLine('우체부 윌','M:Yesterday S:I V:delivered O:Pasty’s cake.|M:Today S:Preston V:says|S:he M:still V:needs O:flour!','1:M:어제 O:패스티의 케이크를 V:배달했거든요.|2:N:그런데 M:오늘 S:프레스턴이|3:M:아직 O:밀가루가 V:필요하대요!'),
        sbLine('디렉','M:Maybe S:it V:is C:the same cake.|S:It V:turned M:back M:into flour.','1:M:어쩌면 S:그거 C:같은 케이크예요.|2:M:그냥 M:밀가루로 V:돌아간 거죠.'),
        sbLine('오브','N:Sure, Direct.|N:And M:tomorrow S:my boots V:will be C:a cow.','1:N:그래, 디렉.|2:N:그럼 M:내일은 S:내 장화가 C:소가 V:되겠네.'),
        sbLine('버벨라','N:Two cakes M:for one birthday?|V:Let’s ask O:Preston M:at the bakery.','1:M:생일 한 번에 N:케이크가 두 개라고요?|2:M:빵집에 가서 O:프레스턴에게 V:물어봐요.')
      ],()=>{
        arc.letterDelivered=true;
        if(!episodeState('tn').accepted)update('tn',{accepted:true});
        saveNow();
        refresh?.();
      },null,{dock:true,questTitle:'내일 찍힌 소인',confirm:true,skip:false});
      return;
    }
    if(episode.id==='tn'&&tnStep()){
      const clear=['done','arrived'].includes(tnStep());
      const residents=[
        ['제빵사 프레스턴','S:I V:have O:a cake order.|N:But S:the date V:is C:unclear.', '1:O:케이크 주문이 V:있는데|2:S:날짜가 C:불분명해요.','S:The cake V:is C:ready.|V:Try O:a slice!', '1:S:케이크가 C:완성됐어요.|2:O:한 조각 V:드셔 보세요!'],
        ['패스티','S:Tomorrow V:is C:my birthday.|S:I V:love O:strawberries!', '1:S:내일은 C:제 생일이에요.|2:S:저는 O:딸기를 V:좋아해요!', 'S:I V:am C:twelve!|S:The clock V:works M:again.', '1:S:저는 C:열두 살이에요!|2:S:시계가 M:다시 V:움직여요.'],
        ['시계 할아버지 틱','S:My clock V:shows O:the wrong time.|V:Listen M:carefully.', '1:S:내 시계가 O:틀린 시간을 V:보여 주는구나.|2:M:잘 V:들어 보렴.', 'S:The hands V:move M:forward.|S:Time V:flows M:again.', '1:S:바늘이 M:앞으로 V:가는구나.|2:S:시간이 M:다시 V:흘러.'],
        ['우체부 윌','S:The seal V:is C:intact.|S:We V:must wait M:until tomorrow.', '1:S:봉인이 C:그대로예요.|2:M:내일까지 V:기다려야 해요.', 'S:I V:warned O:the travelers.|S:The bridge V:is C:unsafe.', '1:O:여행객들에게 V:알렸어요.|2:S:다리가 C:위험해요.']
      ];
      const row=residents[resident.index];
      if(row){
        const i=clear?3:1;
        show(townFor(episode),[sbLine(row[0],row[i],row[i+1])],null,null,{dock:true,skip:false});
        return;
      }
    }
    const recovered=twCleared(episode.id)||SV.town?.[episode.id]?.q?.[resident.index];
    const identity=originalResidentIdentity(resident);
    const line=recovered?resident.after_recovery:resident.before_problem;
    show(titleFor(episode),[{...line,speaker:resident.name,speaker_en:resident.name_en,speakerName:identity.name,speakerJob:identity.job}],()=>{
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

  const meadowTrips=new WeakMap();
  function beginMeadowFight(position, guardian, trip) {
    const state=activeMeadow();
    if (guardian && (!state || meadowRemaining(state)!==0)) return false;
    closeDialogue();
    if (state) {
      if(trip)meadowTrips.set(state,trip);
      else meadowTrips.delete(state);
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
    if(trip)meadowTrips.set(G.c2Meadow,trip);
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
    if(!journey())actions.append(button('다른 마을로 이동',()=>townTravel(episode,back)));
    actions.append(button('대화 설정',()=>dialogueSettings(back)));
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
    const regional=!!journey()&&!!regionNames[episode.id];
    const tense=regional||episode.id==='tn'&&!!tnGoal();
    const leave=()=>{closeDialogueIfOpen();G.scr='dsel';render();overworldField();};
    const body=hubPanel(townFor(episode),tense?leave:closeDialogue);
    body.querySelector('button').textContent=tense?'월드맵으로 나가기':'마을 이야기로';
    townFieldActions(body,episode,()=>villageField(episode,map));
    const notice=node('div',undefined,'c2-next-step');
    let birthday;
    function square(){
      if(!tense||episode.id!=='tn')return;
      const world=body.querySelector('.c2-field-world');
      if(!world)return;
      world.querySelector('.tn-square')?.remove();
      const layer=node('div',undefined,'sb-decor tn-square');
      layer.setAttribute('aria-hidden','true');
      const fixed=['done','arrived'].includes(tnStep());
      const place=(kind,x,y)=>{
        const el=node('div',undefined,'sb-prop '+kind);
        el.style.left=(x+.5)*map.displaySize+'px';el.style.top=(y+.72)*map.displaySize+'px';
        layer.append(el);
      };
      place('tn-dial '+(fixed?'tn-fixed':'tn-loop'),98,72);
      if(fixed){
        for(const x of [91,105])for(const y of [74,78])place('sb-light',x,y);
        place('sb-tnCake',102,78);
      }
      world.append(layer);
    }
    const townStage=episode.id==='tn'&&({will:10,ribbon:8,flour:9,return:7})[tnStep()];
    const arrived=townStage===10&&!SV.sbArc.tnArrival;
    const playReturn=()=>tnStory(refresh,birthday);
    function refresh(){
      notice.replaceChildren();
      if(regional){regionNotice(body,notice,episode.id,refresh);return;}
      const step=tnStep();
      const goal=tnGoal();
      const toggle=body.querySelector('.c2-field-infobtn');
      if(toggle)toggle.textContent=goal?'📜 '+goal:'📋 '+townFor(episode);
      if(!goal)return;
      notice.append(node('strong',goal));
      if(episode.id==='tn'){
        square();
        const notes=tnNotes(step,SV.sbArc);
        if(notes.length){
          const log=node('details',undefined,'tn-log');
          log.append(node('summary','사건 수첩 · '+notes.length));
          for(const note of notes)log.append(node('p',note));
          notice.append(log);
        }
      }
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
      if(step==='ribbon'||step==='flour')route('배송 사건 이어보기',()=>{body.querySelector('.c2-field-info').hidden=true;playReturn();});
      if(step==='tick')route('시계 할아버지 틱에게 걸어가기',()=>walk('npc2'));
      if(step==='plain')route('텐스 평원으로 걸어가기',()=>overworldField('tn'));
      if(step==='return')route('생일 종소리 다시 듣기',()=>{body.querySelector('.c2-field-info').hidden=true;playReturn();});
      if(step==='done'&&mappedTown('md'))route('모달베일로 걸어가기',()=>overworldField('md_t'));
    }
    if(tense){
      if(SV.sbWalkBack&&(tnReturning()||regionalReturn()&&episode.id===regionTown()))delete SV.sbWalkBack;
      SV.sbArc.visitedTensefield=true;saveNow();
      body.append(notice);
    }else showTownGuidance(body,episode);
    const targets=residentTargets(episode,index=>`story/maps/villages/${episode.id}-${index}.webp`);
    if(tense)for(const target of targets){
      const resident=episode.residents.find(r=>'npc'+r.index===target.id);
      target.action=()=>{
        if(regional&&episode.id===regionTown()&&chapterEvent()){
          const e=chapterEvent();
          if(['intro','back'].includes(journey().phase)){regionScene(refresh);return;}
          const personal=e.opening.find(row=>row.startsWith(resident.index+' '));
          const hint=[...(personal?[personal]:[]),...e.trail].map(row=>regionLine(e,row));
          show(e.title,hint,null,null,{dock:true,questTitle:e.title,skip:false});
          return;
        }
        townDialogue(episode,resident,target.image,refresh);
      };
      if(resident.index===0||resident.index===2||resident.index===3)target.walk=null;
    }
    if (map.exits?.length) {
      const note=node('p','');
      note.setAttribute('role','status');
      body.append(note);
      map.exits.forEach((exit,index)=>targets.push({id:exit.id,label:exit.label,action:()=>{
        if(regional){overworldField(index===0?undefined:regionTarget());return;}
        if (index===0) leave();
        else if(!chapterWorld?.openRoute(episode.id,exit.id,()=>villageField(episode,map)))
          note.textContent=exit.label+'은(는) 아직 갈 일이 없는 길입니다. 마을 사람들에게 의뢰를 받아 보세요.';
      }}));
    }
    fullscreenField(body,townFor(episode),true);
    body.parentElement.dataset.townMusic=({tn:'town_tn',md:'town_md',rp:'town_rp',rv:'town_rv',ps:'world_ne',sj:'town_md',cp:'world_sw'})[episode.id]||'village46';
    syncBgm();
    if(tense)refresh();
    const layout=townResidentsOnMap(episode,map,targets,()=>villageField(episode,map));
    const positions=G.c2VillagePositions ||= {};
    if(tense&&townStage&&(townStage!==10||arrived))positions.tn=[98,74,0];
    window.openChapterField(body,layout.map,isRpgM()?rhero():lhero(),layout.targets,{
      position:positions[episode.id],
      onStep(position){positions[episode.id]=position;},
    });
    square();
    if(tense&&arrived){
      tnArrival(refresh,sbDirector(body,map,10));
    }else if(tense&&tnReturning()){
      birthday=sbDirector(body,map,townStage);
      playReturn();
    }
    else if(regional&&episode.id===regionTown())regionScene(refresh);
  }

  // ---- 신택스베리(서쪽 왕국 시장 마을): 길드·상점·대장간·물약 가게가 있는 걷기 마을 ----
  // Syntaxbury: only a completed town scene releases the next dungeon.
  // Stages 0–6 use Syntaxbury's square. Stage 7 uses Tensefield's clock lane.
  // Scene actors have no collision and never replace an interactive resident.
  function sbDirector(body,map,stage){
    const world=body.querySelector('.c2-field-world');
    if(!world)return null;
    const view=world.parentElement, size=map.displaySize;
    const [centerX,centerY]=stage>=7?[98,74]:[47,38];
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
      [[0,'rv_extra_7',46,34,46,37],[0,'g1_o1',45,41,45,37,'!'],[2,'curse',46,37,46,37]],
      [[0,'rv_extra_7',46,37,46,37],[0,'g1_o1',45,37,45,37],[2,'g2_extra_4',49,43,49,38,'!']],
      [[0,'sj_o1',48,42,48,37],[1,'crate',46,40,46,38,'?'],[1,'sb_nell',45,34,45,37]],
      [[0,'sj_o1',45,40,45,37],[2,'crystal',49,37,49,37],[3,'burst',49,37,49,37,'!'],[6,'sb_alchemist',50,34,50,38]],
      [[0,'g1_o1',45,42,45,37],[1,'cart',46,42,46,37],[3,'sb_alchemist',49,34,49,38,'!']],
      [[0,'g1_o1',45,42,45,37,'!'],[1,'cart',46,42,46,37],[3,'g2_extra_4',49,34,49,38,'!']],
      [[0,'tn_o1',94,81,94,74,'…'],[1,'tn_o2',102,81,102,74],[6,'tn_o3',98,81,98,78,'!']],
      [[0,'cart',94,81,94,74],[3,'tn_o3',102,81,102,74,'!'],[5,'tnParcel',98,79,98,79]],
      [[0,'tn_o1',94,81,94,74,'?'],[1,'tnParcel',102,75,102,75],[5,'tnCake',98,79,98,79]],
      [[0,'tn_o1',94,81,94,74,'!']]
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
      if(stage===10&&index===2)visible[0]=[2,'tn_o1',94,74,94,81,'?'];
      if(stage===10&&index>=3)visible[0]=[3,'tn_o1',94,81,94,74,'!'];
      if(stage===10&&index<=4){
        const flight=index===0||index===3;
        visible.push([flight?index:-1,'tnLetter',96,flight?80:76,96,index===2?81:76]);
      }
      if(stage===9&&index>=6)visible[2]=[6,'tnFlour',98,79,98,79];
      if(stage===7&&index>=4)visible.unshift([4,'tnCake',102,78,102,78]);
      if(((stage===10&&index===2)||(stage===9&&index===6))&&index>previous){
        if(typeof sfx==='function')sfx('bell');
        if(!still)view.animate?.([{filter:'none'},{filter:'sepia(.6) hue-rotate(165deg) brightness(1.4)'},{filter:'none'}],{duration:750});
      }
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
        // A guest without a walk sheet still needs a visible sprite during the cue.
        const stillGuest=!walk&&(atlasFor(key)?.front?.ready||key.startsWith('sb_'));
        const el=prop(scene,walk||stillGuest?'guest':key,x,y);
        if(stillGuest)Object.assign(el.style,{backgroundImage:'url(art/npc/face/npc_'+key+'.webp)',backgroundPosition:'center',backgroundSize:'contain',backgroundRepeat:'no-repeat'});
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
      decor.replaceChildren();world.classList.remove('sb-dusk');
      scene.replaceChildren();body.classList.remove('sb-playing');
      view.scrollLeft=origin[0];view.scrollTop=origin[1];
    }
    return {cue,end};
  }
  const sbScenes = [
    ["빈 수레", [
      ["아이","V:Wait!|S:That’s|C:Dad’s horse!","1:V:잠깐만요!|2:S:저거|3:C:아빠 말이에요!"],
      ["나","N:Easy, girl.|M:Where V:is S:your driver?","1:N:워, 워.|2:M:혼자 V:왔어? S:마부는 M:어디 V:갔지?"],
      ["아이","S:Dad V:tied O:that red ribbon M:to the cart.|S:I V:sewed O:a white star M:on it!","1:S:아빠가 O:저 빨간 리본을 M:수레에 V:매셨어요.|2:S:제가 M:거기에 O:하얀 별을 V:수놓았어요!"],
      ["버벨라","M:When|V:did S:you M:last V:see O:him?","2:O:아빠를 M:마지막으로 V:본 게|1:M:언제니?"],
      ["아이","M:At breakfast.|S:He V:took|O:my little saw, M:too.","1:M:아침 먹을 때요.|3:O:제 작은 톱도|2:V:빌려 가셨어요."],
      ["나","M:Why|V:did S:he V:need|O:two saws?","3:O:톱이 두 개나|1:M:왜|2:V:필요했대?"],
      ["아이","S:He V:needed|O:thin branches|M:for the festival lanterns.","3:M:축제 등불에 쓸|2:O:가느다란 나뭇가지가|1:V:필요하댔어요."],
      ["나","M:Where|V:could S:he V:have gone|M:for branches like those?","3:M:그런 가지를 구하려면|1:M:어디로|2:V:갔을까?"],
      ["버벨라","N:There V:are S:willows|M:by the river|M:and in the Quiet Wood.","1:S:버드나무라면|2:M:강가에도 V:있고|3:M:고요한 숲에도 V:있어요."],
      ["녹스","S:The river bridge|V:is C:up.|S:I V:raised O:it|M:at dawn.","1:S:강 쪽 다리는|2:V:들려 있어.|4:M:새벽에|3:S:내가 M:직접 V:올렸거든."],
      ["나","V:Did S:you V:see|O:a cart|O:with a red ribbon?","3:O:빨간 리본을 단|2:O:수레가|1:O:지나가는 걸 V:보셨나요?"],
      ["녹스","N:Yes.|S:It V:went M:west.|S:The driver|V:waved O:a tiny saw M:at me.","1:N:그래,|2:M:서문으로 V:나갔지.|3:S:마부가|4:O:작은 톱을 V:흔들며 인사하더군."],
      ["아이","S:That’s C:how Dad waves|M:when S:his hands V:are C:full!","2:S:양손에 짐이 V:있으면|1:S:아빠는 M:꼭 그렇게 V:인사해요!"],
      ["버벨라","M:West of here,|S:the only willows V:grow|M:in the Quiet Wood.","1:M:서문 밖에서|2:S:버드나무가 V:자라는 곳은|3:M:고요한 숲뿐이에요."],
      ["나","M:Then|S:we’ll V:start M:there.|S:I’ll V:look for|O:your dad.","1:M:그럼|2:M:거기부터 V:찾아보자.|4:O:아빠를|3:V:찾아올게."],
      ["아이","S:He V:promised IO:me DO:the first ride.|N:What M:if S:he V:can’t find O:his way home?","1:M:축제 때 IO:저부터 V:태워 준댔는데…|2:S:아빠가 M:집에 오는 O:길을 V:못 찾으면요?"],
      ["버벨라","S:I’ll V:bring|O:my bandages.|S:You V:take|O:the reins.","2:O:붕대는|1:S:제가 V:챙길게요.|4:O:고삐를|3:V:잡아 주세요."],
      ["녹스","S:I’ll V:stay M:with the little one.|V:Take|O:the west road.","1:M:아이는 S:내가 V:돌볼게.|3:M:서쪽 길로|2:V:가게."]
    ]],
    ["아빠의 목소리", [
      ["아이","N:Dad!|S:You V:came M:back!","1:N:아빠!|2:V:돌아왔구나!"],
      ["나무꾼","S:I V:heard|O:you OC:calling|M:all the way from the gate.","3:M:성문에서부터|2:O:네 목소리가|1:M:다 V:들리더라."],
      ["아이","N:Dad,|S:your hand|V:is C:green.|V:Does S:it V:hurt?","1:N:아빠,|2:S:손이|3:C:초록색이야.|4:V:아파?"],
      ["나무꾼","S:I V:can’t feel O:it.|V:Am S:I V:turning M:into a slime?","1:O:감각이 V:없어.|2:S:내가 M:슬라임이 V:되어 가는 건가?"],
      ["컴플리","V:Ask IO:him|DO:something only your dad would know.","2:DO:너희 아빠만 아는 걸|1:V:물어보렴."],
      ["아이","O:What V:did|S:we V:hide|M:under the seat?","3:S:우리 M:수레 의자 밑에|1:O:뭐|2:V:숨겼지?"],
      ["나무꾼","N:Two honey cakes.|N:Well…|N:one M:now.","1:N:꿀빵 두 개.|2:N:음…|3:M:지금은 N:하나겠네."],
      ["아이","N:Dad!|S:That one|V:was C:mine!","1:N:아빠!|2:S:그거|3:C:내 거였잖아!"],
      ["버벨라","S:He V:remembers.|M:When V:did|S:your fingers|V:go C:numb?","1:S:기억은 V:그대로예요.|3:S:손끝이|2:M:언제부터|4:C:저렸어요?"],
      ["나무꾼","S:I V:washed O:my hands|M:in the stream.|M:Then S:I V:dropped|O:the saw.","2:M:개울에|1:O:손을 V:씻고 나서|4:O:톱을|3:V:떨어뜨렸어요."],
      ["녹스","S:The washerwomen|V:have O:green hands, M:too.|S:They M:never V:went M:near the wood.","1:S:빨래하던 사람들도|2:O:손이 초록색이야.|3:M:숲에는 가지도 V:않았는데."],
      ["컴플리","N:Same stream,|N:different places.|M:Where V:does S:it V:start?","2:C:장소는 달라도|1:S:같은 물이군.|3:S:그 개울은 M:어디서 V:시작하지?"],
      ["녹스","S:It V:flows M:out of|M:the Slime Cave.","2:M:슬라임 떼의 동굴에서|1:V:흘러나오지."],
      ["나","V:Keep O:everyone OC:away from the water.|S:We’ll V:check O:the cave.","1:O:사람들이 OC:물에 닿지 않게 V:해 주세요.|2:S:저희가 O:동굴을 V:살펴볼게요."],
      ["컴플리","V:Stay M:behind my shield.|S:One splash V:is C:enough.","1:M:내 방패 뒤에 V:붙어.|2:S:한 방울이라도 튀면 C:곤란하니까."]
    ]],
    ["빈 안장", [
      ["나무꾼","S:I V:can feel|O:my fingers M:again!","2:O:손끝에|1:S:감각이 V:돌아왔어!"],
      ["아이","N:Good.|S:You V:can bake IO:me DO:another cake.","1:N:잘됐다.|2:M:그럼 DO:내 꿀빵 M:다시 V:만들어 줄 수 있겠네."],
      ["녹스","V:Clear O:the gate!|S:That horse|V:has O:no rider!","1:O:성문 앞을 V:비켜!|2:S:말이|3:M:혼자 V:달려온다!"],
      ["나","N:Another runaway horse?|S:I’m V:getting C:good M:at this.","1:N:또 말이야?|2:M:이젠 고삐 잡는 데 C:도가 V:트겠어."],
      ["녹스","V:See O:those brass bells?|S:That’s C:the caravan’s lead horse.","1:O:저 놋방울 V:보이지?|2:C:상인단의 선두마야."],
      ["오브","S:The saddle|V:is torn.|V:Look at|O:the red dust|M:inside the tear.","1:S:안장이|2:V:찢어졌어.|5:M:틈에 낀|4:O:붉은 가루를|3:V:봐."],
      ["나","N:Red dust…|V:Could S:it V:be|M:from the brickworks?","1:N:붉은 가루라…|3:M:벽돌 공장에서|2:V:묻었을까?"],
      ["녹스","S:They V:use O:white clay.|S:The canyon walls V:are C:red, M:though.","1:M:거긴 O:흰 점토를 V:써.|2:C:붉은 건 S:협곡의 바위지."],
      ["오브","N:Five dents M:in a row.|S:That rock V:had O:fingers.","1:N:움푹 팬 자국이 M:나란히 N:다섯 개야.|2:M:바위에 O:손가락이 V:달렸나 봐."],
      ["버벨라","N:A golem?|M:Then|S:the merchants|V:may M:still V:be trapped M:there.","1:N:골렘인가요?|2:M:그럼|3:S:상인들이|4:M:아직 거기 V:갇혀 있을지도 몰라요."],
      ["오브","S:I V:know O:a ledge|M:above the road.|S:I V:can cover O:you|M:from there.","2:M:길 위쪽에|1:O:발 디딜 곳을 V:알아.|4:M:거기서|3:V:엄호할게."],
      ["나","V:Let’s get M:to|M:Golem Canyon|M:before dark.","3:M:해가 지기 전에|2:M:골렘의 협곡으로|1:V:가자."]
    ]],
    ["받는 사람 없는 짐", [
      ["상인","S:We V:made O:it!|M:Now,|S:who V:ordered|O:six sacks of flour?","1:V:살았다!|2:M:자,|4:O:밀가루 여섯 포대|3:V:주문하신 S:분?"],
      ["넬","N:Me!|N:But|S:you V:gave IO:me DO:twelve horseshoes.","1:N:저요!|2:N:그런데|3:IO:제게 DO:말편자 열두 개를 V:주셨잖아요."],
      ["인디","S:The names|V:are C:missing.|S:Someone|V:cut O:them M:out of the ledger.","1:S:받는 사람 이름이|2:V:없어.|3:S:누가|4:M:장부에서 V:오려 냈어."],
      ["디렉","M:Please V:stop O:shaking me.|S:I’m V:not C:a sack of flour.","1:O:저 M:좀 그만 V:흔드세요.|2:S:전 C:밀가루 포대가 V:아니라고요."],
      ["넬","V:Did S:that chest|M:just|V:talk?","2:M:방금|1:S:저 상자가|3:V:말했어요?"],
      ["디렉","N:Yes.|N:And S:I V:have O:excellent hearing.","1:N:네.|2:S:귀도 M:아주 C:밝답니다."],
      ["나","V:Does S:anyone V:have|O:a copy of the orders?","2:O:주문서 사본을|1:V:가지고 계신 S:분은 V:없나요?"],
      ["상인","S:The shopkeepers|V:keep O:one half.|S:We|V:carry O:the other.","1:S:상점 주인들이|2:O:반쪽을 V:갖고,|3:S:저희가|4:O:나머지 반쪽을 V:가지고 다녀요."],
      ["인디","M:Then|S:the torn edges|V:should fit M:together.","1:M:그럼|2:S:찢어진 부분을|3:V:맞춰 보면 되겠네."],
      ["디렉","S:You|V:find O:the person.|S:I’ll|V:check O:the package.","1:S:인디는|2:O:받을 사람을 V:찾아요.|3:S:제가|4:O:물건을 V:확인할게요."],
      ["상인","S:The shopkeepers V:are waiting|M:at the caravan|M:east of town.","3:M:마을 동쪽|2:M:카라반에서|1:S:상점 주인들이 V:기다리고 있어요."],
      ["상인","V:Bring O:your half of the order.|S:We’ll V:match O:the pieces M:there.","1:O:주문서 반쪽을 V:가져오세요.|2:S:우리가 M:거기서 O:두 조각을 V:맞춰 봐요."],
      ["넬","M:Please V:hurry.|S:I V:can’t make O:bread|M:out of horseshoes.","1:V:서둘러 줘요.|3:M:말편자로는|2:O:빵을 V:구울 수가 없거든요."]
    ]],
    ["공방에서 흘러온 보랏빛", [
      ["상인","S:Every family|V:got O:the right parcel.|S:You V:saved O:the festival!","1:S:집집마다|2:O:짐이 M:제대로 도착했어요.|3:M:덕분에 O:축제를 V:열 수 있겠어요!"],
      ["디렉","S:I V:gave IO:the boy|DO:his cart wheels.|V:Listen!","1:IO:그 아이한테|2:DO:수레바퀴도 V:줬어요.|3:V:들어 봐요!"],
      ["아이","S:That’s V:not C:my cart.|S:It’s C:the fountain!","1:C:제 수레 소리가 V:아니에요.|2:C:분수에서 나는 소리예요!"],
      ["나","S:The water|M:just V:turned C:purple!","1:S:물이|2:M:갑자기 C:보라색으로 V:변했어!"],
      ["옥시","V:Look at O:that drop.|S:It V:turned|O:the grass|OC:to glass.","1:O:저 물방울 M:좀 V:봐.|3:O:풀을|4:OC:유리로|2:V:바꿔 버렸어."],
      ["나","N:Everyone,|V:step M:away from the water!","1:N:다들|2:M:물에서 V:떨어져요!"],
      ["연금술사","S:I V:shut off O:the pump.|M:Why V:is S:the water M:still V:flowing?","1:O:펌프를 V:껐는데|2:M:왜 아직도 S:물이 V:나오지?"],
      ["옥시","S:Which pipe|V:feeds O:the fountain?","1:S:어느 관에서|2:O:분수로 M:물이 V:들어오죠?"],
      ["연금술사","N:The copper one.|S:It V:runs M:straight from my workshop.","1:N:구리관이요.|2:M:제 공방에서 바로 V:이어져요."],
      ["나","S:What V:happened|M:just before S:the water V:changed?","2:S:물이 V:변하기 M:직전에|1:S:무슨 일이 V:있었죠?"],
      ["연금술사","S:A black crystal|V:fell M:into the tank.|M:Then S:the door V:turned M:to stone!","1:S:검은 결정이|2:M:수조에 V:빠졌어요.|3:M:그러더니 S:문이 C:돌로 V:변했죠!"],
      ["옥시","S:The crystal|V:is making|O:the water|OC:dangerous.|S:We V:have to break O:it.","1:S:그 결정이|3:O:물을|4:OC:위험하게|2:V:만들고 있어.|5:O:결정을 V:깨야 해."],
      ["연금술사","V:Try O:the side door.|S:It’s M:still C:wood.","1:M:옆문으로 V:가 보세요.|2:M:아직 C:나무로 V:돼 있어요."],
      ["나","V:Let’s head M:to the alchemist’s workshop.|V:Keep O:everyone OC:away from the fountain.","1:M:연금술사의 공방으로 V:가자.|2:M:분수에는 O:아무도 OC:접근하지 못하게 V:해 주세요."]
    ]],
    ["다시 흐르는 분수와 첫 번째 승객", [
      ["연금술사","S:You V:broke O:the crystal M:in my workshop!|S:The water V:is C:clear M:again.|V:Let O:the festival OC:begin!","1:O:공방의 결정을 V:깨 주셨군요!|2:S:물이 M:다시 C:맑아졌어요.|3:M:이제 O:축제를 V:시작합시다!"],
      ["아이","V:Get in!|S:I V:saved IO:you DO:a seat.","1:V:타세요!|2:DO:자리 V:맡아 뒀어요!"],
      ["나","S:I V:can see|O:the whole square|M:from up here!","3:M:여기서 V:보니까|2:O:광장이|1:M:한눈에 V:들어오네!"],
      ["연금술사","V:Excuse O:me.|S:I V:found|O:a note|M:inside the broken crystal.","1:M:잠깐 V:실례할게요.|4:M:깨진 결정 속에서|3:O:쪽지를|2:V:찾았어요."],
      ["녹스","N:A sword and a shield in black wax.|S:That’s C:the Dark Knight’s seal.","1:N:검은 밀랍에 검과 방패 문양이라…|2:C:다크나이트의 인장이군."],
      ["아이","N:A seal?|N:Like a stamp?","1:N:인장이요?|2:N:도장 같은 거예요?"],
      ["녹스","N:Yes.|S:He V:leads O:the Royal Guard.|S:His seal V:makes O:an order OC:official.","1:N:그래.|2:S:그분은 O:왕실 수호기사단을 V:이끄시지.|3:S:그 도장이 O:명령에 OC:공식 효력을 V:주는 거야."],
      ["연금술사","S:I V:saw O:that seal.|N:So S:I V:opened O:the parcel M:beside the tank.|S:The crystal V:fell M:in.","1:S:제가 O:그 인장을 V:봤어요.|2:N:그래서 M:물탱크 옆에서 O:소포를 V:열었죠.|3:S:결정이 M:그 안으로 V:떨어졌어요."],
      ["컴플리","S:He V:taught IO:me DO:my first lesson.|S:“A knight V:protects O:the people.”","1:S:그분이 IO:내게 DO:처음 가르쳐 주신 말씀이 있어.|2:S:‘기사는 O:백성을 V:지킨다.’"],
      ["오브","N:So|S:the Dark Knight|V:sent O:it?","1:N:그럼|2:S:다크나이트가|3:V:보낸 거야?"],
      ["버벨라","V:Wait.|S:Who|M:actually V:signed|O:the note?","1:V:잠시만요.|4:O:쪽지에|3:M:직접 V:서명한|2:S:사람이 누구죠?"],
      ["연금술사","N:Nobody.|S:It M:just V:says,|V:“Open M:before the festival.”","1:N:아무도요.|3:M:‘축제 전에 V:열 것’이라고만|2:V:적혀 있어요."],
      ["인디","S:Someone V:cut O:names M:out of a whole ledger.|S:A missing signature|V:matters.","1:M:장부에서 O:이름만 V:골라 오린 S:자가 V:있었어.|2:S:서명이 없다는 게|3:V:마음에 걸려."],
      ["디렉","M:Um…|V:Can S:a thief V:use O:a real seal?","1:N:저기…|2:S:도둑도 O:진짜 인장을 V:쓸 수 있지 않나요?"],
      ["나","N:Nox,|S:who|V:keeps|O:a record of the seals?","1:N:녹스,|4:O:인장 사용 기록은|2:S:누가|3:V:관리하죠?"],
      ["녹스","N:The keeper at the castle gate.|S:Every seal V:goes M:in his book.","1:N:성문 관리인이지.|2:M:인장을 쓸 때마다 장부에 V:적어 둬."],
      ["컴플리","M:Then|S:we V:go M:to the castle|N:and V:ask O:to see that book.","1:M:그럼|2:M:성으로 V:가서|3:O:그 장부를 V:보여 달라고 하자."],
      ["아이","V:Can S:we V:finish O:our ride M:first?|M:Just N:one more turn?","1:M:그전에 수레 O:한 바퀴만 M:더 V:돌면 안 돼요?|2:M:딱 N:한 바퀴만요."],
      ["나","N:One more turn.|M:Then|S:we V:leave|M:for the Dark Knight’s castle.","1:N:한 바퀴만 더.|2:M:그러고 나서|4:M:다크나이트 성으로|3:V:출발하자."]
    ]],
    ["수레에 실린 마지막 편지", [
      ["아이","S:You’re C:back!|V:Did S:you V:find O:the last piece?","1:V:돌아오셨네요!|2:O:마지막 조각을 V:찾았어요?"],
      ["나","S:We V:did.|V:Read O:the words on your cart.","1:V:찾았지.|2:O:수레에 적힌 글을 V:읽어 봐."],
      ["아이","S:“Dad V:is C:home.”|S:Even the little dot V:is C:back!","1:S:‘아빠가 V:돌아왔다.’|2:S:작은 마침표까지 V:돌아왔어요!"],
      ["녹스","S:You V:brought O:the gatekeeper’s book.|V:Did S:the Dark Knight V:send O:the crystal?","1:O:성문 관리인의 장부를 V:가져왔구나.|2:O:그 결정을 V:보낸 게 S:다크나이트였니?"],
      ["버벨라","V:Look at O:the date.|S:Someone V:stole O:his seal|M:the night before the festival.","1:O:날짜를 V:보세요.|3:M:축제 전날 밤에|2:S:누군가 O:그분의 인장을 V:훔쳤어요."],
      ["나","M:Before S:he V:fell,|S:he V:told IO:me DO:one thing.","1:M:쓰러지기 직전에|2:S:그가 DO:한마디 V:했어요."],
      ["다크나이트","S:The Order of Oblivion V:stole O:my seal.|S:They V:forged O:the order.|V:Find O:the letter S:I M:never V:sent.|S:It V:bears O:my seal.","1:S:망각의 교단이 O:내 인장을 V:훔쳤다.|2:S:놈들이 O:명령서를 V:위조했지.|3:S:내가 M:한 번도 V:보내지 않은 O:편지를 V:찾아라.|4:M:거기 S:내 인장이 V:찍혀 있다."],
      ["아이","N:A letter?|S:I V:found O:one|M:under the seat!","1:N:편지요?|3:M:의자 밑에서|2:O:한 통 V:찾았어요!"],
      ["인디","N:The same seal!|O:Who V:is S:it M:for?","1:N:같은 인장이야!|2:S:받는 사람이 C:누구지?"],
      ["아이","S:It V:says,|O:“To Will, the postman in Tensefield.”","2:O:‘텐스필드의 우체부 윌에게’라고|1:V:쓰여 있어요."],
      ["버벨라","S:Will V:is C:the postman!|V:Let’s go M:to Tensefield N:and V:ask O:him M:about that seal.","1:S:윌은 C:우체부잖아!|2:M:텐스필드로 가서 O:윌에게 M:그 인장에 대해 V:물어보자."],
      ["나","S:I’ll V:take O:it M:to him.|V:Can S:you V:look after O:the cart?","1:S:제가 M:직접 V:전할게요.|2:O:수레를 M:잘 V:지켜 줄래?"],
      ["아이","N:Of course!|S:I’ll V:save IO:you DO:a seat|M:for the ride home.","1:N:물론이죠!|3:M:돌아오실 때 타시게|2:DO:자리 하나 V:비워 둘게요."]

    ]]
  ];
  // Each record has a town, a combat id and a physical entrance. A return is
  // committed only on dismissal of the last line, never on a field victory.
  const regionNames={md:'모달베일',rp:'렐라우드',ps:'패시브 레이크',rv:'웨어포트',sj:'이프헤이븐',cp:'컴페어 힐스'};
  const regionBook=`
@md md 3 무너진 다리의 명령
3 S:My son V:is M:on the far bank. S:He V:is leading O:the children M:onto the bridge! / S:내 아들이 M:건너편에 V:있어. S:그 애가 O:아이들을 M:다리 위로 V:데려가고 있어!
1 S:Two beams V:are C:broken! M:Why V:are S:they V:crossing? / S:들보가 두 개나 C:부러졌어! M:왜 S:애들이 V:건너는 거지?
3 S:That sign V:says O:“You must cross.” / S:저 표지판에 O:‘반드시 건너라’라고 V:쓰여 있어.
나 S:Will V:mentioned O:a missing word. V:Look M:between “must” and “cross”! / S:윌이 O:사라진 단어 이야기를 V:했어요. M:must와 cross 사이를 V:보세요!
버벨라 S:There V:is S:a gap. S:We V:have O:only seconds! / S:빈칸이 V:있어. S:우리한테 O:몇 초밖에 V:안 남았어!
?외투로 표지판을 가린다~깃발로 정지 신호를 보낸다
인디 S:The children V:stopped. S:My coat V:picked up O:fresh ink! / S:아이들이 V:멈췄어. S:내 외투에 O:마르지 않은 잉크가 V:묻었어!
버벨라 S:They V:stopped! S:Your son V:is pointing M:upstream M:with his flag. / S:애들이 V:멈췄어요! S:아드님이 M:깃발로 M:상류를 V:가리켜요.
3 S:I V:wrote O:“You must not cross.” S:The bell V:rang. N:Then S:“not” V:vanished. / S:내가 O:‘건너면 안 된다’라고 V:썼어. S:종이 V:울렸지. N:그 순간 S:not이 V:사라졌어.
컴플리 V:Does S:the bell V:change O:every sign? / S:종이 O:모든 표지판을 V:바꾸나요?
3 S:Mustar, the guardian of Modal Valley, V:rings O:it M:to warn us of danger. / S:모달 계곡의 수호자 머스타는 M:위험을 알리려고 O:그 종을 V:울려.
나 V:Block O:both ends M:with carts. S:We V:will follow O:the river M:to Modal Valley. / M:수레로 O:다리 양쪽을 V:막아 주세요. S:우린 O:강을 따라 M:모달 계곡으로 V:갈게요.
+
3 S:My son V:read O:the sign M:aloud. N:“You must not cross!” / S:내 아들이 O:표지판을 M:소리 내어 V:읽었어. N:‘건너면 안 돼요!’
2 S:We V:took O:the ferry. S:Everyone V:is C:home! / S:우린 O:나룻배를 V:탔어요. S:다들 C:집에 V:왔어요!
3 S:The ferryman V:brought O:a letter M:for Granny May. S:She V:looks C:pale. / S:뱃사공이 M:메이 할머니께 O:편지를 한 통 V:가져왔어. S:할머니 얼굴이 C:창백하더군.
나 V:Let’s ask O:her M:about the letter. / O:할머니께 M:편지에 관해 V:여쭤보자.
@md pf 0 십 년째 도착하는 편지
0 S:This letter V:came M:by ferry. S:I V:get O:it M:every morning. / S:이 편지는 M:나룻배로 V:왔단다. M:매일 아침 O:같은 걸 V:받아.
나 S:It V:says O:“I have waited for ten years.” / O:‘십 년 동안 기다려 왔어요’라고 V:쓰여 있어요.
0 S:I V:thought O:the wait was over. / S:난 O:기다림이 끝났다고 V:생각했어.
?소인의 날짜를 비교한다~봉투의 모래를 살핀다
옥시 S:The dates V:change. S:The message V:stays C:the same. / S:날짜는 V:바뀌어. S:내용은 C:그대로야.
오브 S:This sand V:sticks M:to my gloves. S:It V:is C:hot! / S:모래가 M:장갑에 V:붙네. V:뜨거워!
2 S:The postmark V:shows O:a well in Perfect Desert. / S:소인에 O:퍼펙트 사막의 우물이 V:찍혀 있어요.
나 S:Someone V:is still waiting M:there. / S:누군가 M:거기서 V:아직 기다리고 있어.
+
0 S:The last line V:has changed. S:It V:says O:“I am home.” / S:마지막 줄이 V:바뀌었어. O:‘집에 왔어요’라고 V:쓰여 있구나.
2 S:Someone V:is knocking! N:Grandma, V:open O:the door! / S:누가 V:노크해요! N:할머니, O:문을 V:열어 보세요!
@md pc 1 움직이는 그림
1 S:A painter V:brought O:two sketches of Participle Canyon. / S:화가 한 명이 O:파티서플 협곡 그림 두 장을 V:가져왔어요.
1 M:This morning S:we V:raised O:our new striped flag M:there. / M:오늘 아침 S:우리가 M:거기에 O:새 줄무늬 깃발을 V:달았죠.
컴플리 S:One V:shows O:falling rocks. S:The other V:shows O:fallen rocks. / S:한 장엔 O:떨어지는 바위가 V:보여. S:다른 장엔 O:이미 떨어진 바위가 V:있어.
1 S:The painter V:said O:“The first one is from yesterday. The road is safe now.” / S:화가는 O:‘첫 그림은 어제 그렸어요. 이젠 길이 안전해요.’라고 V:했어요.
디렉 S:That flag V:is C:pretty. M:When V:did S:you V:put O:it M:up again? / S:저 깃발 C:예쁘네요. M:언제 O:저걸 V:다셨다고요?
오브 N:Direct, S:we V:have O:bigger problems M:than flags! / N:디렉, M:깃발보다 O:급한 일이 V:있잖아!
1 S:My crew V:is working M:below that cliff! / S:우리 작업반이 M:그 절벽 아래에서 V:일하고 있어요!
?그림 속 먼지를 본다~협곡의 메아리를 듣는다
옥시 S:Dust V:is rising M:behind the workers. / S:먼지가 M:인부들 뒤에서 V:일고 있어.
오브 S:I V:hear O:rocks OC:hitting the ground! / O:돌이 OC:땅에 부딪히는 소리가 V:들려!
나 S:The rocks V:are still falling. V:Take O:the lower path! / S:바위가 V:아직 떨어지고 있어. O:아랫길로 V:가자!
디렉 M:Yesterday… N:with today’s flag? M:Maybe S:that painter V:works M:for the Order… / M:어제 그린 그림에… N:오늘 단 깃발이? M:설마 S:저 화가가 M:교단에서 V:보낸 사람인가…
오브 N:Direct! V:Quit O:mumbling N:and V:keep up! / N:디렉! O:혼자 중얼거리는 건 V:그만하고 M:빨리 V:안 와?
디렉 N:Coming! S:I M:just V:need O:one sketch. / N:가요! O:그림 한 장만 V:챙기고요.
나 V:Take O:it. S:We V:will meet M:at the canyon entrance! / O:챙겨 와. M:협곡 입구에서 V:만나자!
+
1 S:Every worker V:is C:back. S:One V:found O:a brass key. / S:인부들이 C:모두 돌아왔어요. S:한 사람이 O:황동 열쇠를 V:찾았어요.
디렉 S:Two names V:are carved M:on it. / S:두 이름이 M:거기에 V:새겨져 있어.
@md pn 2 내 것이라는 두 사람
2 S:This key V:is C:mine. S:The foreman V:says O:it is his. / S:이 열쇠는 C:제 거예요. S:반장님은 O:자기 거라고 V:하세요.
1 S:It V:opens O:my toolbox. S:I V:can prove O:it. / O:내 공구함을 V:열 수 있어요. V:증명해 보죠.
오브 S:It V:fits O:both locks! / O:두 자물쇠에 다 V:맞아!
?열쇠의 각인을 문지른다~두 상자의 바닥을 비교한다
인디 S:A third name V:appears M:under the first two. / S:세 번째 이름이 M:두 이름 아래에 V:나타나.
디렉 S:Both boxes V:bear O:the same stamp. / S:두 상자에 O:똑같은 도장이 V:있어.
3 S:The old registry V:is M:in the Pronoun ruins. V:Find O:the original owner. / S:옛 장부는 M:프로나운 마을 유적에 V:있어요. O:원래 주인을 V:찾아 주세요.
+
2 S:The key V:is C:ours! S:We V:share O:the rescue kit! / S:열쇠는 C:우리 거예요! S:우리가 O:구조 도구를 V:함께 쓰는 거였어요!
1 M:Then S:we V:can open O:the emergency chest. / M:그럼 S:우리가 O:비상 상자를 V:열 수 있겠군요.
@md iv 2 입을 열지 못한 전령
2 S:I V:need O:to warn the forest guards. N:But… / O:숲지기들에게 경고를 V:해야 하는데… N:그런데…
나 S:What V:is C:wrong? / S:무슨 일이 C:있어?
2 S:The grammar V:is C:too hard. S:I V:am C:afraid to speak. / S:문법이 C:너무 어려워요. S:전 C:말하기가 무서워요.
?짧은 문장부터 시작한다~같이 소리 내어 읽는다
나 V:Try O:three words. S:We V:need O:help. / O:세 단어만 V:해 봐. S:우리는 O:도움이 V:필요해.
버벨라 S:We V:can read M:together. S:We V:need O:help! / M:함께 V:읽자. S:우리에게 O:도움이 V:필요해!
2 S:We V:need O:help! S:The signal fire V:is C:out M:on Verbal Heights! / S:우리는 O:도움이 V:필요해요! M:버벌 고원에서 S:봉홧불이 C:꺼졌어요!
나 S:You V:did O:it. S:We V:will light O:the fire. / S:네가 V:해냈어. S:우리가 O:불을 V:밝힐게.
+
다크나이트 S:Vesper V:hid O:the page M:at the forest altar. S:She V:protected O:it. / S:베스퍼는 O:페이지를 M:숲의 제단에 V:숨겼다. S:그녀는 O:그걸 V:지킨 거다.
2 S:The guards in Relawood V:have answered! S:A child V:is C:missing! / S:렐라우드 숲지기들이 V:응답했어요! S:아이가 C:실종됐대요!
@rp rp 0 빨간 망토를 입은 아이
0 S:Two children V:took O:different paths. S:Only one V:came back. / S:두 아이가 O:서로 다른 길로 V:갔어요. S:한 명만 V:돌아왔어요.
3 S:I V:saw O:the child who wore a red cape. / S:전 O:빨간 망토를 입은 아이를 V:봤어요.
0 S:That V:is C:the child we need! / S:그 아이가 C:우리가 찾는 아이예요!
?가시덤불을 살핀다~아이의 노래를 따라 부른다
옥시 S:A thorn V:caught O:a red thread. S:It V:matches O:the child’s wool cape. / S:가시에 O:빨간 털실이 V:걸렸어. S:아이의 양털 망토와 V:같은 실이야.
버벨라 S:A small voice V:answers M:from the trees. / S:작은 목소리가 M:나무 사이에서 V:답해.
0 S:That trail V:leads M:into Relative Forest. V:Follow O:the red markers. / S:그 길이 M:렐러티브 숲으로 V:이어져요. O:빨간 표식을 V:따라가세요.
+
0 S:You V:found O:her! S:She V:will not let go of O:my hand. / O:아이를 V:찾았군요! S:아이가 O:제 손을 V:놓지 않네요.
3 S:Her cape V:has O:a tear and a black handprint. / S:아이의 망토에 O:찢어진 자국과 검은 손자국이 V:있어요.
@rp hideout_black_hand 3 가면의 창고
1 S:Four pages V:show O:the same handprint. / S:네 페이지에 O:같은 손자국이 V:있어요.
인디 S:Each finger V:points M:to a different tree. / S:손가락마다 M:다른 나무를 V:가리켜.
?손자국을 겹친다~망토를 등불에 비춘다
나 S:The thumbs V:form O:a door. / S:엄지 자국이 O:문 모양을 V:만들어.
옥시 S:The cloth V:reveals O:a hidden doorway. / S:천에 O:숨은 문이 V:드러나.
3 S:Raven V:stores O:his masks M:under the forest gate. / S:레이븐이 O:가면을 M:숲 입구 밑에 V:숨겨 뒀어요.
+
1 S:Raven V:wanted O:to hide the children from the Order. / S:레이븐은 O:교단에서 아이들을 숨겨 주고 V:싶었대요.
컴플리 S:He V:took O:their names M:instead. / M:그런데 오히려 S:그는 O:아이들의 이름을 V:빼앗았지.
@rp ng 1 이름 없는 축제
1 S:The festival list V:is C:blank. S:The children V:have lost O:their names. / S:축제 명단이 C:비었어요. S:아이들이 O:이름을 V:잃었어요.
0 S:The girl V:remembers O:a song about a bell. / S:그 아이는 O:종에 관한 노래를 V:기억해요.
?노래의 빈칸을 채운다~종에 적힌 글자를 읽는다
나 S:A bell V:is C:a thing. S:A name V:is C:a noun. / S:종은 C:사물이지. S:이름은 C:명사야.
디렉 S:The bell V:lists O:people, places and things. / S:종에 O:사람과 장소와 사물이 V:적혀 있어.
1 S:The names V:are trapped M:in the old Noun ruins. / S:이름들이 M:노운 마을 유적에 V:갇혀 있어요.
+
0 S:She V:just called O:her brother M:by name! / S:아이가 O:동생을 M:이름으로 V:불렀어요!
다크나이트 S:The library gate V:leads M:to the sanctuary. V:Trust O:no copied message. / S:도서관의 문은 M:성역으로 V:이어진다. O:베낀 전갈은 V:믿지 마라.
@rp rs 2 바뀐 구조 신호
2 S:The girl V:said O:“Wait for me.” / S:아이가 O:‘나를 기다려 줘’라고 V:했어요.
3 S:The messenger V:said O:she wanted us to leave! / S:전령은 O:우리가 떠나길 아이가 원한다고 V:했죠!
디렉 S:One word V:bothers O:me. / S:한 단어가 V:걸려요.
오브 N:Another flag? / N:또 깃발 얘기야?
디렉 N:“Me.” S:The girl V:said O:“Wait for me.” M:Why V:does S:his copy V:say O:“Leave her”? / N:‘나’요. S:아이는 O:‘나를 기다려 줘’라고 V:했죠. M:왜 S:사본에는 O:‘그 애를 두고 떠나라’고 V:쓰였을까요?
?원문과 사본을 맞춘다~전령의 이동 경로를 묻는다
인디 S:The copy V:has O:fresh ink. / S:사본에 O:새 잉크가 V:묻어 있어.
나 S:He V:stopped M:at the harbor. / S:그는 M:항구에서 V:멈췄어.
1 S:All copies V:come M:from Speech Harbor. V:Stop O:the next dispatch! / S:모든 사본은 M:화법 항구에서 V:와요. O:다음 발송을 V:막아 주세요!
+
2 S:The real message V:says O:“A thief was seen at Passive Lake.” / S:진짜 전갈에는 O:‘패시브 레이크에서 도둑이 목격됐다’고 V:쓰여 있어요.
나 S:Who V:saw O:the thief? S:The message V:never says. / S:누가 O:도둑을 V:봤지? S:전갈엔 V:안 나와.
@ps ps 2 도둑으로 몰린 청소부
2 S:The silver cup V:was stolen. S:Done V:was seen M:near the lake. / S:은잔이 V:도난당했어요. S:던이 M:호숫가에서 V:목격됐어요.
3 S:I V:was cleaning O:the steps! / S:저는 O:계단을 V:청소하고 있었어요!
오브 N:So… S:Done V:stole O:it? / N:그럼… S:던이 O:은잔을 V:훔쳤다고?
디렉 N:Two sentences. / N:두 문장이네요.
오브 S:I V:can count M:too. / S:나도 V:셀 줄 알아.
디렉 S:Which one V:says O:he took it? / S:어느 문장에 O:던이 가져갔다고 V:쓰여 있죠?
오브 N:…Neither. V:Let’s check O:the evidence. / N:…어디에도 없네. O:증거부터 V:확인하자.
?계단 아래를 살핀다~목격자의 위치를 확인한다
나 S:The tracks V:end M:at the water. / S:발자국이 M:물가에서 V:끝나.
버벨라 S:The witness V:could only see O:a reflection. / S:목격자는 O:물에 비친 모습만 V:볼 수 있었어.
3 S:Something V:is shining M:under the lake gate. / S:뭔가 M:호수 관문 밑에서 V:빛나요.
+
2 S:The cup V:was carried away M:by the current. N:Done, S:I V:am C:sorry. / S:잔은 M:물살에 V:떠내려갔군요. N:던, C:미안해요.
오브 N:Direct, S:you V:were C:right. / N:디렉, S:네 말이 C:맞았어.
디렉 N:About the cup N:or the boots? / N:은잔이요, N:장화요?
3 S:There V:is S:a map M:inside the cup! / M:잔 안에 S:지도가 V:있어요!
@ps ot 1 물 위에 그린 길
1 S:The map V:says O:“Go under the bridge.” S:Our boat V:is C:too tall. / S:지도엔 O:‘다리 밑으로 가시오’라고 V:적혀 있어요. S:배가 C:너무 높아요.
0 S:The bridge V:has O:no marks. S:The boat V:has O:three. / S:다리에는 O:표시가 V:없어요. S:배에는 O:세 개가 V:있어요.
?지도를 뒤집는다~돛대의 눈금을 읽는다
디렉 S:An arrow V:points M:along the shore. / S:화살표가 M:해안을 따라 V:뻗어 있어.
인디 S:The third mark V:matches O:the low tide line. / S:세 번째 표시가 O:썰물 때의 수위와 V:맞아.
1 S:We V:can walk M:along Preposition Causeway M:at low tide. / M:썰물 때 M:전치사 섬길을 따라 V:걸어갈 수 있어요.
+
1 S:The ship V:passed M:under the bridge M:at low tide! / S:배가 M:썰물 때 다리 아래로 V:지나갔어요!
0 S:The sailors V:heard O:someone OC:cry for help M:in the woods. / S:선원들이 M:숲에서 O:누군가 OC:살려 달라고 외치는 걸 V:들었대요.
@ps pe 0 숲이 흉내 낸 목소리
0 S:I V:heard O:my son OC:call my name. S:He V:was M:beside me. / S:저는 O:아들이 OC:절 부르는 소리를 V:들었어요. S:아이는 M:제 옆에 V:있었는데요.
나 S:What V:made O:the trees OC:speak? / S:무엇이 O:나무들을 OC:말하게 V:했지?
?메아리 사이를 센다~잎사귀가 떠는 방향을 본다
오브 S:The voice V:repeats M:every seven seconds. / S:목소리가 M:7초마다 V:반복돼.
옥시 S:Only one branch V:moves M:without wind. / S:가지 하나만 M:바람도 없이 V:움직여.
다크나이트 V:Remember O:Vesper. V:Search O:the altar in Causative Wood. / O:베스퍼를 V:기억해라. O:코저티브 숲의 제단을 V:뒤져라.
+
0 S:The voices V:have stopped. S:My son V:can sleep M:again. / S:목소리가 V:멎었어요. S:아이가 M:다시 V:잠들 수 있어요.
옥시 S:Vesper V:left O:a tuning fork M:under the page. / S:베스퍼가 O:소리굽쇠를 M:페이지 밑에 V:남겼어.
@ps hideout_false_tongue 3 메아리의 전당
3 S:The fork V:rings M:near the lake. S:Five voices V:answer. / S:소리굽쇠가 M:호숫가에서 V:울려요. S:다섯 목소리가 V:대답해요.
버벨라 S:Mendax V:copied O:the voices of five guardians. / S:멘닥스가 O:수호자 다섯의 목소리를 V:베꼈어.
?낮은 음을 낸다~소리굽쇠를 물에 댄다
나 S:A hidden stair V:shakes. / S:숨겨진 계단이 V:흔들려.
디렉 S:The ripples V:reveal O:steps. / S:물결이 O:계단을 V:드러내.
3 S:The hall V:is M:below the lake gate. V:Stop O:the false voices. / S:전당은 M:호수 관문 아래에 V:있어요. O:가짜 목소리를 V:막아 주세요.
+
3 S:One message V:was C:real. S:A boat V:is drifting M:near Whereport. / S:전갈 하나는 C:진짜였어요. S:배가 M:웨어포트 근처에서 V:표류하고 있어요.
나 S:Its captain V:needs O:a lighthouse. V:Pack O:the lanterns! / S:선장에게 O:등대가 V:필요해. O:등불을 V:챙기자!
@rv rv 0 등대가 있던 곳
0 S:I V:know O:the place where the lighthouse stood. S:It V:is C:empty. / S:나는 O:등대가 있던 곳을 V:알아요. S:그곳은 C:텅 비었어요.
1 S:The ship V:needs O:our light M:before sunset! / S:그 배에는 M:해가 지기 전에 O:우리 불빛이 V:필요해요!
?낡은 항해 일지를 읽는다~바닷새의 둥지를 찾는다
나 S:The log V:mentions O:a tower by the harbor gate. / S:일지에 O:항구 관문 옆 탑이 V:나와.
옥시 S:The gulls V:circle M:above an invisible tower. / S:갈매기들이 M:보이지 않는 탑 위를 V:돌아.
0 V:Take O:this lens M:to Relative Adverb Harbor. S:It V:will restore O:the light. / O:이 렌즈를 M:관계부사 항구로 V:가져가세요. S:렌즈가 O:빛을 V:되살릴 거예요.
+
1 S:The captain V:sees O:us! S:The ship V:is turning. / S:선장이 O:우리를 V:봤어요! S:배가 V:방향을 바꿔요.
3 S:His flag V:says O:“Raise the bridge.” / S:신호기에 O:‘다리를 올려라’라고 V:쓰여 있어요.
@rv cj 3 동시에 울린 두 종
3 S:The bridge V:must rise M:for boats. S:It V:must stay down M:for carts. / M:배를 위해 S:다리를 V:올려야 해요. M:수레를 위해서는 S:다리를 V:내려 둬야 하죠.
오브 S:The order V:says O:“Boats AND carts.” N:At once? / S:명령서엔 O:‘배와 수레’라고 V:쓰여 있어. N:동시에?
?수레를 먼저 세운다~배에 대기 신호를 보낸다
컴플리 S:The carts V:have stopped. S:The ship V:can pass. / S:수레가 V:멈췄어. S:배가 V:지나갈 수 있어.
버벨라 S:The ship V:will wait M:until the carts pass. / S:배는 M:수레가 지나갈 때까지 V:기다릴 거야.
3 V:Reset O:the signal M:at Conjunction Bridge. V:Use O:“before” and “after.” / M:컨정션 다리에서 O:신호를 V:고쳐 주세요. O:‘전에’와 ‘후에’를 V:써 보세요.
+
0 S:The ship V:has docked M:safely. / S:배가 M:무사히 V:정박했어요.
2 S:The captain V:just shouted O:“Break a leg!” / S:선장이 O:‘다리를 부러뜨려!’라고 V:외쳤어요!
@rv id 2 다리를 부러뜨리라고?
2 S:He V:wants O:me OC:to break my leg! / S:그 사람이 O:내가 OC:다리를 부러뜨리길 V:원해요!
인디 S:He V:said O:it M:before your show. S:It V:means O:“Good luck!” / M:공연 전에 O:그 말을 V:했잖아. O:‘행운을 빌어’라는 V:뜻이야!
?공연 초대장을 살핀다~선장의 몸짓을 따라 한다
나 S:The ticket V:shows O:a smiling actor. / S:표에는 O:웃는 배우가 V:그려져 있어.
오브 S:He V:is bowing M:to the audience! / S:선장이 M:관객에게 V:인사하잖아!
2 S:The interpreter V:is trapped M:at Idiom Harbor. V:Bring O:her OC:back! / S:통역사가 M:이디엄 항구에 V:갇혔어요. O:그분을 OC:다시 V:데려와 주세요!
+
2 S:She V:translated O:the captain’s warning. S:Inversion Castle V:is C:sealed. / S:통역사가 O:선장의 경고를 V:통역했어요. S:인버전 성은 C:봉인됐대요.
다크나이트 V:Leave O:that gate OC:shut. S:You V:need O:two more seals. / O:그 문은 OC:닫힌 채로 V:둬라. O:인장 두 개가 더 V:필요하다.
@rv hideout_broken_quill 1 잉크의 금고
1 S:The captain’s log V:has O:a torn corner. / S:선장의 일지에 O:찢어진 모서리가 V:있어요.
디렉 V:Try O:this. S:I V:kept O:the first sketch from the canyon. / O:이걸 V:대 보세요. S:제가 O:협곡 그림 중 첫 장을 V:갖고 있었어요.
1 S:The edges V:fit! S:The painter V:tore O:this page M:from the log. / S:찢긴 자리가 V:맞아요! S:화가가 M:이 일지에서 O:종이를 V:찢어 갔군요.
버벨라 V:Look! S:The ink V:is spreading M:across the tear. S:I V:can read O:the whole order M:now! / V:봐! S:잉크가 M:찢어진 틈을 건너 V:번지고 있어. M:이제 O:명령서 전체가 V:읽혀!
나 V:“Wear O:the painter’s coat. V:Send O:the crew M:back under the cliff.” / O:‘화가의 외투를 V:입어라. O:인부들을 M:다시 절벽 아래로 V:보내라.’
1 S:That V:is C:the seal of the Order of Oblivion! / S:저건 C:망각의 교단 인장이에요!
오브 N:Wait… N:The striped flag. S:You V:asked M:about it. / N:잠깐… N:줄무늬 깃발. S:네가 M:그걸 V:물었잖아.
디렉 S:They V:put O:it M:up that morning. S:He V:drew O:it M:“yesterday.” / M:그날 아침에 O:단 깃발을 S:그 사람이 M:‘어제’ V:그렸대요.
오브 S:I V:told O:you OC:to hurry up. / S:난 O:너한테 OC:빨리 오라고만 V:했는데.
디렉 S:You V:were C:in a hurry. S:I V:was M:too. / S:다들 V:급했잖아요. S:저도 V:그랬고요.
?찢어진 선을 따라 접는다~등대 불빛에 비춘다
나 S:The paper V:forms O:a key. / S:종이가 O:열쇠 모양이 V:돼.
옥시 S:The ink V:reveals O:a keyhole. / S:잉크가 O:열쇠 구멍을 V:드러내.
1 S:Palim V:keeps O:the stolen endings M:below our lighthouse. / S:팔림이 O:훔친 결말을 M:우리 등대 밑에 V:보관해요.
+
1 S:The missing ending V:mentions O:a wish in Ifhaven. / S:사라졌던 결말에 O:이프헤이븐의 소원이 V:나와요.
다크나이트 S:Corectus V:changed O:one line M:three centuries ago. V:Find O:the original. / S:코렉투스가 O:한 줄을 M:300년 전에 V:바꿨다. O:원문을 V:찾아라.
@sj sj 2 날개 없는 소원
2 M:If I had wings, S:I V:would fly M:home. / M:내게 날개가 있다면 S:난 M:집으로 V:날아갈 텐데.
0 S:She V:says O:that M:every night. S:Her home V:is M:next door. / S:아이는 O:그 말을 M:매일 밤 V:해요. S:집은 M:바로 옆인데요.
?위샤의 꿈을 그려 본다~창밖의 그림자를 살핀다
버벨라 S:The house in her dream V:floats M:above the citadel. / S:꿈속의 집이 M:성채 위에 V:떠 있어.
나 S:Her shadow V:has O:wings. S:It V:points M:to the citadel. / S:그림자에는 O:날개가 V:있어. S:그림자가 M:성채를 V:가리켜.
0 S:Wishra V:has confused O:dreams and memories. V:Wake O:her M:at the citadel! / S:위슈라가 O:꿈과 기억을 V:뒤섞었어요. M:성채에서 O:여왕을 V:깨워 주세요!
+
2 S:I V:remember O:my real wish. S:I V:wanted O:to help an injured bird. / S:전 O:진짜 소원이 V:기억나요. O:다친 새를 돕고 V:싶었어요.
0 S:Its leg V:carries O:a tiny scroll. / S:새의 다리에 O:작은 두루마리가 V:달려 있어요.
@sj d7 3 끝나지 않은 약속
3 S:The scroll V:says O:“I promise to…” S:The rest V:is C:missing. / S:두루마리에 O:‘나는 …하기로 약속한다’라고 V:적혀 있어요. S:뒷부분이 C:없어요.
컴플리 S:A promise V:needs O:an action. / S:약속에는 O:행동이 V:필요해.
?새의 발찌를 푼다~두루마리를 펼쳐 빛에 댄다
인디 S:The band V:bears O:the temple seal. / S:발찌에 O:신전 인장이 V:찍혀 있어.
옥시 S:A temple V:appears M:behind the ink. / S:신전이 M:잉크 뒤에 V:나타나.
3 S:The Infinitive Temple V:holds O:the missing verb. / S:인피니티브 신전에 O:사라진 동사가 V:있어요.
+
2 S:I V:promise O:to return. N:That was it! / S:나는 O:돌아오기로 V:약속한다. N:그거였어요!
0 S:The bird V:flew M:toward Be Meadow. / S:새가 M:비 초원 쪽으로 V:날아갔어요.
@sj g1 0 다시 만난 비이
0 S:Bee V:sent O:a white feather. S:It V:is C:a distress signal. / S:비이가 O:하얀 깃털을 V:보냈어요. S:그건 C:구조 신호예요.
나 S:We V:already have O:his page. M:This time S:he V:needs O:our help. / S:우리는 O:비이의 페이지를 V:이미 얻었어. M:이번엔 S:비이에게 O:도움이 V:필요해.
?깃털 끝의 밀랍을 본다~비이의 페이지를 펼친다
옥시 S:The wax V:holds O:a tiny footprint. / S:밀랍에 O:작은 발자국이 V:남았어.
버벨라 S:A nest V:appears M:beside Bee’s name. / S:둥지가 M:비이의 이름 옆에 V:나타나.
2 S:The Order V:has surrounded O:the nest. V:Help O:Bee OC:protect the chicks! / S:교단이 O:둥지를 V:포위했어요. O:비이가 OC:새끼들을 지키도록 V:도와주세요!
+
2 S:The family V:is C:together again! S:Bee V:sent IO:us DO:the first seal. / S:새 가족이 C:다시 모였어요! S:비이가 IO:우리에게 DO:첫 번째 인장을 V:보냈어요.
3 S:The second seal V:is C:the prize at Compare Hills. / S:두 번째 인장은 C:컴페어 힐스 대회의 상품이에요.
@cp cp 0 결승선이 달아난 날
0 S:I V:ran M:faster than yesterday. S:The finish line V:moved M:even faster! / S:전 M:어제보다 빨리 V:달렸어요. S:결승선이 M:더 빨리 V:움직였어요!
3 S:The fastest runner V:is C:last. S:Everyone V:is C:exhausted. / S:가장 빠른 선수가 C:꼴찌예요. S:모두 C:지쳤어요.
?발자국 수를 비교한다~결승선의 그림자를 잰다
디렉 S:The footprints V:stop M:at the hill. / S:발자국이 M:언덕에서 V:끊겨.
나 S:The shadow V:stretches M:from the hilltop. / S:그림자가 M:언덕 꼭대기에서 V:뻗어 와.
3 S:Maximus V:moves O:the line M:from Comparative Hill. V:Break O:his curse! / S:막시무스가 O:결승선을 M:컴패러티브 언덕에서 V:움직여요. O:저주를 V:풀어 주세요!
+
0 S:We V:crossed O:the line M:together. S:We V:all won! / M:함께 O:결승선을 V:넘었어요. S:우리 모두 V:이겼어요!
다크나이트 V:Get M:behind me! S:That chain V:is moving! / M:내 뒤로 V:와라! S:저 사슬이 V:움직인다!
@cp hideout_iron_chain 1 사슬의 요새
다크나이트 S:I V:owe IO:you DO:my freedom. M:Today S:I V:repay O:that debt. / S:난 IO:너희에게 DO:자유를 V:빚졌다. M:오늘 S:내가 O:그 빚을 V:갚겠다.
1 S:Ferron V:chained O:the prize M:to the hill gate. / S:페론이 O:상품을 M:언덕 관문에 V:묶었어요.
?사슬의 고리를 센다~다크나이트에게 문양을 보여 준다
인디 S:Three links V:match O:our evidence. / S:고리 세 개가 O:우리 증거와 V:일치해.
다크나이트 S:That mark V:opens O:the fortress. / S:그 표식이 O:요새를 V:연다.
나 V:Follow O:the chain M:under the hill. / O:사슬을 M:언덕 아래까지 V:따라가자.
+
1 S:The chest V:is C:open. S:The prize V:is C:a seed! / S:상자가 C:열렸어요. S:상품이 C:씨앗이에요!
3 S:It V:needs O:running water. / S:씨앗에는 O:흐르는 물이 V:필요해요.
@cp d8 2 달리는 물의 수수께끼
2 S:I V:tried O:running with a bucket. S:Nothing V:happened. / S:저는 O:물통을 들고 달려 V:봤어요. S:아무 일도 V:없었어요.
오브 S:Running V:is C:fun. N:But S:running water V:means O:a stream! / S:달리기는 C:재밌지. N:하지만 S:흐르는 물은 O:시냇물을 V:뜻해!
?씨앗을 물에 띄운다~뿌리가 향하는 곳을 본다
나 S:The seed V:floats M:upstream. / S:씨앗이 M:상류로 V:떠올라.
옥시 S:The roots V:point M:to the forest. / S:뿌리가 M:숲 쪽을 V:가리켜.
2 S:The stream V:starts M:in Gerund Wood. V:Clear O:the spring. / S:개울은 M:제룬드 숲에서 V:시작해요. O:샘을 V:뚫어 주세요.
+
2 S:The seed V:has opened! S:It V:holds O:a tiny boat. / S:씨앗이 V:열렸어요! S:안에 O:작은 배가 V:들어 있어요.
1 S:A proverb V:is carved M:on its side. / S:속담이 M:옆면에 V:새겨져 있네요.
@cp pv 1 한 배를 젓는 법
1 M:“Where N:there V:is S:a will, N:there V:is S:a way.” / S:뜻이 V:있는 M:곳에 S:길이 V:있다.
오브 S:The boat V:has O:no oars. S:My will V:is C:strong enough! / S:배에 O:노가 V:없어. S:내 의지는 C:충분히 강한데!
디렉 N:Hmm… S:This side V:sits M:lower in the water. / N:음… S:이쪽이 M:물에 더 깊이 V:잠기네요.
나 N:Come on, Direct— / N:디렉, 빨리 좀…
오브 V:Wait. N:Direct, O:what V:did S:you V:notice? / V:잠깐만. N:디렉, O:뭐가 V:보였어?
디렉 N:Something heavy M:under the boat. V:Give IO:me DO:a hand. / M:배 밑에 N:무거운 게 있어요. V:좀 도와주실래요?
?함께 밀어 본다~배를 뒤집어 본다
컴플리 S:Two hidden oars V:slide M:out. / S:숨은 노 두 개가 M:밖으로 V:미끄러져 나와.
나 S:Two oars V:are tied M:under the boat. / S:노 두 개가 M:배 밑에 V:묶여 있어.
3 S:Both rowers V:must work M:together. V:Reach O:Proverb Island. / S:두 사람이 M:함께 V:노를 저어야 해요. O:속담 섬에 V:도착하세요.
+
0 S:We V:won O:the second seal M:together. / S:우리가 O:두 번째 인장을 M:함께 V:얻었어요.
다크나이트 V:Return M:to Whereport. S:The two seals V:will open O:Inversion Castle. / M:웨어포트로 V:돌아가라. S:두 인장이 O:인버전 성을 V:열 것이다.
@rv sx 3 거꾸로 읽는 성문
3 S:The seals V:fit. S:The door V:still refuses O:to open. / S:인장은 V:맞아요. S:문은 O:열리기를 V:거부하네요.
다크나이트 M:Only then V:will S:the gate V:open. V:Read O:the first line. / M:그때야 S:문이 V:열리리라. O:첫 줄을 V:읽어라.
?비문을 아래에서 읽는다~거울로 비춰 본다
디렉 S:The words V:change M:in reverse order. / S:단어들이 M:역순으로 V:바뀌어.
옥시 S:A command V:appears M:in the glass. / S:명령문이 M:거울에 V:나타나.
나 V:Call O:each other M:by name. M:Only then V:will S:the gate V:open! / M:이름으로 O:서로를 V:불러. M:그때야 S:문이 V:열릴 거야!
컴플리 N:Subject! N:Verbella! N:Ob! N:Oxy! N:Indy! / N:서브젝! N:버벨라! N:오브! N:옥시! N:인디!
나 N:Comple! N:Modi! M:Why V:is S:it M:still C:closed? / N:컴플리! N:모디! M:왜 M:아직도 V:안 열리지?
디렉 M:Well… S:I V:can wait M:outside. / N:저… S:전 M:밖에서 V:기다려도 돼요.
오브 N:Direct! / N:디렉!
디렉 S:I V:am coming! / V:지금 가요!
오브 N:No. S:We V:will wait M:for you. S:You V:lead M:this time. / N:아니. S:우리가 O:널 V:기다릴게. M:이번엔 S:네가 V:앞장서.
버벨라 S:The gate V:is opening! / S:문이 V:열리고 있어!
다크나이트 S:I V:will hold O:the gate. V:Keep calling O:each other! / S:내가 O:문을 V:지키겠다. O:서로를 V:계속 불러라!
+
나 S:The last page V:is C:back. S:The original message V:says O:“Until I return.” / S:마지막 페이지가 C:돌아왔어. S:원문에는 O:‘내가 돌아올 때까지’라고 V:적혀 있어.
1 S:The copy V:says O:“Never again.” S:Who V:changed O:it? / S:사본에는 O:‘다시는’이라고 V:쓰여 있어요. S:누가 O:그걸 V:바꿨죠?
@rv hideout_silent_order 1 하나의 목소리 예배당
1 S:This ink V:matches O:the assistant librarian’s notes. / S:이 잉크는 O:부사서의 기록과 V:일치해요.
다크나이트 S:Absol V:guards O:the last witness M:below Inversion Castle. / S:앱솔은 O:마지막 증인을 M:인버전 성 아래에서 V:지키고 있다.
?원문을 소리 내어 읽는다~동료의 이름을 부른다
버벨라 S:I V:hear O:another voice OC:answering. / S:난 O:다른 목소리가 OC:대답하는 걸 V:들었어.
컴플리 S:That voice V:is C:Silentius! / S:저 목소리는 C:사일렌티우스야!
나 V:Break O:the silence. V:Free O:the witness! / O:침묵을 V:깨자. O:증인을 V:풀어 주자!
+
1 S:The witness V:named O:Corectus. S:He V:was C:the assistant librarian. / S:증인이 O:코렉투스를 V:지목했어요. S:그가 C:부사서였어요.
다크나이트 V:Speak M:clearly. S:Miscom V:twists O:every doubtful word. / M:분명하게 V:말해라. S:미스콤은 O:애매한 말 하나하나를 V:뒤튼다.
나 N:Direct, O:what V:do S:you V:think? / N:디렉, S:넌 M:어떻게 V:생각해?
디렉 N:Oh. V:Are S:you M:all V:waiting M:for me? / N:어라. M:다들 O:저를 V:기다리세요?
오브 N:Yes. N:Even the boots. / N:응. N:장화까지도.
디렉 V:Keep O:the original M:between us. V:Read O:it M:together. M:Then S:we V:can catch O:every change. / O:원문을 M:우리 사이에 V:펼쳐요. M:같이 O:그걸 V:읽어요. M:그러면 S:우리가 O:바뀐 단어를 하나도 V:놓치지 않을 거예요.
나 S:We V:have O:all eighteen pages. N:Direct, V:lead O:the way! V:Open O:the sanctuary! / S:우리는 O:열여덟 페이지를 모두 V:모았어. N:디렉, V:앞장서 줘! O:성역을 V:열자!
`.trim().split(/^@/m).filter(Boolean).map(block=>{
    const [header,...rows]=block.trim().split('\n');
    const [town,id,npc,...words]=header.split(' ');
    const gate=({hideout_black_hand:'rp',hideout_false_tongue:'ps',hideout_broken_quill:'rv',hideout_iron_chain:'cp',hideout_silent_order:'sx'})[id]||id;
    const split=rows.indexOf('+'),q=rows.findIndex(x=>x.startsWith('?'));
    return {town,id,gate,npc:+npc,title:words.join(' '),opening:rows.slice(0,q),choices:rows[q].slice(1).split('~'),
      answers:rows.slice(q+1,q+3),trail:rows.slice(q+3,split),ending:rows.slice(split+1)};
  });
  function journey(){
    if(tnStep()!=='arrived')return null;
    return SV.sbArc.journey ||= {index:0,phase:'intro'};
  }
  function chapterEvent(){return regionBook[journey()?.index];}
  function regionTown(){return chapterEvent()?.town||'rv';}
  function regionPlace(e){return e.id===e.gate?window.chapterFields.world.sites[e.gate].ko:e.title;}
  function regionGoal(){
    const j=journey(),e=chapterEvent();
    if(!j)return '';
    if(!e)return '웨어포트 · 침묵의 성역';
    const town=regionNames[e.town];
    return j.phase==='back'?town+'로 돌아가 사건 마무리하기':j.phase==='travel'?town+'에서 단서 확인하기':
      j.phase==='out'?regionPlace(e)+' 공략 · '+e.title:town+' · '+e.title;
  }
  function regionalReturn(id){
    const e=chapterEvent();
    return !!e&&journey().phase==='back'&&(!id||e.id===id);
  }
  function regionTarget(){
    const e=chapterEvent();
    return e&&journey().phase==='out'?e.gate:regionTown()+'_t';
  }
  function regionLine(e,row){
    const space=row.indexOf(' '),who=row.slice(0,space);
    const [en,ko]=row.slice(space+1).split(' / ');
    const npc=/^\d$/.test(who)?episodes.get(e.town).residents.find(r=>r.index===+who):null;
    const line=sbLine(npc?.name||who,en,'1:'+ko);
    if(who==='디렉'&&e.id==='pc'&&en.startsWith('M:Yesterday'))line.aside=true;
    if(npc)line.speaker_en=npc.name_en;
    if(npc)line.portrait='art/npc/face/npc_'+e.town+'_o'+who+'.webp';
    return line;
  }
  // The selected clue is acknowledged after the walk back, including after a reload.
  const regionEcho={
    md:['2 S:The children V:washed O:your coat. / S:아이들이 O:외투에 묻은 잉크를 V:빨아 줬어요.',
        '2 S:We V:kept O:your flag M:above the bridge. / S:우리는 O:그 깃발을 M:다리 위에 V:걸어 뒀어요.'],
    rp:['0 S:I V:fixed O:the tear in her red cape. / S:제가 O:빨간 망토의 찢어진 곳을 V:기웠어요.',
        '0 S:She V:is still singing O:your song. / S:아이는 O:당신의 노래를 V:아직 부르고 있어요.'],
    ps:['3 S:Those tracks V:belonged M:to a duck! / S:그 발자국은 C:오리의 것이었어요!',
        '3 S:The witness V:saw O:my reflection M:again. / S:목격자가 O:물에 비친 제 모습을 M:다시 V:봤대요.'],
    rv:['0 S:The log V:has O:a new entry. N:Safe at last! / S:항해 일지에 O:한 줄이 V:추가됐어요. N:드디어 무사 도착!',
        '0 S:The gulls V:are nesting M:on the tower again. / S:갈매기가 M:다시 탑에 V:둥지를 틀어요.'],
    sj:['2 S:I V:will keep O:your drawing M:above my bed. / S:제가 O:그 그림을 M:침대 위에 V:걸어 둘게요.',
        '2 S:My shadow V:has O:two feet M:again! / S:제 그림자에 M:다시 O:두 발이 V:생겼어요!'],
    cp:['3 S:We V:marked O:the finish M:with those footprints. / S:우리는 M:그 발자국으로 O:결승선을 V:표시했어요.',
        '3 S:The shadow V:stays M:in one place now. / S:그림자가 M:이제 한곳에 V:머물러요.']
  };
  function regionReport(e){
    const ep=episodes.get(e.id),lair=hideoutDungeons.get(e.id);
    if(ep&&e.id!=='g1')return regionLine(e,'나 S:We V:recovered O:the '+ep.page_name_en+'! / S:우리가 O:'+ep.page_name+'를 V:되찾았어!');
    if(lair)return regionLine(e,'나 S:We V:defeated O:'+lair.lair.boss.name_en+'! / S:우리가 O:'+lair.lair.boss.name_ko+(/(멘닥스|레이븐|페론|팔림|앱솔)$/.test(lair.lair.boss.name_ko)?'을':'를')+' V:물리쳤어!');
    return null;
  }
  function registerEvidence(id){
    if(episodes.has(id)){
      worldProgress().flags[id+'_infiltration_verified']=true;
      if(!episodeState(id).registered)update(id,{accepted:true,rewardClaimed:true,registered:true});
    }
    const hide=hideoutDungeons.get(id);
    if(hide)worldProgress().flags[hide.lair.reward.id]=true;
  }
  function finishRegion(e,refresh){
    const j=journey();
    if(!j||chapterEvent()!==e||j.phase!=='back'||!SV.cleared.includes(e.id))return;
    j.index++;
    j.phase=chapterEvent()&&chapterEvent().town!==e.town?'travel':'intro';
    delete j.choice;
    registerEvidence(e.id);
    saveNow();refresh();
    if(chapterEvent()&&j.phase==='intro')regionScene(refresh);
  }
  function regionScene(refresh){
    const j=journey(),e=chapterEvent();
    if(!e||!['intro','back'].includes(j.phase))return;
    const phase=j.phase,read=row=>regionLine(e,row);
    const lines=(phase==='back'?e.ending:e.opening).map(read);
    if(phase==='back'){
      const echo=regionEcho[e.id]?.[j.choice];
      if(echo)lines.splice(1,0,read(echo));
      const report=regionReport(e);
      if(report)lines.unshift(report);
    }else{
      const at=lines.length;
      lines[at-1].responses=e.choices.map((label,k)=>[label,()=>{
        j.choice=k;
        lines.splice(at,lines.length-at,read(e.answers[k]),...e.trail.map(read));
      }]);
      // Keep a next line present so the dialogue advance button never ends on a choice.
      lines.push(...e.trail.map(read));
    }
    show(e.title,lines,()=>{
      if(journey()!==j||chapterEvent()!==e||j.phase!==phase)return;
      if(phase==='back'){finishRegion(e,refresh);return;}
      const hide=hideoutDungeons.get(e.id);
      if(hide&&hide.lair.unlock.all_verified.every(worldFlag))worldProgress().flags[e.id+'_briefing_complete']=true;
      j.phase='out';saveNow();refresh();
    },null,{dock:true,questTitle:e.title,confirm:true,skip:false});
  }
  function enterRegion(town){
    if(tnStep()==='done')SV.sbArc.tense='arrived';
    regionRecovery();
    const j=journey();
    if(!j)return;
    if(town===regionTown()&&j.phase==='travel')j.phase='intro';
    j.location=town;
    const pos=G.c2VillagePositions ||= {};
    if(!pos.world)pos.world=window.chapterFields.world.points[town+'_t'].slice();
    saveNow();closeDialogueIfOpen();twOpen(town);openTownField(episodes.get(town));
  }
  function regionNotice(body,notice,town,refresh){
    const j=journey(),e=chapterEvent(),here=town===regionTown();
    const goal=regionGoal();
    const toggle=body.querySelector('.c2-field-infobtn');
    if(toggle)toggle.textContent='📜 '+goal;
    notice.append(node('strong',goal),node('p','그라마티카 '+registeredCount()+'/18 · 간부 '+regionBook.filter(x=>x.gate!==x.id&&worldFlag(x.id+'_cleared')).length+'/5'));
    function route(label,action){notice.append(button(label,()=>{body.querySelector('.c2-field-info').hidden=true;action();}));}
    if(!here)route(regionNames[regionTown()]+'로 걸어가기',()=>overworldField(regionTown()+'_t'));
    else if(!e){
      const missing=['g1','g2','tn'].filter(id=>!episodeState(id).registered);
      if(missing.length){
        const id=missing[0];
        route(window.chapterFields.world.sites[id].ko+' · 이전 기록의 빠진 페이지 찾기',()=>overworldField(id));
      }else route('침묵의 성역 입장 준비',()=>startFinale(()=>openTownField(episodes.get(town))));
    }else if(j.phase==='out'){
      route(window.chapterFields.world.sites[e.gate].ko+' 입구로 걸어가기',()=>overworldField(e.gate));
      if(e.id!==e.gate)notice.append(node('p','입구에서 '+e.title+' 선택'));
    }else route('이야기 이어보기',()=>regionScene(refresh));
  }
  function regionRecovery(){
    for(const id of ['g1','g2','tn'])if(SV.cleared.includes(id))registerEvidence(id);
  }

  // 개발자 모드에서도 '스토리 진행'을 켜면 실제 스토리 흐름(귀환·잠금·이벤트)이 그대로 동작합니다.
  const devFree=()=>!!G.dev&&!G.devStory;
  function sbState(){
    if(SV.mode!=='story'||devFree()) return null;
    if(!SV.sbArc){
      // Grandfather older saves, but do not import future free-mode clears.
      if(SV.cleared.includes('d6')){SV.sbArc={stage:6,pending:true};saveNow();return SV.sbArc;}
      let n=0;
      while(n<5 && SV.cleared.includes('d'+(n+1))) n++;
      SV.sbArc={stage:n,pending:true};
      saveNow();
    }
    const s=SV.sbArc;
    if(s.stage===6)delete s['knight-castle'];
    // Old endings could save the final scene but interrupt progress in the review screen.
    if(s.stage===5&&!s.pending&&!s.revisit&&SV.story?.includes('post_d6')&&!SV.cleared.includes('d6')){
      SV.cleared.push('d6');s.stage=6;s.pending=true;saveNow();
    }
    if(s.stage===6&&!s.farewell&&!s.pending&&SV.cleared.includes('d6')){s.pending=true;saveNow();}
    return s.stage<6||s.stage===6&&s.pending?s:null;
  }
  function sbAllows(id){
    if(SV.mode==='story'&&!devFree()&&id!=='g1'){
      const index=regionBook.findIndex(e=>e.id===id);
      if(index>=0){
        const j=journey();
        return !!j&&(index<j.index||index===j.index&&['out','back'].includes(j.phase));
      }
    }
    if(SV.mode==='story'&&!devFree()&&['g1','g2','tn','md'].includes(id)){
      const step=tnStep();
      const order=['will','bakery','meadow','ribbon','cave','flour','tick','plain','return','done','arrived'];
      return order.indexOf(step)>=order.indexOf({g1:'meadow',g2:'cave',tn:'plain',md:'done'}[id]);
    }
    if(!/^d[1-6]$/.test(id))return true;
    const s=sbState();
    return !s || Number(id.slice(1))<=s.stage+Number(!s.pending);
  }
  function sbWin(id){
    // A developer can jump straight to the ending before collecting the five shards.
    if(id==='d6'&&G.dev&&G.devStory&&SV.mode==='story'&&!G.owFight){
      const arc=SV.sbArc||={};
      if(!arc.farewell){arc.stage=6;arc.pending=true;delete arc.revisit;}
      return;
    }
    const j=journey();
    if(j&&j.phase==='out'&&!G.owFight&&chapterEvent()?.id===id){
      j.phase='back';
      return;
    }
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
    if(SV.mode!=='story'||devFree()||!SV.sbArc?.farewell)return '';
    const arc=SV.sbArc;
    return !arc.letterDelivered?'will':arc.tense||'bakery';
  }
  function tnRecordPages(){
    const count=({cave:1,flour:1,tick:2,plain:2,return:2,done:3,arrived:3})[tnStep()]||0;
    for(const id of ['g1','g2','tn'].slice(0,count)){
      if(!SV.cleared.includes(id)||episodeState(id).registered)continue;
      update(id,{accepted:true,rewardClaimed:true,registered:true});
    }
  }
  function tnGoal(){
    return ({
      will:'텐스필드의 우체부 윌에게 편지 전하기',
      bakery:'텐스필드 · 프레스턴에게 케이크 이야기 듣기',
      meadow:'비 초원 · 비이의 저주를 풀고 배송표 찾기',
      ribbon:'텐스필드로 돌아가 애쉬와 배송표 확인하기',
      cave:'퀘스천 동굴 · 다우트에게서 질문을 되찾기',
      flour:'텐스필드로 돌아가 벨에게 밀가루 전하기',
      tick:'텐스필드 · 시계 할아버지 틱 만나기',
      plain:'텐스 평원 · 크로노스의 저주 풀기',
      return:'텐스필드로 돌아가 생일 시계 확인하기',
      done:'모달베일로 가서 다리의 경고문 확인하기'
    })[tnStep()]||'';
  }
  function tnNotes(step,arc){
    const order=['will','bakery','meadow','ribbon','cave','flour','tick','plain','return','done','arrived'];
    const i=order.indexOf(step),notes=[];
    if(arc.tnArrival)notes.push('광장 · 종이 울리자 패스티가 똑같은 말을 두 번 했다.');
    if(i>=1)notes.push('우체국 · 처음 편지를 받았을 때 소인에는 다음 날 날짜가 찍혀 있었다.');
    if(i>=2)notes.push('빵집 · 제빵사의 앞치마에 농부라고 쓰였다. 비 초원의 표지판도 바뀌었다.');
    if(i===3)notes.push('비 초원 · 배송표 구멍에 빨간 실과 금실 두 가닥이 남았다. 애쉬에게 확인하자.');
    if(i>=4)notes.push('배송표 · 금색 줄 두 개가 있는 빨간 리본은 밀가루 표시다. 행선지는 퀘스천 동굴이다. 마부의 경고에서 not이 사라졌다.');
    if(i>=6)notes.push('생일상 · 종이 울리자 케이크가 밀가루로 돌아갔다.');
    if(i>=7)notes.push(arc.clue==='cake'?'주문서 · baked가 will bake로 바뀌었다.':'소인 · 오늘 찍은 도장이 어제 날짜로 바뀌었다.');
    if(i>=9)notes.push('자정 · 봉인이 풀렸다. 모달베일 다리의 경고문에서 not이 지워지고 있다.');
    return notes;
  }
  function tnArrival(refresh,director){
    const arc=SV.sbArc;
    const hello=()=>sbLine('패스티','V:Catch O:that letter!|S:It V:flew M:out of my bag!','1:O:저 편지 좀 V:잡아 주세요!|2:S:편지가 M:제 가방에서 V:날아갔어요!');
    const lines=[
      hello(),
      sbLine('나','N:Here you go.|V:Hold O:it M:tight.','1:N:여기 있어.|2:M:꼭 V:잡아.'),
      sbLine('버벨라','V:Wait.|S:She V:is M:back by the clock!','1:V:잠깐.|2:S:저 아이가 M:다시 시계 옆에 V:있어!'),
      hello(),
      sbLine('오브','S:You M:just V:gave IO:her DO:that letter!','1:S:네가 M:방금 IO:저 아이한테 DO:그 편지를 V:줬잖아!'),
      sbLine('패스티','N:Just now?|S:I V:got M:here M:a second ago.','1:N:방금요?|2:S:전 M:이제 막 여기 V:왔는데요.'),
      sbLine('나','S:Our letter V:has O:the same stamp.|S:Who V:gave IO:you DO:yours?','1:S:우리 편지에도 O:같은 도장이 V:있어.|2:S:누가 IO:네게 DO:그 편지를 V:줬니?'),
      sbLine('패스티','S:Will V:gave IO:me DO:the letter.|S:He V:is M:east of the square.','1:S:윌 아저씨가 IO:제게 DO:편지를 V:주셨어요.|2:M:광장 동쪽에 V:계세요.'),
      sbLine('버벨라','N:Will?|S:That V:is C:the name on our envelope!|V:Let’s go find O:Postman Will.','1:N:윌?|2:S:그거 C:우리 편지 봉투에 적힌 이름이잖아!|3:N:그럼 O:우체부 윌을 V:찾아가 보자.')
    ];
    lines[2].proof={label:'TENSEFIELD',motion:'rewind',rows:[[['M','11:59'],['',' → '],['M','11:58']]]};
    show('두 번 만난 아이',lines,()=>{
      director?.end();
      if(arc!==SV.sbArc||tnStep()!=='will')return;
      arc.tnArrival=true;saveNow();refresh();
    },null,{dock:true,questTitle:'두 번 만난 아이',confirm:true,skip:false,onLine:i=>director?.cue(i),cancel:director?.end});
  }
  function tnStory(refresh,director){
    const arc=SV.sbArc,step=tnStep(),say=sbLine;
    let clue=arc.clue,reason=arc.tnReason,lines,title,lastLine=-1;
    if(step==='bakery'){
      title='제빵사는 누구일까?';
      lines=[
        say('제빵사 프레스턴','S:I V:am C:a farmer.|M:Why V:is S:my shovel M:in the oven?','1:S:나는 C:농부예요.|2:M:왜 S:내 삽이 M:오븐 안에 V:있지?'),
        say('패스티','S:That V:is C:a bread paddle!|S:You V:are C:a baker!','1:S:그건 C:빵을 꺼내는 주걱이잖아요!|2:S:아저씨는 C:제빵사예요!'),
        say('제빵사 벨','S:He V:knew O:his name M:this morning.|M:Now S:even his apron V:says O:“Farmer.”','1:M:아침에는 O:자기 이름도 V:기억했어요.|2:M:이젠 S:앞치마에도 O:‘농부’라고 V:쓰여 있어요.'),
        say('배달원 애쉬','S:It V:started M:in Be Meadow.|S:I V:saw O:a strange mark M:on the gate.','1:M:비 초원에서 V:시작됐어요.|2:M:문에서 O:이상한 표식을 V:봤어요.'),
        say('배달원 애쉬','S:The sign V:said S:“I V:am C:Bee.”|M:Then S:it V:said S:“I V:am C:nobody.”','1:S:표지판에 ‘나는 C:비이다’라고 V:적혀 있었죠.|2:M:그러더니 S:‘나는 C:아무도 아니다’로 V:바뀌었어요.'),
        say('버벨라','S:Bee V:is C:the guardian of Be Meadow.|S:He V:protects O:our names.|S:Someone V:changed O:his spell!','1:S:비이는 C:비 초원의 수호자야.|2:S:그가 O:우리 이름을 V:지켜 줘.|3:S:누가 O:그의 주문을 V:바꿨어!'),
        say('배달원 애쉬','S:My cart V:is M:still there.|S:The rain V:washed O:both labels M:off the boxes.','1:S:수레는 M:아직 거기 V:있어요.|2:S:비에 O:배송표 두 장이 M:상자에서 V:떨어졌어요.'),
        say('제빵사 벨','S:You V:tied O:a ribbon M:around my flour box.|V:Do S:you V:remember O:the color?','1:S:네가 M:내 밀가루 상자에 O:리본을 V:묶어 줬잖니.|2:O:무슨 색이었는지 V:기억나니?'),
        say('배달원 애쉬','N:Red, M:with two gold stripes.|S:I V:use O:that ribbon M:only for flour.','1:N:빨간색에 M:금색 줄 두 개요.|2:S:저는 M:밀가루에만 O:그 리본을 V:써요.'),
        say('제빵사 벨','S:I V:ordered O:flour M:for the birthday cake.|S:I V:got O:carrots M:instead.','1:M:생일 케이크에 쓸 O:밀가루를 V:주문했어요.|2:M:대신 O:당근이 V:왔죠.'),
        say('나','S:We V:will free O:Bee M:first.|M:Then S:we V:can check O:the labels M:under the cart.','1:S:우리가 M:먼저 O:비이를 V:구할게요.|2:M:그러고 나면 수레 밑의 O:배송표도 V:확인할 수 있어요.'),
      ];
    }else if(step==='ribbon'){
      title='물어볼 수 없는 마을';
      lines=[
        say('제빵사 프레스턴','S:I V:am C:a baker!|S:Who V:put O:carrots M:in my oven?','1:S:나는 C:제빵사예요!|2:S:누가 M:내 오븐에 O:당근을 V:넣었죠?'),
        say('나','S:Bee V:gave IO:us DO:the Page of Identity.|S:His curse V:is broken.','1:S:비이가 IO:우리에게 DO:정체성의 페이지를 V:줬어요.|2:S:그의 저주가 V:풀렸어요.'),
        say('디렉','S:We V:found O:the labels.|S:The flour V:went M:to Question Cave.','1:O:배송표를 V:찾았어.|2:S:밀가루는 M:퀘스천 동굴로 V:갔어.'),
        say('종업원 바질','S:The driver V:sent O:a note M:from the cave.|S:“The road V:is C:safe.”|S:He V:crossed out O:“safe” M:six times!','1:S:마부가 M:동굴에서 O:쪽지를 V:보냈어요.|2:S:‘길이 C:안전하다.’|3:O:‘안전하다’에 M:여섯 번이나 V:줄을 그었어요!'),
        say('나','V:Is S:the road…?|S:My question M:just V:disappeared!','1:S:길이…?|2:M:방금 S:내 질문이 V:사라졌어!'),
        say('배달원 애쉬','N:Two gold stripes!|S:I V:tied O:the label M:to the flour box M:with that ribbon.|S:The driver V:took O:that box M:to the cave.','1:N:금색 줄이 두 개네요!|2:S:제가 M:그 리본으로 M:밀가루 상자에 O:배송표를 V:매달았어요.|3:S:마부가 O:그 상자를 M:동굴로 V:가져갔어요.'),
        say('버벨라','V:Look at O:his note.|N:There V:is S:a gap M:before “safe.”|S:He V:wrote O:“not”!','1:O:쪽지를 V:봐.|2:M:‘안전하다’ 앞에 S:빈칸이 V:있어.|3:O:‘아니다’라고 V:썼던 거야!'),
        say('컴플리','S:The driver V:needs O:help.|S:Doubt V:is C:the inquisitor of Question Cave.|S:His spell V:has taken O:our questions and our “not.”','1:S:마부는 O:도움이 V:필요해.|2:S:다우트는 C:퀘스천 동굴에서 질문을 던지는 심문관이야.|3:S:그의 주문이 O:질문과 부정어를 V:빼앗았어.'),
        say('나','V:Stop O:the next cart!|S:We V:will go M:into Question Cave on foot.','1:O:다음 수레를 V:막아 주세요!|2:S:우리는 M:걸어서 퀘스천 동굴에 V:들어갈게요.'),
      ];
      const tail=lines.slice(5);
      const insert=line=>()=>lines.splice(5,lines.length-5,line,...tail);
      lines[4].responses=[
        ['포장을 그려 달라고 한다',insert(say('나','N:Ash, V:draw O:the box.|N:A red ribbon with two gold stripes!','1:N:애쉬, O:상자를 V:그려 주세요.|2:N:금색 줄 두 개가 있는 빨간 리본이네!'))],
        ['일행과 단서를 맞춰 본다',insert(say('옥시','N:Red threads and two gold ones.|S:Ash V:described O:a ribbon M:in those colors.','1:N:빨간 실이랑 금실 두 가닥…|2:S:애쉬가 M:이 색깔의 O:리본 얘기를 V:했었지.'))]
      ];
    }else if(step==='flour'){
      title='한 조각 더';
      lines=[
        say('패스티','V:Is S:the driver C:safe?|N:Oh! S:I V:can ask O:questions M:again!','1:S:마부 아저씨는 C:무사하세요?|2:N:와! M:다시 V:질문할 수 있어요!'),
        say('나','N:Yes, S:he V:is.|S:Doubt V:gave IO:us DO:the Page of Questions.|M:Here V:is S:your flour.','1:N:응, V:무사해.|2:S:다우트가 IO:우리에게 DO:질문의 페이지를 V:줬어.|3:M:여기 S:밀가루도 V:있어.'),
        say('제빵사 벨','N:Preston, V:heat O:the oven.|N:Ash, V:stay M:for the party.','1:N:프레스턴, O:오븐을 V:데워 주세요.|2:N:애쉬, M:파티에 꼭 V:와요.'),
        say('배달원 애쉬','N:Me?|V:Are S:you C:angry M:with me?','1:N:제가요?|2:M:저한테 C:화나셨어요?'),
        say('패스티','S:I V:am not C:angry!|S:I V:saved IO:you DO:a seat.|V:Tie O:the ribbon M:to my chair.','1:C:화 V:안 났어요!|2:S:제가 DO:자리도 V:남겨 뒀어요.|3:M:제 의자에 O:리본을 V:묶어 주세요.'),
        say('제빵사 프레스턴','S:The cake V:is C:ready!|S:Who V:wants O:the first slice?','1:S:케이크가 C:완성됐어요!|2:O:첫 조각은 S:누가 V:먹을래요?'),
        say('오브','N:Me!|V:Wait…|M:Why V:is N:there S:flour M:on my fork?','1:N:저요!|2:V:어라…|3:M:왜 포크에 S:밀가루가 V:묻어 있지?'),
        say('배달원 애쉬','S:The ribbon V:is M:back on the sack!|S:I M:just V:tied O:it M:to the chair!','1:S:리본이 M:다시 포대에 V:달려 있어요!|2:M:방금 의자에 V:묶었는데요!'),
        say('버벨라','S:It V:happened M:when S:the bell V:rang.|S:That V:explains O:the second cake!','1:S:종이 V:울릴 M:때 그렇게 V:됐어.|2:O:케이크가 두 개였던 C:이유가 이거였구나!'),
        say('패스티','S:Grandpa Tick V:looks after O:that clock.|V:Let’s ask O:him M:before S:it V:rings M:again!','1:S:틱 할아버지가 O:그 시계를 V:관리하세요.|2:M:다시 울리기 전에 V:가서 물어봐요!'),
      ];
    }else if(step==='tick'){
      title='두 번 울린 생일 종';
      lines=[
        say('시계 할아버지 틱','V:Cover O:your ears.|S:The bell V:is about to ring M:again.','1:O:귀를 V:막으렴.|2:S:종이 M:또 V:울릴 거야.'),
        say('패스티','S:That’s C:my birthday bell!|N:But S:my birthday V:is C:tomorrow.','1:C:제 생일 종이에요!|2:N:그런데 S:제 생일은 C:내일인데요.'),
        say('제빵사 프레스턴','S:I M:just V:baked O:her cake.|M:Now S:the flour V:is M:back in the bag!','1:M:방금 O:이 아이의 케이크를 V:구웠어요.|2:N:그런데 S:밀가루가 M:다시 자루 안에 V:있어요!'),
        say('나','S:Will’s letter V:says O:tomorrow, M:too.|V:Could S:his stamp V:be C:wrong?','1:S:윌의 편지도 O:내일 C:날짜예요.|2:S:도장이 C:잘못된 V:걸까요?'),
        say('시계 할아버지 틱','V:Let’s test O:that.|O:What V:should S:we V:look at M:first?','1:V:확인해 보자꾸나.|2:O:뭐부터 V:살펴볼까?'),
        say('옥시','V:Watch O:the shadow|O:of the clock on the plain.','2:O:평원에 있는 시계의|1:O:그림자를 V:봐.'),
        say('나','S:The shadow V:is moving M:forward.|S:The hands V:are moving M:backward!','1:S:그림자는 M:앞으로 V:움직이는데|2:S:시곗바늘은 M:거꾸로 V:돌고 있어!'),
        say('시계 할아버지 틱','S:Chronos, the keeper of time, V:turned O:the hourglass OC:upside down.|M:Every time S:the bell V:rings,|S:yesterday V:comes M:back.','1:S:시간의 수문장 크로노스가 O:모래시계를 V:뒤집었구나.|2:S:종이 V:울릴 M:때마다|3:S:어제가 V:돌아오는 거야.'),
        say('오브','N:…|S:My boots V:are C:fine.','1:N:……|2:S:내 장화는 C:멀쩡하네.'),
        say('디렉','S:You V:should check O:them M:tomorrow.','1:M:내일 O:장화를 V:확인해 보셔야죠.'),
        say('패스티','M:If S:today V:keeps starting M:over,|V:will S:I M:ever V:turn C:twelve?','1:S:오늘이 M:자꾸 처음부터 V:시작되면|2:S:저는 C:열두 살이 V:될 수 있을까요?'),
        say('나','V:Save IO:me DO:a slice.|S:We’ll V:stop O:the guardian|M:on the Tense Plain.','1:DO:케이크 한 조각 V:남겨 줘.|3:M:텐스 평원에서|2:S:우리가 O:수문장을 V:막을게.')
      ];
      const question=lines[4],tail=lines.slice(5);
      tail.splice(2,0,
        say('시계 할아버지 틱','S:My clock V:follows O:the hourglass M:on Tense Plain.|S:Chronos V:guards O:it.','1:S:내 시계는 M:텐스 평원의 O:모래시계를 V:따라간단다.|2:S:크로노스가 O:그걸 V:지키지.'),
        say('버벨라','V:Look M:through this lens!|S:The sand V:is falling M:up!','1:M:이 렌즈로 V:보세요!|2:S:모래가 M:위로 V:떨어져요!')
      );
      const paths={
        stamp:[
          say('나','S:I’ll V:stamp O:a blank page.|S:It V:says O:today.','1:O:빈 종이에 도장을 V:찍어 볼게요.|2:O:오늘 C:날짜네요.'),
          say('우체부 윌','M:There V:goes S:the bell!|V:Look at O:the ink M:now.','1:S:종이 V:울렸어요!|2:M:지금 O:잉크를 V:보세요.'),
          say('버벨라','S:It V:says O:yesterday!|S:The ink V:changed|M:after S:the bell V:rang.','1:O:어제 C:날짜잖아요!|3:S:종이 V:울린 M:뒤에|2:S:잉크가 V:바뀌었어요.')
        ],
        cake:[
          say('제빵사 프레스턴','S:This V:is C:the order.|S:I M:just V:wrote S:“I V:baked O:the cake.”','1:S:이게 C:주문서예요.|2:M:방금 O:‘케이크를 V:구웠다’라고 썼어요.'),
          say('패스티','N:Ding!|M:There S:it V:goes M:again!','1:N:땡!|2:M:또 V:울렸어요!'),
          say('버벨라','M:Now S:it V:says S:“I V:will bake O:the cake.”|S:The bell V:changed O:the tense!','1:M:이제 O:‘케이크를 V:구울 것이다’로 바뀌었어요.|2:S:종소리가 O:시제를 V:바꾼 거예요!')
        ]
      };
      const choose=key=>()=>{
        clue=key;reason=null;
        const cake=key==='cake';
        const before=cake?[['S','I '],['V','baked '],['O','the cake.']]:[['M','TODAY']];
        const after=cake?[['S','I '],['V','will bake '],['O','the cake.']]:[['M','YESTERDAY']];
        const label=cake?'BAKERY  /  ORDER 12':'POST OFFICE  /  WILL';
        paths[key][0].proof={label,motion:'',rows:[before]};
        paths[key][1].proof={label,motion:'rewind',rows:[before,after]};
        paths[key][2].proof={label,motion:'past',rows:[before,after]};
        const ask=say('나','S:What V:changed M:when S:the bell V:rang?','1:S:종이 V:울릴 M:때 S:무엇이 V:바뀌었지?');
        ask.proof=paths[key][2].proof;
        const deduce=why=>()=>{
          reason=why;
          const reply=why==='time'
            ?say('옥시','S:You V:noticed O:it M:too!|S:The cake V:turned M:back into flour.','1:S:너도 O:그걸 V:알아챘구나!|2:S:케이크도 M:다시 밀가루로 V:돌아갔잖아.')
            :why==='ink'
              ?say('오브','S:Ink V:can change.|N:But S:my fork V:was C:full of cake!|M:Now S:it V:is C:full of flour.','1:S:잉크는 V:변할 수 있어.|2:N:그런데 S:내 포크에는 C:케이크가 가득 V:얹혀 있었어!|3:M:지금은 C:밀가루투성이야.')
              :say('버벨라','V:Let’s compare O:the two clocks.|S:One V:is M:here.|S:The other V:is M:on the plain.','1:O:시계 두 개를 V:비교해 보자.|2:S:하나는 M:여기 V:있고,|3:S:다른 하나는 M:평원에 V:있어.');
          lines.splice(9,lines.length-9,reply,...tail);
        };
        ask.responses=[['잉크만 변했다',deduce('ink')],['마을의 시간이 되감겼다',deduce('time')],['일행과 함께 확인한다',deduce('party')]];
        lines.splice(5,lines.length-5,...paths[key],ask,...tail);
      };
      question.responses=[['윌의 소인을 시험한다',choose('stamp')],['케이크 주문서를 읽는다',choose('cake')]];
    }else if(step==='return'){
      title='드디어 내일';
      lines=[
        say('패스티','N:Shh!|S:It’s M:almost C:midnight.','1:N:쉿!|2:M:곧 C:자정이에요.'),
        say('시계 할아버지 틱','N:Eleven… twelve!|S:The hands V:are M:still V:moving M:forward.','1:N:열한 번… 열두 번!|2:S:시곗바늘이 M:계속 앞으로 V:가는구나.'),
        clue==='cake'
          ?say('제빵사 프레스턴','S:“I V:baked O:the cake.”|M:This time S:the words V:stayed M:on the page!','1:O:‘케이크를 V:구웠다.’|2:M:이번엔 S:글씨가 C:그대로예요!')
          :say('우체부 윌','S:I V:stamped O:the page M:again.|S:The date M:finally V:stayed C:put!','1:M:다시 O:도장을 V:찍어 봤어요.|2:M:드디어 S:날짜가 V:바뀌지 않아요!'),
        say('나','M:Yesterday S:you V:were C:eleven.|C:How old V:are S:you M:today?','1:M:어제는 C:열한 살이었지.|2:M:오늘은 C:몇 살이야?'),
        say('패스티','S:I’m C:twelve!|S:I’m M:finally C:twelve!','1:C:열두 살이요!|2:M:드디어 C:열두 살이 V:됐어요!'),
        say('패스티','M:Here V:is S:your slice.|S:I V:saved O:the one with the biggest strawberry.','1:S:약속한 한 조각이에요.|2:O:딸기가 제일 큰 걸로 V:남겨 뒀어요.'),
        say('나','S:Chronos V:gave IO:us DO:the Page of Time.|V:Look at O:the corners of all three pages.','1:S:크로노스가 IO:우리에게 DO:시간의 페이지를 V:줬어.|2:O:세 페이지의 모서리를 V:봐.'),
        say('옥시','S:They V:fit M:together.|S:They V:form O:an upside-down question mark!|N:¿','1:M:서로 V:맞아떨어져.|2:O:뒤집힌 물음표가 V:되잖아!|3:N:¿'),
        say('배달원 애쉬','S:I V:saw O:that mark M:in Be Meadow!|S:It V:was M:on the gate.','1:M:비 초원에서 O:그 표식을 V:봤어요!|2:M:문에 V:있었어요.'),
        say('우체부 윌','S:That V:is C:the mark of the Order of Oblivion.|S:They V:changed O:all three spells.','1:S:그건 C:망각의 교단의 표식이에요.|2:S:그들이 O:세 주문을 M:모두 V:바꿨군요.'),
        say('우체부 윌','V:Wait!|S:Today’s date V:matches O:the postmark.|S:The seal M:just V:broke!','1:V:잠깐만요!|2:S:오늘 날짜가 O:소인과 V:일치해요.|3:S:봉인이 V:풀렸어요!'),
        say('우체부 윌','S:“You V:must not cross O:the bridge M:in Modalvale.”|V:Look!|S:The word “not” V:is fading!','1:M:‘모달베일에서 O:다리를 V:건너면 안 됩니다.’|2:V:보세요!|3:S:not이 V:사라지고 있어요!'),
        say('컴플리','M:Just like the driver’s note!|M:Now S:it V:tells O:everyone OC:to cross!','1:M:마부의 쪽지랑 C:똑같아!|2:M:이제 O:모두에게 OC:건너라고 V:명령하는 거잖아!'),
        say('나','N:Will, V:warn O:the travelers.|S:We’ll V:go M:to Modalvale|N:and V:check O:the sign.','1:N:윌, O:여행객들에게 V:알려 주세요.|2:S:우리는 M:모달베일로 V:가서|3:O:경고문을 V:확인할게요.')
      ];
    }else return;
    if(step==='bakery')lines.push(say('오브','S:That cart V:may still smell M:like carrots.|V:Let’s head M:to Be Meadow N:and V:look for O:Ash’s cart.','1:S:그 수레에 M:아직 당근 냄새가 V:날지도 몰라.|2:M:비 초원으로 가서 O:애쉬의 수레를 V:찾아보자.'));
    if(step==='flour'){
      lines[5].proof={label:'BIRTHDAY  /  11:59',motion:'',rows:[[['S','The cake '],['V','is '],['C','ready.']]]};
      lines[6].proof={label:'BIRTHDAY  /  11:58',motion:'rewind',rows:[[['S','The flour '],['V','is '],['M','back in the bag.']]]};
    }
    if(step==='return'){
      lines[1].proof={label:'TENSEFIELD',motion:'forward',rows:[[['M','11:59'],['',' → '],['M','12:00']]]};
      lines[11].proof={label:'MODALVALE',motion:'warning',rows:[[['S','You '],['V','must '],['V','not '],['V','cross '],['O','the bridge.']]]};
      if(reason==='time')lines.splice(6,0,say('패스티','S:You V:gave IO:me DO:tomorrow.|S:That V:is C:my favorite present.','1:S:언니 오빠들이 IO:제게 DO:내일을 V:선물했어요.|2:S:그게 C:제일 좋은 선물이에요.'));
      if(reason==='ink')lines.splice(6,0,say('오브','S:I V:checked O:my fork.|S:It V:has O:chocolate M:this time!','1:S:내가 O:포크를 V:확인했어.|2:M:이번에는 C:초콜릿이야!'));
      if(reason==='party')lines.splice(6,0,say('버벨라','S:Both clocks V:say O:midnight.|S:They M:finally V:agree!','1:S:두 시계가 O:자정을 V:가리켜.|2:M:드디어 V:일치해!'));
    }
    if(step==='return')lines.push(say('컴플리','S:Travelers V:may already be M:on that bridge.|V:Let’s hurry M:to Modalvale!','1:S:여행객들이 M:벌써 그 다리 위에 V:있을지도 몰라.|2:M:모달베일로 V:서두르자!'));
    show(title,lines,()=>{
      director?.end();
      if(SV.sbArc!==arc||tnStep()!==step)return;
      if(step==='tick'){if(!reason)return;arc.clue=clue;arc.tnReason=reason;arc.tense='plain';}
      else arc.tense={bakery:'meadow',ribbon:'cave',flour:'tick',return:'done'}[step];
      // Commit page and scene together, only after the return dialogue finishes.
      tnRecordPages();
      saveNow();refresh?.();
    },null,{dock:true,questTitle:title,confirm:true,skip:false,onLine:i=>{
      director?.cue(i);
      if(step==='tick'&&i===6&&lastLine<i&&typeof sfx==='function')sfx('bell');
      lastLine=i;
    },cancel:director?.end});
  }
  function letterPending(){
    return SV.mode==='story'&&!!SV.sbArc?.farewell&&!SV.sbArc.letterDelivered;
  }
  function sbGoal(){
    const s=sbState();
    if(!s)return regionGoal()||tnGoal();
    if(s.pending)return s.stage?'신텍스베리로 돌아가세요.':'신텍스베리 광장으로 가세요.';
    return ['고요한 숲에서 실종자 찾기','슬라임 떼의 동굴에서 물의 근원 조사','골렘의 협곡에서 상인단 구출','4형식 상점가 · 마을 동쪽 카라반에서 주문서 맞추기','5형식 · 필드의 연금술사 공방에서 검은 결정 깨기','다크나이트 성에서 인장의 주인 만나기'][s.stage];
  }
  function sbLine(speaker,en,ko){
    const party={'나':'tank','버벨라':'healer','컴플리':'paladin','오브':'dealer','인디':'trader','디렉':'item','옥시':'shaman'};
    const town={'제빵사 벨':'g1_extra_6','배달원 애쉬':'g1_extra_9','종업원 바질':'g2_extra_5','경비대장 쿠든':'md_o3','패스티':'tn_o1','제빵사 프레스턴':'tn_o0','시계 할아버지 틱':'tn_o2','우체부 윌':'tn_o3','아이':'g1_o1','나무꾼':'rv_extra_7','녹스':'g2_extra_4','넬':'sb_nell','상인':'sj_o1','연금술사':'sb_alchemist'};
    // Each Korean segment starts with its matching English phrase number.
    const partyMember=party[speaker];
    const portrait=speaker==='다크나이트'?'art/fragment.webp':partyMember?NBUST[partyMember]:'art/npc/face/npc_'+town[speaker]+'.webp';
    // Phrase numbers pair translations. Role tags within each phrase follow the battle legend.
    function phrase(source,key){
      const parts=[];
      for(const match of source.matchAll(/(?:^| )([A-Z]+):(.+?)(?= [A-Z]+:|$)/g)){
        const [,role,text]=match;
        // Keep contractions intact in speech while distinguishing the subject and auxiliary.
        const split=role==='S'&&/^(.+?)(’(?:m|re|ll|ve|d|s))$/i.exec(text);
        if(split)parts.push({role,text:split[1]},{role:'V',text:split[2],joined:true});
        else parts.push({text,role});
      }
      if(!parts.length)parts.push({text:source});
      return {key,parts,text:parts.map((p,i)=>(i&&!p.joined?' ':'')+p.text).join('')};
    }
    const phrases={
      en:en.split('|').map(phrase),
      ko:ko.split('|').map(part=>phrase(part.slice(part.indexOf(':')+1),Number(part.split(':',1)[0])-1))
    };
    const chunks=phrases.en.map(({text,key})=>({en:text,ko:phrases.ko.find(p=>p.key===key).text}));
    return {speaker,speakerName:speaker==='나'?'서브젝':speaker,speakerId:speaker==='나'?'Subject':undefined,partyMember,portrait,
      en:phrases.en.map(p=>p.text).join(' '),ko:phrases.ko.map(p=>p.text).join(' '),chunks,phrases};
  }
  function sbPlay(refresh,director){
    const say=sbLine;

    const s=sbState();
    if(!s?.pending)return;
    const stage=s.stage;
    const revisit=s.revisit;
    const [title,lines]=revisit==='d4'?['상점가에서 돌아온 길',[
      ['상인','N:Thanks for checking.|S:Everyone V:got O:the right parcel.','1:N:확인해 줘서 고마워요.|2:S:다들 O:자기 짐을 V:받았어요.'],
      ['인디','N:Good.|V:Let’s get M:back to our mission.','1:N:잘됐네.|2:M:우리 임무를 V:계속하자.']
    ]]:revisit==='d5'?['공방 점검 완료',[
      ['연금술사','S:The tank V:is C:clean.|S:The fountain V:is C:safe.','1:S:수조가 C:깨끗해요.|2:S:분수도 C:안전해요.'],
      ['나','M:Then|V:let’s check O:the seal M:at the castle.','1:M:그럼|2:M:성에서 O:인장을 V:확인하자.']
    ]]:sbScenes[stage];
    const script=lines.map(row=>say(...row));
    let promise=s.promise;
    if(stage===0){
      const question=script[7],decision=script[15];
      const automatic=script.slice(8,14);
      const routes=[
        ['다음',automatic],
        ['수레를 살핀다',[
          say('나','S:A slip of paper|V:is caught|M:under the seat.','3:M:의자 밑에|1:S:종이 한 장이|2:V:끼어 있어.'),
          say('버벨라','S:It’s C:a woodcutting permit.|S:It V:says|O:“Quiet Wood.”','1:C:벌목 허가증이야.|3:O:고요한 숲이라고|2:V:적혀 있어.'),
          say('아이','S:That’s C:my drawing|M:on the back!','2:M:뒷면에|1:C:제가 그린 그림도 V:있어요!'),
          say('버벨라','S:It’s V:dated M:today.|S:That’s C:where S:we V:should look M:first.','1:M:오늘 C:날짜네요.|2:M:그곳부터 V:찾아보는 게 C:좋겠어요.')
        ]],
        ['아이에게 더 묻는다',[
          say('나','V:Did S:your dad V:tell IO:you|DO:when he’d be back?','2:DO:언제 돌아오실지|1:S:아빠가 V:얘기해 주셨니?'),
          say('아이','M:Before lunch.|S:He V:said S:he’d V:wave M:from the hill with the two windmills.','1:M:점심 전이요.|2:M:풍차 두 개가 있는 언덕에서 O:손을 V:흔들어 주신댔어요.'),
          say('녹스','S:Those mills|V:stand|M:at the entrance to the Quiet Wood.','1:S:그 풍차들은|3:M:고요한 숲 입구에|2:V:있어.'),
          say('버벨라','M:Then|S:we V:can follow O:the path|M:past the mills.','1:M:그렇다면|3:M:풍차를 지나|2:O:숲으로 이어지는 길부터 V:살펴봐요.')
        ]],
        ['경비병에게 물어본다',[
          say('나','N:Nox,|V:did S:you V:see|O:this cart|M:this morning?','1:N:녹스,|4:M:아침에|3:O:이 수레를|2:V:보셨나요?'),
          say('녹스','N:Yes.|S:I V:tied O:that ribbon M:back on|M:at the west gate.','1:N:그럼.|3:M:서문에서|2:S:내가 O:저 리본을 M:다시 V:묶어 줬거든.'),
          say('녹스','S:He V:asked|O:if the path to the Quiet Wood was clear.','2:O:고요한 숲으로 가는 길이 뚫렸냐고|1:V:묻더군.'),
          say('버벨라','S:That V:gives IO:us|DO:a place to start.','2:DO:어디부터 찾아봐야 할지|1:V:알겠네요.')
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
      script.splice(16,0,say('나','S:We’ll|V:help.','1:S:우리가|2:V:도와줄게.'));
      decision.responses=[
        ['같이 타자고 약속한다',reply('ride','V:Let’s ride M:together|M:when S:he V:comes M:back.','2:S:아빠가 V:돌아오시면|1:M:같이 V:타자.')],
        ['등불을 맡긴다',reply('lamp','V:Keep O:this light OC:on.|V:Help O:us OC:find our way home.','1:O:이 등불을 V:켜 두렴.|2:O:우리가 OC:집을 찾을 수 있게.')]
      ];
    }
    if(stage===1&&promise==='lamp'){
      script[1]=say('나무꾼','S:I V:saw|O:your light|M:through the trees.','3:M:나무 사이로|2:O:네 등불이|1:V:보였단다.');
    }
    if(stage===1&&promise==='ride')script[1]=say('나무꾼','S:I V:hear|S:we V:need O:an extra seat!','2:M:수레에 O:자리가 하나 더|1:V:필요하다면서?');
    if(stage===6&&promise==='lamp')script[12]=say('아이','N:Of course!|S:I’ll V:keep O:the light OC:on|M:until S:you V:come M:home.','1:N:물론이죠!|3:M:돌아오실 때까지|2:O:등불을 V:켜 둘게요.');
    if(stage===6)script.splice(5,0,
      say('컴플리','S:The thorn V:controlled O:his arm.|S:He V:fought O:it M:until the end.','1:S:가시가 O:그분의 팔을 V:조종했어요.|2:S:단장님은 M:끝까지 O:가시에 V:맞서셨어요.'),
      say('녹스','M:Then S:the order V:was C:a fake.|S:He V:was protecting O:us M:all along.','1:M:그럼 S:그 명령서는 C:가짜였군.|2:S:그분은 M:줄곧 O:우릴 V:지키고 계셨던 거야.')
    );
    if(stage===5&&!revisit){
      if(promise==='lamp')script[1]=say('아이','V:Look!|S:Our light|V:is M:on the cart!','1:V:보세요!|2:O:우리 등불을|3:M:수레에 V:달았어요!');
      if(promise==='ride')script[1]=say('아이','S:You V:promised!|V:Get M:in.|S:I V:saved O:your seat.','1:V:같이 타자고 약속했죠?|2:M:어서 V:타세요.|3:O:자리 V:맡아 놨어요.');
    }
    if(!revisit){
      if(stage===0)script.push(say('버벨라','V:Let’s take O:the west road M:to the Quiet Wood.|S:We V:can follow O:the tracks M:from there.','1:M:고요한 숲으로 이어지는 O:서쪽 길을 V:따라가자.|2:S:우리가 M:거기서부터 O:흔적을 V:쫓을 수 있어.'));
      if(stage===1)script.push(say('오브','S:The water V:flows M:from Slime Cave.|V:Let’s follow O:the stream M:uphill!','1:S:물이 M:슬라임 떼의 동굴에서 V:흘러나와.|2:O:물길을 M:거슬러 V:올라가자!'));
      if(stage===3)script.push(say('인디','S:I V:have O:our half of the order.|V:Let’s head M:to the caravan east of town N:and V:ask O:the market traders.','1:S:내가 O:우리 쪽 주문서 반쪽을 V:챙겼어.|2:M:마을 동쪽 카라반으로 가서 O:상점가 상인들에게 V:물어보자.'));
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
  window.sbCampaign={allows:sbAllows,win:sbWin,goal:sbGoal,tense:tnStep,returning:id=>tnReturning(id)||regionalReturn(id),
    regionActive:()=>!!journey(),regionBook,regionNames};
  function enterTensefield(){
    if(!mappedTown('tn')||!episodes.has('tn'))return;
    closeDialogueIfOpen();
    const pos=G.c2VillagePositions ||= {};
    if(!pos.world)pos.world=window.chapterFields.world.points.tn_t.slice();
    tnRecordPages();twOpen('tn');openTownField(episodes.get('tn'));
  }
  window.chapterTensefield={open:enterTensefield,resume(){
    tnRecordPages();
    if(tnStep()!=='arrived'){enterTensefield();return;}
    enterRegion(journey().location||regionTown());
  }};
  // The world pin d4 is Syntaxbury. Only the caravan (cv) hosts the d4 battle.
  function marketOffer(){
    if(devFree())return 'repeat';
    if(SV.mode!=='story')return '';
    const arc=sbState()||SV.sbArc;
    if(arc?.stage>=4)return 'repeat';
    return arc?.stage===3&&!arc.pending?'first':'';
  }
  function caravanMarket(){
    const offer=marketOffer();
    if(!offer)return;
    const line=offer==='first'
      ?sbLine('상인','S:The edges V:match!|V:Can S:you V:give IO:each customer DO:the right package?','1:S:찢어진 자리가 M:딱 V:맞네요!|2:IO:손님마다 DO:제 짐을 V:건네주시겠어요?')
      :sbLine('상인','S:We V:have O:new orders M:today.|V:Would S:you V:like O:to help us M:again?','1:M:오늘은 O:새 주문이 V:들어왔어요.|2:M:한 번 더 V:도와주시겠어요?');
    let enter=false;
    line.responses=[[offer==='first'?'거래 시작 · 4형식':'다시 거래하기 · 4형식',()=>{enter=true;}],['나중에 할게요',()=>{enter=false;}]];
    show('카라반 상인',[line],()=>{
      if(!enter||marketOffer()!==offer)return;
      closeDialogueIfOpen();
      G.owDungeon=true;G.owHome=null;G.owAuto=false;wmEnter('d4');
    },null,{dock:true,skip:false,questTitle:'카라반 상점가 · 4형식'});
  }
  function syntaxburyField() {
    const map=window.chapterFields?.sb;
    if (!map || typeof window.openChapterField!=='function') return;
    if(SV.sbWalkBack){delete SV.sbWalkBack;saveNow();}
    const toWorld=()=>{closeDialogueIfOpen();overworldField();};
    const body=hubPanel('Syntaxbury · 신택스베리',toWorld);
    body.querySelector('button').textContent='🚶 필드로 돌아가기';
    // 폐기된 옛 마을(Queston·Perfect Oasis·Pronovia·Nounville)의 주민과 의뢰를 이 마을로 옮겨 왔습니다.
    const SB_TOWNS=['g2'];
    const spots=[[20,24],[34,24],[58,24],[74,24],[21,33],[36,33],[60,33],[75,33],[26,28],[68,28],[40,27],[56,34],[30,22],[46,22],[62,22],[50,34]];
    const points={...map.points,exit_east_b:[95,28]};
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
    const refresh=()=>{
      const current=sbState();
      noticeSB.replaceChildren();
      if(sbGoal())noticeSB.append(node('strong','📜 '+sbGoal()));
      if(!current&&journey()){
        noticeSB.append(button(regionGoal(),()=>overworldField(regionTarget())));
      }else if(!current&&tnGoal()&&mappedTown('tn')){
        const next=tnStep()==='done'?'md_t':'tn_t';
        noticeSB.append(button(next==='md_t'?'모달베일로 걸어가기':'텐스필드로 걸어가기',()=>overworldField(next)));
      }
      if(current?.pending)noticeSB.append(button('이야기 이어보기',()=>sbPlay(refresh,director)));
      if(marketOffer()==='first')noticeSB.append(button('동쪽 카라반으로 걸어가기',()=>overworldField('cv')));
      if(current?.stage===4&&!current.pending)noticeSB.append(button('연금술사의 공방 · 5형식으로 걷기',()=>overworldField('d5')));
      const toggle=body.querySelector('.c2-field-infobtn');
      if(toggle)toggle.textContent=sbGoal()?'📜 '+sbGoal():'📋 신택스베리';
    };
    if(SV.mode==='story')body.append(noticeSB);
    fullscreenField(body,'Syntaxbury · 신택스베리',!!guideId||!!sbState());
    syncBgm();
    refresh();
    const go=(scr,extra)=>()=>{closeDialogueIfOpen();G.owDungeon=true;G.owHome='sb';G.owAuto=false;G.toast=null;Object.assign(G,{scr},extra||{});sfx('select');render();};
    // 길마다 받아 둔 의뢰가 있으면 그 길로, 없으면 월드맵 필드로 나갑니다.
    const leave=exitId=>{
      if (chapterWorld?.openRoute('sb',exitId,back)) return;
      toWorld();
    };
    const targets=[
      {id:'guild',label:'🏛️ 길드 (스토리 모드 허브)',action:go('dsel')},
      {id:'shop',label:'🐾 펫 · 아이템 가게',action:go('shop',{shopTab:'adopt'})},
      {id:'smith',label:'⚒️ 대장간',action:go('forge',{forgeView:'gear',stoneBoot:0,enhRes:null})},
      {id:'potion',label:'🧪 물약 가게',action:go('shop',{shopTab:'potion'})},
      {id:'exit_south',label:'🚪 남쪽 문 (필드)',action:()=>leave('exit_south')},
      {id:'exit_west',label:'⬅️ 서쪽 길 (필드)',action:()=>leave('exit_west')},
      {id:'exit_east',label:'➡️ 동쪽 다리 (필드)',action:()=>leave('exit_east')},
      {id:'exit_east_b',label:'➡️ 동쪽 강변길 (필드)',action:()=>leave('exit_east_b')},
    ];
    const positions=G.c2VillagePositions ||= {};
    body.parentElement.dataset.townMusic='village46';
    const saved=positions.sb;
    if(sbState()?.pending||(saved&&map.tiles[saved[1]]?.[saved[0]]!=='.'))positions.sb=map.spawn.slice();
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
  function overworldField(destination,resumeTrip) {
    const map=window.chapterFields?.world;
    if (!map || typeof window.openChapterField!=='function') return;
    const body=hubPanel('월드맵 · 그래머 대륙');
    body.parentElement.classList.add('c2-world','c2-fullfield');
    syncBgm();
    const panel=node('div',undefined,'c2-world-confirm');
    body.append(panel);
    const sites=map.sites;
    const marketTrip=marketOffer()==='first'?'cv':SV.mode==='story'&&SV.sbArc?.pending&&(SV.sbArc.stage===4||SV.sbArc.revisit==='d4')?'d4':null;
    const townReturn=SV.mode==='story'&&[1,2,3,4,5].includes(SV.sbArc?.stage)&&SV.sbArc.pending;
    if(townReturn||marketTrip||tnReturning()||journey()){
      const target=townReturn?'d4':marketTrip||(journey()?regionTarget():'tn_t');
      const guide=button(townReturn?'🏘️ 신택스베리로 걸어가기':marketTrip?(target==='cv'?'🛒 카라반으로 걸어가기':'🏘️ 신택스베리로 걸어가기'):journey()?'📜 '+regionGoal():'🏘️ 텐스필드로 걸어가기',()=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        if(select){select.value=target;select.dispatchEvent(new CustomEvent('change'));}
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
        const current=journey();
        if(regionNames[town]&&SV.mode==='story'&&!devFree()){
          const unlocked=current?regionBook.slice(0,current.index+1).some(e=>e.town===town):town==='md'&&tnStep()==='done';
          if(!unlocked){
            panel.append(node('span',sbGoal()||'이전 사건부터 해결하세요.'),button('계속 걷기',()=>panel.replaceChildren()));
            return;
          }
        }
        panel.append(button('마을에 들어가기',()=>{
          if(town==='tn'&&tnStep()){enterTensefield();return;}
          if(regionNames[town]&&(current||tnStep()==='done')){enterRegion(town);return;}
          closeDialogueIfOpen();twOpen(town);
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
          const offer=marketOffer();
          if(offer)panel.append(button(offer==='first'?'상점가에 들어가기 · 4형식':'상점가 전투 재도전 · 4형식',caravanMarket));
          else if(SV.mode==='story'&&!devFree())panel.append(node('span','🔒 상점가 · 신택스베리에서 상인단의 주문서 사건을 시작하세요.'));
          panel.append(button('🐾 펫 · 아이템 보기',shopAt('adopt')));
          panel.append(button('🧪 물약 사기',shopAt('potion')));
          panel.append(button('계속 걷기',()=>{panel.replaceChildren();}));
          return;
        }
        const e=chapterEvent();
        if(e&&journey().phase==='out'&&e.gate===id&&e.gate!==e.id){
          const entry=hideoutDungeons.get(e.id);
          panel.append(node('b','¿ '+e.title));
          if(entry&&entry.lair.unlock.all_verified.every(worldFlag)){
            panel.append(button(e.title+' 진입',()=>{
              G.owDungeon=true;G.owHome=null;
              startHideout(e.id,()=>overworldField());
            }));
          }else panel.append(node('span','아지트 단서를 확인하지 못했습니다.'));
        }
        const unlocked=wmUnlocked(id);
        const d=typeof wmDg==='function'?wmDg(id):null;
        panel.append(node('b',(unlocked?'⚔️ ':'🔒 ')+(d?.name||m.ko||id)));
        if(e&&e.gate===id&&journey().phase==='out')panel.append(node('span',e.id==='g1'?'비이와 함께 둥지를 지키세요.':e.title));
        else if (d?.desc) panel.append(node('span',d.desc.replace(/<[^>]+>/g,'')));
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
    function fightInBattleScreen(id,trip) {
      const dungeon=wmDg(id);
      const mobs=dungeon?genRunG({id}).filter(item=>!item.boss):[];
      if (!mobs.length) return false;
      const keep={};
      for (const key of ['scr','dg','mates','pets','run','ei','hp','deaths','streak','done','first','b','pick','sel','ok','tot','okw','totw','wrongs','goldRun','clearPaid','fails','t0','maxCmb','cmb','rpg']) keep[key]=G[key];
      const finish=()=>{
        G.owFight=null;
        Object.assign(G,keep);
        render();
        overworldField(null,trip);
      };
      closeDialogueIfOpen();
      Object.assign(G,{rpg:false,dg:dungeon,mates:dungeon.need.slice(),pets:1,run:[pick(mobs)],ei:0,hp:3,deaths:0,streak:0,done:false,first:true,b:null,pick:null,sel:null,ok:0,tot:0,okw:0,totw:0,wrongs:[],goldRun:0,clearPaid:false,fails:0,t0:Date.now(),maxCmb:0,cmb:0,owFight:{finish},scr:'battle'});
      sfx('formed');
      render();
      return true;
    }
    function encounter(at,trip,resume) {
      const id=mixedSite(at);
      if (!id) return false;
      if (!isRpgM() && fightInBattleScreen(id,trip)) return true;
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
      body.parentElement.dataset.fightMusic=terrain46(id)?'b_'+terrain46(id):'battle1_46';
      syncBgm();
      const portrait=node('div',undefined,'c2-field-monster');
      portrait.innerHTML=sp(monster,'','MON');
      fill(portrait);
      if (variant[1]) portrait.style.filter=variant[1];
      panel.append(portrait,node('b','⚔️ '+name+'이(가) 나타났다!'),node('span',item.s.replace(/____/g,'＿＿＿')));
      const done=button('계속 걷기',()=>{panel.replaceChildren();delete panel.dataset.answer;delete body.parentElement.dataset.fightMusic;syncBgm();resume?.();});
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
      position:positions.world||SV.sbWalkBack,resumeTrip,
      onStep(next,trip,resume) {
        const beforeMusic=world46(positions.world||SV.sbWalkBack||undefined);
        positions.world=next;
        if(beforeMusic!==world46(next))syncBgm();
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
        return encounter(next,trip,resume);
      },
    });
    if((destination&&journey()&&(destination===regionTarget()||!chapterEvent()&&['g1','g2','tn'].includes(destination)))||(destination==='cv'&&(marketTrip==='cv'||G.dev))||(destination==='d5'&&sbAllows('d5'))||(destination==='tn_t'&&mappedTown('tn')&&tnGoal())||(destination&&destination===tnDestination())||(destination==='md_t'&&tnStep()==='done'&&mappedTown('md'))){
      const select=body.querySelector('select[aria-label="탐험 목적지"]');
      if(select){select.value=destination;select.dispatchEvent(new CustomEvent('change',{detail:{guide:true}}));}
    }
  }
  window.chapterOverworld={open:overworldField};
  // 개발자 이동 목록: 월드맵의 던전을 마을별로 묶어서 바로 들어갑니다.
  function devDungeons() {
    const sites=window.chapterFields?.world?.sites||{};
    const owner={g1:'tn',g2:'tn',tn:'tn',d1:'sb',d2:'sb',d3:'sb',d4:'sb',d5:'sb',d6:'sb',d7:'sj',d8:'cp',TEMPLE:'sb'};
    for(const e of regionBook)if(e.id===e.gate&&!owner[e.gate])owner[e.gate]=e.town;
    const label={sb:'신택스베리 1장',tn:'텐스필드',...regionNames};
    const order=['sb','tn','md','rp','ps','rv','sj','cp','etc'];
    const rows=[];
    for(const id of Object.keys(sites)){
      if(sites[id].kind!=='D'||id==='d4'||id==='cv')continue;
      if(id!=='TEMPLE'&&!(typeof wmDg==='function'&&wmDg(id)))continue;
      const o=owner[id]||'etc';
      const dg=id==='TEMPLE'?null:wmDg(id);
      rows.push([order.indexOf(o),'dg:'+id,'⚔️ ['+(label[o]||'기타')+'] '+(dg?.name||sites[id].ko)]);
    }
    return rows.sort((a,b)=>a[0]-b[0]).map(r=>[r[1],r[2]]);
  }
  // 개발자 모드 전용: 마을·월드맵 바로 이동, 적 조우 켜기/끄기
  window.c2Dev={
    places:()=>[['__world','🗺️ 월드맵'],['d4','🏘️ 신택스베리'],['cv','🛒 카라반 · 4형식 상점가'],...Object.keys(TOWN).filter(mappedTown).map(id=>[id,'🏘️ '+townFor(episodes.get(id))]),...devDungeons()],
    go(id) {
      const gate=id.startsWith('dg:')?id.slice(3):id;
      const point=window.chapterFields?.world?.points[gate];
      if(id.startsWith('dg:')&&!sbAllows(gate)){
        alert(sbGoal()||'먼저 앞선 사건을 해결하세요.');
        return;
      }
      closeDialogueIfOpen();
      G.owDungeon=false;
      if(point)(G.c2VillagePositions||={}).world=point.slice();
      if(id==='cv'){overworldField('cv');return;}
      if(id.startsWith('dg:')){G.owDungeon=true;G.owHome=null;G.owAuto=false;wmEnter(gate);return;}
      if (id==='__world') overworldField();
      else if (id==='d4') syntaxburyField();
      else if(mappedTown(id))twOpen(id);
    },
    storyOn:()=>!!G.devStory,
    toggleStory() {
      G.devStory=!G.devStory;
      try{localStorage.setItem('sg_devstory',G.devStory?'1':'');}catch(e){}
      if(G.devStory){SV.mode='story';saveNow();}
      return G.devStory;
    },
    encOn:()=>!G.devNoEnc,
    toggleEnc() {G.devNoEnc=!G.devNoEnc;return !G.devNoEnc;},
  };
  document.addEventListener('click',event=>{
    if (event.target.closest?.('#wmwalk')) overworldField();
  });

  // The first Tensefield visit is a story scene. Field ambushes, later
  // regional stories and RPG runs must keep their own battle sequences.
  function firstMeadow(){
    if(G.dg?.id==='md')return SV.mode==='story'&&!G.owFight&&!G.rvm&&!isRpgM()&&!devFree()&&SV.sbArc?.journey?.phase==='out'&&chapterEvent()?.id==='md';
    if(/^d[1-6]$/.test(G.dg?.id))return SV.mode==='story'&&!G.owFight&&!G.rvm&&!isRpgM()&&!devFree()&&SV.sbArc?.stage===Number(G.dg.id[1])-1&&!SV.sbArc.pending;
    const key=G.dg?.id===meadowId?'meadow':trailInfo[G.dg?.id]?.key;
    return !!key&&!G.owFight&&!G.rvm&&!isRpgM()&&tnStep()===key;
  }
  // Coordinates are shared by the painted paths, collision grid and story pins.
  const trailInfo={
    md:{key:'modalBell',name:'모달 계곡',spawn:[76,96,3],title:'조동사의 수호자 머스타'},
    d3:{key:'golem-canyon',name:'골렘의 협곡',spawn:[76,96,3],title:'골렘 대장'},
    d4:{key:'caravan-market',name:'카라반 상점가',spawn:[76,96,3],title:'황금 거상'},
    d5:{key:'crystal-workshop',name:'연금술사의 공방',spawn:[76,96,3],title:'광기의 연금술사'},
    d6:{key:'knight-castle',name:'다크나이트 성',spawn:[76,96,3],title:'다크나이트'},
    d2:{key:'slimeCave',name:'슬라임 떼의 동굴',spawn:[76,97,3],title:'슬라임 킹'},
    d1:{key:'wood',name:'고요한 숲',spawn:[72,97,3],title:'숲의 수호목'},
    g2:{key:'cave',name:'퀘스천 동굴',file:'question-cave',spawn:[4,36,3],boss:'다우트',title:'동굴 심문관 다우트',
      points:{town:[3,37],owl:[15,22],sign:[19,25],upper:[17,15],lower:[31,29],guard:[28,8],driver:[37,9],boss:[51,20],chest:[21,7]}},
    tn:{key:'plain',name:'텐스 평원',file:'tense-plain',spawn:[4,36,3],boss:'크로노스',title:'시간의 수문장 크로노스',
      points:{town:[3,37],bridge:[17,23],guard:[28,23],seed:[36,23],dial:[48,14],boss:[50,9],chest:[10,26]}}
  };
  // Landmarks and bends on the 1536 x 1024 painting. One grid cell = 10 source pixels.
  const woodSites={
    exit:[730,995,'숲 입구'],start:[721,915,'세 갈래 길'],west:[493,816,'금빛 숲'],east:[947,866,'개울길'],
    south:[455,853,'꽃밭 갈림길'],nest:[435,946,'바위틈'],bend:[163,847,'굽은 길'],dead:[94,886,'무너진 길'],
    oak:[203,708,'떡갈나무'],fork:[181,656,'사슴 길'],block:[64,633,'막힌 바윗길'],red:[244,583,'붉은 흙길'],deer:[224,527,'발자국'],stone:[98,506,'돌무더기'],
    stump:[392,717,'그루터기'],hollow:[295,744,'빈 굴'],cross:[376,599,'노란 잎길'],hill:[404,530,'언덕 아래'],fern:[487,541,'고사리 길'],cliff:[538,484,'절벽 끝'],
    yard:[270,430,'숲속 공터'],hut:[214,383,'오두막'],post:[339,407,'이정표'],ridge:[405,454,'능선'],twig:[353,353,'샛길'],wall:[407,329,'갈라진 바위'],
    pine:[300,220,'소나무 길'],logs:[148,201,'통나무 길'],woodpile:[155,109,'벌목장'],fox:[103,250,'여우 굴'],
    high:[428,167,'높은 고개'],peak:[506,142,'새소리'],lookout:[448,45,'전망대'],trail:[478,409,'산길'],moss:[606,297,'이끼 길'],
    mid:[736,759,'돌산 입구'],rock:[696,719,'산기슭'],vines:[706,549,'덩굴 터널'],upper:[858,419,'바위 고개'],pass:[756,310,'버들 고개'],
    low:[1084,706,'아래쪽 다리'],shore:[1055,664,'강둑'],iris:[945,600,'붓꽃 길'],pool:[990,536,'물안개'],stream:[1064,504,'물소리'],gap:[935,423,'비탈길'],cap:[1020,372,'버섯 길'],north:[1032,305,'북쪽 갈림길'],
    far:[1206,708,'건너편 강둑'],bank:[1289,738,'모래톱'],saw:[1160,971,'개울 끝'],roots:[1404,919,'뿌리 길'],end:[1475,809,'쓰러진 나무'],eastwall:[1474,662,'절벽'],
    gem:[1249,545,'수정 길'],chest:[1402,518,'수정 동굴'],blue:[1361,365,'푸른 솔길'],water:[1363,309,'폭포 길'],falls:[1472,169,'폭포 아래'],cave:[1483,364,'작은 굴'],
    bridge:[1133,273,'위쪽 다리'],spring:[1308,97,'샘물'],arch:[958,209,'돌문'],birds:[1138,87,'새 둥지'],
    glade:[780,248,'버드나무 앞'],willow:[780,159,'수호목']
  };
  function branchGrid(sites){
    const points={},links={},rows=Array.from({length:103},()=>Array(154).fill('#'));
    const cell=n=>Math.floor(n/10);
    for(const [id,[x,y]] of Object.entries(sites)){points[id]=[cell(x),cell(y)];links[id]=[];}
    function join(a,b,...bends){
      links[a].push(b);links[b].push(a);
      let [x,y]=points[a];
      function line(u,v){
        const steps=Math.max(Math.abs(u-x),Math.abs(v-y),1);
        for(let i=0;i<=steps;i++){
          const col=Math.round(x+(u-x)*i/steps),row=Math.round(y+(v-y)*i/steps);
          for(let j=row-1;j<=row+1;j++)rows[j].fill('.',col-1,col+2);
        }
        x=u;y=v;
      }
      for(let i=0;i<bends.length;i+=2)line(cell(bends[i]),cell(bends[i+1]));
      line(...points[b]);
    }
    return {points,links,rows,join};
  }
  const slimeSites={
    exit:[765,999,'동굴 입구'],start:[765,950,'녹색 여울'],left:[618,870,'서쪽 갈림길'],right:[898,882,'동쪽 갈림길'],
    bend:[607,813,'하류 갈림길'],low:[695,779,'아래 다리 서쪽'],ford:[842,777,'아래 다리 동쪽'],sand:[980,724,'모래톱'],
    tail:[537,797,'꼬리 바위'],pot:[497,745,'빈 항아리'],west:[404,827,'구불길'],tip:[504,979,'막다른 굴'],
    amber:[345,744,'호박석 고개'],mist:[464,649,'안개 길'],nest:[355,627,'버려진 둥지'],glow:[446,569,'주황 버섯'],
    hollow:[601,535,'땅울림 길'],high:[660,481,'위 다리 서쪽'],sample:[787,476,'초록 물가'],salt:[534,387,'소금 바위'],
    arch:[390,366,'종유석 아치'],pool:[309,404,'물웅덩이'],westFork:[241,368,'돌기둥 길'],stream:[241,279,'샘 아래'],
    spring:[186,259,'맑은 폭포'],well:[64,156,'물소리 끝'],westHill:[302,164,'서쪽 언덕'],chest:[299,52,'바위 틈새'],
    mound:[240,469,'버섯 둔덕'],shelf:[264,575,'바위 선반'],edge:[193,655,'보랏빛 벼랑'],gem:[126,763,'푸른 수정'],shard:[81,689,'깨진 수정'],
    cap:[423,267,'돌버섯'],dust:[340,308,'가루 흔적'],pass:[503,229,'수정 고개'],peak:[537,124,'높은 굴'],
    ridge:[578,88,'북쪽 능선'],north:[540,49,'바람 구멍'],gate:[753,237,'왕좌 앞 서쪽'],throne:[800,117,'왕좌'],
    eastGate:[866,237,'왕좌 앞 동쪽'],slope:[970,196,'동쪽 비탈'],cross:[1047,269,'상류 갈림길'],cove:[918,340,'초록 굽이'],
    east:[975,419,'동쪽 절벽'],drip:[1028,359,'물방울 굴'],falls:[1101,286,'수로 입구'],wheel:[1146,368,'물레방아'],
    mill:[1050,447,'물레방아 아래'],turn:[1079,547,'낮은 길'],rock:[1006,569,'검은 바위'],isle:[928,584,'모래섬'],
    tunnel:[965,509,'막힌 터널'],pond:[1150,656,'작은 연못'],bank:[1157,579,'강둑'],moss:[1309,529,'이끼 길'],
    coral:[1342,418,'산호 갈림길'],blue:[1311,360,'수정 동굴'],alcove:[1466,405,'무너진 계단'],lantern:[1070,665,'등불길'],
    rune:[964,675,'낡은 비석'],eastFork:[1046,820,'동쪽 샛길'],dead:[985,962,'끊긴 길'],opal:[1212,805,'오팔 길'],end:[1189,758,'수정 둥지'],
    spur:[1169,182,'물레방아 위'],air:[1129,139,'바람길'],trail:[1244,128,'동쪽 고개'],spire:[1272,52,'돌탑'],
    crest:[1398,91,'가느다란 길'],sky:[1399,45,'천장 틈']
  };
  function slimeMap(){
    if(window.fieldPreviews)window.fieldPreviews['story/maps/slime-cave.webp']||='data:image/webp;base64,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';
    const {points,links,rows,join}=branchGrid(slimeSites);
    join('exit','start');join('start','left',715,927,690,901,649,890);join('start','right',833,915,877,904);
    join('left','bend');join('bend','low',652,789);join('low','ford');join('right','ford',894,824,868,800);
    join('ford','sand',875,765,901,735);join('bend','tail');join('tail','pot',529,755);join('tail','west',455,819);
    join('left','tip',585,899,510,917,466,951);join('west','tip',395,859,345,897,367,940,466,951);
    join('west','amber',380,790);join('amber','mist',348,709,425,680);join('amber','nest',350,692,311,672,319,646);
    join('mist','glow',442,614);join('mist','hollow',509,647,529,605,599,575);
    join('glow','hollow',488,516,535,507,562,526);join('hollow','high',630,498);join('high','sample');
    join('high','salt',649,445,548,436,529,407);join('salt','arch',463,383);
    join('arch','pool',370,380);join('pool','westFork');join('westFork','stream',265,317);join('stream','spring',206,282);
    join('spring','well',149,242,89,252,61,215,30,193,42,168);join('stream','westHill',258,245,298,226,284,191);
    join('westHill','chest',282,133,244,104,254,76);join('pool','mound',288,454);
    join('mound','westFork',222,440,181,435,145,404,92,398,82,360,120,329,194,347);
    join('mound','shelf',217,507,251,548);join('shelf','glow',328,568,380,536);
    join('shelf','edge',224,629);join('edge','gem',197,717,224,736);join('gem','shard',97,742,47,722,50,696);
    join('gem','amber',223,735,295,756);join('arch','cap',380,319,414,300);join('arch','dust',375,320);
    join('cap','pass',452,242);join('pass','peak',505,195,534,159);
    join('westHill','peak',346,156,374,95,429,71,472,108);
    join('peak','ridge');join('ridge','north',564,57);join('ridge','gate',615,88,609,145,634,186,686,217);
    join('gate','throne',797,230,797,180);join('throne','eastGate',804,180,804,230);
    join('eastGate','slope',911,230);join('slope','cross',1038,218,1056,245);join('cross','cove',952,290);
    join('sample','cove',757,430,786,390,825,350,864,331);join('sample','east',838,442);
    join('east','cove',950,376);join('east','drip',1001,376);join('cross','falls');join('falls','wheel',1098,321,1134,337);
    join('wheel','mill',1119,405);join('mill','east');join('mill','turn',1049,480,1081,513);
    join('sample','isle',836,516,891,520,932,553);join('isle','ford',861,611,839,644,769,677,766,702,802,730,802,769);
    join('isle','rock',973,597);join('rock','tunnel',994,517);join('rock','turn');join('turn','bank');
    join('bank','pond');join('bank','moss',1203,546);join('moss','coral',1311,463);join('coral','blue');join('blue','wheel',1257,357,1209,381);
    join('coral','alcove',1394,420,1424,443);join('pond','lantern');join('lantern','rock',1040,625,1007,607);
    join('lantern','sand',1030,720);join('sand','rune');join('sand','eastFork',1021,723,1036,762,1071,791);
    join('right','eastFork',980,878,1017,838);join('eastFork','opal',1102,824,1155,854);join('opal','end');
    join('eastFork','dead',1155,854,1204,892,1185,949,1110,923,1065,961);
    join('falls','spur',1133,249,1117,215);join('spur','air');join('spur','trail',1225,177);join('trail','spire',1210,85);
    join('slope','trail',992,151,986,106,1035,52,1077,48,1116,83,1173,75,1215,93);
    join('trail','crest',1314,111,1359,113);join('crest','sky');join('crest','blue',1441,97,1487,164,1461,200,1410,245,1391,303,1336,315);
    return {points,links,spawn:trailInfo.d2.spawn,tiles:rows.map(row=>row.join('')),displaySize:24,stepMs:92,walkCycleMs:400,image:'story/maps/slime-cave.webp'};
  }
  function slimeLine(who,en,ko){
    const line=sbLine(who,en,ko);
    if(who==='슬라임 킹'){
      delete line.portrait;line.speaker_en='Slime King';line.meadowArt='slimeking';
    }
    return line;
  }
  function slimeObjective(q){
    if(q.guard)return '지하 호수의 섬에서 슬라임 킹을 만나세요';
    if(q.open)return '남동쪽 물밑 계단에서 슬라임 떼를 막으세요';
    if(q.spring&&q.sample)return '동쪽 물레방아에서 깨끗한 물길을 여세요';
    if(q.spring)return '초록 물가에서 방패에 남는 흔적을 확인하세요';
    if(q.sample)return '북서쪽 폭포에서 맑은 물과 비교하세요';
    return '북서쪽 폭포와 초록 물가에서 단서를 찾으세요';
  }
  function slimeInspect(q,k){
    if(k==='throne')return q.guard?'왕과 대화':q.open?'슬라임 떼':'계단 살피기';
    if(k==='wheel')return q.open?'물길 확인':'수문 조사';
    if(k==='chest')return q.chest?'':'상자 열기';
    if(k==='spring'||k==='sample')return q[k]?'단서 다시 보기':'물 조사';
    return '';
  }
  function slimeVisit(k,q,redraw,fight){
    const l=slimeLine,talk=meadowTalk;
    const mark=key=>()=>{q[key]=true;redraw();};
    const next=key=>q[key==='sample'?'spring':'sample']?
      l('나','V:Look M:east!|S:The waterwheel V:is C:still.','1:M:동쪽을 V:봐!|2:S:물레방아가 C:멈춰 V:있어.'):
      key==='sample'?l('버벨라','V:Let’s check O:the waterfall M:in the northwest.','1:M:북서쪽 O:폭포도 V:살펴보자.'):
      l('컴플리','V:Let’s test O:the green water M:with my shield.','1:M:내 방패로 O:초록 물도 V:확인해 보자.');
    if(k==='intro')return talk('방패에 비친 초록빛',[
      l('컴플리','V:Stop!|S:My shield V:looks C:green.','1:V:멈춰!|2:S:내 방패가 C:초록색으로 V:보여.'),
      l('버벨라','N:Wait.|S:The crystals V:glow M:here.|V:Turn O:your shield M:around.','1:N:잠깐.|2:S:수정들이 M:여기서 V:빛나잖아.|3:O:방패를 V:돌려 봐.'),
      l('컴플리','S:It V:looks C:silver M:again!|S:We V:need O:a better test.','1:M:다시 C:은빛으로 V:보여!|2:S:우리한텐 O:더 나은 방법이 V:필요해.'),
      l('나','V:Keep O:your hands OC:dry.|V:Let’s compare O:the waterfall and the green stream.','1:O:손에 OC:물이 V:닿지 않게 해.|2:O:폭포와 초록 물줄기를 V:비교해 보자.')
    ],mark('intro'));
    if(k==='spring'||k==='sample'){
      const clean=k==='spring';
      const clue=clean?
        l('버벨라','S:The metal V:is C:clean.|S:The spring V:is C:safe.','1:S:금속이 C:깨끗해.|2:S:샘물은 C:안전해.'):
        l('컴플리','S:Green slime V:sticks M:to the metal.|S:It V:stays C:green M:in the dark.','1:S:초록 점액이 M:금속에 V:달라붙어.|2:M:어둠 속에서도 C:초록색 V:그대로야.');
      if(q[k])return talk('방패에 남은 단서',[clue],redraw);
      return trailRiddle(clean?'폭포 아래 · 방패의 왼쪽': '초록 물가 · 방패의 오른쪽',
        clean?l('버벨라','S:The water V:looks C:____.','1:S:폭포 물이 C:맑아 V:보여.'):
          l('컴플리','S:The shield V:feels C:____.','1:S:방패가 C:끈적하게 V:느껴져.'),
        clean?['clearly','clear','clears']:['stick','sticks','sticky'],clean?'clear':'sticky',
        clean?l('컴플리','S:The water V:is C:clear.|V:Describe O:the water.','1:S:물이 C:맑아.|2:O:물의 상태를 V:말해 봐.'):
          l('버벨라','S:The shield V:is C:sticky.|V:Describe O:the shield.','1:S:방패가 C:끈적해.|2:O:방패의 상태를 V:말해 봐.'),
        [clue,next(k)],mark(k));
    }
    if(k==='wheel'){
      if(q.open)return talk('돌아가는 물레방아',[l('나','S:The channel V:is C:open.|V:Follow O:the water M:southeast.','1:S:수로가 V:열렸어.|2:O:물길을 V:따라 M:남동쪽으로 가자.')],redraw);
      if(!q.spring||!q.sample)return talk('서로 다른 두 수로',[
        l('컴플리','S:Both channels V:lead M:to the village.|S:Which one V:is C:safe?','1:S:두 수로 모두 M:마을로 V:이어져.|2:S:어느 쪽이 C:안전하지?'),
        l('나','V:Let’s check O:both streams M:first.','1:M:먼저 O:두 물줄기 모두 V:확인하자.')
      ],redraw);
      return trailRiddle('물레방아 · 깨끗한 물길 선택',
        l('나','S:The shield V:stayed C:clean M:under ____.','1:S:방패가 M:어디에서 C:깨끗한 채로 V:남았지?'),
        ['the green stream','the waterfall'],'the waterfall',
        l('컴플리','S:This side V:is C:sticky.|S:It V:touched O:the green stream.','1:S:이쪽이 C:끈적해.|2:O:초록 물에 V:닿은 쪽이야.'),
        [l('컴플리','V:Close O:the green channel.|V:Open O:the gate M:by the waterfall!','1:O:초록 수로를 V:닫아.|2:M:폭포 쪽 O:수문을 V:열어!'),
         l('버벨라','S:The wheel V:is turning!|S:The water V:is getting C:clearer.','1:S:물레방아가 V:돈다!|2:S:물이 C:더 맑아지고 V:있어.'),
         l('나','S:More slime V:is coming M:from the stairs in the southeast!|V:Let’s stop O:it M:there.','1:M:남동쪽 계단에서 S:점액이 더 V:흘러와!|2:M:거기서 V:막자.')],mark('open'));
    }
    if(k==='throne'){
      if(!q.open)return talk('물에 잠긴 계단',[
        l('컴플리','S:The current V:is C:too strong!|V:Try O:the waterwheel M:in the east.','1:S:물살이 C:너무 세!|2:M:동쪽 O:물레방아를 V:살펴보자.')
      ],redraw);
      return talk(q.guard?'초록빛 왕관':'계단을 막은 슬라임',q.guard?[
        l('슬라임 킹','S:I V:am C:the Slime King.|S:My crown V:feels C:heavy.','1:S:나는 C:슬라임 킹이다.|2:S:왕관이 C:무겁게 V:느껴진다.'),
        l('버벨라','S:A black thorn V:is growing M:inside his crown!','1:M:왕관 안에서 S:검은 가시가 V:자라고 있어!'),
        l('나','V:Aim M:for the thorn!|V:Protect O:the king!','1:M:가시를 V:노려!|2:O:왕을 V:지켜!')
      ]:[
        l('컴플리','S:Those slimes V:are C:scared.|S:They V:are protecting O:their king.','1:S:저 슬라임들 C:겁먹었어.|2:O:왕을 V:지키고 있는 거야.'),
        l('나','V:Hold O:them M:back!|V:Make O:a path M:to the king.','1:O:녀석들을 V:막아 줘!|2:M:왕에게 갈 O:길을 V:열자.')
      ],fight);
    }
    if(k==='chest'&&!q.chest){
      q.chest=true;SV.cry=(SV.cry||0)+2;redraw();
      return talk('숨은 상자 · 💎 +2',[l('컴플리','N:Two crystals!|S:They V:look C:green M:in this light, M:too.','1:N:수정 두 개야!|2:M:이 빛 아래서는 S:얘들도 C:초록색으로 V:보이네.')],()=>{});
    }
  }
  function slimeAftermath(){
    const finish=()=>closeDialogueIfOpen(),l=slimeLine;
    const body=hubPanel('슬라임 떼의 동굴 · 부러진 가시',finish);
    body.parentElement.classList.add('c2-fullfield');
    const map=innerMap('d2');
    window.openChapterField(body,map,lhero(),[],{position:map.points.throne});
    meadowTalk('왕이 지키던 샘',[
      l('슬라임 킹','S:My head V:feels C:light!|S:That thorn V:made O:my slime OC:poisonous.','1:S:머리가 C:가벼워졌어!|2:S:그 가시가 O:내 점액에 OC:독이 V:생기게 했어.'),
      l('버벨라','S:The slime V:is gone.|S:Only the crystals V:glow M:now.','1:S:점액이 V:사라졌어.|2:M:이젠 S:수정만 V:빛나고 있어.'),
      l('컴플리','S:My shield V:is C:clean.|N:What about the woodcutter’s hand?','1:S:방패는 C:깨끗해졌어.|2:N:나무꾼 아저씨의 손은 어떨까?'),
      l('나','V:Let’s go M:back to Syntaxbury.|V:Let’s find O:the woodcutter M:at the gate.','1:M:신택스베리로 V:돌아가자.|2:M:성문에서 O:나무꾼 아저씨를 V:찾아보자.')
    ],finish,finish);
  }
  function woodMap(q){
    if(window.fieldPreviews)window.fieldPreviews['story/maps/quiet-wood.webp']||='data:image/webp;base64,UklGRurFAABXRUJQVlA4IN7FAACwzgGdASrgAUABPqVEmUymJCIiP9/gwBSJbACuVitUP2S7Lti/Q75N7fN+v9D///+R8uH9rn/9x/6vl6e7+//71v+b6sf6j/yP3n+CX+vdFDzTecD6cf8X/+/Yz/1XVEdEb6wP+I6QD//+3fpAu3f7T4B/lP0D+4/uv+b//XwFfWWAv1b+c8wf6H+c/S/56/Mb+T/abxF+SmoL7w/+PokfadhXtv+y/cL2Bfhb399Bv77zF/Zf9t7APk3/5vA3/G/+D2A/J4/4P///3fPj+3fv//2/gL/sP+4//3/P9f////Dn0qDH5k0f47fIt6zBJiqZM1ErM/5iqPw6sEYuTjNby9NRX1vp99krFnWQ4a9aVL7t6yWo6WgSbbIit1+Pcl+B6Bk8138nBzWKA1w9Imi92cJA4BYx1HuqtHStQua6XouOnaZcu+uGcJiWLC80PMrlv/KZXkyiqOsjUEVm1xjVZx8Dvk3v7LcaiIrEijpXtohAQE/6FonCXUosLU61fA+dpS/dkzEVtOY+/IvihOxVBflQ/M5T0Q85TiHFXJfJd7OxETbmZhG1w9kxEH771SsjtcHdfRhj0vdMPJMHc68ahzg8OfMpxlEh8wAqYw7nhcz+DQ4Y7oTDEqHndV+EWpZ76V4Y7zKRHLftpuBt0glKw40pxq+a5kBEk1kpWrVW2G9LYoYCQsT4uDmX+1PY7QDHcOvY51TOsrfOg2e4w06u7n+7fm6PZFDTxRGisIwVb0Hs8iiOkXppUkK142W2S0FnOyfM4V72kGvOzM7xE5THld35MR4fmnwSxfay+wRnjl1a2jNNJn1OGDcH6KYz12VDorpr4PZN7dD3L4qOMUK8ve7j+smcaSKvonafWP4UELaPdVJlJQ+kL8Miz9f3UAru/Q5+uT2dzSO1AYlnuR9/PU0A259tSacDooaZOiVQ2Pk3nTAbxxsUfr29bSWQpm7uOdvUFYPQHgAjHBNbaL0AEW05ytqq0nUY/9w/3Q4D6VqNEshsu1lFfNOKVSLulzpI0h3xuhO3YSley0lZymwMrRvN41XxgwEBq/R/HAMwIgnfCILASQRMucXU3jBSHrO+i1Yy+Y7OpNg8C6/Q41gd8mkCqoynrez3p4TlED964gemKObBymjj2D5zuerJVxLUUuvtosXRTEpMA0nui6aFB77U03fIgpnVruLHQ4XVXh1S4IpH5Oq0Fbhr5J/BdmPbYQkq7iyoyTKMC8Fi3Mg+Tis3ZCwr88GgSqEFZ2x8gGj0eNuudvV3nhQrOQqWMMj17Thb6mO+x0/XqMA/wCYcyAoqxhBoTUEDW8kadqi4Cke3/ZzGny02i0y7cRkY6AHIqvUiSOkivJgjLSTlkSHkjht3C4h8Y4bApaV6b2tgnwmDg8f9HAmr11Kejj+28PV2N0sXA4QVy4Vu3vxPBDh8aoAYo6TOa5yOLnp4D2rtHwZOWtXlxbYvSoTWvwFnrLZkzHyVs6ZpEAFhCwqSJqouGHU32V9dvah8O7JU5EEDBJpx4GLnLXeXexNT16NILYW3IWKzAEBksNUWSQlOFvxmpNdQ3+f6Rj/dmZ+QdJTWy6fs4B5vTGvafIFtU6hFxJSV0FDVBciQnF5oLmmfhq2EtwHusqRwrDd1b3RW0d37+JCt+QoxY3+KI448W47Lv8qnzEIrLR39wRSr9SgOzfvqNHa1zH3iTfSRGNelZNp2/VM1eJ/fmFnu2l7HPEy6O+nSkm6oTHI3dUbMjojsl+aX2zgwxFyhRRg0A+T1nA2Exoas1ZcfRAg+ClQInrSAtEKKNdi/Sk9ctEUmlIshMMqYmEx5du4OhRDKht8GoV0K45MblpFw/rtGSWK0Hgf+IKqbHaHV9gDmEpsxV5hgfaxZqiWK0RzfekXW9VEaUgxi+ZzXesfoKrCWuhXWIbpRipfYhvgnJDmfHXrHPeEjDk3XCCDgY3XaQ6/T8RsYLpX9TuCNTT4yTAkWSEgboFYYp7P1slYz6Wy6RkBIDFNfJwYDolNsriNKelZ4/H64dgJCvEN9VI7C6dH2NqnyZOReqwzz+2rWLZH5JmwT2WU9RCd9lOarh1IsHzgfbfTaaW/yBuH9gC60eypybg+OFsbE3LahQ3Og6/mwpP17py2v6xlcWuhtR+eb9s8asaDVPngm5kxUTJ1hzeQAaed9c8gwGT64vcRlHg/i1uj/NgLPBIuQD8vdHMUNyDN15H9kSQ0tv5mP8Clb9PbIC4c1WuomJdjVOnPcdqIxCURei718uOflKD+FYV5xCmu80/8QpQlY4l6g0SP1oeeaOPlrorVwwXD33EvaNnIJc5GnmThaCLA5X2vGz9vEDrseUUV8hehnBjKySTNkaNAvBYNuOV5j/1aBUVn/0NzDfV0DgDox/xlB1i8NJPKjX3jemsnnvJ/XA1uufAGivP0eR70JNij+8F5e+yv4oFUoSEN5ta9BmuZe8//1WbIAahpTE7W9GUvyHBNmvfUSENUI7BuAwz+SJyZedUllPdeOaiKSZtCZgQNefGbx/lU63mGx2/VpsClf+UWCYV9AGE/PnjBQZkPULiZOFrv/vnY9PLDKG10EUAtNsUwxyGZ0mwxDUpEtoJAK+DRGRG2PdX73M3m9m65Domjd2rJ4oTmzJxTeNfM4FWC2Kd/IZr/1a98FkFuPshOXCcHXdOrOQYBspQ5WPIeMDfnKLGUyDCEXM/ire/1AEC2/yBkcoNGStNg2q0i4Afv6A3tG6qVZL79qBUAIfkHZP7gak+kQY9gYvvKx2p2CW/X2mw+5FzJQ219rH7D/JYmzO3jmbTrZKp9blp/v8TmDLpq83+CcO1CEnxfXhuh7T60l4v2HybqJDza3XBG+eplzdqzh3IY/8ICpsfmByS1mBCoMfXQmVQqcEUJ5wYZJVsMJyeo+ZpWQyudQJL23lp2AmFOBHzA1/VHrob6GqPR+CuS+yASr1PcqGnqc9rF4zWwD/3bmikGdpEM+I7evUcKa4I6h8BHkcVeqFTT7KyOBXbJCi0tymxd9KWbDSeH2MIefUKjGy9p0iuf4MQf9bad18ftlmelB9pZ45BBOntl2m6v99yccIrJgJ+aFs3LpipBsy+WIRqFO4U1V3Y66+W1/cS34S+hrd1ksEFnByFVEtficFfftTAO62wzkNet3IHvwf2Wg3NvwQ7g7k4Mjiq8hv8qBpKCaRlq+QQoNpAfSmapZ5TIn5WrnDSzGrS/dIv1iDd4rE2HMX0w0SIaOgEDJp7lICvf20isDeaahhq9BbFUQn4dO1IWWpn4g5/yQjU1PaCHiaHyDzzoijoj1mPowaQSPBYEsgs+mzzvpVCfE6hj58G8/2lsd4liwt+4V7xh7fs1Mm94wabGx1M9LJBLcw5DUgfEnYSCZCJelrGBUKIqzBIMOniez2lmAbRk73I7aId3ClhnALvkqBKsXHzwF5dqPshJUTOClS0gq4Pk13cm3JEHovfLdN266qzvZnmuD1PDT6SfrbHIfMsUUU+96CoH/ftDCW6EpdAN1KIg607cHGXC9J6UbGnpDE1EJ4sOzR5WDnO/m/kKr1UU7bokmneT8BZGAUtsMAkioRUyvlJbsYifVYfQ522jsRsy6H8Gnu/YfqgEWP2KZqhlcZvBXnuBRQrDN+5NJFE+UsQMkRuAyhcBXir35r72iUdawusoMoWq7LhPVblbQtalB0cvuPkr9aIIv+3DruuK2hxQ2JmtaixDsUfX2ITtJjLTCXe0ilV5YBfDHjIwRuDYtiuyQhMZQKGldgTBxNs1jXrI74BlwUdhErI8bvrstmlCXazRjXOQwHa8AXV3/y+iHEqt2As7wo5u/BvWpS9sjF0SQysPi/adBCgcDXnb2eEZpYQCOzalw+lEsydejdzKQgLMvT+YEVtEHdgEfYBwHiCZRL9O+tFg2DmnCSrhhMWgEwTP0Lg/Yr6S+GAZEBr3x8USihXViqxDoudAWv+zpIxz6WpwpYc2ZDUR9b0EdHx8Zh/MDx6i4nOX+8mQ96s4ue4zMxAYtK3WZ+rM8GUBQD73W8OTpJkxYxXnX/2vnmkakgy5awxP2IjmH6ty39yGc+dc1A/dh7o1fCnjW9SnF9Has65ERjU4VHi2TegKixhHlZ+JhkodlPqd2YHf6U8uSynUP9E7fVY3PgZZZZmlWOjCNR5LgqfqbEUXn+vg+LeLNBZXBjTw9+d47AMaRiwBawKemC1DVDKidFSP7mEewApyGSoKeJg9LnrwoHrdocVaEn8cKavYJo7tZ22f9hBkBUV8WrRg7MtWQ3l6fnlS4joLIGYe3tJuidzGC84ic4c7BU1RrrZxD4LSNt/87x+ObmzDEpd4nKs1M7qfKaMs98iHqnz//eGxIrGKpg/oIJ9sFNSHaRR/Ax2YtAhZUv+IxusWPpRETTwPOB7okzPpy6p2eRb2H99OQlXc21DvjVMzsWxvp+BxpOOws5AXgdgkBqSLU/+kxIVsBUDdjxVVs3xvbr8o8O6/z5aFxsT0AxwUvAH/VIyGsK3W0rF2xxlF2DJ+m9RAFGj7dp1faS6HVHiXO2wCVgJewZLqnVkyOvOi70WDPgIUmTUOzRnwYslyLCo5+hoxvl2f4Xs/W5t8nNB1GKtkyeoUECrwLwPcMcIRS7qgdlaFDRwt794MSa6DVBsx/N7tpQClPvmixPIS73WV78/jVxiypDNh0K/SZEdZ5Ao/Frgq2QKA5BekWI4Aam5hctlOubyC24XeG0+qmoKIY//tXeY2T3utZ0u6PGhNOarDJ05jRLl0OO1oKIsqmbEcQG/K6xgmYFYmpK9lpU5lna30AAXDStgPBEYzKHrduodv8zS1G6IsS4UhOMw9odYmC1k1INdcuFnMtdkaSIGhNfiEohZSpVF+J+sDX+R4i9RnTm8HmKRa6lhISyecaFr3AXN1QbtCqN5olqXP7kbdGzAecEK/tBZf0HFV+nLtIAAD7MZxdqNck1VLnSW3x4xIXSmBI9WCPbNvf6LNX0qAHB0rjpJIBiLNL4N4jGHhsDBVZhHASMM9L7ZFgVHp2yrdClkd8yzB/nzmFBYmQRDb6dDYEmM3Gb7ZouR5lm7q9ISOh73aZxB8nerVdeLu+gPFpsNaS0Mwg0Cmwf2pwCjtwQKH8jDS2eIlOGXfa8B+EAX1sIY+vkyp1US+rbLzKq7Zqwmp78ZZPP4UTH3lYONsUHPN5LuN56XHBEjht4aKkyAxm4oCKVDhul27hT0oMgUvlZRh2g09HvqBRLrutQAyfYLpdCSsB/8JPAnLS4icuy9TWz1Hi1V6Llh7YwMEEJ5gPTJBENzuHUYl4D2yw1OlYAd19T2iC6604CT3cqwn9+vVGMDw3D8EB2oKohkoYy17kkUNtEf9PVFF1+aPoQXZNwZuWfFSho96pErKesP7JLsuyqjdEZGwRRm5dQdhrfoUecEuZW/ajJJZ6OrmJaOiUdaSZsyIsotiMsNMXWYcQNKTkCkwRiY9KF476LZIxVXXV3NuZWh+DzVV3zT+ygvgmxXAYzshQm2oHCib/00haeLny+vi3X+pO1xbdiPls8SbWtY+LMxh8mmX4rD9+RQ7ebiWnqrsRhfC/Tymag2IsUbUJYkaAEef6DaTaoagiYodG+02duOEsQ+QIBAdy66hMtuNtPOIvmuAcW9o2wKR9THezIHV6p9+JDy8MEczL5BKqqZ0QAW2BVjhkPnjpT1pKRQKpx2FAOpqwkW66Om6TMZAQ6Ak+1U5F6NNRi0k9jsMjDwQRbi8IuewNwX31l0081+XYQ/aElATuGJS3ejRkzyTaEioXng7nacqmNl8sNhzF69vQqEzPZKirplzQMcjfOnPTk1P3u7ykSrL45n6MZhF3iPJ5gzbH50H2NidF2AiIvoHq/Js1JmEMO4OJHpfxoKuhufd9BEvGlDv2Ts72qagmvUVpepZmni6AwnrUzh54UyorJ0IE+RmbPhabFtMfIFUhzuRHhyqVKiiWWsYRvun2AFYJdUoGVcojnoNigas88WkYmFR4c8jkVB7/gpBrkzJQE0rPjErFbURaSCfUF/sbr6dgTZlSLFUCY99jcpE2ASjEuBLBd51GLJ89FsHq49JooyEqUb2acSWAD8GOgis30UW/Uy81Cg024paUU4e8Rmmcs7mFXwdOJwtI/BnUN/xDHj6R8uZ88SHroYnrcOqVx/9zyUVxympFPIkz1fbFJowcutSUOXrZ/0h/CxaoYG/9r3BltfDnclD9k/8AjeOSzrwoCQfm1eKUNrToZ3YKrYIBHn36W6ecxde5aNc7/XYx0Je0D06geq71F1io+iRhdx5H+8OcNBs/IO8YVTKH1mSz79LqmYMMW1dtjeqeFo2crXwIzkvjw6T6qstSdwZEcRcktkhD5kAAW7+3XZRem5n10+0kdfHpFbFC1/kzcMnyWfn75b8fdewSXVjF/16zuo5yj5vQQskCk9FqoLBqduirI9N7WrY1wlB1czFao1/P9R2+1Fd4jCv0AXAWuzXO0YabOX2nrBG4acy6oc6gyjrksjgJLi+BgDM8kuABtIy/fXjYDzCHwncZ/Ay5Mq/X4zkL6+Wceq8v/WPMtPq+Crg+fxhLKtfQqVSzI7WMk/WvM34Xw8LlIgH/CMzzYgNlg9EF8hg2Gj/shgwKmjiPbUguBRwI3q5JorYH/yZ1HJwfOJipunxRxfBqvK0Y/C2ETe+XXmYYPIDI8gyVitWIyw9qyS+zsV1yDCyMpMVGdhDacUnklOMnNZrzbVbolyOuXY172cwc5Ew97dQHBeE9TGFj7bEke3lCW53xWVQko8qbx6CTatSFdHULomlpnoO7Z5+IP3aJEyzEujlkW+BKloaBnd21Mgu8vxM519HG69TWzSp4Qglr2JRl3aDEPpo/uqharXo6okq1/7Rywqw0GevzObqGY7xH51J15xqSMIjgKmfILZS4aE3JFh/3tkYOW8PTUqejhQt4FJ/78Fl1RMTKCcgHQ6G1EzZAuRbByOd66GuVnW0ZhxpR1jEcxDBzEbOdqAWYtRtKKA5vrPK3KSWg8H640yL06JwojrlRhNrwDFO2lwC+TxkUxNiKAKRR+jvzWjamVWONFvP2oP7w8pKkAuG5tlOO1A8Dm/6GgmAhyynR+dF9SfBkKDpRvd7xTAcOMdsm73HsiQjX2IwyO3Pk0eqZjGUrKbHt3pqDYtZ+MIe0tecZW200xSKty8MdiBowvoex9+oyjv2UO6fuAMxXlUPciGEBXmIZiRj7MPEuJBUJxx3F0uhxIOrCe0chVX3V50i0QS0ftZ1INCMxROxgYOFYrAf66gAkGnCGfiAY1KHaGGoEVB49v1TZdAMK6MxG4iuksviWi2VNLUIHt8UNcWlKN8zZZiNqtp53Wwypz9xWbYp/PcXqjJw1k7Z6GW1/787ssv+p1VywRCuEJoXEh1LAL5tT2J5LReSA8FTW6ESQk/7MtaqCWjLSFpqsGLSfwRKzNvQClhpEkqjrTqBTy41forbpSeT43OYnTxxPR8d5Ej1XPtkquZY0RHwNmgRF0i3EjQvM4HR2pcXl0Wyjwg4WqP/JS532ydHqQfsuYB4obELgnaZBPR89zytrNbYVe66r2+jV1mJGP1KqmBRWFz8P8Bu87qu92Aq21KNy6gRcQa5iQ3F+ds2RXtx+YMPoMhczYShFpUTvGfQpq9nH4h6k1PmHKlqFMISTjdiybJVes6Q2jyUZePeIqUsbV3bZ/kQnQx9jUnJn3944xrRsExkVvIdlEXSm595Nkid/ElqdD4nuypwNJyWA/eYxSrepiYbj8MsXbQC005t/enXcQ4hi4HSy0tJ18VHxGgvctqWNLceC24+VepCnyTUgfTf/oAcjmw48CX41JKYX+U/Q42M5Urp9TOJE5ZGQnKzUYG5oKP7g1nF6yL436fLTNAtM16Xkoob3eFl6mF2t4EWdrKD08tXejHHcc71Zpczx0U8YEw0ZBT+NUEHl4m2/g2vmzaBlHhSfMQzdqgUconvNamAAYYeGTYwzZvyYNZEqcG8AnOGl0K/NbAhdkJOMc+DiLVEfxGHQuqkqYpywiks+yhiLzpnG0Giex3WLRpHmnaC/UXRIZP9QMQjmWR20YAt8RSWqoJ7/aFQiLFYlcTe1/qYlUjtlrbGaRMbX04xDlsf5dqhKhSNk+8rIr9Rki4sRqJf6OFA6aPA7vRGjAatc4WrHxw1GchmTiFX+JTJ0Lm4I9aBrFsU6QeoIogsZpbnlRS0eyAwM/LWgvdZDFdnUIISrrms0w09DD1bC86qgpNs//3bHivSUFaFeRGMgy0QxFIA63hDVzlt3cqXM8QXe3sb0Ceasc9F0p9Cas2AU+96pJbDQ7smS2o4rP+2XL2kcswm9PIR51N8A6GX6FUSCeTqFWdPGbPqY0jakFzxpQrj60BEifUuvFY0j053mnHGbH/4C1xhHMkH8jZ9qBxUKH82w4zb/6rxWcCMUu6CsWCHBj2LG02hqyv8cwoPV10M2HSOO4Ru19hDEfzX4rus523ArtY2P7sQ2ShCKBSt3acaI1O2lhv9rDeT8HP46lm6WHlsoMhbnchbkJAanV8NSdboeO71DnlIG9mdOCQCw4BW/3AmldPcZpOUMa3mQB7YKCFERLBgqgWgbsV8Qm4XilhwzuRm4SKVuwwqzNwJTgI8TZ6YdDC1PnDqGasXVkenFhpcghxqNGu7n7HoAzfR6v7lE1QHGKqb2oWCFYf7+iWB9KuF7n2fR1LGg/LJpo1iFOb+YvlHPfWwMv4i27Tc+RtHKc6AL+70QCZpJ1Lu6bgGcK2wI5Wm2BrU4XxKFJJEVdYF3nVcntGmz8EIkOjDT/HDcd0xE4YFZAnPcewJGWD+PCX16aRJq1FFy3EG4n30097jft+7ntBspkkfPNFPDk3uPw6Sb+DpVUR8o4iYlL4NTGEOpj7Uk25JjAz1OBLtzUFD5Dq34D4sMD+d76fZWsRNRYmJNibM1KvD2ZTQIRBmCaCYaYYoL4EHk0fP4X45X3gDG4Hga09GcHi7wkwur/cu0Lfn5jYp6acWSBN3EcO65xRdfm0YD2J0QbuCJ3wCyIkV9Ft3pefE7snf7pISW/ZYdqj+FSC37db955PmJYTrQGd3UsPTp2LQ6C74jJix6hXoRKWz/ryuy3EIou5WpIs8AtlxKeJKET0AvGEbVZ62eXHU7Qxj0PffuGMDsUhhx408sTnJ9eSxIAj94b7XX/s1gA5xdzlJY0BxLBTl97wuGdUpu9TobUrPTq0xUK/WW2ZG9b0ing9JIygDyfBq94HdFq+uaMfhrVwlaJ3XNYh5J6RN+cNQkLtYm7QT9+GqA59chuudcs3Uokshvf5BsTHJerQ8D5Z8vuWYLUaO/gHlNm8VicWtHMPp9Pi+XzlsCegw37/H7aJgrzB8ZWrkBTtGtDha0/+eD/5lzwf+RsqtmYp3JEVCZYFEX8xDeQy8GIraFfIekPx9yh8mgIAHCKd3TxEz/Lqu3/VPFs9kEforz0he3KsrjYZ7nse7zoVHxfTxQMqvR+fhClMxaSyuq0Xwrb08YhPNq4LPW06uQy9Cqz4UrdmiWIOEN56NjdlvtPMlc1LSOOQ2GqflrjpzyEolEuqXQV6Fq1xbffAj3QEZUtWfHWicY4e9nuzbp6AJQRLcSbTsiuELQu5Wr7ShCLbDmBYHz9OuvqUwoauu6otycXp9vrUkH2DVJDdjyhQAICh0djUk6EzX+Jls4YUYImMxlSZ8pAOWmLw4kI59FLcDiKQz8Ii7M65zoVuE5y45WeLOPjXm7kTF8gdaPe5Zrqh6nxjkP7wZuPhxBGi9qWMYoQAHpEzeIcgAmR/1joCZ2WbIm2tXJUjFDlqtpxNSsP0YPdvV9cxGn8qEoDKxthclvqkoSDPl8yz8rjCTENxSPwLVwkKi+ngBNup/77JJSxEImTxg4I+iEtaZLIOFUS1RE6j6LSl8ec4xKLpKcE/7JnUbaZJ7C+ZiTzq75isWMNabrHMaO28oa6IafaU+S4LqAmOXU8ElngN4lcsQeL/BPWjf/2gWDGarTT84b/IF7r6QPb37QmCkTJo5RFbk9l6eoRIYW6NrX8G1iuPfAO33/IaDyvBVvA/tpNmQLJtdZk7KA14pGrM++ZmLjNhVW060LTMjqJvu+zOnyTzGmAKCgi9gQMeiKBEdh8k5fkLjfcR0Yrp4BvbPpEELAEH4sMaUcYgBG1YdWFXEuUkwLgUSaW1LWm76JqPbt10RPFSigb9WXSoTGBQPru/9XQUdT3AUhVpUgMLNQopx2iFqgjpHTqIMe71xoB+s8/AoeBFlxyFBHudKKEfFTBgQS1o2d9lDmLUioLzcNYQ4Je6qgMm99CQvnuSobnVeQGax12Eh5gFKR7Fyi8C/8we8W+MW+TsQXV6mJKvHFk4IWCh5X31ash02pFBq37Ywm7c9/h4wqis6Os8boCDA84n0xiXScnEcJaRdAHIkUe7YxUMiuVqUCOvm4LoL2LVQDEtIrGegOA1HdupP8kFjvo2YcNqHR7K8YryNUolQgIJeiRggOKjGrdCtEBRFr0ipvBNx5m1nMkSKFs5jeuFxFNs59AbJvZeRX3Nq7N8WSgSKqllwUSwXkxA1AafHRzAYApZBm0f2D/M1U0ADPQHTWhvpGZXBl8m9rLO1Zbh5hoTV9aw36DmLYTr63kmGCRPcWQ7gLNGTv22YsNfQNs8YQNaqoGPVkX3eomW3irkGzpg3GyCDBnoMrKd/0pmoDAh8msGdoFXbWqlKtv1y3zRT5xGnObtFw7NDFHUA1s66fFyQWkOd6XVzpj8vGLjP9chRB5svXqpj3Wrk3tjlX37vufAHFLJCDgyk7b5x0r6QiDQNxxZ9e/ggNH4uYHuX+SFR1uIX9yuocoN66XLVrKFbaSOd10EVj3vpPleCAwaauimbQVUxXA9GnwmF4CJCGsIXwmttZlzUdzjX/B9QL2eIGz7mF/kmMvzS7NSd8RpP8krpaJ6wHJNpfXy8fC9sTW2HQ1/PIJr0IHP2ChmaW7QKrzh4azfVTnss4b+DYgX3vECfoe6WdwXWE4i2iHnNtogVz/x5zYn0dmzYeMiEXzbwdofry8kSNFOri/qOxk4e658uT6SszCUf8+30V4KiRDVdCgOv4i31N3X2WAuX/W4s0Sr/BzhYJn1kwyQAwyDJ21gRCHC+mMUYphlfUmc8hjX/9DQ8OBvDyOPQu4lEoaEJZNc7IoRz7KrICMv1+7JgtYW/+AQokJtQIvxt8fNQDT42cJQIVIjpr6cGLWxQN39u2+K2rpdD0cCsmHzn5WQAdygTa+kWkhuErQbvMlTV5W5PjHVXwW9F09eDaoMqymQvFgTtci9tvXVvW9BRpfytWN1mBpQkkB83IcV/vcNYLIkeXN1QungwxC7QJL60nx8AtR873TZp5IywmYlnodp78uzHVzxf4gbfwCQD4VPFjgSa0bEgxx8slMhgYLzT+NX8EVYBxqTok0mb6pr6Wbk5W/kPP04oYDexrLexK5lGajJnnpYDU7vScTMIsKq7HTVAtPgedrqTkUU5i35+IIGLMbAyoPCN9f9gH8QGfchDQTLsBssgO8D+DtJAaUbaSN1NbSXBLc7O+E/v/bBurWwyn4sSSJTgNRwuRs/1DL9oZc4uJiFY/OL0zwTBQ6f5gfrSa37C651FXyUiyAM9eXWSbr/RGsYCSKeOeExAScVk+yjtZvMxgovjVnGCW8VcFlOCRHPEs8JpTBtv4bq9UlRyUBsBdgFKM3UoiblVV18iQspKxbYCySYgVWURlJ4kwxtVjbdG1M9L7Rn0XZvaOBpqbqHbjthNWE9Mgtv92cfj5b7NCVWjugYxAOILV10EKrUN7z1e1Y2p/HX2ZUjQnqO2HzDZj35gmMR9AmFrKY+rkUX47AdOVtF+bt1QbyXWxIFP9U8vrRVXNrX9Fm0x0TcZa7oCxr9y7+tTkl+cl5ErProfrEu1MWLysQO8bx0cdAD+DYKVbAX/cSNfQW/lnPS9Un5bkcH9j7DxOBNNwVm7YvgqvTp1k70vWA4ilTsp72XTHHpioOws/E2IQRZvSt4/JruRIJvmagUNH6rBlU3RqALHVp+LXoTe8l0zTtBAaPR6iEGjMCBJAymPKtzBK5TKMAIz66KFcWCMS7K1u38UPODC/sedC4FrSVHul1gwHsek1Oo+pG/pr/ArbLJH1uu+t1FjA7kvw8VFgqCbn+l4+a/2WM4QXQ12KawxTvK2yU1WRLO45xdH1nSD7ulkBOnOXjfuXJz6BZxk7Lia/AGIoJ4gjjSNMFZNJk0aZ40ck3EWcUWavA02lL2fIK1VMn6Up9PwoqLtP1MNOsc6vaaEo1rf433ufx2WnbJ2pK2aPgxujXCYJJtuLTR+RSDwiaVeHp7kN/vJOtVB04s+SUoXoLgITsWxig2PFL13nht7pmQXfO2inYFzwKWB9w6ZW1Atlqm5afG7LhcMuz73RFSBG/bYgZQZdiIWbdlStJOb6k1tSrjsn6PItMVPwrC+MYcezFU1ib8pVOOpAfTk48CGqywds6PKKhY1PV5SG92xbzkEZt/BDC5OxL8h18DPoETV/pNTmcCgOifdXCQXxJAy+DHV1WKEwAdjsCAGN8i5Uqn4BV5jor5P0Si4LYWjIaXwL4o1rMLEN4I9ebDV5kJq0eJOv7QIP6GEWkBooxg/QLJSntTBaO9KPgxm8eh/oPr3OASljjimueaBFMaa/4y/vyFs0u1BA8XGT6r8mNY8JQlcg0pY5lIUdgh1EHWji5ntFPAHUmSOzkMailcHJbXYe8vvb170C815XNuTWd0haAvB/JOuakrJaUwBDWx1Q0XeLHdgsx4qyH3quBCSI3dcnXi6RBSmAJYa+oqnE7sLoD8rLe5vXOcFGLK7cwyzqPNHyOXSVGxjUQH0GAAgEU8BpJKwL4bVTs3O4Hko2CXvGCwL5Hu0Bn1DBVxLBJBOLsf0VHlmHq653jUX6dWHMNQPp9xih2BkBIJQCakZs86avuqWSU+24ioDOKw1sHJmQ/0BludK7acsGHicgnroK/fKBGjpclOJ/21fcqH9piGQdh16gPDMxtIsNPUichLGd94tgC/JiQK/8rOzNEv0yg277YUntZXYNT9yZevmKvWhAIgVifYuPbiyCF+QeQE2tp9a9dQwkMseJj66cV+JuNoY4MH7HQxkMqDb2BYUYq/UFmU6q7UV8otjwd5fCFyi5ll++1ge8EkzXzozsc0XQPuHRQMMW5hC6SNdxoFE/PGrK/+Lyg3VyFaxKiEGgL8dFtpf9Gk1fJf3P+vTI64Hsga9jc9JO6N79kXXgUZ1dsoBGjlwi7Rn5Oin8coY3WfcejYHkwak3T97jPfFGURPFU+PW29vkiXDgZEmbv0gMGVfRefqAUy/8KpMYkfTlW/eR1+tngA9pmnnlIPUIB3xn6+0CYJtUQp82NUWPStPaaCm4hwZ3n13z3cnOOUS86JYC9vKfPq1Znfr2WqVMw2JmpUJ7Vhds0ah0/nvuyB3YgNQ+3g8kj6Y7hQSj9dwUkd0uBJ8oYgX2I5rwlAz3+1YtK+GDJnMJmaX1uxnWQQXYKoeH+9GzpYY9fCFNVbJ1v8+Cupt4Byudq4FvBoEW4Aw4IK6gpupNCuweVSsFuWiPMiSteIN4XrTuNR8dYwayvTaSLHFQc9tVzln5dwVTa+/Zao2cJK+P9dwoIwd8GQcEoo1fg9uqaUmCJsJ+uY7HQ741n8pgjiwEjQTIzv4GSjyedF5EIQF40JWNS1S6yGv85E9KwLUU0uVce7sc9j+N3BXf88M8fyMAnNAwbjjdCSG8bR3v4iCrLuXkr0AMBRe3cLIApY0yA4QNLvhYAlkk/DM223YJKGcZEdnQ+23JWNG1NQLl+e+Zrxf0+0z9+YGMv0I2JIUOCI0jxamfCoaSa69lkRaugEAuEn9NOoZrL6ii4dNXBVo91sgS/Oc9zz9cm8zy49UOGOypMgI9ft5w0PtShUyGHzvyn+7C8zbXXtwqzyukXyuVclfbHX7SBup3HbgbkbMaktakiFQ75hldB+BWgK3FgJVL098KlzuNksWqSQoMvvTfKQZw7mBdDNGdEdEfFf5mMr9iX1Wl0UIP9mmDFnRd28SonoctWJSLZXMlVEy1bbSNA+jk7UAHfMWai8ttrovbSFHSB3/xAmVZ7JF04OtrDWWYB+dZq01shiLdgbFUUxJdpbw85ccfhifnVmutnLk6RxrjHiUsSDLAAaPbPAYL9jD7pB5+qnqIZveyeU9PYWCPQKcSXW9N+duI8J42aRM/PR8vXK/6NJruIAVrUHlkvzb1PEO1xPKScrbae9rpzLKO/8CpSB4M7Ey3hqRvt2qfaxu6jWzGTpJaZ03VJyULhy6QuOacbYdsptu9P9nvwoolNYYR40AORoDU1oYHkArD7mIsFe22al+yQkhVrudSBCHasgO447SCGStspTBoOC6uS98SgVcJS+gXbTN9PjOpBhBrMyqr5BtPJCMMaWbFUppwflPgFVckPAZc0bM2gHfpfmbU0DBk03+hOu+SzPJKJGKBXGcZwZaouIAqU0cpU+aiWz3wBYResevesIND6tgMFNRHh4Rg1MxMlM2A1LMJ0ce1cLZkvx/3wotEMholzoMOtR/y9Ji3IDnBomX7TpUHnDlbmInP32BBnnHBaosKxh8JJgv/sdq/b7UVRaXAIjb5NqefgLqTl45mskRrVcySPRxp+MYhilUwyCuBZUVq+v9ls/yP6Npr0T5NS5lWw/YjLPa7/QmDpbptkacP+DHuM5m5oe8bEVD7KIyv49cjlZkr/0l5rLdQTFT62Y67uDJceMuFAly0fcAihYKg+dD7HZsv0lzTbqw4yJVDR/NOyaVT11DcqFVuhLYxblIBgHxgba35LMxR2Vr9O3GeivWbLJx50vy9DzlRRxSN+IOubHyOYYhiXbIGS3unqOmdLXsYddWnYh6I1tT0POqSQ95Vos2NMRzChxk8Corkuo+Y2k/4HT6u5Ggs583TMNOSBURLQcgpuc5l+oQYtJ7Q3jXyGtua92YtrhSMQySykNvdO2MEcTR+l3Lr0TEAyqt5pO/7qgJqF8QS83/VCoh8AoL8FgeQtKmv3bt+Xprs8x0Tj0qE/l+7BDK8yqTDr/IhSvUtn1jErqCmMhHq9rXmVK68UPuCXD8UsM8+wG5x4PYKsK6OUpBWBCnxu7MjKFfXn0UP+P6+G5EqkQqQdrCwNWYABPyRDyVlItE6x4ICTYZHXPd4xR1ZkCCW6WMY0PaBxTPddjJho87ia4uwaYOxhApojCPHf2xRDdM1RmFwxjFi57nN8tgXOgW3d86w0Qg2yMNwkgCe1TEPFB11jxoPUpp80xhnjKUrRk85/duD+MChXARB5Wp8P6y37oSyltVFkuHiGIuVRYYcg2zkBjvPp4qKjOZYWbPIFNp2ApYC8xM03oX9TjWxF+yly901NKi5wr4MDyyG7ib6/h4uvdfXz3BBuaW16hB4+75R8MbxExDKAoQ6RdCZvlBRxWpkdG1XqJFkL+UBjKq6OXCe/E1lvK4SgicTJ8jEL3/eQc7PKuZx1JWmAXPXaMW4mkMwx0hWa/Xn2ZBrp+V3emcdOBI0xbFrbheJV5U83Cy9ico+gxMFzxTcSddoTqfo7p+angANRR3VfaDuX3ryhROB9ZBLtrOKsou+D/n3ZrLR2kSdlW3og1kGrH/HyWeeuvfWaIb+CnYhveYj1Sc0dAWurQlaXbBK5aE3MxKN4rbLpeJ0ChYlYMBqKXFEJ89HtwgVymmuMm3Qx+BRH63DQveX55V8VrEuY5K98g9BqqV5YQ/0KG25r/ny7OIj6FcElmq+YKCBVQxGVMhSWT9WTYg2d62Bh0sTvUyjyIOo/Hai3ByNminza5WBXCRn6MaXJHkqbMPnN7uOq3cjIvAh8Nmqbsp2aJxKEZg7NlWHydAKOp1H/o7k6M4dcRiJHB0hQaEvUkFEgtOqO2dEjwJv/lEU+Iqew3qI1lrhnHHOuOxascGs/7G0qOB6oVaDmze/7x8kraa8eu595klo1ya5RKtQsuPXU+KU339lnk/DL34WxlAsVtowO6XEdkxCU+nMQfn5nOBpgOeAYblJyyAnkY8CndAeAZk+9Esp6zh1rS7RcW8bv+ov8DUhQjacWBmQeayLL6LOy1/e+uI3rFI3/0vUioBmLbvtze0+nD1bcfSzil5ZihPwPosfWKvPK/DEYH2QR744ZKWoNXKebR87zl2xRG7ZQIizZk6Jl6xu4m4nMfsy2eg4H2KSlYuMpoOB5ZtGX3BdGDcpveIQ5Ffe+8iIyjMlh+/pdYmaj3nUDWlAGLGHwwL8sjNddkgcfsdg0529OLc3npUYYULTzIdTbEPKnqa8Y3gGe4lbTMH5Q6+VNzIlxNgsY/JYXF4LtCPSnK7NVkg8JO4XKAVjgbZyME4gdFBD9Ep9Xq0yVfyo4IOmMQ5RxnOb+x88BD4U+SBvDHs+AjR9FqEuaA9o/W0mY3fk7PaJ+k+u8lV/rXYjiM0ryL55UuRORBsvJihDmOgydoNwl0mg1azUe+OQMtALgN52qIjazaKI4k/mIhT87idKWcsbOgo+3oet9OfIEl4nBkQ8KQiq09x1SCo6fn086bTDuWL8nWg9dUXemcQI85rc4baU4aI7big9vELm4brpIE3ye29Hx0W3GOQmpryLTiSC4H00KVfDC3l2Wkp1n0Z7bRhya48gVXUVpDe1tjqN30NnkF0hvakJ4P38WYK9nM/I1+aS2URoyig1lOzI/E5LMmypQQahGeVjn9dE7iwsUrdcrHXozlqmkpuwDGx3r9Lfhp/Gx3pzyqBSaLusxYVGkv2m6S5cshuXofW/8+BN6X2yJnCw8abL9PbcqNKsGUfAV8CDrBkpO6/a8ME0LXbViqTZFWhNKGFJ/GUTE09lcSAdxvdpfGAJqTTGmDOBZ4ZUtzNyRjNcZEQ9D7n9Q3At5Ktv1xN9QG+Qg/zQ+Q7RRRww0HsGXdz8Fhr1MXEdqMcPmsr5NsUSNJK71t/apdG916dpN2LTWWLEjj5Bsu+S2Ij68lUDiMCBG4K9O9d/a8YmBuAZZzJG8dAZhmsIilZnfZopOKV4BrtGP966tnfkGijWkesU2kMiyPAd3zqen02eRZLGkmRTDm1wiMBIyDQA89qi9mpC/n+cc8efbZtdZXm23u3aeKVwtMhc6intvA2QJVbxxdKRQ46BRONc2rwv/ZCcyUtnrB6lOzrAI4AIHaOnWkLXM3Y+t6EYUrFpfOHTIKgOPkr+wQpYB2aP74rKFHZMEL2+SSlhYm2Nsph65ax0qns3KJOJELRBy5frsS41Xx7scEa400wq2M2042eKpwsP67E45BCdPllB/uRxQ0+gNM1bfytRMNSml/Jp4dep49LIECPSPB9s7jE+YV4aQDxBTibjqURRBm/AVSreRrrdblfr9PGE2nvdAIi+JlOs6mT79M3c1MIhPgIN6Ju+DEaqGlhWHWu/O3dNGCPhBpkSzy8c1+jpt6wAGnHuY/fN8ppAnNrjSVlFdYCD2eB3fqSR0dnVoHhW5tyuNkB4ZfG2XkJbYifbtnLXZzKyOvEZhLyTFIfi9XJA7xxr5gah5ahYcbgbKBBnRSKO1PtnYZw9lw/VaC7EmZNlSn51OetP+HVGvkHqg4Uy+4C8mhoTm5kvwH+SU7H4cRS4orDZ5TA0CpVVCvctq0KEwOdFeGLBDAJ11nViBkAV1yyql17VbFYGEfhuddwxfUE7NYClxhhAIjAprVlozpPkLGahXjgX4yEFCVlhqKgpwLLXjb35LqAU74qIZNWA45UNMLtMj7h1nGFxnGVT/2Trd/xKfjPUYMI96sD050ZUcKYVl4WmGPMR0e2J9DEaBfKE5QGz3MQ5a8UvDuPVVL2Bn93pUmBQV3d0mP9rGb2M/Y1BZ6wiCKeVQF7D6FKYvFu44J5o2Fg0gykDLOB62hFWT8HM1jFtog5bY7fP7E55dTOWjWJeBWoK/HbUNyN+CHQ1HxJjuTeNUYjM7AKu3tbLDkLuoo8mLbHmfIi4OPGQ/doVzs/soOscI+ZA0kiCIpP4hnxPAKUlFVdJgQnxym19OY49eooIhIkOecEMEk84tXz844x6ouKlGYFmBBboiyc/NEA2vDsyimqAoj/ErVd3Q3pXZpnhd4J1+6uToyUxjZfDsYraZVYJV7PlgVFUwKwhGBAY/G1RLx18lU5HJi6ixb7PVc7q0jI0GTZjcksl2NUG7jP0IgXhab1dSySkBRguZG4NUKcpj/tplNY1ef9Kakd4N7HyGQD3128STLeIAmuNqIW0GB3LgDXKsVmlP+97tkkm+mhWHBqV4kCB7zba9XBTjMSbKq//SnMT5zVuZeeZotGnaCQgvfb1Cmps5+eZRwKdATohdFC3MH0H9qm4uph4xFzL10aLdKEIwJS1/a8iV2Ri9yGgie6pGet1t4eDwdfXFJc1iHd/LtedQTKw3nQFBNBnJwdjCpjzBNNC2wBf80fo2ZNkJWa2vQ2HLccCEl2WO3v2aGcRWonWG33FdPAVABajYdpRWw9zOx7acEx+3gQ9wEn4EQJmt+q4s/vNaEkOzkUboC+wHpkKfbIHBfn1uPyoxmPWlVqrpFC46WaZUQNDOKZmyll3Q0BBey6y/dh2ECee/thGe0lb8k6xGWzGyp0qabgcIaY2iYW4QLX6hXrGDzrshzp0+i3YbCJTizSx8xQM74plPzeHjwijzsQTP2zIpvxmSwa0fYc+xRBRF9CWWsHKd8aluW2VvxAHrlmbSszmXFLx90uEaY3GkwX/xKUYc5vOdZBJOdGZJTuzsUeEmZ1Fy52aMRcTdLCDqj5tQNlZXKzf4Zj/ASF2gEZRDS1a0HHZ1FwZfJgXbg5Hre3VnSABMAGHfQ2CPom2LA5706WWWrcs0JbJr/f4hOIxDbfuAq0ZEQ7cG1QS/VUg/LDEz0eD+eTpEms2E3XUxadGSLZUoc/j2KVYumZuKkF80A1DLtx2/QFmOjdYRx+Y9Dv3O7Pkbyu5T5Y90m4Q/hqw+DsVxJMGblj9lJD9MnxcJVynwO2fBSXQ6IftpWyM+e7f1vVjnFB3qPMZZP/BNoMq5ZXMsXxBrPGYK2GsDDSEojknFpvD5/cYQjhzaDdDJVvN/nFKwAANCzVX1jGzbW+Wk5KHH7kKGfiYmrur6snMjZxBBcd2SuMw9jpi09iwZLEysL+VzS5h0W/4tRYt6j76jXYYdf8fXa5alJvDRpc67bGO5INS4w9Pvzqug8wLoYl97beXB00gFP/g7nhcJfTi9IhBtvvpiepgIaGQoShS09KVCeI9wkpxcbhxpWD9Mlfum09Ye+AIb0mYq49gDMv8FrZM+SrOveoOL4h5gKs7e2fHydzYi+/S9Berrmy62aOeNuz5OUvv4VOlCXQ4q+Jh12GagI8qdrn5D770ZOA8+9fZBLnq8Prm+MWC0hC5ose+Go23PsVNSUZN91KDeaDfFVfojG1CqHhd0YEVn46aacK+yH1P3umtklgs72r0MUHLYJ4GP0q/uxWyrw+rcNTWk43clrcmnBoGs95eBP7yuw6EbaVjL6HH48q+Ik8EYHWxZtCGNVGl0nCS1PpI1jRzlcCFJQHjlpHtRaiEKayqJ2NtGnLlKWSI5ph3A+kXgzdI6Vu3JbxHQoj/DTmY34lHdVA7V/dR+UkGGaIuyiExacJgU0BbpX/Fo71dFuj7cOb0VnmMnXomzfM2LemWDbpQ9aEbFhj8Wlg6G0LUM2EX7UMLlMWA6VJ3g8j+YXepKo5gJ+lS3lX94EMCeGAoMVT6bZCuWNtuxpBo8evsksDx1+aendv8FjYOO/WdFB19On1iXG/IpIlinFaL3rZ+47C6ANwMzWP96TrSljAP8E8j6o5+bULOYQ2aJuPJYRiphvZYc5TvtAc4blK0QRGvk2DVMdfxIoBwS7pNzFoo571P4Nx8a1EFRSdXRMxfnioux8F112ctWUS8Hgj6UjLzCZxqGAQF/C36SbNs5yahtZtLTZyNH9PguAXgHBjD2INS7McjjvwNqzGzmtp+C/+dV96vPyF1VNHtCP+9BpWTn+WFwRaBFHtsa3MMcUiqBlgDVG6PnbLZno4v8KhZqfrzKAyu6j/nIcIhOASLCMM1cTGas4uOeGawYZ36zDZXRo0ov9/ghmMvOT1hW94gRof4U3TM8gp6jo/nrgvawrdwDNX/EXXPl37Wx3g0EQBQzYFKUwCTpG0amxS2sDZXDeBG6Ku6OF51cW2Js+wW7pU72UMuRk4I+f1nbZr7cGI7FDDWLA8XCH3ys7xqTdRn8EbCKrb9KgrVk7S1MZaf0I1atz1DqoZRU1NrGuy8bmruQn+eqUs6hwrlSd2rfWLC7ObrLAxEO2c0VCzEOBkLJA5gFKOaAPN26x9kUDsQNCQpDu18H5kEQMUJbg7AV5rai5Naw1AR7c1GSFw/u7gPJIE32Td2r40j7X8mRjSeJZJTHS/0b3VWJwj53mm8LyMxd+vLSyVTG7XrF2AWGJ93S6w+xwfVflEYlfe84etAu/Ju8DabkEN6Nn098mAII4liUYYvDlXvpsAyv91xMwu7fvQT2MAW+qRY2O7cUlitQTtaezTmqJIVwsD2+Yubwu2FnjyNe7R2TBKTlunNj68jfWyvxxEcT3j3Wxq66RGl6FZfK1dnK0AK35/tmk+xaz9w4M+/t+0BHGjiZNlqUYFuU4b6JZ8kvPYUL5s2oQtcrhbpWOK/icBJ7Xp/6LdE4AzIpgSyuPCdXMMNE9Y+YHyIMvH/GI7Bq9WbTxCKVayxp3KTYIeGOjlx0ioaMZw6c9xXfBd+tMi+RuE8LA7ay6s7vY4a9607FEnsX5BiXYsM0vsEX/C53hpvtqPuaOiRK9/N5HD0nC9fBrDFEQsrFUZ6Fpxvk31hjWnKCB+TJgfgGdswicmSmr4Enf/5k77KWVhuf4dx1s22z621+EET0uaQpizx2LjGkGrMc5Gmou93NzpAQf50dHPkXJou/eX6lRnZAbCwdaowkdKglU49vmjGgOrdwmvq0LZ3AXQWl8zIhQRytl3yS6HZNRDulVRMdjBjKGX9WMTg+yyDn6FLgEmgrzke1DSTTe7q/z6qQ/tTxmgxQIOkiJa4JY/cThQ9Vc+agLrCYFuPpu7S55A/TuzToAmnhSPfQNn+p2CWzDjTazh9CYCMQ/jM6nZp/O3UdPp78OvyopDp9G5LFbbLuCt8/XIQ6x682R3dltFJBpZDXOfuXodkmECqsmAwev/BdP8ID9QJ4JZl/4da+6JTReaNLObQuIsvN+NpVqjco7sY9wYQOlDb4AmTAp5TCc/0Nd27jPEHSswCDmLFU/s2RImMTUvyOt/FhtDKUfXrDGscvnQ7iXv/32z/I6KIrIi7rESlwuZefHbxf6Kf5UKPBDWphgfATADACfcO+SCozpL9Y0PBs3u6v1XXPT1iagbs+B7nE3aOwVdGMuqlBGiqlwIh9kZ8osKok+cFOAf46Y+ZFL+6+HsSth/VT1mjNL2KA1D8hAjTRYbC88h/GzNUrZTdr4UywbVNMOF0GqjF9I3Q9ALLv0lusxaCx/Oqwzaq2utE9q6clQNwPNYB6eQNIIiXNoC3s3WiNud11SkP6RT0j1cPil8hDgEX6rvvR3cquZXdPpu6gx/qKusnsj0YVUqmidMngBxVvjnMXCYDvZtffkYgZUHcwGLnx7rlM1sGx5raIgQ82Z8HKs4Bhcx2SN5hlzn3K0ZI6bO+WvdSFiNTkeyS0GX6eI0OC6EzbSj4rRF0tG46U1eQm/9SnR/f92fvXNsGqL0XlS3ihGLB8adFqOLK0swIM/jVhMpjNsmbIxs93gSqZpycAQt29YL1zPE9rYLUaoxtEZM7JDUdFvFkXecMp56SssiFPmWaneLCU6A5MoAgU+mHqCJsGylRt8Xu4/iEaUA4LxbaI//tNSBa7VyKpta35Q9bQNPr6V0w2STh2mm2/YoGYJ/MrJwmVWG+WCQfImQtuuWooGIUsdm+yxWkDfI5P9TClmPGvQap2BGzWTPNNAnfV000lnJT8FWrVgxuyLmQRqXFzZTHwci06nBvviLiMvr5/AvLhTZUVCikCntcavuX/FwKpp8DwJz+PlteDG+CT7hAKBUUoQT6fYxDC5CohSddgh48gBWLAC33CmOsUk+MxpakF4wOEaq2E5pM4++vXBKgt0xKLS48yl4fhxT531MmCVWHJXCavd0pIH9Xop9dKN/yT6zpei3aZIZN82T4BvnEWApAjEuGQln3Az6gxsdfNf1SD+LDPBhDCmOMo5ficKhZ7sWQjY0yl76lBCdAy4dg5dVs6pKeCTyJM6wVpSe1t2e+06JJKe3f9atXUjpQbLHNn1aCqLrmlE44t6y9C9Aafs1MqOY0CZfgpm9TP2eiWUlVtTJQmQFkeX3tuyx2slf5H8TiAsmIgKjkItAzhAByjDTmiBmHbBpU+0VpADswUKzoTcWpLKPeHuGDQ1XvGilF0/wd+U9Ki2NKNyxwyCsStgTkMNqyPRqAjngZTcUhgIu00zW2pNnzH7yMWcLxzyNHDIYsP/Xz1cd5rZ22+KXIL/3lyg1ELrAaQnxajwd1Vz7XABaJd43cSEnuKeoepjUWlmYJY9IKm2MuJx1386UNJkl/TcXMtiTEfi9cnUKCTUgkVP2+LpnIBUrAF5coSPH5ueeGAvD0nTU4Jg7IWpoyXqjjy+LitPdJZIY4l03r6tstOoLThdLRBF52JHc8NhDuXqz2GAqc0qKCNZIXXU7pN61vPRfhES8Z8FMF8QWc38EOCLaw6utHFsAb3DK/fwL7xWLlK9SNg+yLHlGEPxvLeA9ArFS1009ot34FdqjsaqCoNhimqyBhc7kfFicUMY8EysIHCDDWWKTxDHs7gZ2FDrRiYpq6tXUxHMTSrMZjpCJ1tOQ//7aEURmz5rHwcMqICcawj2Ws2tuR1o+jucW/qIq40yHALIaMAuQhlbsw+9yAemoNh3G0WlaqD0vldr3BKR+wSKjZ4AYs3DmnJq5jlfizCaCUZvHqQC44hkMWZMVpiVwwvpKlq6sK0pOGwUxUCGj42XIcHn8JYv/N+1HO3MY8n1CDIvWWGdOpQRO9+Sp4o/d21+rQapQT3iDIbC8hqDrAp8C4jivYixTDYKune+TkwXP+T2KuvT9OYDqjjvQ48pkvopMwogM+lEYFH7Ta7QO6Nwa6WWsfIICTvYaX0Hcv0y9FgSvtYGRElpf905AzUQ/7FqU50jfu6BMasYDQzO4wZmhdYNXJeMxF72pt/NHgFt0BobalMthSQf0kpnFA/oeBOmDH07Xwi1+cbnIa4DSSqavlVA0KHnKMTQntTkgiTXzB2Ql3iNEtjVEk15Y0MYJ/i+14tbmOPmMB0LDUSEEWOJ1wmXRLnlH4T8qVl2manfbeCp5p3l29e/7xmUzmYrAdZ7BUVMjTWt0++c1ODIPayPga6/MkjGw6dquZHX4TIGYwAql5S4G/LYtcsZ8BmViJCOYmolwLsyC/EJenVu9g5Tg290LK7IeimWmNfQJ9DJobOYy+0SRvXaoqoy+wTVs7MiDn8p5LotTnsjtLWFS7kedQ+tXflSbm8AgcSdJw2faSQCsX0OPAqQlvBcMI+N0NYlqti4ryJXHY3b5t3PUVWX+0xgVsXG75ks+dXIohEY5CMuRMNsSVtloDG96zOkdmL0+b2IpMhUhjVzY0yKEyDXTf9szgzmhMDXUgfUQuJ2OioNuIqa9e40FMSrY+QqtWnxq7+1f1BLhdggMc0L0Ihe+v7a57vMp6LOYlSuFwEIfT2oKQsMI09cw2BUQ8SxHiXh+nciH7ACHuEwqgxVB2bJ1z6lCL8kS9pktQy4bzNPstdV+VHF+g41GdA971z/pHlKb4xvqYjsTaeip6Kc8IS/pUjfnA4whvokNGsVPU0KkxviWzS+BnIe+NyZoEreuoGXvHulGu8tFlVIz63LKsLd35eioIt6tMehDdkSKBnTvgpQR8mRTwityWpHjE8jb3x3fnmSn1mlz0/EpQ7lmwTEco2Bo1xc0PGsn6Z9Qz6FmzayOqmzUa1J0L+sAgm+S4tgRAFE7PwN/PH07EmhKj6rI95+Z+FrNaJMs0+9kjgpOlHhjtLdTO2gk7TG6MIn9fh98v79IB6UmvZITLsXRRI3jTWuTUxTBpZxMiYGVHtiCD+c2zfQVTKuPC8RSjATWpAU0FyW0ny4OmeT7MtDQ6IafyWXm8FaPOOODSzk0LrEl+LS4nwGGkiNpj1FRQXKgyaC0ts9CBcDNAxH9y/F2slWyRJjn2RgxS+vgNWHHsbP5h9JDwKqHCAnFYzMbqYlL4adW22eIxruNvill3sQTiq9ZTFznFMy9F0181efaM4a/lcn38uHCLwGqkuibEn2dJxE011twuZSyZNO9CQMv+2WSVX4YzUMe84HC4mRWkndbTm9hFWYgF4Z3mvnI/USX5yk9GP2t3J2OBD85W2BSL68bcaSk+n2UJebKTl/yJXMtzMeuo6hwKeXyBZyK613GAytoKMBRNLVGpvrCMxg8I1u1rLh7pquLNxxHreCRaWF+dPxhaBvNjzvkuaPRGTWNs04pMwDsOz1aW/WtgbN1MPU52UGpfFJngYmmIz1X/Wapb7h15xsDnkg2LHvNp5aTsIQ6MHrMoccWVY3uPw9GfKrLdj6MmJ2FspQBjdKR0DwvrYjveCdtbLuTcCt0fSg56REz3WeDgHhyiOn7QRRLHWbVO6r0+RxUQZufebbll+RuN4xX9AK5jRXRxFrsGbjvgpejf2H8TcOYaIz4GunZ4OGz+SqeDHW2mFI8NSn8v1jEuLYAVRdPLHHPmPbCw7UocFBiHACTWzV9uVxtl+6ZyUwWDaMXgZFGYZ7rsy2BJ7uLjdQT/t8OOMQ0Gzn6ZMeozo3hI1fPjTYimVmLhSn9BoB/XXDBF1sohBYBkyTb8mnZt8NYDZS0aHr2Hc6F7QNOSaxMMrePW6m/9woeXUe9TITWbiBXE0tpbdABWkqnjF/Nu55PKIJ/LGQ21u0Ay2/qLc19jaGRDjvUDoBAOdiTSQzTyIDhOvCehc89iyrGWHnFW7sebyofS9WHu+OaiHKGUZmvoERglbN3VojiqBjV96O5nEkbPG34vteOJePT82+wKUSWPGiNcQjZEIw7pwSM4rzkRYRP1dzs0PpTjoFfN5pInXBre1+pKIKDTsoFgQQFXYMyNSu8dVyITLIbc27ySdrjjITfHsPV9OL4bTg3jiSC1pzOs4XAzIg3iDDi2Xla4M57Y+nKrYJYgWSxGau+g3w7pdMJ3dhY5erE/nodPsoNkCG5e8ryJUNUsTSNPpvMZ1upHO/gzHYI6SPlDv/p6MO5kOYfwsJI392gaUjxgajmIMw716sVENcXQOGZNBxhD0CvtGNPAH7OlEqIof5NH41VoBhEHhS+Lsz6SnbAYSt7PMAv6WdOsVXH+JE/5x57A9Fg17u5YB0tR7N3znGPfvWEn4xifLJOMTgTiplxmZs3bSdnysfPmtgV427c5/pb0gGkeRklnDV1qF3pY97vjGQtF8VCn8PquLz7EwNwmt6D73juiYkasaUHFZgHTMqCB0YEfjEpMEFBjLIUlMNe5zoH24xTYpJqT+ZGJj3HWjv42AZOB+Y/VFpHMYmzL8almkO69Ii2/KizpF7aAYgpcOYNMv+/6Y0lxSW+PEQ9HuRBizWjfpYleP4KsrxySZJ3Ms5tu0VLzMAG0blOIDxPpiPP+IG3fcSj5BVw0bpc5UdXBs2/rgHZqtrxNazMN5Wm2NHUjBL99ZtyBoxHBX3vsfz1Oo5bxxmehg+6fA7/VG8+C/K8XBue2M6h7fa35v8Ct0pe81M0fXJj0o9fiUk1/HQBplU6JB0AbBiRAiTobhexgWd4xoQ4fDlHkOXYZV0o8287PGPDCwA4Kom9LNpAgk8LPn1c7t72FXEzlTa0WJOuDhAVoYSDENs/EnbVDw8Kd9XBR/agWyakqbglQS0j76senNUl0307J5fu3DfnXwyt6TkmBfX5z6jchSvB8ZhDU6NVLqX8uMcY/HBRdK8vMOHaY+E7ouKe1qKC1QS0tmIA3bqGW3d2h5w2CwMkW3yGv3x1XIAMxXECw8eqUmQ/rLnGz3eTPt0/HyDDhxFKKkbTphFCFIWUGLiwyC2Vi+s9UxlCIzEkbUn2k8ti+FThJgE3KqGeY3b4YQ6RFgeCDYIndkd/QtRflmkO8FFfUzYBX3IED0hwwkiiEIM02Oi14Eu2mnH5G9lTHThMfRXuShE8Z1sAhojJpw4vJtW+xKysnVOtBcqh5TnH+xiF1cDHU3iHr2gQneaGpkSzjqyyPR5o4Zvfibf7Mi19Mje6xsOFinVfLOtx/+zocZoKnvq5sEMDG2EBWw1HCIw8JhUbGzL0lk5DmrQd/s1wKM1WBpyddA7+91/UFiJEeP6futPse2Dr+zWrO25hz1bwM+/KyAWnoDbE9sBDwWOWslOKlJ5SvxSRYeWPcT9dF+XChsjOwlXDWgC5Eax/FGuuEdr9HXZS3imaE3uIi/U68npkGw9KXsK66JJkvJRvsVRxJq05VRDZanezP+60xiEyTgaoQ39dNEMZ7Odvqw6fTJPuld9pm6GCpM4c0VqDCiniRW+Hi2/+SzZORa7WkBwptg47660sHIdEiYIPC3zzOS7yxXANaiqFJCcCArxDonMeKT5ILpNEvLuYEE656v0fUPUsw4uxRfUrFlikCm0QEENHJsIuEzWWKIqomoSIN/Xfj9tiTFQvARuK9IZJ/+6m1qwzNr3WrK9BMY0g104gMDqnAHgFVUACzvs9TfXe/wdBGbZcCb+3STEh6i7VwZhGCNKSK7R0MlsJVCYr3Ij/0CQr6JECatRNOOGq0pESfLWaVI/y1yagJv8wRdAU6ToExsWCM+ZylnM8NuXFbU45Q8UAnLtH/6HkAidGy5KuPo5LwA+3HlrEZNdIMSboTK9qVquJUWERTQKUN6b7gDA3lmSxa678a0LKHwbhcsruVJna+GJcYdYs8PzDHU7PmkueOBmo2xc1jaWEFjCD2xERu3gugxSwZzWp8wY44H41tl/j5xOfDe4RLtF2dQzW3na/xU78iBqf4C6jpURpMyWop/Mp16BI0MSxFg1d2z72SO3lVBdllvC6gKt62oydRmNsUwZLiaNpSxr2Kl2fv8UziUsf5xrMj8dzG2kzG80Rp1ZwLlX1tT/BXg9SVLYs3/SSCMhGaCr6JM1Nq5idsa12WiTVzRSu67O/aBawhfipmS3Um2vPa0kcmJTINjBQdIIAKB/wPu3iBJJit4vbo+wLJ+ryQAmzUdG3GUOv7YLWSe9V/8M8HMyrrNVlp14Znz8GDiV7QvwH+EogmT/04WL+hq4q7NomRuC649wYyTB6y9xu6oi82w27uowDMGu+09oKrGKO0XDpXjMuBg6fsBbsUKihK/8mMM1RJR/hnrCxUZ8cYuuQNVfvmFdEcGsL/8tP5b22bhh8OBvXIhSTWedkLgEhX028jEm8jwYkXKmTo9LJX6u+S/DGBGK8/56BGsaZDDZ9DlAy0IuT+f/m8/ZaITsgj2kpYVXDPe6V+U1K8jMKOclemJNuwtsAt2lKNbOXxaB0+UYtU+Bj8Ro2UlGyvncmDHt6qtaZ2FdVbr2Bz0zArdVqU3ff+xGUb7rX9Gwp/wm7Tsd7DicwglkCe+/xXqLIUMCOZLeX9AzRlIBE7lHVWZaNTt9RQkS7kzWlVCW66wX6/WQeuNR9e18oppy7g1E3KTVN60E9t4xO46JKGFXjqnEBWXP3O2kqLav0/nnsVLFttUI47J2Cdu2g2oTiluC2gCnlopWHFwfCDsWFSLr2n2/qvQ13CWQhTsIT4KLpZIOk0dZZBr0CwiBPjFwOEKcJBSfvQWS9bI2Q2V68G8Vcum1SUGgw4/19EXjATMW7F+qo9jqCk3wLilD7wj3EXvCCpbkjexOsvlSQpsKFCyRioNW6LdgdHWm3eUJFGJLrSF/8BqWSD189TqL3cMF1TlN1YfAsUWVTGxKeJ/YSgv+60U4pIaDZsPcAlXyMFLpEKInqWR+crFkaaEEDZSn5knBOIY2KLCgtCc5qRGCJaHwkJ2TJObgboAC8zsDQe4XxJCStRTtWKqmFipTwt8BRb1mV9yseHnHYmMq9aXtoISdppOGJ+sjE5/TJc9yhJBo7XbbAA2qVR2AePpgRUNuVE5U0Ji1ecUsQz+f5PQeVAKlapXcga4MoccYUvO/Rbl5nl00Z4M2ehd2qbQF+WJOqu+oLfU/Q7hx5BFFUbEnfwW/jqC1TEsr1dF4PxPhJ01cQUSBBSAFpTxS3rAUXnKbt3P2NQ2IP5iQt1Z6w/MHBWq4hAam/YuRmXi/B96GSCObKQ+BkpbUF9R7uBi84/L2vlaipZyZGw/hTQDdERXMfrQ5/s6b/RalcwrSyEJGgCkxGfw6F2VE28kJuE5AS/pZpc2Sc+r2b5fzd3u4LUmTCI1zmjwgjPWZoYlgERDo6wap3lL0O7S6lGWMHo9xsNGkNvrz/v50YygJl9J38kQI/NoXyHckZ9/cwkREKUYRjwVsIPetAdgvgGUAPKllimpQ2RZju7VlIjHrGDbPtb5qVVh86UejHVMUbmrRHXCVu+DZFzC/fbjOgJHOK64N9od3jp+/hmnc/7wCATiUDP11MI7/++gpQQ/C3nlM/wyxskUXB+WgnhPdxAsWtl9DDarpdk+UnmKUX6yIhBgHOlzKBKs2doNdh4tUMl5HoplSxGaYuQeyHG98fzJggL5tKrpSwJk/DTC1+gAA4H5PaF3OOBltww/u8lfyBbuVfYcNy4BfknaojrypGRu5CGRo+Mu8fYzJR/O3MkGayhNli+9E0jozbvaXzNJXWZ3QQ0uN0HAHdgYV0quyxVAX68cTXKwgkKkwgcV5wLZj3D1c0kPCv4styZ1WxSQXtGJb7avd+ZiG05RAX8vLcwUHUW4imwDl5v99H5ZppOUlnxAKvm/vDJ3dO3YEX3K5RVHKrNELrH7GgItZ4R22z2TFkCX3EsCmy677bmhGIYkcHsKt4RBNM5kdDsA3NoNRP077Zqacytp3o/en1neju3Dya8lJ+fZlshGbfChfhiP+a/vzj/ube3Kt/h31415TBu8ob98817oY/UwVAACVsN8VoR6g1EPyK7s/lhw+8SXVmFCyh+zfniq+Zx5afznqIvUpltVvxlZ9iluWLewzLrkdpCBSnioWA13i5mXyhak/SGe+VGsavHeaS1k2Gjo7E+/mBJiEN+PzxgNHfqOwdIuTVwx3Ya4gQLjyFP39YfYhuOH+8k/V+twp5YKF0tYXSiIgyMCmiZlvPWNzghtzYdTXpw3cvLpp87lXr9RnZs53VpqtFab5Gka+A1KlUZyf+UWn6hXtY4xpOGOw3pMIUJ8I6qZzKXwmTn/pUgWZrByILSIP5NqoiQtkYxaNxcbMgFqWip5aYI9PefnGj37XQE7ixBOkDLFckXD6cZ8IEABYpll9GRkRA2IsFwhIb5wUJ01sXbTIkHmBEo5U2jLQbK9l/40lf33YXO/NYz4UKR/rcNpnrWZ84Qn7zaYaFtsTVhovOUT64kpW419cS4YHvP9z6F6IzKFvTFxY044vqoyim8tU4Lc7Up557sPZYrtN8GpgvtOBG4CTuxGIx8RUeSzvZWHbJRpyHzbsDJmQ5ccgtnelnNykItWYKD+pmB20zWDCJpo7GMxZopiwEK7tz5ExLwp9jFWyf+cdAdWxK3QhCezFfv9h3F5ASaf+d2wXNhnh6UAMrVbG2EK4pybl991RxcNbtCAF7AZv1vL0BqHUhZR+sxe4edfdJKHXHsvc1xmoAuFfuZFUBmkLAI+AHLBu3hzYdKykjAmF4eQ79jfHnlNJKrQJd5dE+e+fdadwBCKKT/k9MAjbWvj9q1bvgxnPUqMKxt2DRdJout5rAmmHWCv78uZKHncd8V+fqiNYk8LApch4f+OvOgVru9pVBGWASZ9vPXpDJxj+U/7u86P+hITXKtzRb5RAW9PiD/GhH1mq5B8wTBGX8Ug5RCf5jx572iwWnhUqcAsyNI2CE11FwCA6XEQ0I/7Iks8Fw9lSQsFNtspB4qCgM4z3yrkyIBoHfXvoA1fFApmKyfauTXdrSELxWIpcMJ1DdhCAOJoti6F9dBYY5TZcGH/+rObi/c0GPFib+qKJryDfmW5feaanODZUX4c4Zu6RgVI1OpfDm+Ef1ItjDddWXDS0oOXVg8xKrImPWU1aQa0C2ZLsGuCuelGrd5+RBtbg/Y96MNuas7Hyjw/wMvMSA/rMx7csqNfK2+bBJwGr1+AmUGC1DHoJ8qsOes1SKyEo20OHTo20sqn6huq80c8sKO/4ADVWN2tnnCjj47fYfb/89zwJg5htlfA35rsdkx0OB3wUZJqVGPBeXI0m72+kXUJXsVtMQocpDcfefk6qMl9s2NtGALHIwQ6TITiocUuHVQ4pwumippN2T7R1VzcsT63wX4NbZERjwQKO8Iaog0V1fikSYbWCEqepkEwf8l7vlSfRbd5wxH0t2ifcutoFq02KUCZ/tlb6Vvau7yR/R66uUfNYvBbjbU7KsvsTUJcFQ8h+RMB0fkdcAa9yyG42dMMXcCS7h1bD45TUlw9iShGAyBTSOPWxrCNostYkJn4i9YSZALh1U346VqeOGAyv+HdrqrP40UmmuF3WUVY6o8TShjPSA/LN3OL1vrUaHV2WugthldZkzAh4tqhvivz+W6ak6CpUyy8da3XqnjvxDcqeH5iW5uA7x+o3hdUDsI+EpgsuHS6er/nN93BVQqMrZiTmFrh9pQXoQ00CwRI+nmzQ2gIvaneHLQBldXOioHdRcxtDs2LsQkU3yNm2uLmBhiBUdpQ3i/yhEGBN6vs/Phz7aGvRAYcGkmXoEwuP3mOJcUthEQi2+Hmr40H48+D7+sgF37gRs/CcnzZypdjUBWnD8GPTqDKliLv9Q46XWEW0N6c6wudt9r6g2cnox7KWpDOeAlyDil2oqyH0cWQNMDU8o5GbcYGVy0ISe9sLkKSXiOyE3ku3HQAz2HP8jTDw6aFmi56F9YISWv/3hYn15fTNg6OiTjI/FFeBT5z3g+7QMgWb554jBNTKESZ7/VjHFUaQU+rlpcqn9ug6b5aoshF0qDbm2lnOlNQLzXo1ZUuxvQXgvdC1FhdvC0EIWuL9fD3H1kK1uBUSPn11svPZ4vxUgefevSEbYtwLU00r9i+et7Vfs51ktyYW2c3hk+V5jo5zH4DiN0ZljMJpsyyJ3bHDLTcEJ1mGUoVZvzNh2iKCMol6WOvMm9iGc2RU0XTCPcfH/TSa35kQTltOCYXSS6lq8Ic3dYk1dDqnGkj7/Sx2acA9FoQrlIUl+Yc3/PeRUUHg7UjPeXlY5aTw3ErTIzXPVFPoxqdLH0wmKL2NWqhpS8i9xctG1rjI0bXT8Y3f9NkZ/Vo73mGdD8kjI4Ossea2dFJ6xWLtM+6vC8M8iOnxdsGN65WK4QvTMZtG8L6Jjlko9geTnMi1KHW9fbIVAqcEdVgt5xZkwm/ikWgBPmfSZCPlyEwAjapgA1NvxyUnOFV325s5JSuFkNik2Eb4Y5eSmazuoy6qEUcqvCl3FewQoWvplCVb/lwNh8h/DYdCzdpHhiarY1C3kTXnPOuHOIec1+384s5PS79DkrpxBcYmzgWG+MxL0sjbQl+Kjdkwy7Oo0ysM51tQoP8zic0i9mDsmjoXojMiQZvCJnkf3xu11KGy4l4CyA1fHORusam2eBL6SbQn3n8/P7D0FLzsQA/7K96mYEss7gl104Y5ORtBhbsSMPJlAafVfrPZggfSzW0xyaReoR+fRsDl6D451xXFLXy5FcyN8cVUJ8iroveQWT3UYEh6DUd5601usSFnPry2M2rjmKkjPNnadbRWRaL3fsKh46efeUcaSaGswZoZiXwN7K6IT2eN1RZccQWoLQFks/eX96zL1/V4+mOUzIr/aPB6P80F6ynhKVU/oPHD/2lsLympWJeioN4hPAZiWyqXgGKvvxmUC1LcrJ4gv6Wz5RjmEPlKWZIx28eGPlJ+MnurWF/7P2JUrq1O2UdOoqcbJTw0CksXTTzdBuW1/6p1OZoZLDY5T1MtigzTTuJ3/jQ2ZRqudXeKx6oxnAq7M/Gag1zzdlXRMuNt74hGGU+jcycZkwhq5gEbzW6/Z33ZSCWgrWDKfU5NBO5A2e3I2WMBxYFbLiKWZU++9ezk5nLderwmHG7W3+mIOhXvai6LJbUQ35594WFSVNEnX64bS3qmtk9pOHFOarqQh+Qz++9e9VfPjB9gv7ZAtSla4qc5iBu6VfIX8TqgeF3rqW8O4+k7gSfo0iqc1OsUJ2IXSB08/g3sb9lElxg0M00FpChTPPW+AXtQfQ8UCGs8VEhZdnIT9af8Upz56cf97aiCr9YbBGR+vH8NePAINtfp7kfvcEjOggEsAY4BJ8hM568jPr5pLFnvGU2M/a7hmQTB2D7vH+4nWMM+RY4SPOGtRMMvHe1rVWL17STdfsKNB4cnxp4mev5XtMyRlxOiLMtLU4zYmFKMRv5+2IFUYs7zLSIHZzLiK+pxYxBhmfRj0C5ydnw9N3I1YphKYm7nYFSPNb8Kq5RUubEpMjDZm69ZsLRO6s6jmhXCif7PBGhE5dkduaBomk9w8JFefSykE+k/6NYKrzIp7RCm+jL6FprSFxkYZubHy4aQbpJ29AJGvNv+/WQxzueMDW82a/lxSS+VkmC9JEOdY7SqvOQxQFF0zVDgB3HVWRva0+1JULsss7sSC6Wfp5H7tpycl5EFOD9nQgzXyXOE3GhotTST9n3TD0wBan7bqDMkR2ItvsPc4ZjFAo4k1L/8GXN6MEfTkp2DoLAuMmVGd0kJGF1EatIwi791rGsvpPPOT1DnPzj4WHQxQ7p+AYhjhlHCFZNNYCeJUFYh6mEsptCbCH598pIB1MSGmuhlxMJXS5BV5P5S67TD1od6rrG6FqA8yVMDuRWrXu43t+comkqsvGTPTssOtVb9W6LJsakx+6NSPc8VoVqYdS4NQ2SoWLNDEK6/e7dSR+gxLYlAgOUrq2jocBBDP3nW+Ll8UesEHLhYPLz4h0AXC/C3rURairnVExfVTK0N48+MoCjpbI80rt+pq8HcGjbWQafNwrrdmhhIjFkW1y3lG3CNANPruFjGta18tfh98cjQibX3D/KxxSgQ030Ja11xy3K5tQxTHvn5jnnB9u9vPlbZVjuPAgo132kaIqjsJytWi3ZLFHdOO6S9gV/tk1TRT6Zq6FZ/UZvWMBIE2MvxKjzeGoGF5U3DrCiWcyZNfptPxvwqd7baPnogxKlD7bjTz/otXTgZoxUgXZmr3IThV5iGmiJwVM+O1/86qftptPUMQ61qYqlxfMfKwkyAk+7N//HdJaeS9Orxq1v+Q+aq12YyN8B3zVAccH/AGyElrJG+vkYZ4QgSOS5w2xwHlqVgRverJf0AtwLb9+xVR4rKJAVdspgO6qQ2od5mRvtzJqSqxgtUuDzDcU6ETs5ZjXl1hSdZJM8C34g8qVroYgs2uYe5nkDGEv9fW2uK/lOBTiQo/WlFotOWJimAPGMWTYzk/I09lR32qIcE7QMxy2J4Z3p/wEowAT//nkTSnQEGzGmV8wPJ//7Boy3e7UIXXIktG3ZIj3qPkTiCttqVuRUq28U3qwJw2Yl5EpaKfsEVX5WdPr4v3esiBmfOla5cpv8MiEJXyda/EkNYSVvFVPBqH6YlVjbffuPHfN7/0esw6+A2Qhf+LGCRAGFzaU/QNV3/lil55AUKMhUHDjJhQGOqzxnmaZu+dN4TYRGF0K+Qm6zv6SrjFIZ5G+xvPpHmzEM4ykfLuEUQWJ8quikmL4gWKGOSbrthv24JlXgOyWda8g98LDlYOplhcgPWA8bnx5qa1gW1VazPvFPONCTB7VnUKRVPjyCjxwFBj/tEvRjFSnOrerUg42sf7D4lXcmuCTHL/qwh0zP9wF88uD0ZcNhiCiqPEExKmP22rVUDgUhSYogn1lHmNFFwgfL14UNYJSDycaVoaznSI6RFcvFkrN1p4cKdWRDA0go/FX2KHie7fNpIYuDmIoFmSeycB1mhPXfxFD/rE2gvVZuabcrYZoo8N6VEtPkQ8bgCAZBWkdtFQU4FeIAbg+NciP8XOmuSPHc01ZvreihsbjixbzOquD0VvRS+6naIw+bCrNfeC/0fupkMtg2A/ar57QpBWDHZ0KBPCfDonREqpZXoVzH4Up0ySmerBqiOk6o2nSd5Ct37pEA+paSzSMHvwN7C10c7WG4SO0Bb/POjRNm4GqX+mS1xuwarldDH4JNIImzUXdVlfAvWOvyhLdm+rpjX1bDqkTlmYLHyCK1fkvgnpB6HZcmue+ET52ijwwH/4EuxXhzIp8OgA4MQ8F9eON2hwJ79NaMZGHA9qFHD86/ijDVQsDZSej2JNzg/32APBjZrjVBnLinlc03Au4I9NKxhZSUswk9E8yyerrWL+fZ2cGXri9fjtJ+J8lAq7dCzGo4lyOvJmKSHbuwiypfrsBuwg6Do/EUyJVnMqgLr835lQZDtu2cV0l+HzoMlkcTlh1lIz8d5ZAapsqpXFP4A17pen+YIQstbAFJrVXUd62yPu8ruQJtZ7F8rVdTVjiPlxm2NOOEMCO5mN7Gu8cX6fHRBjxT0kLtq+7CQYGhP1ChRpztWpd/1JYhJAPRjq9Nc3u0CZyyxK800s2fwAHl7Pr1yHs1t+JRx8STMXepMc8iZm1SvvG144i4dkVmXjWb+2fFi4J9FUQUeqS+QIP2D2wna3q2i3RJYgqx5MGNzepC02ZoHfgekc+MAP89NkNJO+gbEXbisq6fJflq/dTWH9fGpYjk/W27vcUdtKgzngwL6dzpwZ0HqAplhnoQ8f+t5+7Nrk9Bb1fZhZBD/z74rjUj9SektJwSmxuFi38zOUyyv5K7WS5wbX9WzafZg7+omMtKFRdxoze/QR7YpjMu+7u2+DRzz6/nU9f9W4cchEyNd3c8SWjOLt3IhYQ1wgMXtx9XQS1LJUMCL70yCLBVivQ1kzMwWQtq7EBmdCfozxM4dwrXh4d8phWAKbFoimQqf4ADaeNrBNws5jvDJyK3drDbxtbjarEeh9JP3r+pc3vBGC/HR7nUNXsOgYHm/ra/yBdkBuJP29+Pa/t46BPsn6zDgTvXg7+JzYEqB4HRUR0cMPCqutg6KlQjUyTmINIR7EELrwEaKVC6+jY7lwoXOzABKoMy9XbcmQyIcFMIO5ta1hBo6fe75eYxLAW061YhLlyhKSugRLRUcbIPyuvlHzi4fi1cz/zhh7XQlF/Tum6hLOQ882QeAJuNlOz5gmNZoBRwY7DnYt6kAgIOU3cKvZ17PQiqZiG7zS/uuKmrH5wOsQRw0S3w0NlELOKc8p0qckWhh09u+3Vxhc0fPR3YF6NQpHDKTvcalBPbX+k9RtXJLHvcP05bp1UVtnD+KL9bhTf5/2wNVqRGta/pA8ZcISMQxAwvBUcqL35JXL1UlZrZiUFeVuMQo2XSsvmsgx3xV4nQHnYYshvFzbFg2JPZfjgstIfvdXeF9WuD7rBtSlIwl4J9xo8GWnEayfLAguB2dfJD/m2JJJEBPl8dH34wmOAKG+9uK/V24m1MD/H+QraL3hYlRvCc3Bh1AKKhwgruZzW15UpRWV8rbAF1bcueevKMCZhnYjFzmnJvbAkypn14rHdApjyuiZ9XXJoupltmKAzmhQAitgGAgDIC5jAKDKMtJHazbu9ix0OkiyiHZsQgIaZdG9/qBrdJK7O+XCIJVOTsepeWPtdGUipXVNMMA7HGUkrrVAVzE5mbbrji2dH0F8LtGiActgpqfUD6+YiQdoNCrJ4MgV6TnjDH1K7bJv5nuDZzMugpUGN3nfWJza6xvGgVH+iTeJ85Hq5vNXctkWhUPJX8OKCO67UWD8wa73ig+wM4Pm5E6GBfX1k0DTh+KQJXA+rBLn5YV5ZC2EnLxa2RyKLtLioSUMdc7IFSZXTyBWwo8yqddz81kBlkBeG+TpgBO2SZjfyxuViGqe/H64BVjuPHncXEsAfXfRYyQQjqFQJkH9ycTlQZpYh88oGXwEHn09WBTlVIlSv6k4+wM1sN0k9kTKGjxVMDodUJarKa6NsRDEurp9qdjdZOHu/Jxlcdtfw7kMISv4AN6PSkRAUy+5mTXQH+pIIePP38bmj1CHrStYTzFC+WxIk0WH5NWA+c2hJ8u46odrhaf2bLF5nFLEHBfiy+N89PsemtfBIEYNCaKa+LvR51C+ZH5U11WywiGPDReg8xoPkUFneesd91dRETXx+nAiHdFgpfHJdlQe7NNBHxlbNa1s1ETq2uj59uktmYYT947Z/D9nK2HuZPkT9K038FWlZbotUaZD/J6N8/RIR3iUM3RDH4ZCYXuuRqDB/RP0NZCqGlPtylZfwABP/DZFCg9xtGETWPyZwN7ckNmSEqikA+bTDN/8PiTN6Vfe9ZVKq0pEuBaeJg3RorYTym1QcsJUvbYnHJOZvkMB2u2QDp/6GJTNPJwXESF/QaOeSmaIIdJzIApQH5AVBSsZXwZK0HusI6yupkquW9NimHIGh/ka2pYghMyaTmdt+tH/o2WUxJzmr/oSNRDLGPA4bpiAsB20EjeKSQgLtFFIruMvkYTaJfKPHsWQmoaKQFIFvvCgo2rcInDr724A7vDLjFVyyIiZXprNJSXw27zfWvcXvyR6l1ZWDRXnzeSHtWKZmk6aA41okZVi69+xzZh9K1zTOyk2DvMycols24NTA4RTmOL1r+uxSm6CvspqgS8GAd/mhYTWd+Va/yPSwDYYSY4BEpS9cuj7d9ME/U8Pj8Ly2nVMeQE8eKVe7e7CweQQowoDFf997NOCDNmlQnOoDmSokogmtyTDvYwsB8LUIn6lplU5/+Z+CK7qvlyI+WAXLQuxd+/TflBwNkdFvmUZe798Ps0gVxT5d62wbAbpuWE85B/KOwV2XMBrvV8V9SKCh7khW4OYO+z7WhXp/mpm4mAjNYdxKP+z23NbgltemdUzP41g05cBsgNvNsoOiSjl5Xt7cgKshrKhUvabvOtvFdBWV4Q5sJ8mIyab7g4GfIwpbSNlidWwqDGTrW0QP1HnDlmu2OWg++NdiZRP76dkiLhhF87i1vmQA0sNr5SpRU8kkNPQ6ujiK4k4HEUIxn7TAD2HGfuqQRf3VvNPwL9hQQfIdNd2326LXKCOL05uyw1ggWbwF++gmr3IQ9/i3MKno0xpTbguW9s4WPYwEs2ebCV7vNeaK0EsNZFakVj4Cmd37jfeq9DBBXm6/cYRIGqopdUh/OopyKzc0g7CO1YDU3re6Vp/xkIFIHJA0u+mNm/mX+s5DJNIJkgg1DhdYcUJtDkUlD5KlXgJElMg6XbzHnUyvCus4FIdhVYGvj+4lvbQHSeVSbRetVQ2UICnmzWjmVhh9kguo0vh35mPbI/KbBuQe/h+MRMWU98e5uubPkv/FgN4r1nNhhwmgdnLjRysOvdP7xs0XRq3mERUeAMxp6Ijp/S8GqDlX3BejEhYN3PwV/bjh7wWE2uffOnoVvy2GWaFmDLAs3gZM1CqGWUYn/M+EoUMu9DFT0mGNKsmV/02NCDG7J/gwKsCwpKwBzL1IN1daqPXSc6H6Nc3phhIB2di6x6PZedYtSeM1pJiwneh88FZW600H5sCnTeKy/chidPuuSWXFYaL3fDCalzjGvabOhATBQvth4VNpyC4Fjh2jgWNK6oQVRtD3DJtXSDAwQdddSHBlVbfv36+S5Ag9ksUUDD+5KUdyg1aU0R4Er0h+PL0796+OvelvPOhc9MBqcNCE/sIZUAxvl7fDQiXC8rONC3CgOIeB+zi12pdbLEFwQnpdv6No1uixRUCDV5FbO8KlD4HQa53G9LhPgnNlSJeaYaczGCUlOTBAY8Zy5ou/3SAYfZs11f6kBo2HCPuoTCMr/8seANNI9fiID4bEoOzJCEKDsaZoYv1y4emvGuUiAgL/voIGZJRsGuxXFqIrZmCJk1ShfBOKLBZM3UAbRKJaYAvji8lFoU3PdhX/BrNcefCpFaCzLFJkJTxEY96F370dLEFid0oZqLCE104xzC3eeJWkfS2oNOOf7t/o7sr0hJmzMzK7Yzsru++dlfFe5LwAfhV8zK0nYu0AEf4WWRIUZOQMHIO112A6ZO3K/NYkeTDoAUwYGd95JoQVjY2WQvD28THIin9pR4APWs2LN+ehHw89+ARAIsNoiOmcgzvYMUSATQn/5bmebzCDEo9ZyyHwBPQHo+Zv6XBFMU0Be1sYip6R6UTQYFywX+EwN3puheRGdqvDKaO6/yI9N+ZbkmI8FW08kDqtD6VczcO4ozjysE6MYkZLdvnbBoXEtsefPCRb7H+2wZwNtVABlClj6r7uMitu50Xpo8BOztGJn5kUbErkDrnNQZZFgSnAjcFkslxKP/NoBbsyIfjsXqBDt9uss2oYRKI2v7piPHWiOAMu37oqvBsOenRmqrgsi2vD2yvCIJSYbTQCtTGq5f/ZSibP6OLch0W8m1W1AtJwIEq2SdjueaGCffLa70Z0urmh68c7RdCMsavsk5lxSlwOgEjBE0t5EBXSt1LKLMCUz+BCWBRrCjv7sP2Sh9o20oyzj6uaYtChITODz6QMrL+b84OHgG3NXe2GrTHDK3jS2JMlRCSG3uM0o5JUB9GQKL7bIjSwsLfShkX+jVSmUZd1WpV5K5AXDxEMKollqoupcvujGgjf6pOjHgU3iBCaF0iCmHJbqGZ2JS8zZc2wWoT20BHPZOHf/TEnGjgXbtp2ali1IK/cOkHzfWpMx+CQBkFeBGVuvORs+x7v6nxk+gYFB4vQIVA+ENRL1KQ8Zn0N01Rih3N5U/kGXb7vo87Vk0rXWOb59sNJiULgj21wmK4Crw1Rw2am5rtlZqrK+6qGUGfSYq+GxiS5sU+a0/XMHV2KZ7ltwsG6DaEeV+a8clC32dnBtnXMPNiXooP0i2HX0bXPMqtO7M8V4xmZzQOpy5Ua/FnoOWfvFyCd5MpoH8j6xrS76mD2Bv4FtYYWAB0DA4PmxIAGAOLZHkR+3taJFJpZ15ztMTVBvNVMhv95qCrkSQebi8sDn3WFtecFrXrPIZviFtD5QH9zhOKXsdtfB/xE7fnj4aADP0NNUamDl9sxErzQcqmVGGVgVjPQz5bINK36unCgcjvvbe+JL5hdIWQTH5ocCTSI7C8WOpnVKYuOrIeP1SLnRMqzSi9Me4EAAEJvw75OcKIBHRWLlPHxr4G8h0GvDPHE4svM+yKt1gdKV3gmHvyqIKwskgFY/UGT6DxRaIjKqKMDFeyrPv3ZbC9pAt6leN9Bs2z1h09yVyGVojj6ErjsED5dz5dYNmP9GVfWWp10XkUmNZHQtz2UObbUgpRn81uWJYVbmpZKFTlziMLxblnkGq4IqSOo/n8NnG1wszpMz5NDk31EiEY27hxl3bhq72uU+BNepQH9oNlArFtrT9A4fF5qr4QPlIZBGt8BlCp1D9s7godDdw+X+M9kTPqIRlAwDK9Bcn6miRm37+D3EILpm1FTt7xLI1I5l4hdxq5xiybS7rcb7t9asmcU8/RwNGQxcDR8THGZ+BY6FfJ+IX9KdC9o1Asmm1VDS/Wts1wkv9tdCahHonQykkCAgE4sQeGc2FUYFbIyRQSYXNgopwKkd6CMaeIXqUzAxLv77tG62o+RkZHJSKPnMYFMH/zXo5NE6CVybVSZCQmRQnAY7NEfNJ/u6pMlDrHmgYqSu6lqSW7VpKZHDXw1KqeqA41BZURA+6L+hXA87Hni6txVwFuh3iRjkVl+E7SDnyDgwQ6ORwstogbnYQWGd3A2m0Dz0/kTSFUSJKeQVnVOtHff1+mcLrgvJM5SnyMyvKrzntOKyWAnfoISId3/x0lcRy2COj7JbScvKTtALwYqZNEHn8anTjeXUB+xG+PJ3ekVDn3EIxWMPCst1dZIMqo2odpKNXUHFl+Y7QDfmX8GmeLKs4/zoqIZPBXFvVJT1Gtf7JI0USQjYX3fVODFayUSfqNP/9v8zX0bdmgNIgvNQAo23e9hFRrJoW2Th6K8s2fr3lWV2ipy7KgNwqANFn/p4dZvV8SGzOgN5QAWpVYogXVTQEWhyOHeLm2k0mzzPJCPsx9aIWz1NNrbRtfQMD/y2ugsXxyrxn0GSHwQoxvmSR8fcCFuO7c5aXj+6IIYW13glwOd5Asc3OgEcrF5XWDIpUhSrKOoxuUF38NDUhfJx1fYp73an0ulfO5DBKc8FszfVwEjqa5arrAWX+l3ySrkhsBunFVTQAwaaH+qAiu5j+rxq2RGmkOsvEvYJPJSA8Aa9Dspgn5x655iiQFLPeJ3XrKMA5O5rVf6FPG3VuoJ7xcJZ/lnq3BMrXTfB1Xzh4pMLsF3RDozitJ2qiQGcI+ahMLAggrGgOVjNzrlMXzS1j+ort0DwD9h0+NZxtE/+SYQrANI2Z71F4ldB+DgOcspfvDH8Wq6eQP7vEWmJkXr2pIbUf6k+6S00MqkSXfJxJB+vfMGVuH6gdqQxaLaZSr8kY10rBHxJaQ46PavOjRBG77/NgB5f+RUMXDl/zo0AZH6fqVfUJHN3tszwwG2ylsxArKu5wUwSpyIR9DAAWu4Cq5G94cg/3ValuLl3W6L9+tkF5pJn9Y8D35i+H5viP+apRsY+LyBgd2B0dWjdJ6poGKY+cSHxgNEGiRvE6FNUkOFoKEKeu2fEFKvhWlLmiZ1CKDdF9fb11tD5jdDGuNAf11s0l8SWs16OoQ9xlWPsXqsS/Dc+bxVHA8nciC5RgZEC6kU71NE679MT3OOKHfnoKW3J4vZEuV3XzcaMQ9Oi0jdhC98po0VrUnWOu72WIblcuMVV0zaE/OK7aXqiF8Ye7By9Wr3E5RBrLlLryFdYvO8d4U0JlHLPRX+3I9vahMggSnjMUuu6Jb6/6Zxc1TZW5LzH1K8nRnz26RqmXd2NLjXVG2tTCRZ6nyvbZXaFqW8sVPOupYxvTTt95sYolznteNU3QRt3LKVe3gPvo2Enn5pSFPoHmTcWweXyxcUNBmjWF2eBPtoMXj4Oypr6cwZEJIK+IFztm+3vP7OFvQt6zrbsavZmLFJGtSyODdwPC3nQlYZmUdKo5fIFoEDkiSVrAQ/dGltGK9gWASD1T24j1l5aj9rnXgyETpGOPsTvTFOUemuuMu0KA4GLV4BWmhilWL0MQj+ljjnGNeGfnC2YiKOTIwH8Taz2PNyU9XofZEF1gLeYeGNAKJrLuS7XgWETa+Pe19gTNnVZwWssuVa/FbjJab2wFeTIUhUeWPp7+tGFZ4tbiQ+61lT45ZCK202VUkhySIG1A3idXeRL1a4MWW/81ldumrz6MrkJ9GsBKoBQw5wkrV8USTST0IJHsP5gj+8UVzDCmyjO+j/FyrZFcElg4Y/4TJ3Hc9AfgLAnhuyw1uVGjTwdpMX8EjSi9oc+oxLg9poLmfxp4LttdjhKO7bbl2LexXMNhGrcQNfNzFek3bNiGqme75mhU+Rlm5BIzog4mP1NH6kh1LPLwid3xpehYyPbE7avRYybBJ4JY7FiMdB+PujHfTMuBA2L8jR6EZ/137yXnUuhrSj9mtPGRjJrOChHyHVgxBMjNO8JuAkVWPlcxbiBt5taNe15bHRGpJekV9LpS+c2YtapAUEU41cB9z6FN7ffBX1n5vNPvuZd0u8gdralkbvbB9rr4OdJgRsBhl/Tx4mi8iHQce7VcshALsp+wcblPzKnXQcnVP1ghp4euL0MKGqP/hg7YDdK7rCwtK8lyj6ForSTj2/f6dj8dgUwduL0LlmyFAZCrOrjawqoDiQBXB0I/I97cELTVbSWGYFJ3ciPCGbXf7vNSxaiq512gpGj11ds79anrLjoP9Ky+d5Xq8JSblPWVLNnTd1JxaXSCQKFQI2VMO6AW1OVfgGiaJEhUkdiuskhitbtXO+FG6JHW1IGVyvIxA9Tr/rBP75iioWQAvyEZfv6B4Faqac0UZh2PEMzOPUFmW/7/Lo1c3v0VMC4pAheI0O+MQjqqzedXg6mvNcUiFRSlMDBb95q6deFQtRxjeRgpm7trIgo54AgqOBI9Mzf+vYPUQwKzNj7/mKDxPShEMDVGD7l1IHFdyPCXWSqHPFruq68Y5olTVjahsog7OQOzex3a7ojwjyL7FMAODx5BQkUNt3OmEMKcd/nUpvFZiBV5DrBGwcv4fM/jFMCxtaSUp4Ov1tMlcCllguqidgli5i1w/5qhVd2JKlNAtVfmqFNV143HVKUyYOSm21kPlseRaIh9YTqqrggPe7rWXT0EgZ8JtLUhwiSqUtGVSadkiJRq2y+34jmCyHGpeq2ZBQAjaoNwifUkAMkMPMbiNlbpW8aZoFqiHjHL9XFQZMgpz4hO+M5yUvNktaMJvrBuNLSIG1x7YMenoWw3qwwkm+V7XyPReyRbbIvENR6dkybz6PwuWQ0S2/LbndUGhny76M9SOGM3uU461tsC4JMYWPfTRy2LyOJ38BJi1xifbfLH8mNTycJ+DsbiPfxwzDzTQhgcgmcRMXl3iZ9IMEcrtgbLVKD8tRxZDkbLHpQZQ8t6L8PkFfOvBvwim0sV5NEkNCidKMTypnuZ5b0bcd1P3KSv8R4kCaE0by2Uk3khtLL0w67KjGLKD/afUqCK4a7U6SedepzEZLXvuZsMpT+EfvOuSsKjwHpM3yYpKBBAZHet5m7tTv9vs6uBKnkIV6ZhTHc/7vj0D0Q6rhbdYoGMyiKP9HeGi44TFqyVcruFtaxPRhARZ4iuVkTGmMH/w9Zs77pt5WFz1wK0X6yiiqPhHSFXBlAaXD7g6l50I6aLte7R3yqzFZ/aa3N7oUfvlvjgiC2kQS2xhm7ygaH5sWbTcq0AwxBR/tTiclBCg9+xull8sbMNzgiwYw9/GglgGgFrMU+B4hyyPSWVVfuhLCM5IaZY4NPdyRW0YPRWbzKJoene2GIiabH0+tGpRtjiXtrIXKTp9liD7Pu7xiIxPQwe6zwYTP7OriZgd2CiAW3bmxnvxqOhO2G5BFqdZx7WED5bLGU9Cg0lQNyb5Vo9r6gaWqyea7IaEb5DY6hFwSmgX6TzxydeRXz6Wp2VfInorSTJknYMj3ypuvUXeMDlXxo01loAJ3YWdjM0dX9OLTr+5CXrqPg2rrs7WQvcTBEMx7BZCPzWYBYl45Ghknc5MjcupLDNx+XwJiaUaaKXkLl9Hl2PQ5dIURglvQ3omVupXYbvkWbcB9ufE9b+awDbAX2kz2ZyHcQF9M4p3X9J/KK+BFcjaWKX56KZYT5PpFX8x/V7xPep/W9xZeP9e0f1SsLUxCuF0EGC71SkfIepJkqSP2w+L2BtEy7MRHeWU+7u0E8Wou4meQ4hVh213Ho0WFRXGqehIkltjDGNQeRE8NRvWiBurajUYXGGOXNJQPkIfjn57r9MVFblvIPTDFstVMQVxWeUQYHuD6PS4R3x+rDw/HPPnqczAsNm5fweWWgtCj20w4zg0R/GWKcv0QjnmrMjxTx6NwatDWb5AE/KnLGjgiDlaw0pVxnh6hqJTEu77ROS2EFWxOtN55YOgQWFDUzg0iIMH5XY2tOoKtedMxTTv2VLyz8n3u6jFIRXfmJMmySPcjWCppwuTYHlbGrBVkq2aTBOjwaeFEIx0cxZht+bh2KZXv4p1e7BkWOEvvV+KL9waBfAHWyJuIpJ+5h4jXGVGe/BHFQIkQeEmhmtBo6ypfSrmcAH//lquft+MhpCkLcq2oSZQCbU0+JN644oNWDi/coL3Y0aHaYqGIjshLyDo9m+35W5eRksLJ92+sbCePNAZAp4u263cjpqI9pN3XVUC0iVPZN9eTIdeJTYpXHDIb/m9yVUqHi1ahTBptEjn2y7RtiL+G5mpz3epUFH2lWP5BbWJB+70zZpCZzzVNF7/UZTH5ts2wuxkvTgR8R0M+By5k2uUlBzwAMq6Epzt6hk8HIgiVR6tyX76KKeY2dEytsZ2qHxmTZ5bRXRImUZWuT5fAsBBPLyhFwoqioUgppReoRh6ff5uVq1BmDs6BUBQjni5m9J4H9Oxg8cIi3dqfWNDVfwyTfwGGybzGLI5JmdOWSQKjLYxt06CF9DjJ0Tu5GXlNTeNvm9btch7Wgo5CbwiBEXmNtBxQmGbeASBBdua5dQIMhZp/1t1yVnTid4ndTvgHm2Gsbc6uwhvauAvlw0rob8i8HiPFaFOFsd6nKL/DIuXQvXmwKCUxyEQnW8Wz/tiL8Amln1+NS7WqrqLxu/GSlmDCnkGTA0juGc9hSlq2ZV8/4zKWx3sqtUiHHzUXTfm9/wezR52m236aRYQxU/6rGiRH9oo3+CfUknmvGNN9uY2H6JctllIOtplMbtws7inFUsgheLlD7JBTEq9MsGvP3SZf4lBVQtsmvsTVmfv83qlW78bdDTh9S4DLINVaT6Rp7eInBujRtpiCDaQa8jYW34A8Lwe3M0aqbBrGhmGk4z0NKQtbBwoQm/4KZxQxWIkHswribQPNqVrbHvhBjTXJxpDNLPEZBD+eYJOfITzLGMmbJ7dIIo7uM1EiamOzJQnhZjK8Lp1ytPK84olJYzkxvuQwgN2OZBILXiyDGusLjBQeICzU+QeY1mzD60BgxJcJ2C/rBeNaX9u1Wl23JLWm/tT0Il/bnGIrVXTq8iUiFtWSJFS15GhxF6B/Ny27MD+QFkQeQqanY2vfatn6INMOuHIjxENIbYuywWwoGriLaB0MkyVjxz+rPNNKhySVvsLjX/4enpqromQ2vaPMQotkZm6MyB8i0Hyw3xoj841YrW+YfJRb6sjMaMtCKXBBBIiplM0RVXmYsidFhFFD1pa9pV5PdPYp5lJz5Awdy8yC7Vj/pEifciRlhjRuU4HoMrC2awqo9qvoPa4NXzM77NbIo3aBpkW7ugCLxP9oEs7lY1iZ/xVxUouGOvJsLFWqx12j+bvzTr3LDFYHfdqXaEl3Cp+3WhosdKqr726p7MxKvb5xJHPTu3Lc2TJ8OOQPS075YpKwLFImO+xv8ybzD2hjdh8uTkNELTdFveQbAOo6rlIzW4BALbdvCCWK1u/i0hD0IXKyqywzbrgAoOIxGWTT78nAVUejopw3BMfqssVOI3FYz4kzJemYurcjoL0CkHrmVv3FQw83oJpwGp8WM1Z/cftalXdq+klyyBPoRMB3p8KURuQFOXvPKmNRvyXGm2Uw1nak3K8C+q5keg1kpM9R/uSER2G0YOhFLnkMdGulpjPXiElPPo5F9yAnZnlXpzRnZ9BTy/MHENQjErehlM5j3SFaaOcveBN2t8ZraYX568+B4bXs1mvqW4z8XNlq2F1roNi4O4kG7UX5VKXHqH4chwui/VP7ZhUbfR6beMk7taxzbw+Eo7jftHopSmn0etnDH0AXRaJIoLeRGdunsHC6ev7gQrbc3BZeH1Jm8PlAuTYrAcT486txWEL65TDyh1fpEL8RNFnEdyVhHpiqsonR4CY2TKd+k3UC8PAFPtiDhGUGKJhEjYDbmYY0DwVhbu/2u2XcNscs+92e42uWFQVqrKUSgMaKOeBM5mGuGEBpVrCeru8d0eySz9MznAmEiLOoPpGa7dTtGMHpvYH6v/pbldtNMV7qIEBFppqYhSBVYPMVhvg2cNI23OSs8Xlc3h+Eh8JGtojnbfXviFUlLSPjvsHHnPvBEgg8zRvsvPG0xw7821emB2cE1ij36vy2n+MWEnHD/Ajxsn6TOB1BtJbrwiv02bx850N7FiicsJicmooLQtICKJi0kItfKh7i3rRyA1p/mLYUo+5yWVLZMtJsdjJ3eUZAlW+te83bmJ3Cg0DgsMzjMNOd1dLBGv7sIcy9fzhJN3yOerOs6Kk5gJkrh1rt95rMZ/h3rrxIKnMn4uSniUFAT9uvsn441/MYXwZu6R0CgVFjOR6qtj2kECRhGCYVfN1N5HJzf+sVLVVVNPwKs7GumRKkcjZfWYI4arLv5hsaeFo1zvYt+IGRoCGtIVbEiT6Rb0HFJ1pUMnp6fOsjEAoZa54wx0Scgd2wJPh5y8sbXnpY5SfxDh66Qsz5jm8GrCET68wzFU4CMlr0KagahHxpZ/gZ6X8VwAc8uDBywuh6kp+VrwVkwBOT5KzHJStRxIxOCPwj3iuI0RfrVmUnK6zEyVUyD9hrMXFwDNOquWlzSbZ1JmxkPngUqfB5Sm00LALucc1rPVoess+8vUbDQ5nFdAQR7EamWBOLFXR6gkL5789opwh6DbH3YQFKgXi/JPguPRt53x9FVP09R5DSSrbdJSGyap/j/SpfXtUR+u1+EOID0e1p9tOL27ZjmlZij/VEGR6hisPDFHUQfG7YuLEhAd/tydKIlI/oNdrfO2jbm5WmGdXvwkKKqvyPp7t+QvKf8Q5hlcZjtmztuVl08zDJ5N5ZNKzofh18UWBr8G09pbnOn/KwMOt6x5InR1J2trbtSy78Gv45roSSMk7+GGZdu9D6HMgK1zwNgqF0LChEyvEto5oCW9B/4lGWB2Ne+vXTuFu8Z+xd1I1k2qmJjArzA0pf6qBFlksKbVKjbx31w98L2EL0qz6aPAkWEKbk7niZrlvuZNTmlKjUQRWdn7rsuqQOZw4CZSFD4b+n9EPjQcZ99ago5TXGilUMyhrUBtID6K68RwxLk5ynmkY3AAbnu9soV+jvJB4rU+sezPNuEQRPPjbd76dtH8wbiyV638kpl8uftnH6hOpYkfmyOa9JIF2dQnS95NlVI9zHbTW6/EF26BJRY+NRsWp1iE/ySsC7egL29tRVL1q1MG9wWtl9v0ziaWhiuXfMFo3I8qlYpO4mMSzBw0GucppVwHWGzSUeuFov990WY5t7nRFCQkZlGbhHWXjQ50L4tZY7HQkdFDDLT+1juioyUZX45A8GO6su5FSg0mXV26IxS1XbnYEkwCOmFl7iIS/Yq4sj8n7VmRuD5f3DlNC5TLUzc7vzAXvmkLSshHqgq/v0kdlN0ZKvJ8nS54bp3mDUuoi2pGKbVBgQBfZ4ZOYo+9CgeOPieYMC8nE/A9w0LOXaPvmK8Uqn67DxHpNRo2PBWoccTMpn4HvjTden21pmDPRaUa78FESmSkxMAaYviyu5WB+SkSUnOl4p55vptVXLIupf2UyM5Lbtye1cOnCfUbTpxIBIt+im5svXaiLHRy/TMhTGBaf3NSnnHk9tMqgM7dx0qMGw4nmM1pntqOG8KaD9l8CCA/A0RTZ2Cs7ZICUt5L1QQQFxnt72vYOc5BaoRIFu99jg7b8nPW5y+DSgEgVOwo0oEzKU7np7XoDmCzb74EixCvubOU73myOjWuFRpK326Bfs11ydiIB3qB6pYYhoZp+hznilldAmLNjSLkXWwSCBwe19M1KB9/nZh34A2vpGlNDqCAxAlXGxzUc4VSOoyl50gK0n2fqRp+znHJ1pCrztthVV5VsdVEcApnLmB6+q07Ild0XsgsGOliWTSHBKxpzqEMSPBFQlSA/kSwSqu85Pnok5eemkWFjxJLyL4tDDg+/rVrSthGFnrhIDip1uuNQ81pK3H4ivpJJQXrh409NUpfJufobvLFoSrxztaL51cy6kd2nieNk2JaQYTmdvkCrg83Oe2z3u0QLa7M5iEn1oXFP3FTyXqp2L+F3f9RfOYl2MDy7ke5OvFzBgG4nENI1iGARL0wYiHZiHKZsW/6ZztGW+SA93qz6zn5/9dqF/mUvw513ycShzlwYe0jab1vftBJ5IuKEqqS6O76tSkUIrodRzvtJSH2/wD/WzgNUYOExQsNlQG4xrcYGkUI0NKXT+TYPsweeYgpGvtv7+hBDEe26fRuoYiHu17NIogUJiqsMDjB/pAhvMlTEf20RGJmslYIIsHt4jTsOXooOkt1hC6fTFb4zYafpmj6o8/DXhKtzdghw41sTiXLrMHRHnbRsYHwhBXHon/oahsJOxRNWmKBZKDUjUmnjhrf4HWW/vZp7Ce5/WXibor3m9yzgpG8sYZdXV4w0hgHwF3bCHDJDx3ijtPeYk+53YUPqWABQ94LW7XJkvFodRp7RMwuVuE+IYwPe3GKz3f+gFx1DHcOEhRU7Uv5TUsxc92UJ02ZuwjGrTFEqJj7f52acQC2W4mlnHamj6cFd7SlDWX71nzg1xGpGVDDD2fQSxIDYm1go1chE7LtNGNKlVfRDV+XIsJu05MzNg2ZnpDK/x6sQF1/sqf0JoKnNQOtggXpGL/2G+pZcdU58Elm1kTXr3qSUcEkBVJjUz6ji3PvYZFMqZ8sGc/K0ZlbfRQkHJHl8TAcDAbaCH71DvzcL4YMQcLNNbBvBnGHniPENYQyI+JTD34TyIPk0uprWuoah1+DigRUJ6/G7lsNoPwYQ+BuUOX4x/XGCJqpt+zQ/60bN5Ryf0JPJHwrkc+mG/PQPZLQ8anEIWMDAXzyUmCZKTtN8ONJjglxxyXKQhvRsIcBLkrZWFjdrftHJrHtbxZdG8+wd7QfuCLCQwO9f+m6wIk9KHUIFaUL86D1D3IvPxTyK+LDkPRrlb3hUiNvzYqC7JLzHxX4R13vIfCO1GgkP5KsioFX3YC3p8p+TP5ZgwtNzOE2q64vVvOE2ZDL6TMby3FyxKbAz5PEXI5DNAqk6l6mB3HvpbutzsmGmzZ9Imoj2394Ur8clkHe+6HESuhgFo5RsdlW+5qSaOk0ouscKN6nq/o2XcSrxArYt+eqsFK1v9MBHtaNI2rP48VOcKtm6k9/O7ZoPrtJGKJErP69rhaWiZVu9LNsyvTjG2HdXyjDg2CPeDFoAcfUFDdPID0sfUPsTNlVmNobaZSN//08jDfWwBHEgC8VC53mW0kAxrfsitr1tCSu9J+ywtYAoK5eDH47h/f1dj/cnmmtnDdZwI9hAU0tqKOu5mEA0RKwhxCps0PA0leIrmf3PPfc9oAwTRUQ85Vc5NDK2GZZNbdBmTSB2/vcT0SFNNGUffZh/eGWUiGaflu9OLwDh7O534tqsGShRLEOn5+U72TeDONOuxcdUvExDTcDo/esoO3G9a0071oVQwDFz8fehz7hp+OBXhOhEP4umEjG81vKHp+vaW0TZKfV6Jj8uU2gyEuIsIzzIXu6uYBIVu6th/pUO0Wf8YAbIAFOC8hwq1ZQNoN4o86as/r4FT4eYV9vT06yur4zeqrkcRImKTkL3b6l+3nTUzCGRbB+083bZ6fcoP7E3EUUfVA68S9b2oCqghYKniMDNDaySvnxXEz1iIODvRGD9uWmAhisDg4zMQh7wpXEvk3xVa5dUldeQ6TBXBcmgcHH//JejJT6kw1bgGk4mpcbblqAQYi+kUcaDeDMlh3P7USkIMUoqIcklCdyvkzoMuWW20JF4z9QXpDr44AgCApjmZqmI2CFhFcVKL3lJ6GNit7FoPaaaKRDXeOAFaTSexpW3Kuwkw6kgOSJ4zJykhG+dZdtAw3ZY1eoiSCv5l0Jz2C47VV3lFnJvQPQ8PGwRVHPRSBUmjTKUzEmjTwklBRJtK/4Nb/D8ZkKVOeCl5ZB+OBPc4ewbOKlsoT5rXEC9NhROYPeRB2ulDauZ/oSItFUUpA89zECHYwVREV0QZqkLwx6rKTok70YABHX7XsXNsEGkbQKhlwzE4g58YH3C3Kj2wfJCcYoCrtJnfot4DojieLGljv3fuiZJi/hRRT/MMlMOXAYziMgxU846jj54PFqjR9xiiyWVvkbSLCXoBM/yAWj3ItMxRAuGmX7nU65GZrNSIBrQsZVJQRjjhmY8iYCJpWMaa6ICUrO7477XjoX4Lok8FTeF+9R1p6ISIfG4iQCBEeuvieOGUuoyVazXdMheV+GiDz9jId5XxtOvyzatzRwywTwBdMGyPezeGTlbNJ+kOJk4wEW4RbjplbOe2XFmE3EGGF8vlRjGcHB4IjlLgs7fEfd4GH5TfRZQN3Irev3Jp/gZo1cCfwfEAjW5alo+/sb5WTs2+5R7lixqmr8VuErn41oEWG1z+8eLPcu1Y8rs2WFtt9HFHNIvXljM1wjpsmHOUt11YUzZgHlNDwHMtFFlM0hur930ULdZnxdRlLwY36+l6ftBztTrf14VS7a1+P6EpoXP60CzJHhaEJ6YwAwn75KWKjag6PgJpcfEjSMBtoC/ESlSP5hS5INe2+Ut0vi35goepHUjlMRBm1XIrkL3lNkJVUm0VsuOIJUupG3OTz8M6311M4+1O1ubthPKPTrUYfjzw/pn97qkCvOmHiFm9eVcaICZuq2C/OM2Tj0rPO9qcGx+g9/TlWG98/U7JkQY7MGYTsyv/cmHRUVq6Fh6pLJtidj/3+UVrQ8KOvkkY2BkQaVqPfUNbHI/3fpfpnzz11puh6/z46Bwb5/29/viaxxEpeb3hJoeEQFeZdxq6HEN+MJhMVKmtk+3za8PxdVSPSZ+tRSjFWUsdWK7QszgKNysIuf0u8g+DQq8RtR2bcRa9hhTh5eN0cbFkmvApC3SNITNsUS85XjmwpUUHw48Mq7ZGi4JDrwZr/vJrSkj9U7RrUUm62w7pGF2H2mZR0cLWWXimSmI8ol1CKZDeUJevSSLZq1S9RQ4o5F0zsCMSW+hAZ2+ETxnvi267HSku5IIwJdw/MMPDR92+ukbPXXiDZvnaVkdNv3nIsH7UQ3f3f2vOdqg3tm9N0rqkAYh3rE/Busc4r64okg4PEVw7TbNnZvq+XIKkl3/uoqkbAlea2nVV535EfGQoi5W0wrTE656IdyZvKUa2qTapzLgSTarPd3E/lFM8o5K5qAW+kqsvPfX/8uByQYcByxb3JZ0itY7vaUSH+XsobaiuJ3wlMSUQ/QOJmGGmzVnFQnrBYAzZDRmLLSTdXfaUYmevm4VUJV+vS4onOG89s08Q/HyDxsBruVNod05xmXOPZzWRrGmfLkEREToZZ1FuPAbC9XfLawkBxgo63cgMiNyUZU7yDPH/RXd/AvkN4+vdkycsqSb+LSbJkeGstTpN1Q119uD/YT9xKztJivmGV/rHhjb+HR84QoJkGrvtxenNGMBNZ97Ktqsn0fKATWo2VP+IfD7TL5wSv+/GoAJIwI9aQwEAK/m4PDQnQxE/alm9fNh7hd4hi8GiO/VypqH8d4TIGvcli0Ggj06N8Q57LCEyjLvqw7zZ7I+A0PmnQe+/w+GlywodGOPbAJ1eqVb8z9+3rdiuLEi0z4LWpbnCut7KDkK4kOW2UTRWABJGYZQJmvdqnop8ICzD8bYcK2IiBSG7Jm+6l93AK2C4EGiyYb4Ff20IentOcBBHGo9qGmDsZGfiOGdtiM7qRz8HtrDRc98Rl4IVPsA71Yf9bN847rNmQfKIp+xnqL71hMT4dKutx+wHjAUZDR8T9E4rZYIra3R8YuS2WKaYFQkFsmvvW7VYUxScSDZpUXtAZksafejdww3dSus75dwGx72//TXoafQC0+G/Dy98TNIYjGZTERQqHgFDvLQ5s/V/eGUnlySQQfmDsadX3i0y0Df1sfWqNr+uGCIZaP/fT1kndvL9xKCW9j6ekB4Sg9raZTZsP35ouxj81Pa3Znl7bTjlBBxRoQJzfCkapFaDFbo/wjPj0p4F8W1T0LFmd5Fhrq2QLkVQ7uYjNKVIDyrWhNF2imMvfZVoKNWt9XWBFbYTnj61FBBDI2Q+yVb9MiG5VW6TEW/OqHvlACR8nicERTgrvBIZvBrXK9L+aUa4IeS/jH3FvSHa0iA3MGGivmyM0au1PZTlwb1w2ko1sIJCMJ07TB9gQwLeVFO6Xv7L0dCKwMq91t7VqbphI315Le3nhDcvS/wbnDpsnx1eIERyYXNppb2Z2ZBbEPNb0we8go4fZ47VZysfbTEzgyA1jkcMinSuNKrLciu0j1ZPXHQvQCoLd/P/QB4bMdv1rdTOZ3VxNsKWsxMFVmuRgZfbSCn0GhiCKONBJsVjV5EY09Y20YNQpar+lC4pl30BDe88SLmc7Akp/t8lHhwpc13eMlZSrfKLA2T3zWSBnbGBiFgVe0yx/cGjicFhu1H+3jz+gI3umLE1kaJsXO6ejkUmo5Z/NULx5AtABkqAur4AlM030B53LaoWpLb1rCCzAIQxnDiH0G9mDsTr8lHQkoY1fdtTD1GWHAyt4DIBD1TiyfJ76yWPGVw/pVdDXAnml1tduRK56AcgIbyeaKSvjFYAWoHOAb2pmcA+XVS7Vcjm7Hcskqj91UE4FjXXR1S9kWikRBfuIOEBYSWnGphbw6kEst93L1bpHm6YDXWTrLbmgKnKXIOAQVU2RhVLsrYfFm6ycaaZsY1i1BUv/OtuysOc83skxYsSr2WuzBrYqX/7DiKzc9T1Tm1rOZ5sHgFeM0+c9txXiLxesw+ZmgLqZy1oqE6w5rtn/ZTTBfLs2EQkL+FrawEdoetxgWrXmmzfNpfzJ49SqQvv8p4W1UrKH8YtPeIfes/1mOGjvl55loevKwlJdj7dOHNExRhzJdH68cpEGlFvTTHezRNfPNVsXh9105ML4B1dPCVp02/d8Lz5wceNrVUQcG4w2xnWq0i594meF6zp7LUHJ1feg7PcuEL3UWShD4S2y1+OjX6g+9w/Li7GYVla2etTiBN0oH6boVNP4j+XTvHs5KmKd8XYgsx35vdGR5FqXje7LyvK1lPUP9HU565rZG1jucWpbJ5/DKETySgvYKW9LBIq/+rcb3ZtTe3hzhPyoWFOXGgWROkQiASAzu8Aq2h7AGB4AVO9rLPu2kh9qkANOiujkM/dyEXOSC21mukxDKKCJJfpLZXyqFLhX6wrrnt/kQBcr+xTI4ptUMpjdaoSDD0McforyUcfdJsxL9lUNOHgbcqvUJCroKURgeiEvql7giUJfBXW8WaIEaVQqoqvBLIZva/sBon8JBXV0y/ge1iDvd6e6HYOE3GwA+C/GvhaeP5y+wK7HhPpAOg7PnGpULS/oyot4/Qt+KQ+rSapcDrqFtld/4K5KiUDJ97HMo9au21pTqDHSWjfNm1yFOsUUqpMX+sBvBu8+X6jAnefLxvfAlsUpXfQusTdv09FwxUJT8A91ObGlVcBFqIUG1LXYXDVLm4aYiD4SNSwCwkbm9v3rXiaXRB9sYCiyRT744vQ+Bp0rh5bro5IgKoY6QdLvtIxnrLbiYp+p0dqFNlZEWIREdDBTIb98TedoDOisy6IMk9R5KAO2iPPl/RVpqIDIaepdl1VuliZwIlhywz1/KBVelVCdzsbdzFDFYQogYFG3ZUo/5zf0UMPesp67go3HR6Go1vLwWOoLZctTSnkCEhjSgw9rLsX++bXgpQoTZkGE41Bzph+qysaxD109OAlbpyWbEXRimP6TplBMUyk2mqqfRIPaz/v/IfqqgP3X/clNxwTL8lpAzPf62F4CutKlYCQxUq0D76QqIOas0VotyPwT0qjLVhMX6hPSunBuadmii6fnPI5Uy32z8biolZqipcnxPYUbvgOhIFvHB4swq3aUTWpzn5Dlrf3t2o1AjehOepWc6sygYVXohsv7sYTzI6aWoecVAq16GfIjEdVHhQhW9bOk7Dzh87A9gwujSBOx8L+J4qEqPzdxnINOkPzgh8aWk9KDFjMFStADIHEB0mND1hgXAkKYwydrSqQ3VuQrRvLLiSIPow3gQ7rn5a4l2d2k/A1oNt53MPiNeCPnaloqzzecewRgbGojJhuOXZQn5R2tn53ZLIT/OfWeJ0bMjLShW5zbZYnEnMwfRxxKQVMmfoXqN39GVzUJki5QJGfO5/uYuG7OYdKdcYe3UQXKdw+f7Z8a8uuSkognC4jTh9nnfdyBuixbAjwYesWfN45biGr9MexMh7R6SyBbMF3EuagqgBgUhj0mQfgGQ3EHpXF8feJ64XU6hD68GzZM4cJVJ5HNbP7hNBdQodA/VgzHmhpD/PeuwG38mJlu5GkL+ZSlXf/nGlmwlSgQerzHPeHoZpJ0nEM4KWoeM/dgQCIwJuiQOD7vSpOwkzJudbO+OlqayXSnbIoer23pgpnVrn9tbRC775melWS+YiPWTjCajBcLVmvFaSMs5XOrTeHYtYP17an/UVg7d8RaK+52vQOsD8mJdpDKQ3pUYL+I0mZN5UqiXhYjIbMlGODz8egAirF2Z+Ubz+HOaKvEzHNLxFzSowgrT71fOuagCDH9VVqmNpTCac5hUUQR9ohlfuhmW84r3j+a3Kj0JglmMp4nuuEGsjydMCp60MGO4cMkcJexIxJhChGaZq3NRxUTRSvM0Sb08tr/vAYqoihxj+V6cGRAJ6N3TOEUxkqBAjdui+wnrt2YudvyCMFQPTkbWo4l3h0NHBMWYMKdHHE4iJeePUIsNUOhib1Y42hbWus263bNEztwRZUEXZbGfWeizEqbBS2IXqFLrHHToOAaXaj97iT3aNcZ4qChCX44cqz9SqTgQwvY07g2YGQo7F22MbROBCUhPWAKNsMIkmTDI9wAbsYffVmfSqH4YorfSnaCyUdAoFP2OKWknW2esNrTKvnxO/DfXJOIndXvvAVyQ2U4UCBNhELQJi2p96cudXxsZKuuKzfng4jcb9tVKzRAUTObZNCQ6NodGrHq3s+w0/URxN19PZQqo2GurTPxpCOd5PKsHl0Pv8oLNin7P1lrwm5Nz+BODcQMU4QgU+91zraW6xLvZ6Fiu+NBrvFEGPsAHDcQt7/Z7EC6IneBk+FGp8uegvjhzKYXMuiIVcbY+UVQMNJNA0SRv76S6EBWy936VmSnSbhQlKN7w8JNsf0Ajpzy8M7DtlQaL/bsBWHqawxTfdPQgzVcmEhtgMgHh0/BXWr6Ey48L0TLU2h21qOBNFJv/oTwmxxsFo9DApDHcRhcxfcJlF0d3C+oz37dNjSFuv6KZMWSwA95DienDOuLvXX0vywxcBt5SioL0QjnI1nQ4D+9icbaA1/U6WREIX+O9gwenwag1CLW2Rnh1AGpDYe1ZEpSwQ+pgywW2vscmdoSvLO6/Xc2QvoGATrjDrO6SJPgHrF6z1d5uJTqGOm5cRf5bHIDdwjdMFgs6e9mMAx5kiDwjxrEGJ4mg4i6fat3M1sVRBoooax4YN0PwaO3SZ1qmr99Nxm7YBRXk6MaL0p+sNobzuHrSF1yJll7d+DAOrs9oOMVg7IgyhXJblZxzyvuIcpO3v+j+B7DCwXpu/70f2+Tpv/SEAU33NhLHbvlWVSD4D5j/F96Gf0se5p9nrr5CqPUPlCudUEh9B05C/txwqCzKjsftvrsoz/2fP42oP5eS10Z5szQNwDbe7qZ20IoFivo+THHSFo/Kq4Evo532XlmxArGltO5tMw2wTDgM9F8nC/9yaoc+1S+aA/BBPFUXIzD6kYZHpKI6l0kr54BCNF6vOKf4N1nnFq1QxsH60XIJvQot9ma+7Y+DY4HdqAAC0k5e1lun30zDB3LeGkGOHWlCbRoR+jFh5mzLv+Gr/7OfpTKhTQ0ufgzxvdQbyKp4pataQILfDt5vcTvxDKl/k07+GyG66k+U2n8A0xw5V5/+KZI7mZADS39pYl4OCO7yM/dlH5qO7QehUHybTVcfevpq37YzgeGJqECSvaOCFmpwW5U4W9V53z8XNBGrSIVrTZtXdxb4zwdfRp+aHAh2SXxEDhMu2Ls2/+RVcbmvBrne4U8ALEmWkXR0EOtvDTsTZaA1qY9rXc+p48o2o3NGMdqX2/QCWTdPbwNuvZt1GqKrQefdqSAFr0QneTOgRaXrfU2n8DlEwMEhJkl6oGDI7ZhF9099DR73yDDYsv7Mb8PtAReAx11+MoQUVA0UzSPfZ6VoVxq4Pyn6KLF5C7e5rlV9r6ijaomFkittdsl1uI4xpDJDgE48L72ob2abEm1ocHvn0XvHQZzKf3/h4t5Vp8MH3d4DsDZZU0m857Y3Rz0xUtP1onxMfJTDScGRu0brlkal8a4/csZEHStMowBUCQ+yoauHTyIiomds8rqJEHanjuSOAAyTpqmNCwU3SEzXJpB4xcQgH/ipKsrhDxY2Xmvu8zmZaQGeNk39bSJsCFJi4GbBBL3YA0UMRdn18MFF3VJXR6RJEQtLoaiYZKQ7z4/Nasfea731n+kdSJbW3dDRkSo7PL/yH16BWxoJQkbPP0zNCVJLR/xFfYUGf10NnUU3Zg6N1IkFJYuj6cQhghGSUg+pHYYDizwgLojSRRzR60RTC3hOaC5mRHY7n4G0amQLw65FlbmFjyG8w/Ho24pJiJemZW9hovKlc1MA4dgsjOdvX2ndsz4epg3fW3DID6EPvsSyCpA/JfGLdx3cpqpbdgp00QSaZs8gn28kODxFOCia2CL7a3tRnFspOgqj4Bp/XbZ9XQGWZ9jlQWLvVxKSDLK4SmMze/TR3bL44oioJPrZcHzXuy6OdyyDFG9brP8TvrdCpdlWdrj6lRVqkFZ9VZqH+jNtaVtWPogsI1dYT+liJntuKLn9PAcwkImqXyPUMrFZx6weDX0/nlmZKDDQNRhvD63PKJ5n3f8aRXZrMlQd2PQI+QVJe6juWp56awGiBFa9MeCfzBSHX5cccmA2ZAI73FIgU/9XjuqAjNKPvNBwHQd3RphH7mdeddZrtvwVYUPh3dnNGdHM7dEVe69jfxbvKrTxeVXO/VIEdjv+CwGu8DKfPi60nfxDjNihsbLecPt2Cc4b0pJq15dC0EIS8xxTy/7PO237+IJPZEewsKo1QZx+8T4T4ikd9VSVntoficjWOC31i8RFCJUPRYLl9kfl55Dj3gG6SjbajYf9w8a8JiEpjNkJREED2s1ekiaNvvM8ZV1bkCgSmpuEM2/+T2BoMZcfC5448S463dGQ7uNK1RerDSwg9APcrhYjhcEvnzKtEn6J4SZBXsep7RvoP7U/WBca1/V9hPwnfoa7F8mwZx9JcpZpksI1AqtMX63+jWHwuhp9GpuCTh0S/5+ADIaTEj/t4Yp1O5extIEx55G7PzTxVaNlm0t20g72XoJVB0ObeW6Pm3ahFC59lRtmeMEK3NWyGJQ56XL7YMpTQxpVZQgXDBCorGOo+8whgTw6/f+q0u56HBu88AocRsiCmcRQ2yPzHEEagwfXfZijDjo4aLxk6YqJzakQfW/A3IhYB9ES20vB5EeU44h13lR6PeCdU7xExQ5RsMf6HmaxY1owf7cF5R3Xm5I0DjbJ4P6Vam76iql3X8AlYNGXVd+8Rkx13DbTDzxeLD4hhjxiojjFC5qfQ+Bf1zFNoYCplh2ZshZOSI06Qrl5wqvYGDectJiJhPNAfK4giDuFeJ10hjfMEIDzBdZEv45ncA4F7mzZFS9NWtZpQC0CNHcuX0gdSGhrDPM5Iy6qRdHcbHcaNCUNDAQQbSaWzPKdESxErbZIzJOnyQNjwLHHdQLraBfUy0SdKCymioeAiKAhgPoWGnjLXAATV2eW2Zmj/l6BH3H1Nvu//oaCMDnsgUnC6lJwQmaz3rr45ZQKELzASxsBMQHeo+rtpMkaq4xqE6MEaLqw+w6R3kVPi8/45VC4j9ENx0l/3zRBtQsjmLsDR9nt7CFQ8f+aHM0TmO64ob+M1T1T9DcTb3I0FpVfbA3hVknqGnZIU1rHM8yMJsUfJFiT9xkDwvpLpxD389OWsA5fvornq9CZzyaGa7gir1D4H9hPI3nb/plMtSI9wWT5Uv7nKrxBv+NjqDNCHnBGPs+GfGU06af98amhPNX3mDchcyY7gFbM0QVBdP8QNEambnjUZDxWqomViOJOUbfyy5QfNjGhBiiu43X6qpfTy0rs6IYLI7Cw89ahmPbyZ0zSSF8QceCz+FMNK/D0qUfUA/3wwKjT9sDVgdLALHqHkWFu+IAqX2kamiRAQlY1DKZ4DT0oK5RY7TBGKiqkLZ0ZfLIQ8Wepuzn8ixkGiEOlP3E6YS3Y7XcuMK278DZQzKGm1ZBGL4YP1AslE2JRhZPHBMfcJ8xoKErlH1of+zFfwQeD1cSwzZMTM51W0iESevIW4shhqIUYn3Zme2dfIg3m+wB61kbHCzP5A1OWLj6g4U4IGCFQkEHc68sucborwaemw58fIqzP2y1mifRF1ivEf/yWJBE2Y39G/GHZBg1DEaYuodUxE7VuQpNmZf5FOMtwJDUJoBROCa/dTXVkqvRDX5YW+BZoM9O4ibAnOp9v7GUIny3F/7FM/Y1nB4H2bqAVCZlOq48ew4aZXWMFBZIzDgRcZtXjHI12F5d2rsTRrM1RglxK+VjolsrXy/rrPFJkMJIqDuFlOvlB37sL/s4M+bNfYwC3Uh0IIJgzmyNW7uIDSzq2D11nUmdv+fVgHIucws/j+j1AbecPqNcTumKe+aZZ/WA9WxwK2MNsWGN610F1CsNqRsAb6XZzq/L/SzjI0z8kvOmbzkLV+cHCBqQgCXLbR4PwgeVhWUGWb0eDiYXsB7te4mTDKzc37C+nIHCgtycM4BmhQCTCeMhiq+A91n+S+kwaNHGWjupFUGpZXRqyweJRuiNWOBjKJxA5ftNQzJL7KEY8PVWz3BwLRaBC44fIwoNNXN1QcesbStotCY3+6UmlwTUf1/GnfSutTO7BmorDLRVh1HNlcl4LIOhIsyxwAxqjXnfKbGjhORI4PctceqXk8+IqLbE4oDFEKdL5BSxdi8Xz92UQ7gx3kIqussZ4YRwMY1rZvVsydisozF+10xccLIFSLW+UvJXEK0x79Nw3ZB/nRhEUviWFsJdF5ldEQTTchtQ6/idzPmUL0nsU3J6NFVL0EutjZ313yX+0+5QOFTwBIfY0riDH2CbK18MYhoWc49MExgNoD2/cve4HXq8qZtm81SB4d94ZIAwaw5K9rUeqmMRn54Cn1IjqYlh5o7k/Uudwmxa9bX3G5YtwHFmH65h/0or9bicHL7BuV5+8IN6AuW+KADrJ17kHs525E5XylL7uo4Uvl9srH/cMk9vEOOkL5lOztEprSrzdhiikDAfURCWNmqa2FKW5xhXpEpxhAFfiMqH/BOfCcqyI/ndV1VcfXyKKAzKqgW3WlJGNJNbPICqQOLPicVWZaCb2/CoXsbvbCxL81zxszcffyFTJ4WwIMJGlJHIZtPd4qw4hVOqvrzr7CrEtk5oFo0MOyLQx8Zf8fWLnS5XySYNDLNNZI0cJQ4gZ74VEVMAaVZMUHsV/jRYr0Wz7EPtJTxsnVfgoMVodC0do68mEBUTdyXHEw778EPLvgRGP6RNS/XUi483/QhzryElHK6gB0trLCy0lksDCMkJEAPl8jhqwajnuKW8dg71/IrsL6Ka6jfVeDz6iCXPmARIqWHdqAEXWThoqjziMQ82gq5d8lcZ2vMoSFMtLsNM7oDUDY3ZusPxiSqJvIp2oM50kTtDXRrizVoYP65Je7oUL3Yg2THxoimvvJ2R65KOxyCOJmCw22Z/Zbd+t09LNr7W8R4Ske3NjC5/G6CFSJjYPBji9TPZ05BcLO33r4l9rAAMSmNCbES0xB4EAIe4ojmdjYEsGyECEgfBsCsmt0qXIM2LxgptuCZKPyTsgB6Gzkj+4bEQ2hAmKYWlE2yyg4tpdY1yeVx9w0SWIkTfIgfPz6OcLwywPlJF2xQilPKTw9zWHp6ovSctfDzQ3rzHKhyZaQ5A5m21jaaC21MbUgWziTkH3HoZ2MysvvUiP7oNa0tqhQt9UZQrhE+KiFias+sLLGtXR3cSley2O1OuKauD40mRrlYzSdHfWDzYpAIhupl5JpO6uAKpWzZFKPqfQ9rXDKWkYVjFK4lwhOXK1isU0NwyRg/VaSA8p6WhVYFwa53wR/O5exox9pbSXsC+D4uoZjtRKfOFHAMJTGMU8T/a7Dbfxe0WGNJecQWLJJpBR6c6XJWfknbttAVd4Xy+Tja4sFOz68WDg8qO8T1EdcXeHdZqmhGGMb/uCgY1YUZnGOqcHnjXsMRnH70NN0UK/0rkftTO3cO6chm1qwTRsUecNBB60XEaZmB7BHxjKNd97I3BruccS9qzAxzLTah2YPkzyS+L3+QRUmw7gyhl6BWvwZLh+XoWJ8ml5f0kabh1Z/bsvsCRwvKAdl5rdU+PK8njQuHy/XUS1/7I5X1iUt0VovHADdC57WOGWTX3P6rl5/E3nvi0hg1QdLo3aItceFr0IO3zbyAZhHQzuym/HmZctOeBcTbeALo86gywVv6MUhSRB1jnyzI/2N5omv69P2Tm8mX0WwFdVDMgmntWEMpYsGZGL945GAaTfzEbwXYGfXSA/IR3deeWMrhi+Yor/qkoaGOy/d/Ek8uXUKJNisWOvkYyA7tItmkDbu9rvB9+cdM9MMO4WBScZtlGFGpEeXt7BHWmEtE3QNioVM6GPYS92bKpM7iM9gmbRsYDcjHeZTJjS+JHCu7HNN1Wwec298udBO2w1H3gpTuKe5gU22HD8IF+wNhqYbLqCYUJA+tcQI0QodOQkkqhhmWgmMrz8pX9Lxp/zWqndLkCtxUzloCIdGxtvLI1otsz7gSdmScfZcIJRAGn6ll3hdzTgg/DY5azYTA5w6TLP0ykNLSKVzLgc1d8fuNPpJY3fliJxwCcccj6GZM82ZJyxuZ2OkSUtqxTOwxNdH5R0xx+FHHNUTGJhwLNpU84nbEOQfAvOU43eAVH0ltgDB0E2CaCWSSp/TvN83UKr4j2KBlELPK8cali8ZHkRfiTOTVv44B+K6/9Qa0kUrBAOqiycBBcI738i1N4rzXP7nKX7eM04/dUDDy0rk6uh1ALwQ4ooNIK0ig496EANzNhLA+xiCMpBE+/qwDVaZxNe+XWD3tg1rPOVfhUSCc3xzgyQWzViiSJozCbAizKPaycBMNWQRezyfrFGPSEE9rF5OI3ptHZsn2mXKkOdDsQpziJtSHrjIAs8jehR6VMXqqbIiy8W1hzGFydO4EocSR0KwEFNPga7WJZlazThpO+jynop9nWf44Ndv8EyNozojj0JBtc77B5k+KWpZ4s6YAqsN7ZQcYY3jQo+85oKC+JqokjkcIOASZn/wM8SxmIauMJmiX7cEWXxgRKwQ7UyJgUCqjHZYV+5UM07fY5nGYHNvFMdvnoLVnhIbgj4MoH1lwBl4A7bfrZzGx3PqMHCehINwwCouePuAnx/Lm5y5Hjx9A0oilpCkh938bkuxXdDghYNMIep7uz49Kia229MwmWtmnlkUPuuHwArx8jFL0EiS+nc1azayq//V4t0QM89awEni97hkwSm3Ad/chO9yHPQyQLqq9udbbWNb+VCp2ehpYSsnplKUQOozJe8mZ5f1XR23ADfnPDZ+yPSBSa1swbDJXIJcnURELz0b11QoUbXB/IgghyVZkETb6FIQgMJIOMNZnJwAIaReLcSvummHgTixhA+eF6In+1o5WtjjsNg53PT4+cblzEx+wdN7IHuSJGSmhw4kHNeyv2kYEUKyZhljtMtMAjxt82DbZhT9Rki+iqCAphUcOBGPVW9wFew5hxncZZcNPTk05emtYDZU9YimrKECDpC2536t7Ti8QahHHs852P5jsqSFbTUbycjh/mc0OpZWWE3e2aTnNNgud+nxEjZAeBcTGb+7yc8ZvD67KZd19odN0S1YqvjhYQiQSewIN7HZbn5MCUkwadHsa5XrOGm2j3UsvBFMWiJYelW2K9Bt+bX+TtgXxnuFvUXf4vSAZkf25SLmpZhNvVXxdkkLyngkMvjZIupWj3u+IdFiJM6pqE0K/+KKByCj+hky0g0Vt5haXZdz8KQ3C83a6n0Fig3b6R3ch58BH+i729SFGWogsrcb73pWQscCJ8q3i26rY/OSdt3dKSrxLtpnavgLp/qDZBxfyLh549IraP8N0JTPsL8Nhzh+VmUiSgMza2TjuTxvXkmZdjoAxCZEql7m8dZhN3a5UB/SQAc+3+G2rLGhYscNqy8EkhfHyEZS00zHf+NI5eQ53cK/wyKWAew5vgKUlec84A+Fpxz7zWlTKicvHKz3xXxo1u5hY4H38w6fdSo0gGO6ElGzZgB1o2dF8wKdFzNCDeK2Ng4racpEup+ViQ3mUek5iY10P0/HQQVDFGReokws5j+xWi4lGRdyrj3hFx1iWv8w2Ayx6cQpv+Q8NUvbKVwQjUPkP95XpBrDjFZickMEZ+8gp1TpFy98zeEOO3IRnnn+LyEFBduwLNqriG5TCvWtN8/1LU2JhmtFLir4Ic/mMvC5OQPLtq7EACc8FfrEWd3yCG3v63LHM9WZgddGwAhuXPwhusSPPCBtFL9za+EcL3idVsMJKINTGbB4bcoHNykxiLBhX44Ig/oglEO1CmBPIicOH5mKlesViGrwZ9wNzWatgcmOWfBU3vUNbNvkzScOVUezEGvqjDnOAKifxEp88QMXhf5uBi1JDLzIIa2TmWDdN2fqa5IYUPETceQl284A8kybvmq1YLZAANq4kx0q6suWDduUbhZmfO1ZnRd4UvywU6XzqKihFuXV0IzQpxvI7ZGzDRhlXlUB9XQNOrhNYn5DZqeQ5mKELSr5bnnSnzuWAl1BYiLWKcwqDl9faQ5tw18NwTYo+qZxNJtUWSqbKsX7rUiEILsIpk8d6eeXqcoYKV9BpO4ihTlklTU3MH9VetpJKB4zS1e55YmGbRdHnwznWDobcwexd/jqjq9uyM9vufAN44ndTRwTZwBG8h7z/IBBipFMre0smwdgMnyDkhIYsW/dBwawHnsYxaXYPmpzsEXUbtb/2o+ku331LDpXmJfmn7ujM2uk4hFyUOKdM09nArgTHUMFhZzu0Vje6q5vtLyLX2Xipnh7+OEErc5TDPSyfYlIp7ahwQTao86O/XDFdkKdn12ME0Zidq78kR1tCngms1/ChH8dXBVrtZ05HEjbWBcykaBYVZMHm4wReYlABrMhKQYc348+WMp5aq23ZCUu91ump7D2ZIxLwiEIxP+3Q2YaHv+On8kRr0e+DTjh84o+OG5/oW2YHERHx/fo/FXqTWocphoOgpICLkG8Kve8jGG0KBH9DRhiiukfo/qW37eou0Kl/5bZsoX7m7URWJwCjinvbp19Yxkpr91dmtUu+Gg1+7N30cRpr2NWIMsAVOFRJhVE+aIhoMRAfzY3dfsyS+/kJa4kOHbAXSyoVuY4EUOdvqW+8nUtW3F07avCSk1sKphwIvfSBJyfvS12zguyUOgcqNLV1rp1sQZPLmbCnutZI7iwfCpU4B6TQ9EfGlBc5uTZnqbk/X3i87eJaa3otRES6xsQmPHTRnw5KRyzi/miOroJNJY9fqkh9yYlRMxk1kORY3t2TroWEAPFfcUXKA53b5K00/PRxaQ/pdhjcOAiE3bKgJS6HiDKAaMJG3m/Gi/dMvSlwf9dY+c1j6ATbtgAZeQqdgZ7hnWED0tWHWV0E/FbWIrhVUgbewOkZkhANe+plER0L1H9se8Z1S7ScthaB1ZAA8wUR+ZmoICxNGhhO2kbjHDrsYVquIFv1kHlY17ymFqv7dEk7uD6peZrQ5IXNSiwOGNa+zZCeU67Kptuol5AZlTVdjZzUw6e8MTwASbu3dyYJCf/GRhlcXL/4zsWoWuTRtmuyGfgzDwa59zuMCbaLlZfAwcMiXWNeAbDF4P9o4gJL2mQn14GteKBl+82QEN7zd6iUszrSyn1aFCrDZMaeuZ+AiYdIgfU7YKtyeHZlarpRK3i0E9FrEFYkatJBIg2o1PhHjWFjjkOmcGQA5FfNgamncISNifP+XLRqdyLEAPHbOYt/e+C0IX5sENM0U98twDj18K+CxsNLU9C8vNYe0+QB9EtsFLIIu+aiPn3FLU+ZlR/qR4KWXDa27CXpsSyfsWu23LvJSVVdm+s/MXT4HPUtJueAJts5l0K0BUb9DydcERiCUPPzBrD7/Ak986DnLG/R4l7ibIfeynk4lwjD7h/Mj5qpa20erCcQv/MT9casafYyJVqbRw4hrUFzcFKRH4L75dy018jZ7oKeIjRnYr5rA9nIEHQJ+vp4AUeKd6aBXlVfjdrpp8tfkzrYe+QndwHVmVWNycaWfq2bzQq7PgvtcKQnk8rjNbE36xI6SOkOyAZYEGwCAipwNA9zGqYjGcwv5Iq+Jh4jIsh3HGUeRoYm5rcCt/GxITm+IIDqAK37MtZ02RPOQjYUtEsDz5TwXaUyVpaUnFRdyRC8yZyz9IN8movcrYSRS4LJpxWQK+9TcwYNOEOrQEfz0J0nDfr/Xm7yHQ0E8AfWJRooiicb1FIDBUEbvbkg/8tVZsplPjdClPzZUIuUya+BZKFXu7srTKTLH3RSramjYDo1EQxUycQCnhYE8UISYKn7GsPt7h00Lay9uqrc7zCvun/pVEa/NlByRGakeQX/9+QBWxyFpAn49TG9EOWGEwrehzFAy15IhEt/rj4YvckInmA9CuBQcPsB16HYi8AW0iqGbxnaEZfpvzfoSsC58gDI0rgaSPCPfVsDY6D+/EKzoUWetIMe+3JVcPKxPrRxttjStlEDGnfTtQzo7vzjCoDysTdun2LJ0vgv+7mte1go5k0g4fiDyKeIGelWRilARG4sWzZ6BStDvZy25/bOSAUAHCN0IPP3aDsdkO07yxWlzwH88OUUh0Fr6iyoXD4Q690meCqGxAk5oyktKUHWZjf1F6IMdKRmq1hNKBf2Kw6+ovVFnVX6GrScpInAEoalkwG30vcwBaPQkfR0Z5Rxb/LvzXOybtWuRjD29rfGc/S7vkbTBtH+kMTQUb0sadumTO8R3T5dyaQ7ezsyS93IxJs55D/ywcoPUZa6zw71o24YlWehPKBVBQ043OfLQsCyCcnXwhJinSlvmuCMgphvRAG2BKQE8eiGAed51ivSekw+Jm7IWUA8jwwbJKRKVRx5mfBSeo8fVjjwUENPPdgqI+C54yq4SGxcnnjsDPy7A2M70WNBkJQBmmUNH4V9jcMa0cQHKAi5uwie0OS7taQVVji2vDxlYePwIzkt1y7B1cpMmlvs6ulSPXQA3KqZZ+Z0ndewJj3reKBT2t3KEvheWKFc8ukEnG82SfgpSDtphoAvhrWP0wFs/dpxVSMh3RQS+YwAt6Hda9c/iWbXVAi1rdLYhN7LLHD+peEwP/eHzQ4+A0EFeoiArqIyYe0UL/aYNUcX2YG8y8jtXmZJGZ4PqswH9gLjzbZXhnr7BsNR0EBwtTt/5E5w/h/nTcH6qWygWbMXfRRT81Z4rI2zk9ZxkxK5Yb2L7XIJNorMRYRWO1Gw2rREGL/n7Fs+f2tn+QC4SUp0inncphqTllYNKIsdMGiaZwz/yj+uIeFed/rmwrcRrbl/dxJgsuN/Z/hnfUUggnZP8xyD/LPC3HXgNlYDNuEMiDyjTzvdZYQYFRL2GGegBveW67h1WuwP4NhZqjeXuIpRy1NbEAgkoFbRZJnUAKO4JvkUWQ0abJgr0sCXhARm4hrSKYXenw8GCfetq5qG2GnAKk91epn0t4cX7vvyFMClSqY7iopS/68M3ZeE54nEQUR78MqlG3Xmt1EGt05rRljt09PSSGn64BcmTxjG46gX7ifh4Ku/mborajm05hKNXHlylIVZFMcAt+zAxOj4khHdRQNnXgpGfgEdACXD0iT/3gj3rh3i4oyy8dcIZWK4n1sNPneksJ3tKlFLJ+G97OPJZGT0OfaCOcP2ljnOFi0qRXVL5ZC2FVCQvB4v1mSnl7DEW8VCRAesnn3dVB5YFFOo133zwVhQRYdYyDcssOfLqBa6C4+jRpDdEYuaS1ZwAvZ7EzmcC4tRnOAs1ecQATiB6SOqVhcEaYnlY/N52ORgxWzvUA70pCpdODhCifzC36GWI46HJHnquoujXNX7QtdAAuI3qwwJgnweHnUr99IXkPbQqz0wvhTGFflPmL+TCyKSPrjSXYbw/Zm+C6PAxu5rTbo3gWtjkNxcXlBn8vFa8N6V99CgCJWEXnw59/vE9d5Gq976pw0rEuFkTVBS3WpkNF0emsCWdKHjUugQkTgw/gQwc5bNQV3oaTBU/t36ASIo/X/cDx03LK1yJqKqEWwqIE5knlm2QDHfxVEgpuk1kWGsRiBTju1VDfZUwpSJGdFcyHx2otwWq4dvlsXEuj8WXwQhZPXwDMbLBL0unur43vDlf0l95cPo7b+u+MT6xG4tagSYtg09edmrJ9hco4fFFFkb4vPFS5MF6E2o4WlVFLuovVgNuqzosJcbLtR23qIRh7oTvh7yE+rDO876fuahpi79JqcZGtVAIUe90cndG9K6FanbwIToRHt4z5T9zoAkY5sDVnM31EY5MUnPDWsJgGxevUGGqxiNR5yoi1/bWZuAGMZskaXAOPyJW1q/be6zD7Q/WaFa7mD4X6BlqMK3CyOWe6syrg4Iqf1jzHwYFkDtQVzOS+YL46abQYnldoNrkS9P0v1VZ/Bf3w0P8Mq7Ia2/zGTYAQG+QbMzKkMHj3Ot8Kfw6AejG5kVQfwBhpjIU5JH5MJwFew3apasSqRwNRYbQV8NCH/i9SaimAsAGwssYibXZpZRb5rPENojt3COxTlvqCH8DHWcE12n6570T/8xcEr6qfYb1oBAWWmoeu5rbqt6GKnmQyPfiM74xxESs7HQSyj1vDPYkOBkiA/D6Pme4VkoRmLU93Fbdbs/k3QqcEuDMbkFNEUlGXUwOW7vJHzCdvFFR5JX6wgfbjm4YBA108dZMdf5w0k6eHAbJ9m6CIGGwa2wc/WKleDMt8y9qO5b2SLYpsceYpuIl/waeVUhpix6khFxrlcyAN+Ggiih050sLdjkz0Sxnx9aLeetvmjbCUUuXB80kpbZLl2lYoE1v9FzreYM8HR2ICHUW6dEoU9gT1wryUDGmee8nOGsraub/b8VKG0WBJxbRJtYmJTcbjb0hf7dyVgEK8ee7Rgh0x14gp7AFvB+6gCayQoC9Jj+3NMlemBjeFQjfZ5xUIsTMkl4SpHgwf8jU8Fz+ZxmyfVTMqBXsQIp7xd6ErZVa/od3dSxVrzKTcI+9nZdScGt/WFeN4tgxqSA/Y3gvj+J5nD4zE0B2+7FLxGARMCU6pr5daWc1nOPVfiH9XFU7j1dd1Ks4qqaXrAXTbVBST7D9VIWI6H5t9CidUP7uenrAsPTzV4JguESMZDgloRp1Bd7EvyyjdbMK0URPLOfxrmikps8fMQ/AwNAg5CVOhLHpNDa9qPNe/jeAwDhPNdzGpDT4Vz8WBF2F2ozJxS7T9u1FrDdZDtzekfPX+4Xm9uX8QViXRJ4oCvqCCL07+zcyQTS7qQkyMO4iJkJjnWDxM/5IvJfGeKe31CGozlbsNBQxakpb44xXcbkF2J85g7CsVj9DdB/9m6fQT1x+3E8I/TifoDaIVtMnZABrXUZvi+y0DPUoqujW/4p/OJq1o5LrXA80ZTF/ZgEOyjVa7+oDAfI6IDx2sXADky1nZXQXmzwkdfznlM//nGyaWSBvOIbzdKYZPlISMp8Z7rxUCZAQz61n4xUO1RrC/HEueTJIcI6FGJl/5PlS8LqFxo3X/DHfJbqEVNupbLQp83vptRb9XyFIkDMxpkcEdMfgZ8Fs1FbFYxd7iAwjJ2LAVxNl8AtILrn59RDAItyyOz1Q5s1nfhjZcKz/VJI4HsE5IsQbtM4PYkQQVQOs63/7koJoEefS5rmjLT5yjD9jGzonzyKhiB59FcAIy1Gs44AAA==';
    const {points,links,rows,join}=branchGrid(woodSites);
    join('exit','start');join('start','west',624,866,598,826,561,811);join('start','east',850,850,897,841);
    join('start','mid',740,892,715,826);join('west','south');join('south','nest',485,919,472,942);
    join('south','bend',379,853,324,902,256,919,204,901);join('bend','dead',103,852);
    join('bend','oak',199,785);join('oak','fork');join('fork','block',146,642,91,647);
    join('fork','red');join('red','deer');join('deer','stone',149,532);
    join('oak','stump',255,684,303,695,350,733);join('stump','hollow');join('west','stump',465,792,457,743);
    join('stump','cross');join('red','cross',306,568);join('cross','hill',390,547);
    join('hill','fern');join('fern','cliff',505,496);join('fern','rock',508,573,568,581,587,625,542,670,603,687,651,716);
    join('deer','yard',268,482);join('yard','hut',257,409);join('yard','post');join('post','ridge');join('ridge','hill');
    join('post','twig');join('twig','wall');join('twig','pine',332,321,345,270,305,245);
    join('pine','logs',244,217);join('logs','woodpile',138,178,151,127);join('logs','fox');
    join('pine','high',335,153,392,119,418,123);join('high','peak');join('peak','lookout',521,74);
    join('high','trail',439,217,475,247,460,304,487,356);join('ridge','trail');
    join('trail','moss',520,416,588,396,598,374,585,350,615,322);
    join('moss','pass',640,286,680,309);join('mid','rock');join('rock','vines',732,686,788,667,799,626,779,585);
    if(q.cut)join('vines','upper',737,507,801,484,813,448);
    join('mid','iris',807,751,890,711,895,674,860,632,886,599);
    join('upper','pass',860,369,842,350,790,337);join('upper','gap');join('gap','pool',964,459);
    join('gap','cap',966,384);join('cap','north');join('cap','stream',1069,399,1080,463);
    join('pool','stream');join('pool','iris',981,577);join('iris','shore',980,650);join('shore','stream',1118,594,1114,549);
    join('shore','low');join('east','low',1005,844,1008,774,1062,739);join('low','far');
    join('far','bank');join('bank','saw',1273,772,1221,804,1235,865,1222,910,1173,934);
    join('bank','eastwall',1332,716,1360,671,1447,678);join('bank','roots',1274,779,1290,844,1337,918);
    join('roots','end',1410,852);join('far','gem',1210,634,1242,588);
    join('gem','chest',1317,560,1382,553);join('gem','blue',1215,502,1226,459,1287,433,1299,378);
    join('blue','cave',1406,389,1455,380);join('blue','water');join('water','falls',1385,280,1368,228,1398,196);
    join('water','bridge',1267,300,1189,286);join('bridge','spring',1128,230,1183,197,1184,150,1225,131,1230,96,1264,78);
    join('bridge','north');join('north','arch',1004,276,959,260);join('arch','birds',1000,172,999,128,1037,67,1100,50,1137,61);
    join('arch','glade',876,204,856,226);join('peak','glade',567,207,611,219,677,203,705,234);
    join('pass','glade',783,284);join('glade','willow');
    return {points,links,spawn:[72,97,3],tiles:rows.map(row=>row.join('')),displaySize:24,stepMs:92,walkCycleMs:400,image:'story/maps/quiet-wood.webp'};
  }
  function woodLine(who,en,ko){
    const line=sbLine(who,en,ko);
    if(who==='수호목'){
      delete line.portrait;line.meadowArt='treant';line.speaker_en='Willow Guardian';
    }
    return line;
  }
  function woodEvent(key,q,done){
    const l=woodLine,talk=meadowTalk;
    switch(key){
      case 'intro':return talk('고요한 숲 · 한쪽만 깊은 자국',[
        l('나','S:The wheel tracks V:stop M:here.|S:His footprints V:go M:west.','1:S:바퀴 자국이 M:여기서 V:끊겨.|2:S:발자국은 M:서쪽으로 V:이어져.'),
        l('버벨라','N:Wait.|S:Something V:is shining M:by the stream.','1:N:잠깐만.|2:M:개울가에서 S:뭔가가 V:반짝여.'),
        l('나','S:We V:can follow O:the tracks N:or V:check O:the stream.|V:Remember O:this fork.','1:O:발자국을 V:따라가거나 O:개울가를 V:살펴보자.|2:O:이 갈림길을 V:기억해 둬.')
      ],done,done);
      case 'hut':return trailRiddle('오두막 · 나무꾼의 기록',
        l('버벨라','M:At sunset, S:the birds V:___ M:to the old willow.','1:M:해 질 무렵 S:새들은 M:늙은 버드나무로 V:날아간다.'),
        ['fly','flies','flying'],'fly',
        l('나','S:Two birds V:fly.|S:One bird V:flies.|S:How many birds V:are M:in the note?','1:S:새 두 마리가 V:날아.|2:S:한 마리가 V:날아.|3:M:쪽지엔 S:몇 마리가 V:나오지?'),
        [l('버벨라','S:The birds V:fly M:north.|S:They V:circle O:that huge tree!','1:S:새들이 M:북쪽으로 V:날아가.|2:M:저 커다란 나무 주위를 V:맴돌고 있어!'),
         l('나','S:Someone V:is knocking M:inside the trunk.|V:Listen!','1:S:누군가 M:나무 안에서 V:두드리고 있어.|2:V:들어 봐!')],done);
      case 'saw':return trailRiddle('개울 끝 · 진흙 속 작은 톱',
        l('나','S:The stream V:___ M:under the bridge.','1:S:개울이 M:다리 밑으로 V:흐른다.'),
        ['flow','flows','flowing'],'flows',
        l('버벨라','S:One river V:flows.|S:Two rivers V:flow.','1:S:강 하나가 V:흘러.|2:S:강 두 개가 V:흘러.'),
        [l('나','S:The water V:flows M:south.|S:This little saw V:came M:from upstream.','1:S:물이 M:남쪽으로 V:흘러.|2:S:이 작은 톱은 M:상류에서 V:떠내려왔어.'),
         l('버벨라','S:The handle V:is C:green.|V:Wrap O:it M:in my bandage.|S:We V:can cut O:the vines M:now.','1:S:손잡이가 C:초록색이야.|2:O:손잡이를 M:내 붕대로 V:감싸.|3:M:이제 O:덩굴을 V:자를 수 있어.')],done);
      case 'block':return talk('무너진 바윗길',[
        l('나','S:The trail V:ends M:here.|S:Those marks V:are C:deer tracks!','1:S:길이 M:여기서 V:끝나.|2:S:저건 C:사슴 발자국이야!'),
        l('버벨라','S:Boot prints V:turn M:toward the cabin.|V:Let’s go M:back to the fork.','1:S:장화 자국은 M:오두막 쪽으로 V:꺾였어.|2:M:갈림길로 V:돌아가자.')
      ],done);
      case 'vines':return q.saw?talk('잘린 덩굴',[
        l('나','S:The little saw V:fits M:between the rocks!','1:S:작은 톱이 M:바위 틈에 V:딱 들어가!'),
        l('버벨라','S:The vines V:fall M:away.|S:This shortcut V:leads M:to the willow.','1:S:덩굴이 V:떨어졌어.|2:S:이 지름길은 M:버드나무까지 V:이어져.')
      ],done):talk('덩굴로 막힌 샛길',[
        l('버벨라','S:A big blade V:won’t fit M:here.|S:We V:need O:a small saw.','1:S:큰 칼은 M:여기 V:안 들어가.|2:O:작은 톱이 V:필요해.'),
        l('나','V:Look M:by the stream N:or V:take O:the long way M:around.','1:M:개울가를 V:찾아보거나 O:먼 길로 V:돌아가자.')
      ]);
      case 'chest':return talk('숨겨진 보물 · 수정 두 개',[
        l('버벨라','S:Two crystals V:sparkle M:under the leaves.|N:Oh!|S:A beetle V:lives M:here, M:too.','1:S:수정 두 개가 M:잎 아래에서 V:반짝여.|2:N:어머!|3:S:딱정벌레도 M:여기 V:사네.')
      ],done);
      case 'guard':return talk('초록색 발자국',[
        l('버벨라','S:A green trail V:runs M:up the roots.|S:The monster V:is biting O:the bark!','1:S:초록색 자국이 M:뿌리를 따라 V:이어져.|2:S:괴물이 O:껍질을 V:물어뜯고 있어!'),
        l('나','V:Drive O:it M:away!|S:Someone V:is calling M:from inside!','1:O:저 녀석을 V:쫓아내자!|2:S:누가 M:안에서 V:부르고 있어!')
      ],done);
      case 'boss':return talk('숲의 수호목 · 닫힌 뿌리',[
        l('수호목','S:My roots V:burn.|S:The poison V:spreads.|S:No one V:leaves!','1:S:뿌리가 V:타들어 간다.|2:S:독이 V:퍼진다.|3:S:아무도 V:나갈 수 없다!'),
        l('나무꾼','V:Please hurry!|S:My little girl V:is waiting M:at the gate!','1:V:서둘러 주세요!|2:S:우리 아이가 M:성문에서 V:기다려요!'),
        l('버벨라','S:The willow V:is fighting O:the poison.|V:Break O:the green crust M:around its roots!','1:S:버드나무가 O:독과 V:싸우고 있어.|2:M:뿌리 둘레의 O:초록색 껍질을 V:깨자!')
      ],done);
    }
  }
  const kingdomPreviews={"d3": "data:image/webp;base64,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", "d4": "data:image/webp;base64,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", "d5": "data:image/webp;base64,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", "d6": "data:image/webp;base64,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"};
  // Source coordinates use the four 768 x 512 panels of the dungeon painting.
  const kingdomRoutes={
    d3:[
      'exit 383 495 남쪽고개|start 382 436 바퀴자국|east 538 436 부서진바위|wagon 574 448 전복된마차|bend 541 367 마른개울|fork 626 349 메아리고개|rock 716 322 무너진길|eastBridge 605 293 밧줄매듭|climb 639 229 사다리아래|dead 731 267 낙석지대|mesa 638 161 높은터|top 676 131 능선|chest 714 85 낡은상자|high 495 164 북동쪽다리|red 467 273 절벽계단|cross 399 286 붉은갈림길|middle 351 357 가운데섬|anchor 221 350 다리말뚝|camp 158 361 빈야영지|bottom 158 415 짐수레길|edge 109 451 절벽끝|pit 48 410 돌무더기|west 101 288 서쪽계단|hole 36 285 모래구덩이|westBridge 162 229 서쪽다리|cliff 56 166 좁은길|wall 65 118 바람길|ledge 89 58 망루터|upper 145 101 서쪽절벽|rim 281 211 돌기둥|pillar 326 184 무너진기둥|north 382 163 돌문앞|boss 383 89 거인의문',
      'exit start|start east|east wagon|east 528,394 bend|bend 578,367 fork|fork rock|fork 624,306 eastBridge|eastBridge 606,247 climb|climb dead|climb mesa|mesa 624,138 top|top 675,93 chest|mesa 576,162 high|high 472,186 498,211 470,232 red|red 537,303 eastBridge|red cross|cross 388,315 356,329 middle|middle 381,386 start|middle 290,367 anchor|anchor 188,347 camp|camp bottom|bottom edge|edge 102,413 pit|camp 107,358 west|west hole|west 146,269 westBridge|westBridge 148,212 90,212 cliff|cliff wall|wall 92,94 ledge|wall 98,97 upper|upper 137,153 55,173 cliff|upper 217,106 291,92 boss|westBridge 215,245 282,232 rim|rim 293,249 388,251 cross|rim pillar|pillar 336,167 north|north boss|north 449,185 478,164 high'
    ],
    d4:[
      'exit 1152 494 남쪽마차길|start 1145 408 깃발문|west 1129 383 붉은깃대|lane 1025 386 골목시장|flour 1009 346 밀가루골목|yard 947 342 하역장|bread 1017 289 빵집좌판|fork 914 249 꽃시장|low 865 372 남서쪽길|road 949 442 남쪽담장|westgate 835 287 과일골목|stall 828 197 목재상|westend 832 67 막힌담장|cross 900 112 서쪽야영장|bottles 993 123 유리병길|arch 1073 187 서쪽문|square 1151 246 분수남쪽|north 1152 170 분수북쪽|shops 1230 191 동쪽문|iron 1345 172 편자좌판|bend 1439 171 마차정류장|corner 1323 108 대상단숙소|east 1293 212 파란천막|fabric 1294 288 직물골목|fruits 1240 321 과일광장|side 1278 368 수레길|round 1352 372 작은공터|wheels 1444 345 바퀴좌판|hidden 1437 255 마차뒤뜰|chest 1495 405 비밀금고|boss 1152 87 중앙천막',
      'exit start|start west|west lane|lane 1016,424 road|road 867,446 low|low yard|yard flour|flour lane|yard 946,301 bread|bread 964,237 fork|fork 899,287 westgate|westgate 832,354 low|fork 902,219 841,214 stall|stall 846,151 893,144 cross|cross 873,104 862,67 westend|cross 954,92 bottles|bottles 989,164 arch|arch 1015,233 bread|arch 1128,172 north|north boss|arch 1080,211 square|north shops|square 1220,220 shops|bread 1037,294 1134,297 square|square 1153,298 fruits|west 1128,321 fruits|shops east|east 1332,200 iron|iron bend|iron corner|corner 1326,85 1422,87 1480,137 bend|bend hidden|east fabric|fabric 1335,280 1365,256 hidden|fabric fruits|fruits side|side 1265,401 start|side round|round 1370,341 wheels|wheels 1476,324 1473,267 hidden|round 1360,441 1425,438 1441,407 chest'
    ],
    d5:[
      'exit 383 1007 나무문|start 378 933 유리바닥|west 269 934 아래수로|valve 163 962 구리밸브|loop 155 889 장치실|stop 106 971 배관끝|bridge 228 874 서쪽철판|circle 144 801 증기실|pot 146 735 초록솥|up 105 652 서쪽관|chest 45 598 금고|corner 247 638 유리병선반|left 244 724 구리관|flask 270 761 빈병|hub 365 784 중간밸브|core 371 849 혼합실|south 544 937 폐수관|walk 606 877 남동쪽철판|east 546 805 동쪽관|lamp 674 781 실험램프|steam 603 767 증기굴|balcony 603 692 위쪽통로|turn 671 690 푸른관|end 708 626 약품선반|shelf 553 669 선반사이|lens 394 678 집광렌즈|stairs 315 669 서쪽계단|boss 384 589 검은결정',
      'exit start|start west|west 262,878 bridge|bridge loop|loop valve|valve stop|loop 92,879 93,815 circle|circle 198,805 197,873 bridge|circle pot|pot 91,732 89,668 up|up 109,596 chest|up 191,654 corner|corner 262,683 left|left pot|left flask|flask 331,762 hub|hub core|core start|core 274,851 bridge|start 460,911 496,910 south|south 600,942 walk|walk 551,885 east|walk 610,827 674,824 lamp|lamp steam|east steam|east 458,804 433,832 377,827 core|steam balcony|balcony turn|turn 674,629 end|balcony 569,691 shelf|shelf lens|lens 398,751 hub|lens stairs|stairs 269,675 corner|stairs 314,604 boss|lens boss|shelf 555,602 630,603 664,632 end'
    ],
    d6:[
      'exit 1152 1006 성문|start 1151 939 기록실입구|archive 1115 892 장부보관대|west 979 896 서쪽철교|turn 975 942 쇠창살|fire 866 936 불꽃회랑|westgate 811 825 횃불방|hall 890 814 서쪽복도|side 887 768 좁은다리|corner 862 734 경비초소|storm 862 621 폭풍회랑|alcove 810 621 빈감옥|fork 921 682 서쪽탑|inner 983 685 중앙철문|tower 981 733 석상실|dark 935 828 어둠의길|cross 1062 771 십자로|east 1230 769 동쪽철교|court 1150 770 중앙계단|base 1153 854 계단아래|path 1220 851 휘장길|ice 1340 857 얼음회랑|chest 1445 935 봉인된상자|red 1339 806 붉은깃발|stone 1418 731 동쪽초소|vault 1470 688 잠긴문|high 1372 623 동쪽탑|earth 1427 601 대지회랑|gate 1375 679 동쪽철문|post 1260 692 문지기석상|verdict 1150 690 심판대|boss 1152 574 흑기사의왕좌',
      'exit start|start 1116,922 archive|archive west|west turn|turn fire|fire 866,886 813,876 westgate|westgate hall|hall side|side corner|corner 862,690 fork|fork 916,623 storm|storm alcove|fork inner|inner tower|tower 1052,734 cross|tower 970,764 962,764 dark|dark 935,882 west|dark 1040,826 cross|cross court|court east|court base|base archive|base path|path east|east 1236,816 red|red ice|ice 1338,883 1446,880 chest|red 1352,785 1418,782 stone|stone 1467,729 vault|stone 1373,706 gate|gate high|high earth|gate 1332,669 1271,666 post|post verdict|verdict court|verdict 1055,684 1045,657 985,656 inner|verdict boss|ice 1322,906 1220,906 path'
    ]
  };
  // Each investigation pairs a visible landmark with an English sentence and a physical result.
  const investigations={
    d3:{
      intro:[
        ['오브','S:Five grooves V:cross O:the road.|S:They V:match O:the marks on the saddle.','1:S:홈 다섯 줄이 O:길을 V:가로질러.|2:O:안장의 자국과 V:똑같아.'],
        ['버벨라','S:I V:hear O:a bell.|S:The horse V:is M:back in town!','1:O:방울 소리가 V:들려.|2:S:말은 M:마을에 V:있잖아!'],
        ['오브','S:I’ll V:take O:the high path.|V:Check O:the wagon M:below.','1:S:내가 O:높은 길을 V:맡을게.|2:M:아래쪽 O:마차를 V:확인해 줘.']
      ],
      tasks:{
        wagon:['흙 속의 놋방울','🔔','버벨라','S:The merchant V:rings O:____.','1:S:상인이 O:놋방울을 V:울려.',['loudly','the brass bell','again'],1,'S:He V:rings O:something.|O:What V:does S:he V:ring?','1:S:그가 O:무언가를 V:울려.|2:O:무엇을 V:울리지?',
          ['상인','S:We V:sent O:the horse M:home.|S:A golem V:caught O:our wagon!','1:S:우리가 O:말을 M:집으로 V:보냈어요.|2:S:골렘이 O:마차를 V:붙잡았어요!']],
        ledge:['절벽 위의 오브','🏹','오브','S:The golem V:holds O:____.','1:S:골렘이 O:다리를 V:붙들고 있어.',['carefully','above us','the bridge'],2,'S:His fingers V:grip O:the boards.','1:S:손가락이 O:다리의 널빤지를 V:꽉 잡고 있어.',
          ['오브','S:He V:is holding up O:the bridge!|S:One rope V:is C:broken.','1:S:녀석이 O:다리를 V:받치고 있어!|2:S:밧줄 하나가 C:끊어졌어.']],
        anchor:['다리의 밧줄','🪢','나','S:We V:need O:____.','1:S:우리에겐 O:새 밧줄이 V:필요해.',['a new rope','quickly','here'],0,'S:The bridge V:needs O:support.','1:S:다리에는 O:버팀줄이 V:필요해.',
          ['오브','S:My arrow V:carried O:the rope M:across!|V:Pull M:now!','1:S:내 화살이 O:밧줄을 M:건너편까지 V:날랐어!|2:M:지금 V:당겨!']]
      },
      guard:[['상인','S:The bridge V:is C:safe.|N:But S:a stone guard V:blocks O:the road!','1:S:다리는 C:안전해요.|2:N:그런데 S:돌 경비병이 O:길을 V:막아요!']],
      boss:[['오브','S:The Golem Chief V:saved O:the caravan.|S:A black spike V:controls O:his hand!','1:S:골렘 대장이 O:상단을 V:구했어.|2:S:검은 쐐기가 O:그의 손을 V:조종하고 있어!'],['나','V:Break O:the spike!|V:Spare O:his hand!','1:O:쐐기를 V:부숴!|2:O:손은 V:다치지 않게 해!']],
      end:[['오브','S:He V:opened O:his hand.|S:He V:was protecting O:the last wagon.','1:S:손을 V:폈어.|2:O:마지막 마차를 V:지키고 있었구나.'],['상인','S:We V:still have O:the goods.|N:But S:someone V:cut O:our ledger!','1:O:물건은 V:무사해요.|2:N:그런데 S:누군가 O:장부를 V:잘랐어요!'],['나','V:Let’s escort O:the merchants M:back to Syntaxbury.','1:O:상인들을 M:신택스베리까지 V:바래다주자.']]
    },
    d4:{
      intro:[['인디','S:Each shop V:has O:half an order.|S:My half V:shows O:a name.','1:S:가게마다 O:주문서 반쪽이 V:있어.|2:S:내 쪽에는 O:이름이 V:있어.'],['디렉','S:My half V:shows O:the goods.|V:Match O:the torn edges.','1:S:내 쪽에는 O:물건이 V:적혀 있어.|2:O:찢어진 가장자리를 V:맞춰 봐.'],['인디','V:Find O:the three stalls.|V:Tell IO:me DO:who gets what.','1:O:좌판 세 곳을 V:찾아보자.|2:IO:나한테 DO:누가 뭘 받는지 V:알려 줘.']],
      tasks:{
        bread:['빵 모양의 주문서','🥖','인디','S:We V:gave IO:____ DO:six sacks of flour.','1:S:우리는 IO:넬에게 DO:밀가루 여섯 포대를 V:줬어.',['Nell','the boy','the smith'],0,'S:Nell V:bakes O:bread.|S:She V:needs O:flour.','1:S:넬은 O:빵을 V:구워.|2:O:밀가루가 V:필요해.',
          ['디렉','S:The edges V:fit!|N:Six sacks for Nell.','1:S:가장자리가 V:맞아!|2:N:여섯 포대는 넬에게.']],
        iron:['말발굽 모양의 주문서','🧲','디렉','S:The merchant V:sent IO:the smith DO:____.','1:S:상인은 IO:대장장이에게 DO:말편자 열두 개를 V:보냈어.',['six sacks of flour','two wheels','twelve horseshoes'],2,'S:The smith V:shoes O:the horses.','1:S:대장장이가 O:말에 V:편자를 달아.',
          ['인디','S:The smith V:sent IO:us DO:a receipt.|N:All twelve!','1:S:대장장이가 IO:우리에게 DO:영수증을 V:보냈어.|2:N:열두 개 전부야!']],
        wheels:['바퀴 모양의 주문서','🛞','인디','S:Direc V:gave IO:____ DO:two cart wheels.','1:S:디렉이 IO:남자아이에게 DO:수레바퀴 두 개를 V:줬어.',['Nell','the boy','the smith'],1,'S:The boy V:has O:a cart.|S:It V:needs O:wheels.','1:S:남자아이에게는 O:수레가 V:있어.|2:O:바퀴가 V:필요해.',
          ['디렉','S:I V:gave IO:him DO:both wheels.|S:He V:promised IO:me DO:a ride!','1:S:내가 IO:아이한테 DO:바퀴 두 개 다 V:줬어.|2:S:아이가 IO:나한테 DO:태워 주겠다고 V:약속했어!']]
      },
      guard:[['인디','S:The orders V:match.|S:Someone V:locked O:the warehouse.','1:S:주문서가 V:맞아.|2:S:누군가 O:창고를 V:잠갔어.']],
      boss:[['상인','S:The Golden Tycoon V:owns O:this warehouse.|S:He V:wants O:every unclaimed parcel!','1:S:황금 거상이 O:이 창고를 V:소유하고 있어요.|2:S:그는 O:주인 없는 짐을 모두 V:노려요!'],['디렉','S:Every parcel V:has O:a name M:now.|V:Show IO:him DO:the receipts!','1:M:이제 S:짐마다 O:이름이 V:있어.|2:IO:저 사람한테 DO:영수증을 V:보여 줘!']],
      end:[['상인','S:The tycoon V:gave IO:us DO:the key.|S:The wagons V:are C:ready.','1:S:거상이 IO:우리에게 DO:열쇠를 V:줬어요.|2:S:마차가 C:준비됐어요.'],['인디','S:One parcel V:has O:no sender.|S:I V:see O:a sword and a shield M:in black wax.','1:S:소포 하나에 O:보낸 사람이 V:없어.|2:M:검은 밀랍에 O:검과 방패가 V:찍혀 있어.'],['나','V:Let’s return M:to Syntaxbury.|V:Take O:the parcel M:to the alchemist.','1:M:신택스베리로 V:돌아가자.|2:O:저 소포를 M:연금술사에게 V:전해 주자.']]
    },
    d5:{
      intro:[['옥시','S:The side door V:is C:wooden.|S:The lock V:is C:glass!','1:S:옆문은 C:나무야.|2:S:자물쇠는 C:유리야!'],['오브','S:The pump V:is C:off.|N:Why V:is S:the water V:moving?','1:S:펌프는 C:꺼져 있어.|2:N:왜 S:물이 V:흐르지?'],['옥시','S:The upper tank V:feeds O:the pipes.|V:Close O:the copper valve M:first.','1:S:위쪽 탱크가 O:관에 물을 V:공급해.|2:M:먼저 O:구리 밸브를 V:잠가.']],
      tasks:{
        valve:['구리 밸브','⚙️','옥시','S:We V:must keep O:the valve OC:____.','1:S:우리는 O:밸브를 OC:잠긴 상태로 V:유지해야 해.',['closed','closely','closing it'],0,'S:The valve V:must stay C:closed.','1:S:밸브가 C:잠긴 채여야 해.',
          ['오브','S:The flow V:stopped.|S:The floor V:is C:glass M:now.','1:S:물은 V:멎었어.|2:M:이제 S:바닥이 C:유리야.']],
        lamp:['실험대의 램프','🕯️','오브','S:The heat V:makes O:the glass OC:____.','1:S:열은 O:유리를 OC:부드럽게 V:만들어.',['softly','softness','soft'],2,'S:The glass V:becomes C:soft.|V:Describe O:the glass.','1:S:유리가 C:부드러워져.|2:O:유리 상태를 V:말해 봐.',
          ['옥시','S:We V:can free O:the mirror M:now!|V:Take O:it M:to the lens.','1:M:이제 O:거울을 V:꺼낼 수 있어!|2:M:렌즈로 V:가져가자.']],
        lens:['집광 렌즈','🔍','옥시','S:We V:saw O:a black thorn OC:____ M:inside the crystal.','1:S:우리는 O:검은 가시가 M:결정 안에서 OC:움직이는 걸 V:봤어.',['moves','move','to move'],1,'V:Watch O:the thorn OC:move.|S:It V:is C:alive!','1:O:가시가 OC:움직이는 걸 V:봐.|2:C:살아 있어!',
          ['버벨라','S:I V:saw O:that thorn M:in the Slime King’s crown!','1:O:저 가시를 M:슬라임 킹의 왕관에서 V:봤어!']]
      },
      guard:[['오브','S:The mirror V:shows O:a hidden guard.|V:Cover O:your eyes!','1:S:거울에 O:숨어 있던 경비병이 V:보여.|2:O:눈을 V:가려!']],
      boss:[['옥시','S:The crystal V:copied O:the alchemist.|S:That figure V:is C:a reflection!','1:S:결정이 O:연금술사를 V:복제했어.|2:S:저 형체는 C:거울상이야!'],['나','V:Turn O:the mirror M:toward the crystal.|V:Hit O:the black thorn!','1:O:거울을 M:결정 쪽으로 V:돌려.|2:O:검은 가시를 V:쳐!']],
      end:[['옥시','S:The crystal V:shattered.|S:The grass V:is C:soft M:again.','1:S:결정이 V:깨졌어.|2:S:풀이 M:다시 C:부드러워졌어.'],['오브','N:There V:is S:a folded note M:inside this piece!','1:M:이 조각 안에 S:접힌 쪽지가 V:있어!'],['나','V:Let’s take O:the pieces M:back to Syntaxbury.|S:The alchemist V:can read O:the note.','1:O:조각들을 M:신택스베리로 V:가져가자.|2:S:연금술사가 O:쪽지를 V:읽을 수 있을 거야.']]
    },
    d6:{
      intro:[['컴플리','S:The gatekeeper V:is C:gone.|S:His desk V:is C:empty.','1:S:성문 관리인이 V:사라졌어.|2:S:책상이 C:비어 있어.'],['인디','S:I V:see O:his book M:across the bridge.|S:Four pages V:are C:missing.','1:M:다리 건너 O:장부가 V:보여.|2:S:네 쪽이 C:없어졌어.'],['나','V:Find O:the four guardians.|S:We V:need O:those pages M:before the trial.','1:O:사천왕을 V:찾자.|2:M:심판 전에 O:그 네 쪽이 V:필요해.']],
      tasks:{
        fire:['화염의 군주 이그니스','🔥','버벨라','S:The seal V:disappeared M:____.','1:S:인장은 M:어젯밤에 V:사라졌어.',['the king','last night','the book'],1,'S:The seal V:disappeared.|N:When?','1:S:인장이 V:사라졌어.|2:N:언제?',['버벨라','S:The date V:is C:clear.|S:The theft V:happened M:before the festival.','1:S:날짜가 C:선명해.|2:S:도난은 M:축제 전에 V:일어났어.']],
        ice:['빙결의 여제 프로스트','❄️','컴플리','S:The wax V:felt C:____.','1:S:밀랍은 C:따뜻하게 V:느껴졌어.',['warm','warmly','warmth'],0,'S:The wax V:was C:warm.','1:S:밀랍은 C:따뜻했어.',['컴플리','S:Someone V:used O:the seal M:after the theft!','1:S:누군가 M:훔친 뒤에 O:인장을 V:사용했어!']],
        storm:['폭풍의 기사 템페스트','⚡','오브','S:A masked rider V:carried O:____.','1:S:가면 쓴 기수가 O:검은 상자를 V:옮겼어.',['quickly','at night','a black box'],2,'O:What V:did S:the rider V:carry?','1:S:기수가 O:뭘 V:옮겼지?',['오브','S:The box V:had O:the same mark M:as the crystal.','1:S:상자에는 M:결정과 같은 O:표식이 V:있었어.']],
        earth:['대지의 거인 가이아','🪨','인디','S:The rider V:gave IO:the clerk DO:____.','1:S:기수가 IO:서기에게 DO:쪽지 한 장을 V:줬어.',['early','a note','at noon'],1,'S:The clerk V:received O:something.','1:S:서기가 O:무언가를 V:받았어.',['디렉','S:The note V:had O:no signature.|N:Just like the one in the crystal!','1:S:쪽지에 O:서명이 V:없어.|2:N:결정 속 쪽지와 똑같아!']],
        verdict:['왕좌 앞의 심판','⚖️','옥시','S:The stolen seal V:made O:the order OC:____.','1:S:도난당한 인장이 O:명령서를 OC:진짜처럼 V:보이게 했어.',['look real','to look real','looked real'],0,'S:The order V:looked C:real.|N:But S:who V:wrote O:it?','1:S:명령서는 C:진짜처럼 V:보였어.|2:N:그런데 S:누가 V:썼지?',['나','S:The seal V:proves O:nothing.|V:Let’s ask O:the Dark Knight M:himself.','1:S:인장만으로는 O:아무것도 V:증명할 수 없어.|2:O:다크나이트에게 M:직접 V:묻자.']]
      },
      guard:[['나','S:A guard V:blocks O:the archive.|V:Protect O:the book!','1:S:경비병이 O:기록실을 V:막고 있어.|2:O:장부를 V:지켜!']],
      boss:[
        ['다크나이트','V:Stay M:back!|S:I V:can still hold O:my sword M:down…','1:M:가까이 V:오지 마라!|2:M:아직은 O:검을 V:누르고 있을 수 있다…'],
        ['컴플리','N:Captain!|S:We V:found O:the gatekeeper’s book.|S:Someone V:stole O:your seal!','1:N:단장님!|2:S:저희가 O:성문 장부를 V:찾았습니다.|3:S:누군가 O:단장님의 인장을 V:훔쳤어요!'],
        ['다크나이트','S:I V:followed O:the thief M:down here.|S:A thorn V:pierced O:my armor.','1:S:내가 O:도둑을 M:여기까지 V:쫓아왔다.|2:S:가시 하나가 O:갑옷을 V:뚫었지.'],
        ['다크나이트','S:It V:made O:me OC:shatter O:the Period Crystal.|M:Now S:it V:wants O:you.','1:S:그 가시가 O:내 손으로 O:피리어드 수정을 OC:깨뜨리게 V:했다.|2:M:이젠 S:가시가 O:너희를 V:노린다.'],
        ['옥시','V:Look M:at his wrist!|S:That’s C:the same black thorn M:as the one in the Slime King’s crown!','1:M:손목을 V:봐!|2:M:슬라임 킹의 왕관에 박혔던 것과 C:같은 검은 가시야!'],
        ['버벨라','S:His eyes V:are turning C:red!|S:The thorn V:is lifting O:his sword arm!','1:S:눈이 C:빨갛게 V:변하고 있어!|2:S:가시가 O:검을 쥔 팔을 V:들어 올리고 있어!'],
        ['다크나이트','V:Run, N:Comple!|S:I V:can’t stop O:it!','1:N:컴플리, V:도망쳐라!|2:S:내가 O:이걸 V:막을 수가 없다!'],
        ['컴플리','S:A knight V:protects O:the people.|M:This time S:I’ll V:protect O:you.','1:S:기사는 O:백성을 V:지킨다.|2:M:이번엔 S:제가 O:단장님을 V:지키겠습니다.'],
        ['나','V:Block O:the blade!|V:Break O:the thorn M:on his wrist!','1:O:칼날을 V:막아!|2:M:손목에 있는 O:가시를 V:부숴!']
      ]
    }
  };
  function kingdomMap(id){
    const [nodes,roads]=kingdomRoutes[id],sites={};
    const dx=id==='d4'||id==='d6'?768:0,dy=id==='d5'||id==='d6'?512:0;
    for(const row of nodes.split('|')){
      const [k,x,y,label]=row.split(' ');
      sites[k]=[(x-dx)*2,(y-dy)*2,label];
    }
    const {points,links,rows,join}=branchGrid(sites);
    for(const edge of roads.split('|')){
      const [a,...via]=edge.split(' '),b=via.pop();
      join(a,b,...via.flatMap(pair=>{
        const [x,y]=pair.split(',');return [(x-dx)*2,(y-dy)*2];
      }));
    }
    const info=trailInfo[id],image='story/maps/'+info.key+'.webp';
    if(window.fieldPreviews)window.fieldPreviews[image]||=kingdomPreviews[id];
    return {points,sites,links,tiles:rows.map(row=>row.join('')),spawn:info.spawn.slice(),image,displaySize:20,walkCycleMs:380,stepMs:76};
  }
  const castleHalls=['fire','ice','storm','earth'];
  function investigation(id,q,map,redraw,fight){
    const story=investigations[id],tasks=story.tasks,keys=Object.keys(tasks),castle=id==='d6';
    const line=row=>sbLine(...row);
    const talk=(title,rows,done=redraw)=>meadowTalk(title,rows.map(line),done);
    const missing=()=>keys.filter(k=>!q[k]);
    const title=k=>map.sites[k][2];
    const journal=()=>keys.filter(k=>q[k]).map(k=>tasks[k][0]+' ✓').concat(q.chest?['수정 두 개']:[]);
    const goal=()=>{
      const left=missing();
      if(castle&&!q.guard)return '성문 왼쪽 장부보관대에서 기록실을 지키는 적을 막으세요';
      if(!left.length)return title('boss')+' · '+(q.guard?trailInfo[id].title+' 만나기':'길을 막은 적과 전투');
      if(id==='d3')return left.length===1?'가운데 섬 서쪽의 다리말뚝에 밧줄을 묶으세요':!q.wagon&&!q.ledge?'남동쪽 마차와 북서쪽 망루를 조사하세요':!q.wagon?'남동쪽 전복된 마차를 조사하세요':'북서쪽 망루에서 다리를 살펴보세요';
      if(id==='d4')return '주문서 '+(3-left.length)+'/3 · '+left.map(title).join(' / ');
      if(id==='d5')return ({valve:'남서쪽 구리밸브부터 잠그세요',lamp:'동쪽 실험램프로 유리 속 거울을 꺼내세요',lens:'북쪽 집광렌즈에 거울을 비추세요'})[left[0]];
      return ({fire:'남서쪽 불꽃회랑',ice:'남동쪽 얼음회랑',storm:'북서쪽 폭풍회랑',earth:'북동쪽 대지회랑',verdict:'지하 남쪽 심판대'})[left[0]]+' · '+tasks[left[0]][0];
    };
    function destinations(){
      const left=missing();
      if(castle&&!q.guard)return ['archive'];
      if(!left.length)return ['boss'];
      if(id==='d3')return left.length>1?left.filter(k=>k!=='anchor'):left;
      return id==='d4'?left:left.slice(0,1);
    }
    function inspect(k){
      if(k==='chest'&&!q.chest)return '상자 열기';
      if(k==='archive'&&!q.guard)return '장부 지키기';
      if(k==='boss')return missing().length?'봉인 확인':q.guard?'보스 만나기':'길 열기';
      if(tasks[k]&&!q[k])return tasks[k][0];
      return '';
    }
    function visit(k,tip){
      if(k==='chest'&&!q.chest){
        q.chest=true;SV.cry=(SV.cry||0)+2;redraw();
        return talk('숨은 보물 · 💎 +2',[['버벨라','S:We V:found O:two crystals!|V:Let’s go M:back to the fork.','1:O:수정 두 개를 V:찾았어!|2:M:갈림길로 V:돌아가자.']],()=>{});
      }
      if(k==='archive'&&!q.guard)return talk('기록실의 파수꾼',story.guard,fight);
      const left=missing();
      if(k==='boss'&&!left.length)return talk(q.guard?trailInfo[id].title:'마지막 길목',q.guard?story.boss:story.guard,fight);
      if((k==='boss'||tasks[k]&&!q[k])&&!destinations().includes(k)){
        if(k==='boss'&&id==='d3'&&left.length===1)return talk(goal(),[
          ['오브','S:The bridge V:needs O:a rope.|V:Find O:the post M:on the middle island.','1:S:다리에 O:밧줄이 V:필요해.|2:M:가운데 섬에서 O:말뚝을 V:찾아.']
        ]);
        return talk(goal(),[({
          d3:['오브','S:The bridge V:looks C:weak.|V:Check O:the wagon and the lookout M:first.','1:S:다리가 C:약해 V:보여.|2:M:먼저 O:마차와 망루를 V:확인해.'],
          d4:['디렉','S:We V:need O:all three orders.|V:Check O:the stalls.','1:O:주문서 세 장이 모두 V:필요해.|2:O:좌판을 V:확인하자.'],
          d5:['옥시','V:Stop!|V:Close O:the valve,|V:heat O:the glass,|N:then V:use O:the lens.','1:V:멈춰!|2:O:밸브를 V:잠그고|3:O:유리를 V:가열한 다음|4:O:렌즈를 V:써.'],
          d6:['인디','S:The pages V:have O:numbers.|V:Follow O:the order M:in the book.','1:S:각 쪽에 O:번호가 V:있어.|2:M:장부의 O:순서를 V:따라가자.']
        })[id]]);
      }
      if(tasks[k]&&!q[k]){
        const [label,icon,who,en,ko,options,correct,hint,hintKo,result]=tasks[k];
        return trailRiddle(label,sbLine(who,en,ko),options,options[correct],sbLine(who,hint,hintKo),[line(result)],()=>{
          if(castle&&castleHalls.includes(k))return fight();
          q[k]=true;redraw();
        });
      }
      if(map.links[k].length===1)tip.textContent='막다른 길입니다. ↩ 로 갈림길에 돌아가세요.';
    }
    function art(k){
      if(k==='boss')return ()=>meadowSprite(castle?'dkboss':G.run[!missing().length?G.ei:G.run.length-1].mon);
      if(k==='archive'&&!q.guard)return ()=>meadowSprite(G.run[G.ei].mon);
      if(tasks[k]&&!q[k])return ()=>node('div',tasks[k][1],'trail-token');
    }
    return {goal,journal,destinations,inspect,visit,art,intro:()=>talk(trailInfo[id].name,story.intro,()=>{q.intro=true;redraw();})};
  }
  function kingdomAftermath(id){
    const finish=()=>closeDialogueIfOpen(),map=innerMap(id);
    const body=hubPanel(trailInfo[id].name,finish);
    body.parentElement.classList.add('c2-fullfield');
    window.openChapterField(body,map,lhero(),[],{position:map.points.boss});
    meadowTalk('신택스베리로 돌아가는 길',investigations[id].end.map(row=>sbLine(...row)),finish,finish);
  }
  const innerPreviews={"d1": "data:image/webp;base64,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", "d2": "data:image/webp;base64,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", "d3": "data:image/webp;base64,UklGRrxgAABXRUJQVlA4ILBgAACQ+ACdASpQAeAAPoUykkklIyGhPx1MAKAQiWwApl4ZU/9ieu/5n+H9EXk3uf+5fjPWL/wdDHwf/a8z/3Xvxf9/1ff2H1Hv7H0YvNh+6Xq4flf7//7x6jP9c/1Xrhesz6HPTMf4D8pfa7wFnd/+Y/rviP46fg377/lvUGwZ+s/1nmL9nPS/tW/h//T/mvEf48/8nqC+3vOx/B7Ffc/9D6AvuR91/Zb08/rfMb7X+wD5P/+LwU/wv/d9gX9dekPnmfZv+N7Bf59f7Xte+lAVFE0JHt7ITuuiktLBjUfnOs9a7VQrmomKmfQ5pPwQqvc/y03HQrB99UNV1d2xBzhksplUjv5VJT5JYEsYL6RBwGQvvDwdD3zSVNzRN0J/Nq8HPX+knxTz/E2Vw9ILrdPBntwu7TDeuuZYjioS9W/9Bk+3cNanSHwxjlHGBFGXkSvO6gTjP6qw0A/2rfpm+WeNK+Kj6rRATb3/T0uy2Idq90P2tH/k37QRCN0jTqtm/TrmNGXYcZTe0n//cgPshorz0VgW/zulIsFD08XehgQPLda0yreqYm6C1uc7NM36XmSMiNF0w6aGE7exh8W9gcC00G+1TZNrnOZh1up9aqX6dGfBLL2XnfXxkXMiSKT1dH3JIjQwi5fXv7Qf0PHHk1dt+8BacbCSDOfYVybJ4bg/7cCokkBUMiv30MK8XaP/cQTL2+1JNsdNIiiHcNMoJj/BbG4d72d0ptRfxzih+cWwzwj80XZ+oO+zz7YKyfaFCaJ54lH6pan0o7cAuiKcqGfGZRfDWAO72O8MUn+JrM/RYnfRZDX3kU4lsd8vY3PE1/xtPwi7ybyLyWK9ydyRjO6n3jtq8P8jSedRuSsx4yxJw6L0aILAl3bWfRM3Zi8I4CuGBO8SsiCPVOpezCYm4EKotB5Uyoohal25fLTK3aGqTzYU5owzQz7BSAe9AEnR1a8y4+9GMvNC3OKyDM5FxM129VAHtnbK+Yi6gKVsJk1DQIKxe91+spgypBwdhk7TrcKKx5dtS/HXHzrEkB95vehT9/nwy9KY5IV7iPEEtP+gU3wu/rO59wfhUX3+p1di2gFHYxeQDVhqNQJ2wvv/3N3nGv92g6n57LrUvVWKJTcoPpQ8BT9Dqcc9EUT0JQ+EDygvU92DLWMfnITOan7g7RsTjZtd3zmhLNNHlpm88yPMUyYnFvQlia3NjtDxQ8Bm0TzXpMNFM5UbKDJXDmAtUfcS10pq/vTrr+5HApR2NQueF0hKHldzUESeEAsvnsS+r+sCoeS1xQXHoeFZ/rzb7VNn7p35LnNoQpznCXFssvUzjJK6QC2x4PRduG7V0bzfLfqODbrXQ/GYZgMsGfBQWJagdszrKoSjjHuN5aLx7Wip3hnUqA8ZkuHHoaTX4FxJ+YU+Oo6aeO8fvK+jF7F4jgDXrE/Qj6TMBfNwk2nvtqM9NmUgtPpm+5esEzQO9MfqVjiRgHtrwzzWEMnfTcoixwPfRT0t/SjKZAhS39YKLV7lxfMB2Nx9VMi4q9rW6cqXQtY32xGvnuKZr6CoxuYxcCdKuX3Z89OTuKnuSYdMcvcz3ucoppn/QpwjXJA4j97ApyKAwH5BsfICI/RFPkugM0/mqJVnLELXzlF/UjXag12QibgM52/yKOhkySTmTED2Sbxkz3YquFEtRh8HVPtJnijZXM248gSInxgTkNXiPC481zC1lLU4NxI009VgE2YSMnTNUQ3F8VN5gVsiT3ZikHRwfnG8xcx9/fNfcrU+ibPNjDEiBhCf4prp5ecVaeRJ3Ak2FZM5XQ657kMbe+Qn0litj2xjJnllxP3vUEH/PxNP23V893uUrpL3TH/2hff6Vtm1uTWTcbp6x/BXfqDm6GSh5q43HSqgkYbZ5QAlN+LXNaIk7o3l2as0kLTnbkP9+xunRYeqtnsVJXl8b25P09zkn1mmaabKfXuycp6vXDedyF6knBzS+Sn1K3/700vM6TI0ArMXfVWev754L6JXm0/jHNeqEJcr4aTiOmbu1X3AnO1+T7BEU/MDtMbB3FXIP0u9EY438yVl8XxT0pjVuxZO4QyCoklm0DE4Dapj04a4HJ2pUHJhXpF1HX2QngT/8CvNQheGKEuZxy3LktAONwHZPySScYDVM2friquPx8p6u8sY1t9GKcd/yaYewOsH5XgQULnfg+nYFAdH2cNo9azo5iRD33YugRwEJEK8csQ6IZl3iKmQS+n3qmBYOqGamTJFkr6e0HWe0cypO7noxsyiGz3+k5GEOvfhfFOUXrAW2fHHa5q5knf1435lIqi7F+zXyxbQEcSQ2FjRowpBQRzDB6tgFflTkI1ZXnNx/2CMbi9eAmZkMwvkKMkyzonDf/YZ5ShfVwUwE/RBPzh5TczgxvJEEMcsfbvfjzKD9B4wWgc650wE9xTn7aMwIYLtejKfMO1br1783RNcUv0fGXM5siGVxKUsPUIv8HsBJkBqphWecBMzlgoEDGpKZrJZvpaVbbOn8Y6IIgVnwF1htFLVQygu/t2drorOESDONz93rKKOReJP4Hpgi2ubxl2c+gotEPv303oazJfj17CTesNlxFN4VEVTL9obZn4Kk5oiOFCP8HRxTquefBmsiBOrpUe2reZ+dJlES7BZU6EIVHZnQdgknm0A209wCspFHbJGCADeNjFM9NaywGtqzx1AwLR2gADm4ZBLOiQf5mL/OeRBhk0Ph+kL8Zdn0YAwLu03z7LIEBFgh5I7MNPNzo3Q5efmlojzbizliRoHAqTuRmbCU37cyJ9ZsK/jMAnAZpKfRu6vXJg6/3vSctrNqkJikc1tJE6yvav34Wk0zxZPcwcXGfkeL3HmZK/OMv5ml38L+GcXNTS6oe3qYc4O6dD/M5dROzzHJpv32XJQw7bw7/FfSIQKF0FfGTatgz0APFzG9TS2wanbSEJTY7cPDt1Wq3yMz5qMbOe+L6nG3rsmk+xzr+lCVkblctJm/wUpYV5P62JcebLCpTBQpag2cCXs/cMu31GEcqKkOBO1uYSpkVikUJ6QlzKxDrngHH6C/REg25MzmtEVV46HgBfNrUZe1PamyUtJRQt4PIIjiri3JHaoQjZUi5O0E3iGvewZ7thgTD6vbZ0fXEa5vYj+mqaqLqVJIp55oyIeqWeNXPO2Nz8t3aWDSziVgIZN1FVHWfMZzaOVLnXn7liUZaszF33Rw6NTScIx0IY/pC+If775jVvBXKcj7DREv26UZvW4mbOJMOb6BJiwiABx5Yly/yh2k+LCV1ufVLDtAHDFmzlRGtXK/cE8MREF61rk2JQiw8BNTk0buqBa6j5JAIsb51jnl/mZTalMgbIoche2Qq6FDDjcUFZW6zb6/drClwNEkIYd2tzVB4i4F9wPbxubELvhEOFtQ2zztLwk2UyKWJe864jR5oRPvLNp0XQ/IOYB0+hfaO0OZanQWf/VktzuoaqpKDIsNNv4pZYqEfnsBsj+HMY2yncUd1a/uOJPnxPP9DveVD9wFgFeFuZJG9WN41DEJqjeJKcjWF8A+V08YpmWFzSsXNGSfUlZF52uvjEPfUjMej0L+UqHCbtLvUvAdamu7Odbxo4Daiv4CprtnWav9Tn93HEdofAGVty6uuxWzHQf0H77BN7+g3qAY7k/H//EugqVg2UkCNCxDfzLbGyBayM1qLVJAI/zL/mU2bee/wgYtKyj5w3kbJBY/XOQkJ1HneRUCoyHzKFUPxy3s1Il0uRwrRgm743LtYyzJhDv8luBWKV4NrCL7+B4q5FTWqzqGu1GnRfKzS+OItv0/wYMmi8qi3bkEPMKnYOTG8uT3xXrn+gQgyJDUVsuuGyVR99Zl4Smm+7FicxH6SY3ZYMfjgiP8rMvxt4biBDVBbAUzlxL7aVSs7ZeU1gX5WLNzDuc69NbougR6R8oQzixw0d98dWZ+/oVChNASlvU0Y32pO/K8PD/I7Xov9+4JqkWAaaP9tWyf/p0Vi/j+R6FEqdwLSFna04hiPSFPOnyUEsvHtZCW4eRSS9KtQYrXjc9IOJ8rz9bB+ulj5+s+Le5KGSZpM21FesP6jTHlgCKetd+a/3vanoToiqpaLv86vdJ8PRoY78Ek7kzHfVIwf6JX+B1MGxtWVBqybqwemMLn94f+I2pPK4NRqrNuQMW6wF3HUmNtaxuqew/vnAhzkqEH8YiBIYKH8AMyQoTqqCxfq97MG7t1YwjDitt+U01w5R0mx6PEHQSuZyt5K+8uFb5cQDIv9zw2yeLL1RjheK7++1XoxKzSk1cdbE5MbjKVS+LsOZcW/bRCw1Z0swrrClqhrpJBJxyspkkfJbB+RkSYUWBxixd8ENkku4IlcsujAs4uHX2/b1cRYIABCxNnweNDQsCH+EVxCXNjPv6j9QkAqtfz9xyyYLsH6Us5gfPvgARvfqVzSEAVlN2ZxapBlP47ZJUz72Skpg/yVINQFpbajhEh02sIg0rVv7R6YpFG3XLvAjfKOyce11zBA8KDUEC3uudL+A8B8R0Dggt7ThDMIXX7kGut7DlOGF+bS+vE9/E1A0ntKGHERXtme8yF1g2KGB6Y4cUHo1O5svWE+S5f+WEEbWZuvxkDHA9hPe6KaUqZ0jPzM4Pyk2FNI0LYimnNpMah+mrcefuanLWslDZ/fj2bva8QX3s33SQ3cn+xCXgyPIwPpST4fwiFce2KrzXlIHo+YV5vm+OF+oazOOxZhcMfkv4UO+9h3dXdajYl3hHvQD9+fB8UtzrhViouep0XBsKSfFXLyjo0iZpVWPVw2J1/fCoFupiziCNxsWvEvWlwK9/qX9ESFXMZMS2QuXU3HilkCfaxV/vtLKX5eg/sdfvlKCiJkE7TsJRQQrUpt8dvTcnULwHqFBaJ/qVbT09rmYgtMMFKI3TPtxM4KpDUEAO/MAZanFNgOjNXawnjJ23DRapTAtIYehEOigyq5++6xT7q5NgE91OKJEJn4fhXRldn9RihYI6wJunO4ez3i7lpqT0sdrKvlCD1/OEL/lbYvbdm2MIxwGgNFMHOVe3LeEXwu+WqrEe7MgrNeFC22pgUbYivpZeFdqxa+utOUnnQ5gC6gU6vLRAGyZFGiDqIOSi9MBtddpBcmB5TXkS1wAJ3No6bHr7GeZd3Tdg7ppKZN/CoOVQFF8Iot69scGAbEC7Fzgn3mYjjmPLM7zVVf2EThjNyYTH/oKubNH4AniTJdmhcOCD3XYneUXhiBIwZ759Dv0SZM1oljXfJBK5TMg5CbUVwrYLJAmYCA1Anvv/fRcs5cM3ScOa79Uyn12ra0/9brpxyzmGo5C/nIFILqM5tEEm0CbDCQ+yiUBVbLLs9WmDUxRKTwnfD60R6lvHNJQ51POonCtBcgJ1kO8J06MRsz60Iv3fA3G6TGO6PEcSYzM1xWQfVPI2GelOHp6xSD2hbq3BC3LmZmX/MkN7gMUuONcsp+W9XnolUPpParv2mU4hyxqMmXRK8FBEhO7rLaXVjyJn/zzUiCq/TGXi3QEfgiVVsXJ7btRJmiB8x63md6VhIVaQW6colsqR9fXltv1GTIkYYTqMR6zdhF4dN6CC3r77aVxeJ4oii51g584UtXjXav+mXVElgCXCaRAN6ONSVllJQQKx4g4gbUWgWwGatlGwtYtyjLZ5OA8qGVbEpE/tSLRkOrI3E1S4V6p7e3O2YSIylRajAkTq7sN6wVB3HSBh6QGdPvp3N3S0movGhZH6LuQSfEfkZdQNfunPM7DYjiRXq/vjSipk652OWWsuXsJDC/+Lj2cLeqaFtIsk87O3YHi0fI2MDuDaE7dnYlQUw5zi2FHTJca4aCmde7lpb/bDzQNhN+ZVF5t10oRrJ8cUZ642v/yX8wqatFtkgh0Pmjh9sdfoIxRnbVrN/nQfABqlDkfmM84xY0pgdtfMqRzCNNxkdVE3Fc8eW3zeqdGDvw8BfqQHE8hbh8L6CQwtPp0/Wvgy+VBilPgig3yuo/nHpe0gjWv4goftEaY0Pe7g4BndaK2/bnlhcJf1+71QJWzOTU0g+w/cKRXBF27Mj/Kw2Nnl6rhIECJQIS5z9Foj74o7ZO8nfXi7ZXBIurLCCulNFCmCatOcocX7rmf8viXvJzG0v6Pm5GuPhFHDV/GxuYyY0dcowDA0hJ6pIw7piEWHj/7SJ5b0YKZ4tVp3GjByl5Jq8tRwRBKkUc2nEZ8RlRNwGTneEli395G8MO/HJbxC2izHb62syIMdPph3j3kv4RzSu8yPbosFC6l2r+oiNkHsK9v6RC58CBodU2zJZ77lgbLPegpatknXOq24qohpD6QVZr4hkQJMCovWnkPhDAMiIOkN3WeL/AlR79+AzM+2Va4YLqVyH7lEHz0nQTBlEbvm7OtoJcZwhiedAh+xaMeuI+89DPVszWOmnjifjA6lYffSADBZ9hRdYQPVK+Pzm4ZfoZ/v1INwM1Kqy7okWo+KFmRgdIN5fM0cOFmrE/u8LWeSmmoliJrn4rA17Zy/0taC/OiJaBe4pwMyTumpL7o2P2j4w6pPgeQtFLvSUzd94onfzv6NzHs4in2doKZJpebYaVFT+mGhrVYZr0PDTfAYkIfzibxq9iSx9aI5Cc4k6cZuWPdLtA2VkCptI12tlhgecef0xOFAHopdJ/f6o2MuQZjcycL9XmyKadDoKXnnItkE3vPnAq2Qswx8Xc7Xwypkna3yIvQsJh3gMNzbUE0qiH/z4sz5p/BgOEOswUMpk9SQVJXj7A+sUhCOzag2ApiTCoWNfKymSpuu24s2KKOmMhU0iitEasKmIUELDTyCDr/9iLAg0RGc8aRY7MmRU1rTxvCsTp4/utBsij6C8obbvma8CjDehB7DAlrmJjBk1KKESlB5Ev6UCpl4Ef+2R5M9qA419ZOo1e9uk8DVvtxmcH795pWLrWN+EdoKspGKg8hDDY9spY0X0aSs8Au/JJZqyTHeZTgTxQDzajd3ZXfowFoSD34nHH7Jx01u82iUCXZJALDrXwoiPLZ2FrZaqb8W7VT4OJWYrTi75KKNqno3fCA9j1A0FX7AFapZqgd0LQRrDxYBoIJ40kD48oP1bIrE7JNoUrCUFHve0T70sc7z9E6Okv/IvzGX1ZWH44X3WOUk/N7mlh9CgzP6K7ING/3GTl/FuCimJTJ8BSpgMyTYrMoSL6Lhqnnmr9/ZOvVUJVIBNcXKwYjW3QJLoci6RcZeDedS425RpIUNrWxxEONWKMmI+TMJDqhEbTZKFjHl+HR9J1Fy+EU4tk2hfP9OFk7iEw8QX8H6KmHYQEofqDd15shTLcSs2mWEpknHMDeJryn9KsGo0EDfJN9ju+rvnfmjmKN2D9NTCv4FtVz7gCqLEXLa3NWb37D/OS1sQHXYy9+XgIPZU/3uScKw0uu1MAnyjOpsKvopAubGE7dnvL4PKfHM6VYSHJ1ShZ6PecX4dJ4xRarJpyjyHyt/sjZRuoqP10imRLMJbHi2BJZzPuwFNRkqqL10pK/UzNK299c1U2GHmYGeFAWO5DmkSQ8JwE53H9k2GiZEX5EGO/QxNBsIaekkGd+XazbN7mx4L70t2DKSdF7ZdQ69scLVzkYro0LG01JDWnetCHTiAnRMjyb1VsjipaH0eJr/iXYi4YQvzoEUAZKZJsDX9Uq/b7gGw0W0co9kIFWhUUlw6aeawjRAhcvS+jQQ5OeJVFBF9Ejrraodm+auoJE0asoCaToyt6ucO2K7bTCDJLoqzhdkwNAAY20yjKk0yqG0knzJU5WAhH+tcVkN7EOOcGiYwZyaBrrXKvaKZiOI6gx8ASffpzLpRa3UkHmPu4NRQ9ASk+Mpu0uShlAeYOUuLLrbWXaeqfJNXIZcifOTjYi+Xo0fbNxNt75Uq0zejFm3Ql7fCEJtUQqdHfKMYCyhXK6fIxuQzDpt5XWvLH48jVJ6oFNE5fKYqEKlR8qISy1Tap+/M3240PfveVoapsnuymPSWInzUBFxQ9zTfEcWTweshq0SYWF1gEjUOzqOsSNwzh7iq3L1DbXKsrQSaPt7M3/tG6koGAttU+cNkjDE8c7j8KMbnhwpoaBNubln8Z3pkVQuoaNloEGLqWydRlBqpCu87GWqx/UCTDpxYi77bxxeky7ZUeWBkwUEMKBK/aK8VrtAqr3yNAI2wnBxI1kNk3fkmPO0exUaAUa/TqCeOpbcAIWIn8CVat5Kqj+McFLPyYiIOslHxxDSmi2F83V+Y8O5dQekWSqYQq8OcrjRlTUMAWhuWp6vBQUnNBc43i9RYOKEMxo6ZkP6L0cJVZiWcSK3fVZm32jOFu2Nv+xQG9JOsUM0lVFA/EyCwWc+oOYyfn8Hr1JZpKQwgTRw51hblgpPYgFniFGJUF40xE0X9rr85KnNiv8Lnq6ufRA8bsrUd+Wx7ExHykjpRExsmoUBvVTbpcJESq4EWd5E9mpqYA4fvvbHNwrWLphy+Daonlgp3/DkN7o+cPf1wlC6JvniX/GounhHSMnL/92MnOhv/+VfTktjEOMRg+N+k37yJrtTsHOPwxwTQyMHIhs6/LAzWpCxDUBFkLvWsGF3ruAVFJ0TljanHR85wH1U4YWSXDDoVAr7OwjSWQBTunkYZTL4vkLGvuOp4SAu2heNm/X6D05y8HLIaWg6BI7KIdOEddrmX/+P4BV2Z4tgrslTa8Kv2VJlkirX7b/PMC44jsodt5puzT4KjvGjn9vbMeIej2THL9aPEdwm2XQAEuzN5cnOEGDSqh4SL9Va6qhDUf8IOmII2K3eD9AmrSNm7C5rehmDPVGNK/NQ8zcj8T4+WsumCUtYyRzmG5Mkh/sSGjgKOFW/jsp7zH09lKfUergbC43Pj1qTSqW+ABrwvTYHOEfq8sU3GdgxAr4rqgFZW481a2ujwt3xJZSxYcsXt00rVDKGLUUgnF4cBS9SurLp9wmuwB/7um1m4QwY8GKNIdDbReJvBLCJvGttBo8CsKEr+5Xza5oM8rQlxgg+eKg3r1eNlQvd/rBT7TmnXcqnsMRHEYxYFcPzpd6nikeligXIZwaBFlZ1H4MelEL2JyNpN1uJ5cNIhnDJHCQW7L7Dw4WmYmD9IjurDvp+QCQ6vg0CDkd6DobwYeSyaM1ZaznhXFnds8z0zWDS4htS/euaAkumi4UcZxu4hPGVe8H26VuhH8pQBxBGzlnJyUaptE7Wk5+EFbNoW4ddU0doJGLzHX7NWYYgYZIaX0kQLsvM03W/kpwJbdvAEG6T1YhedeTVJlAJaymyDrsXFshxFtmTTMslkxIvgNqGqvfF0uSbpQbqpjtoopwoZswH/DWSyVkMIeh8elpXTUpaiEGiCn04vnKHe3CSEaWPDxBTADK3P1/VDYVmrRXGRH/0+VNrq2FTgKtE2AzV88J4i65NWyGcmdbEnCm99lmVvaMAmv9BWMTGGDg0pMfulVvpGz5R+t81Dn4qA08eAZO9jU53Ngd9V78YTwP1Ex3U27A22sB+2h0HZqjwSAr7kJZC7tlgc5rkIATjpgCiBz6Hu0LbW0OL/5jB5yvZ+4wuklM17/0zFw1llZKf0MaCp6FRn7G0HIIr/nIUn5pmc0fJ6bkDrBDC1ZP8LoRK1tzfKfLC0RMoNCUXpFfw78jHYET/LJhsODhjCu7kb86XG6jmaQ7CqmTTCsrk4Cl9bz/DFQZdxq9EkgLikahMyjdELlUcOcecsLFzSjCfKToRgR2yaD4UfwtJVh9412RrFX9rBFfiTOb8s0LesBFCillj1PEfppur2KdxG6AGPrMLgY02t0XZ8nOPrWDLmnQ2g3y2OKWp6lPRDzCtQGbWL0A0N7stIOZczCG6tJMlgKtv1R641KPqzr/YpSjo5Wq+jfve43Gcm82F3gEy/gK9cMZ9zyxtB57YH34TsfTL3huwJB8araDyEH/j/5voIJcFt9vcHtoFcxDonNrv6TVenka/OLTY2rAduuWllnLDKYdKjASoFGhcaIwYL1wq3/N64peGkRmB50GmGdyIprT9/AuzWsuOchTL4SOnrq8OaJ7Ikybgw49RhhBP6HwkegvLMvGDobUYuYlw/ngnSOFHgoxJ/vYANreku6qZxDHsemz1roSBQmCCltARoJ3wJlnrLevbbIPziOYXpi3A3EJIqoHIMpRpvsW1Qaf0AYXZvJoTfIKJH54BfZlHCoP6D/yqkz5Z4uTDtH7tGAzzx52dd6Wc3gVoDJjK/3HyQAbhopqXY5l2YAizNVoQZBKyZuzbfWyhvwLEEvA9Zw9QXr26aF18R05CWB/RsEOaznTg9R5ZnXRNSl+j19pdO2EX6lCjCsuuMGahxMwG9u5dQqyenLblL7WqWu2E3hWiP+scdQ2f9BQA3QXZRVDy2J+wyft7z4qAWnsxi//lPgvpR/ZeVKIMlr/8BSUwikOEbAk9PFZxlVGXhg67CuBp+GPSD0W+oCDE1H9++zpWVdjT6c52QVOg+z1ChXNNt//Aqyu+4QmbB2Uzp7NCl+Bc909IKrHazN9hddYMNX/c9ebsQLs/CAqcENks4PTuD2K5oiAIkP3nYelFZ498fzqyYVoj1NOb/uRZP+hvNQm8G15Nmy189CQj+Q/YQjWrUwDe9wcNS6sTtPOvZflVPl1+GhQf0jAP44CvuL+c4hXglpbPJxmSSTPKh+dm8gQuE4rj587wdIa1FUpvhUgkXOw/tCWxf41SRZFtMAiPDV35s3ESu1+1IabF2LIPauSOONL6t0KA0uybx547rtSs1wPCzd4TdOLkVfKDP7A5i4Q23rc1oZGx+dA3NiAcUygBxsxwPCn+7bFQ4vXyvY+LWAKnivK/J5uWUBwFHfrp/vRC940e96U8YqE1F+8ulqD2Mh03L3crhNsX+SC96xLZyslP41jzuUFqeHv8DSXS/zaObdn1U1iyaAE6huqYo+wOySEcYfC5zdE2MiVp51f3ZgwrhB8ssU3/cgvlOLXwwy5abDy6vbkQhm2vAtGSdxBIKAy+LJZjLGa8wbCBK7H2ohN/njvIqRODaCDd2QRvCvADzQJfoaSLL2wvIXw226RPGbXyl4+wlU+S0n4ZCJkRwXqFBECKt4eCrYoLPW4DbM8Wnf4duHVABOuL0HvGRBvQqnfDb0MR1HYczDdp17wtsAa8jcQLGSbjfbRDFQ+HAzqCLDSvr1116IOauJdl3qNPYWd2aKMs+ucHlgRuOuHYagryvZhSrtHDJ1UrtwAW3rH1qaQr/e6zGRoR9C6VXgWUn8J7bqM5Pdx8v8t+NTiSz7CMgvS5afeTSrhf8oNgmh7pOVMm4FRe6WykSDZFdb2IYzvddb11VN/W2OjLvaO6I4+PS5FxhNVuZB6VU989Q+SjBXTmVMeZkUuEYJqnjrZw/4D8dAT6vdXtEXnXtfvkZC7C4u4R4TrWb0EZaeDJ1ZfqhpeZIG5iqiXjBM5Hd2VnCRzVUL8G2xeakyxPp30rgN2ZaWFcU9qIy1bvqfVHKPZRfkZg4Io5NtBcHDG2oBScAu7qCjEdsNAp9hkRIq97zQc4si8u0CYTuFtK6FmY6Zj6irPck2J7f6A2Xm1/fJM9EwoFzlRq88DKFgnjzewRP528ybyJoTpT5jC7jas6NzvysDr1N5NrUN8i5Acg5OnigtsH2jieVppve49zdX5/jr5jSeS3nv9nK9cNfTCFBPAJykpWpylDDSfVnWh2AYaN1ySHMrunf7+KgKSG+4me4K2r0YENES589nxHbpVsFstnEw04ULpXkHDGSAvcQueEKn5VlUswt9EhLfRlemMlMhKnTA4sY8TmruUgeUQoju+Dv/SCV86GPkrWJT5evEtBNjRZxNIMaCshovF8U54JgD7+5zcLnxq6oUbg650rtjyxbag8VeDZk5aiW5+Rs7/gyDKTyVNQEAnZldpmDob3kf7VczoR6EmvHLhGd1jbkeqMZuxw/XUxBJWMj86EkcX53mMVR/GIuCgn250C89v5hSgLMwarj43KlHFl7rH9ERyibltn94YYftYi3ybCzft0OKNW6Fm9YMELPTOifZyn90H5h3gq9YauA4tp4akOvoPikZmoeBaw2w1J7ziOZT92laPsd6t9z/G7VnO5/mo4VOGoXArBN78guYOS77BCcIGdk3wciF5nhdr/KtNcOrbkcjMGND4PSy+/FmpnsfQcty+vh+2PDbm7I1mK5QUR9aprDJSPZ0NUbSTopzLqlPcuDQXexGwY0jvPmaM2bn1RlQXvtkADdCGCL0pqp+FCl6LyGcIdHG6wSPOzKNe2+2kxrF9jDJroc1re1hsJR4LlyuHD79CHCE2EdKumWEEInpkOszzK++E75xopLOpD1sz5kRPaKFjgFPlcCEVSpV88c1yQaGjk9YGE385jmLim7geUdkpapeUW5QcnYBgUIxlJrxQYuuADiAq2VkTvyLS1p72OSausTrL6LsqenYBVp7UVCxNR0TFFWvxWZCp0EIwYpKzLVCsh7NwZDSWJb6DlV74pvpmNtXXB+XYJflEuiWubI3ax99t8abEWf7xtltGTiY5LxS7zPHifvnJaejbbokS5JoljTJt1tvFgAZvFj+4Yyg1BWOm+TbYRYD0EYc+nC+sArZC8K+i7brnGg0+6aPre5RIP7/LQp2QpZDgeZGG9iF5dfhYeKPJrr5w1DSW7lfbhNGqv4sdHuIyytcuHwHFWQ0r1qfJRSfj+WNoTvKhYdHEGB+YOjdhoMgBwPvP44P4YUi3pHEHFp59ZsVDiWUkGVpfINgUPTJ3954Nxp99nMZzaQNvLo9OF39ic7KSJ5M5WnmoiyW9QRrJdaoa4jLHEkiFVrnVHQPG+hcN7j/TdKHGEzmfgD6k5mtwWyZndTcxyqMQ2OxxvfYb6cPO0TlEOmoIYu8G8QQo3+QJ9uFiaMIy84euC15BMTN7DQNsr2DV/br6Ey1r4gaT1h8PKkrDuseFc4sY+HuC+18hj/r/QC3RpBX/6yEC6Dsl1jfMvtlZgsoF/ubh5TUZ9HeWZpHDXf0nLZZst8X8vYuXWCdaqNKc7OEkCKz1asd0uV5ZigwImn4Bx3ffssV3w8szqdHwzkrM3zSygiG2NhXVrtB+AjxR1VIOKk+Ex9oO2/n2SOGL0Lw7oZePPhy+q6vwUxYow3Li1Ev6ND8wXAN2nFE4grKdRKrIBuAlIsAG+WnwJLc3ObGWYrrv4PVdYBaUR3dixSGn1WKl9psF6Pyjhzl9AddOdGZJ36gs0CpW4F6ganPpAlBxoNmllgeuUaKEtF0Acbf2a7r1tP/pwDGddSphgaVDmN4yfNgdT+Uyz+1i1NsqbYU0+9Rrll07vMU4jw/OT6dg7PmuBlrzo5cqgdjfS48UFA0uR93beGReYFmwfdK6C8bZmGLzexMP6B311YcGUXQ2lUxzoYO7q6/Zv2znefjpXQ1GyNDG4mOREFwtIG7aIOhEVRNqkQX55DsINgQ6jvD/3+oowo/bt5N1+JODcqjMBdjAeu3ETYAhVubHgCVcY3+xoJCEuLiJDIZ6nLSa7O3GDsLnn9wBdolC0etdSc5I/p/8wUykbuZw4SWHS5MaZQtOd5PEobjApYOwy23muekzB8ZwDJFRVTCZq3fovXlNyZq7QKt9BViP3d/1918izgChOwHycwF42UJ+lm1gvoVp/RHDh6Gev7zYwvzYet77N096/NGBgDDCUQf3Rb/L14xpyDsaRbfknRgEYwOx+c45TDBsZAK95AQtYmDx6fgxJQBfSWpjC3UDulRN/Gx9lGZHKcIoln5aOKYlr6cOonMC0FaW/emTgR8yf+NX2zBsPNi31Wno3KzKrPAHc/eIpXntR6jCEeEK4eVj1o3MAS3zPqOxY+P+vW6IuCdcFYJv7eFn22eZxvMqQBf89sWOqseHjnmzIr4s/40rGp8eVjeK1TMNE3kJaeVc+J/xzXvWJLUYiMY4RrBMcRYdNMAjt8yT0zSY3WgYwyllQhZHVYHR4FJZNXMujienxAGu5ReBfs8PA61iBgY1FGfCdpZxSjif2hBWhiabNmdRv/TXQNWvVGUSQgZZjlhTrn/OMWJHs782+TpReeN4Y37NHAaFPS63q7yLKbBh1TTqXenIumXXR7ibMskOxaSSrlygTqvdK4LBZXQeUkGjpkW5in5oKiRL2/AevyEaGBXHafEX0PF+Qs7B1Omo/HjlEl0t2f7Z1NRcmrOEgyuUWzVAlqRRiARgc0RJNR0H1gquERF3gQP/vNFSGERkcGycpIBV2bMCabMd+vnaUIFHRVP94/JyKnj9WX+JLb/vyNPg4/uzuRzjBrUf5NPFPmD+I+9YvATWd12wQbEuon5RefqENCOSlGt0FJadklpN3Emq4m/HFw/CPIRK53SGrDdgcDRCCAR5o7skIIcLpzr6Q5eZS8jxQTIIlzFSDtFTxO1zKits9JFB0pOzylXE7M15GZ224xJqKgfHb4nxY2ShkzdV6Bk40e90XIFLBBfcyjn/ujf7gHuI9W0T8eU/nyatYQnFGGQwkJUhDIX7Uh8ZSUGzP+a3xAvT7+dOi/1JCvD6LJ+Ns+MAI4xflyT6XNzVlthwmizCcpqnSryq2RN7R7g7FNHqWOQT7SEiYb8ZXbojSAO2rMNfvw5Cw0nhkfE2cWAn4PFqR2C/0DJSo3J9Ip8dVEf0ydFX3U4bc58G+UF0s8MUZTQ4fVsvVdOOpiATs3yejEaa3zBRGPX4emxXnNHioGZUXAVt6t6e4OAMaRxv7W9wI4++AZWYdSg1IGeTyUWOeylsnk91vWhTJyb39TVdK1Xsu9A3ankKvs+etPIZcpoIo89H1PvULenyD1VdHPIGzPQaYd+QruYfO6NN2DzyK5J8ZDTp/jqW3Kijzpzaz7w4CY7pZ5j9LPyUtlwo57ZTtNK54fViKvZuGwnh4gp+2rnWBmM7TCcJl8Q1a40krDpfFU6wJevEs7XzJ4M7pK80z9lVrCLcUkP5a6Tpiu+PUUQ8cVLGBm9IsJN3PBql0+bIgddj4PkiVdQvDU6Ft20UoU1gzI9u9uO2UwaRB7UfDRUAuO6bulp+lTfCLx/GCccdIzZnv+oHBo/OiUiWFR+vNR9bdif4P0fIXDUAUp8mR6thrgpNqzYrGjBy0pz4PQaOWwAVCzMkgKsch2pQH7DuCH1T5WIiZjWGV5q3UZFthFFCHNWBH70prSLnB5/OYUkEZ+BZIMAIuzQbiaQ+FA5rviFjggGuoL40Uq9oTfCSgi/vRj6EuMQgbP1jjRWlWjL1Gk6JhaQvf7MHk+5v8DAQo7LnNWXB4ygX96A79hVGBICx7kX2gEqMt0w6ih2f73bhX8+A57vySlYwwp0j+PIi70f/WxOO0DLygd7BmRxsbsURgwLKhJEQQJzNz21iIv0uTHDlPE0Kl9FuBVDa9sz+gSIP6JOHlxRnB4Vbyj2t+/iJqWknFdNc7/je+iVNDpnI8Y2bsl0dqsX2vW6TCAFBj0MVKGj0o1qBfCHVT0ZH+SWsmTAt8IfWjtUp7c+lyr3hS0xRO8BFpRWfB3nFXXtY4MkvVHZSeW+SzmrM3/M9NSkNfiMsp1LaC6yMnx7fcN7QticnWO4FVNgh2zvqs4WEoZtALJ2owy90zEtsLjCuye3rsVNGvwLGXjB0UL5WUH8n87wTbe+DlodHe6aswagy8oRG3SbNLC4G0eakH+pqbgpkytj6hF0fH4S/kbZbBsBgLxD9bVQlCBBj/4OyEpZiYaxVmEaK4D58vwzTVL+awTLrMAGtg6e0GxvbDmc8EXis6+9RJ1zKmvJa749iYZ0e/17lvXNpoQdbQtPL0Li15aMg1B3xhtc+spDZFRgcu7lsu3KaSwBZhpAPAbLr9wd/T1bA4zYS7Knqi66C68rdBcWPUqXR+CvN6+mzA8CgqC2QlSqeOrdlgQvKjymQ/XgEtuIe58NF5pI1wLVE1EUouq+oYpu8Zj4zC6a4sVppKMzWTWosBjfiWMCL8jNvPhIgQ499IiSq7d0A+4hQ+6TT+RPthjw5S8mHjJK8JI9QVJmD+6EGZBTEHkYsBjLGqZucxcOKPaZn2IS/QP8ABJq0ln+T0Ao6m5ATSTNcZRg6trUe6LEvSC7mdSVNfC5ytxF9umeIm6QLMdoefZHQr1CrEcuTaui5STGmMcquGjx63qbpt+0im8mIs9PQdwqpDhAycQH05wSDtTMJfj9Fz0oB4+IjcOxcWQe8nopfoLMEcQeRt5uhVtr9siSWzvrmk1I6DEJglAhtJVTjsClUgW2gfpHzwgiW4Mfe400DMUF3zrPCfmEc9PuBjg/g/669/m3Eoes8B18ktJsj7xbrqjWiKt4IWrNt7ApvikUN4Zrnp5tagNR1Iy+1dI0xypHlvepYu5uk3IHulRy57eDE09jchBwvj5vZ43quy62PzR4cJfd0Cam4H2ekQxXRcTaB7mEIS1jdgmEkh/8mQ4op3R8gCa96d3rs9i4Dkem3Ln7T3j1GErTM4LKkwzu4sQ9BEjdapUzHGAAk2chgz6iRDfqNlm+salmPq58lxRWk0nknEp0eCc9I5PsswStnmPITrJ6iq3Ij65v6xxGcuMCanogMaheKXyB7Bv6V0rGQ/wwJdGWTb4J0nB61oF7soZtYv9sICXZlpWjMd1zi0EV5VNgC9q0dKxHwPTKyWaCly9O7ymNlB++C6kABD/iS7pM07JinLIe66QCWpuxMTLsnTAMWTtOyV4+NQAPoygrUjKQlmBKhd/NlhyDFIK5hi0ZbKwPg+sNJkyLyQ5PrDCe4y2NGN02EgpvBYevyWoSsguueXga0QfSlUkpwBWzmJCyOdAiIr+Mzx99WdfHGfoRIkhkEPzOe5nzbZUWTHwdzOQBs6fX3/uWw/Mq8/t9zgTBOTzngXETg8kIZlP+QPcfSBkdsgfKnRxJpubhuk5NyKQGK1st2qPAuDGut57JfIAGJjFnRiReJKf2R0YkoqQdJx0MnqWiqQ152ylR7d7fuEQbdwYf6RlWFPx4uOhZ0rpZxJ5CwD2QmGrik5vSMW3O7Iui3H5hirsf1g3w/D6dVQ4A9pMT08VEEeaYBVdKTmi7jtcRYHTvv7BIOciOyWKFmQl7gRw5txDi0e3ZPMZk1LlXBcznQxL65PCYkTC3wuRNGYhR8r8Z3gLvg7x7lzcXhwlsiMXr9pzDYABkYuNJkgWoJupR9qBPBaRQF0CT133J6O0r2kMHQE3RYgEbRJdLOIbMtRVlyuG56mUrH0MuwhQC6e6rHfK6aYRQTuB3bfRJrpC2VuAB5lPEfaH4iK89yLO6ReZX0LJZVHZxE0mm5srLMuMfxrS6qR2CDvXLu7nEHUT1sA1iVElRQhys08BtyDnz8HoeoDsXzhW5r1sN8OMxyPZnjoEBrEYyC13Ye0HGps1qkyCidnDvvGykotoe0Csqwd9HVZq5YTFp7VmYPX9izuCMVc5TXCbAXSbDKYM3ZXgS4QsxUcw8Va9zZL+Tjcy7j07X17/TAXhQkPYHbIesrIA9cu0xtfgjZ5Bn5Gx1jm+jHHPAmHsBi4BfQJXLFsp9iKmDoftXcvBKvy9s593nIUaOBjFyUSforDw4elTcQNlgml4OhPZPv4NjrmUoNfMZtPUCoXNzpA304mMwjzkuK5nQVKA6dFDl+nYzN2lYsvuCNG3z9vc3QI1MqdRGdFbSkA8GX36k8TxMwHlL29mrKCdWcuccUagfrJIxXV9h3FSz7Yc2gOMy0anpxLnQB5dQzvTxpvTWpKqkptHbt8h5AD73OtE34CneRUvDf2nqoN/3rNop7W3UZC8MfqdEbNA6WMOSGdxVOpFhPyQv4d2vwWsuFojAGfuBVZNmbOrQrUyXMBMcPU9PwyPmZdJ+wOqWHK463kkYTqH+ON4B0oSsB8MEBFMY7vX++DSL+XQpnUjHF35JxREwwPS476YSykrQeixxdEN4r7y/U4kKGtkq7V18s8CngcWWguYShoYu8k8qPKfhNUyyOvn9hUQE+4tbuYDceu+0Z/i7QMuK5yhgrYMo5YAvVy8C0NCiHp9r3TMe0MxICrZ0awAOXc4mS+uHysSkoRo/fdUxRVdmxNupDWu0OOxN9cKKPeQHbL4GuWueI1UZeixoy9OuWIOSdhcyz/NU1ky1k+GiKpoTnZ0USly1WCPj1UryCZQMm3l9nZQ+GEl2Cab6vy9AcrHbZxzcwleuHxOjGwruUrklsVHN90+GDKLjouCGGZD1kB4uLM+82QLbaSNcHSQIz3zl4CBkwGnFdb9b2Hwv12xxGn3iNyOtPCyG666roorfSNGbjQh3KfwX13PEbgP0P8vCqrzdVv1f1Mfmp+xOJKAM1scRxWHuTZT177GDVLc9/aWXA0hUaqT4rL8c6/jkXpABNCTWiO+y36Mk2wj8awjeD/ADs5z1xrGiGPphnISZlfR9Eh2EzHRjnM7ZL40TDezL/Esos2V2TPcyFf2kWAGsHk8aABtUvFt+pDZW7+jEAVHgHeZD+jLao0O4zgmsv8+y5y+mU5AKtR9hzx9Bi7iqnkfhrgpeVcwx2jCcYGerR7102aMFOq2hg37YZKtKpHtLkkHJnoMAzsmdZIWgDXSK5Fm4HVOWWCjPhDgNYSr10JElfipL8d9ONtEJHG0L/9Qq0Rr6k3v/uybRxJDuXVWyP//+L2oKlXtTlM5ZhphzOw/dehhaZx9QECxep3ioLa6l1dHhu6V87h01PaZOREv/ZxmC0WbwKJFuEt9uKBqDplEXa+lS9EKniMoXYzhyyiuhs+riVNw4AXjIPd75AfbfMXfvObbY/Q+MbLldvdkLLEd5XGp43jCEmbLZSC596uefjnK+wVzLjbp32r4gljnAbNeaxAiYwmWAs7uRXDrNILclyBux6O4B+PQb3wEWiI9FezoZdyRU2dwJZ6QkLGuIYCLO6RHbMNQ6cLDkAf6Dei8iRFNXKuRMBZFi8qjx5q0Mb4dIgEoPAmZg5duMgk0+c+LJz0TUwcGLX8XS0PDGA5NJKIBmPIMhmfyPIKyHKmQKlpSh6u6BRllo9vKxK9L3da3zWoRWwnvcxu0WK+eUFgFtdbQezwROD0lIPSbII0wdhRx0bXYRIF1O5+Op+RD9M9IL9Ia0ySMPVUKFZ8SZIRn/Ca1uMSrRAy0Lz95Z9cPZ2joBpfsTHHSyBrbiJJ2XV33pM+zy9HeMKqUw503ybY9/hAW/ZvqKjGyl9P8tLJpFtRbFNMHrH3z+b1XdtaYiyPPsP87vDQQVCOnFP/alVxQHlb73tNwivzg7XBZoeN3hC6GNztMWQmx1oYcGsUkSSUfM2AZkSIp0dsVdzegLslSLjJ4anzWht3rdEwGRenJdliRDO9bq7jSMl9tALU17ooTfwMjAu9vOJOlTQoGzj9ODf7+ylYJe9UMyluQ3ZNrViorPZN3uPQegwZR93DQc1724XZTAAKLBrzBBIEQCw4H0Hz3a7T1qEFbErjtJRe52T2EpjhVXT/LMzwYi5lvBiXo9DmY3tzJ51DhA/vZvkmENHSBEHwuzaDEVRRkSACaURKG5j+WHBgGOVNG47Rj98cRKySgFhahuGrkvyLh88sKKAWWrB/rHRMxlW+8AZ5/ML+LlW0DcEaRxIksV3cFH4QtUOIOe1JSruwPQxtba7Z/occoL51AC335XZniAfiXEwPZadO2HVPOxzbnzJ3rSUVLzjgCySbItRqRVEPzX/AyI6bwwD6m/ATAZO7hp20MOnqjI8hLv0VB2aH2JdEQ5C2lJiiXKKPSZNQvvoL8SBFp0ptdBt3Yvs4lUGEOVlH79cIezrFjmSCCJ4ZVTuDi5xayAieHSVp/L0VgwX7LIsQoOmIwfJTNFR9FyWYJ7qQQAFm9ulG5n+MCCOQEDBuEHY+dO4Zk+mUVRCLfxQ3DDKLwGNk4KFTJyMoyMQRew+mgJiv//pjwbxjOhQNDEJXXzs/kmgUH+Ollx5JbRnBJNB0zIPiQMpm674IQ0Uuz9r4W/tvS79rdrz7iduQJO3sW3G5YG0P+wuGA4fK8/D30LRIY8yjfhDrHHrB2xtQ+0RkZI4FYrNgNfYexgR5lCizZwqOO7rn8YL5mQshG+XFPdJBucq+Vkvi7b+39Wxof8BR5nAEqAXI+LLp+eDg82hBvfMC9fLWsyOqaU0wDy68NWjKEVf8M0+xyX1s9bUEL0i6rkvMMJgDq3Vj2tqbxcT6MloJyLE73BHEWI0Okd1hbCFsdWtlIBdXshD/1SCt/vHO/gO3F7+Y/eHj3QgPvZwM7CL9N+noNI/MCHmVBMzC0wXaPOfrQVCL0UYmvDgNlYrBPU4OiYhMGSmfOlo0OC1GBxjwJlI+k3OfBcqhWPeIdH7tWFJS1XQc26gKuXQIlJL5vSdJm0J5OMofnZkLV1ywPkBD2EsdGm3t94y/TexfdGsgWSwuENKHmif6Mzd7zIPNvH/4ZzfRONjWQ3DGpQMruSCLfSoLAUK4dP8NKvSITuXUzI4d9bJbxpX3vMvVDwVvxYLFpf/3d6Hvzp8gxbzfLTlcr//hvqOLiFCG7ADh04TPaLF2fFIgqWMKFHiSFm9SHNlZKquFcbQBOdTswC2c4ZHX/y5KjvChcfNd4QNxDqYBcrIG7EoqD5grmuUOZlCpaCJyt50YRtbu4bQ5e8Cc+xhsmHJzTxv4epqfJupaD1CYVXpbPJ38dcmyP1D5HmbXmhF88YlrwxVCSsFqojkgeUmJhZHffH5jn6qyh6AWMFm+1pIHP8ZoFI0jLfPAbSPhFGiAZcqXpzkqO2Th+z+RSdGZbAjA4D+r7r/5g/DmHCD4Bv3n2CtYxi1TYUiG8pz4rB8UGnEyXEIbWdp5TOJIfdaYJcSsunelee3ebe+CC9FcXypzVaRk1QJER8LA4IdlhE1k1XCCfFVd4G7+V08ZOmgbyksp0hnITx99YAUMS05LSLpQ0Ce291IOIbHejrHzRsosZ84Q4UuyQS1NaKQnYRO0eIJcxiQ9TErYvjRRY0lYfFc2izqmATNysYe3MXYRd2y9s1JIvMixllD2tzzGrC7OdjbRmFoMmMiqheqpXT1m/Vg3o3WzN9tqKK/5zPEOPPpj0PTrfpfIQkczZrNGELHUXW7w5U4Jdd0w2V4HabzGg4D149fsgwwcxQMpkEoWj0PuLPJlscRiO4cerudPG7MYxIM2eWtnbz7Q6uFuS4GlcKF1TtU8vQqwOn48/1Wj2p315I1iMnD3lb0eZUIYKnwXO4drr4mojAJmhx6e3SE44llQzFGsRsxbTljfW6lp7NIH1JVTfL8hHj3p9Ij8pRhCM53I3IbVGm0H5jf3SmRXERgufKmFUrUHfx2lQIWH8YNofxoMQYzDodfTy575cQbSadoGliiTLdV/IH7daB2bcvePH88L+0afyswJ8VsL1uBkM0FEwFC5DBplC14hgSDszhDUY2/f1E8FBJaFTQE8NeCn881AN9MUs1ZTN2lOOb0julg9dNYDW+K5ajQcK78WF0Mvn75ikJdjIcjeaW/aEDhIEAD9q2Vp83eJI5Bv/K4Z9yYZfgoDHZu9Dn2umeX3WIg8xgvMzVzXuYj+GxxtHZsD5R2FyyjJlCfgBLcUyxowj20eIqsvX4keuDRk0UmmSjo/odhcXKr5AXu5ABJEJHPcRF9SvhKBEvQeJA94It+zxt6shLd/76Z+aDfRN2sVcJUZ29USSc41nkzD9TlQB/4ePgMbPPxr1BS/KF8a8PWENAXk+uy+NvRB23BmAIFYr250QZKIGcXmNT8d71qRwGeuyO8NYJdng/EExuSfS1XX27hdcDItpHVszjAKvEvKExjUqJy/zv/Q2eKPP2gikLkXl1geS4HUBD7U6P8CkN0JfERG99UwQRImdILnpL27rmRNqE+3pMLY03SsTZbYZNj4YuH0DZeIZMNKqyDsmmfWBbOjM3YZrwBKEpbTfK3IWQHxz9RrhQiGQANn/xv1/C3527DeCA/7+wyfhSXZaIAprmmMgTGDTmI63bb3rDQ5G3Q1QXQdNcl7tX2QIQ5ImOyIK1hH5EwVTFtS632J/RrDZjN0DJEJd/fn9ReBfBSVSw2v1z/I51wMhBnUoKDciHCPduEELXIawI9E+bd+kbVSWK4q3zn4diR3uMRC5uNAF2ogigORJCxnwSkvhJj8+B1fNVZE36vZeAvdgrAzeXmETiMOiITFup1MCsiVXDkGNlWPegQ4lGOJag0OrubM6aOqaUmKm0Ynncxyjv8NrjqVK3W2lUZm91RN3tZW0G8a675EJmCvVSab+TULJCgJy9Gge1lda0Q7FozG2ZZ5TbRu22nUQfnzupvgzPl/+r8T8ONLc5qm8ilGudc2+HIp7dIJI1i4Hy2KaKOHaGU7uLe/NtIO6FdYaaCFSIc1MX79ktt2379GVQOdNc7U0uXaEM4Dmzmc8ycyaPxMB8I7XFbm0RV+0dG0+42R54q0wp6iU2+9wciZ0nZluSHTDMTd8fbg7O+Tb1Ox+bNFMxpb2JlGYhw6lYtGhKtuUUzoa7kwocxTL+qKBgfWXHFmkbCw6G6cbgBY4uFEATxZFOgL8kIMoUTeh7CijSZdWn663YfjB8TRw4ROz1zrCsxytib1N7GJY90MJ2/gGqp9WxYVMwpDVXN5OxlrrM7QkFAiUeN/c1Dpq2MpkcqjjlFwlTv6D2BW+ZWXwVm3OzfUyWCSXHz9GfhhmMIhvkOoKi2v1ebuNDgY0k/9ipf5GcdKkiTMBAyk57Q6BEtIoqEAb2S5e2N3Ctewtgoe7L03N22Nhc+c74rfapmv6ZKNH3d15rAo8cVmNkHxJLv4HSWcEGWtkSlkXgUa3pFAy0c225bESHu/pHG0RmVVmL5UMO+TAJkcbP3lroLmsufs21xnoY+awSrSTpznUdBiE1mmXLqBjin1jK5PPusLWHc6LWKpS+MsIueUrqBmjlfnwcMAlkX+Z6Nko6qoqEuggOXIrp4csi6VkV+7w4j7aTe8LMR/TJvL1vKZ13rNcTnKLFaed5hjdx1rDhzXf5uwbmYVINQrYzcNy20oSH32PX0xHmulnAVxmV+krBWjKwQ/Idv7G8pW/3O2wwJgnrVKwZLOSj+4CRR8Z72V4UZ895UzzeVYYjjQlPizGBSRDN0hpXdBHpRrFrsUCm+UT4a/zVn31lMDnChNmLOIHa6lIoZed2dlxzzjO2tHITjsaWtP29KeFGCgAGXJk4dpICs77y/Wbudsog5T0w2n9EQDmbQNCP68P1sa9wdROG4aoDAbGhgU8rW6nWAtQFwshsT6lwn7p9MWswYxlbzMKyoBvJ+MGgZAmuLYIppmUz0VcwMpNu6gzC9eE55haYKlz8PxrL9CI+jeV6vw1UM/KLSH23rFwwDr9p9+OLf6xOsuTG9mBRhITc18CIiBGojM1DaGVFlgF5rLTZEd8uEF6VO7L+c8J+N5JjtqEh2QruA0fdjGUlEjibqM4J3+JwYxqBLEL8guigUS0PXl+Fho1Di2Ne6ac9MLwMBX3XgFsoiDtJVza7Lqr3wYKMsXNScvombKIR9jsZGMn07mF9lw9cTKZTZm3XlAobPMzdGEWhBV3/JbjWSuOOEercuZxM+EjS5z3vEGptY7yHVty8oMMVVP+/b57A7EyUd5gbxSxEwNMTkwgry2bbCQxlPlx171ZdOgce8IJrqyyKloxgFrIOnbOXLCbpI/kmHldAx63I12WVZOp7kO9qKUib+bmzQ/4COvG37VZlJB7xHmVfOzbFz61H1Jva2VZbr71WadtEEed7zoCKeaSNHhiQHnSe3XUr0cbo3g6B061UN+bGqV+an1G9FdCiVtHSAa9O80a1EvAI+p7D1eFkQPrJBZhqfOsfllTXysBRT8AQKMN1EK8fffSaUtTEIlDcCmVxwAIu1CYdsVDlt3K7X7M3v95hdsvmpH18K7z2IUTjgDN74kKaAZp6JuF0tGjeepHMjcJgZKhLKF8VLM/xUTGMhBu3L1frvTEoNa169iwsfsb7oCAOzvZ3A7/R9TVSXG3zl+IQcrlT6o3eQkIgbOOwL2loInJeUmqu+G1qcVOzDf5nzm3ZNuYNoeihLHuzUYEsehHv30P3isUXdkY1mRM18wFkil39tdnl1AwpjVtAruu11jdbF7NLjRRq4uik8sAnr7+9PAYmwkhFJ60yqyLrygqzPU91nz/q2ai0kwmBU3Y3MOUJiM0AQH2TtPUOiqKuvj0Daod4OYCr4SbgRVjIRx05NtM2YeJqEVTN/WFs+cr7wY9BCFjjDrL9LFKZqDlSDqEF2G9cRPGB7gg0+ySfObr3xVugr93zo12C/FM07rZJcx5e1m8Tbyawo2wktHURuLqINyjuB5lJUOM8H92QJl9eyUwU/4lUUiIOf31I+3NDVmXxq71hfNQn/8PbBtcK53C2y3W3OCrzrtOU+ny5TX14LFESFVsCLBxanblQRb/BTXfPipkCw03JVj1nOc0CPbBQ3Mp7dx+VkL9xlmixbE2uX7b+4zdvGM2rZYwzDeBwxjeloy69e2aRx5iDXuPz6EYni+xxNx7bYn8kFEt4J6cM/Ltk/5qAwZaC9QSYZllKysPGCti0gBkO+ErLGVFHgfW7Jawspdua5w28DuRhlsrp3w5UkkNNVT2iC7CH6bojQWoLk2+20QDGeiYSxNFfJa8DRCyjwszQQOOkIm78JIuWs2aXEy01zyPlZYALQ5GNS8CVrTVnfqqq5LWkPn4VOsNiUzZa2Nc4plbIYo3aL/LO+xK/OV13e96MQOnFWTmFgnPXCfE1zRoh579o8V7Nls+Kaj4jIq2x8ZXN51xS+z/mYNsOX/fYEBzwgSLjpQUc9x0x2FEEhgl+1JPDdAi8Tbn6mEpgi/7h8d1DTNbSMlCRL30pqSsRLSm4/e4QbhMloxnFchCWdvPnoSF86mUwD1jENlo6RLJzojAwjsyZx8sQusIaJsSA+9+H2tvXZyVDwXzkY5Arwzr/Z2Wdpu81SuT2JK/8pG08ToydgYyZy1n8yzYz9UsGx2Uooahrz7TiySMZdhz4a5LE0SqetGheQ9Kh/2W6wmVaGtHa5LkkOdzx4f88UXdB8cUzTr8ghCcWy4qmoUcBX8VVMC0R/2pmcl5zPV6JdpyG3/x6JbU5y7h3mAcHtu2hrDq7dL1GEjo+8V0qWVzAcarjBb6okC0NOEKnsAzk0FVUf1iJ1o6Jgu9EG++Ml9M/hE8AXT9+SOGulXj7cnskJHa9WL19/JsQJPc5surxmsOsq33irdNhvcoxJYaRtp8zQPYlVKLIsFu/+rAr4znd7Dr/KoE7ojHNBG6VxDrRaAeOCaT1Hs73Q4ZajZYbBkKHOYoIZHTraJa/6mACjNzbigCIHiitJZFqQAUGsEICjUhxTgjtk6b+/1R4gUezhAeQ4Oum9low7+ifK8xcX3xUnN3crNTTVEayTGI3+NdLtkuUtUEUaiuQ6NAsS2dE0KePW27zpWN9dEBku/Xg7+7hNx7NpXDuWkhjNay5d44THrOTV/OqPxEaMPGh8lhBdlrv/NsAej+XrNu0SdJvSEuYOE2/hAg2j8jZgGGel2s2IdZd0sWAEtsVCjWXCvw2n7soR1d0i3+lAxoT6h01lMaA0HwbWccBeWkYDnESD0dA52+W2pY/U4ub7H7IwzT1JeZbIWCU2FGABYrJWnoQLQcI8gyocTSFU647ZHJcbpumQet2x6umXWu5aycqM4OQLj4qKztwy6iA9pMVJLjNHayyqBiFjcG4MOVOu6TDd94BW7X9T9EWz/UVvm6xgbgmt0Q04vNwoh7+QBWh8tiCvviQvxNw3pgPGvblRg4icaRuHfkVlzm9nAH/xZUWdQ+fgMXyOiSPiz17v16xVSmZoITUFyNHl94ydCN6rDVyZ61bgIPthI2+Zj+69xUZa0RFjy5Jno8HTzjcZ1WOslBIanEUHJG7pDCXXjjPtosMw8Qf5HpWShlFXaqVGKzXYx//uZn6yRmN31kLkx7nVCDE/ZnkgVl4gqdl4/+c0KMZKd+vHBCgI4ImJ7rNz3zNOO8/0HEz7e7Q9W3tsdiaez/b3rteRTZaQFMefOU1bAYmIIzwrnJQRna5cKWx1rMPR84nEm14WKnREz6lZjZOz2H6su3S/0rBeLIPYtHjxL95UydFWuha6yh3kibCrsq02H+4jmd0Ii5GmXQZjmfyaF8V7Fw1dP62Nppa+vc2ojSTtytVRLzzttBkfIGjdAgbhXzfxaxLwAunbr9GnxAsH/CRLk8QK6Vl/DxeiK4R9DBvk1Sr2+xOvYuKHlfquJ9hP2AjH0awO8tEdwQP75n1RvYyMI4bPjDtOH7go/mDk2gjhdocRceU+LgK+G2EBYP5TlD+H/K3+CcdCJdiMBdIsbKeJqseGsE9HYAy/cKISKwJIa4QkzOyrkoGuyxRJMzL6COPnElqJHOOW79cs18751T9SbF7SLateM9rQXYR6qTer8ddm6y69f/gVnGe0IuDv9fSdLIOtPdxpCUXCIG3I+8ne1FB45keycvFEKmBdImyNOEbwceDBDShZ7R1yocyLIbx7FYYEc0iis20WKYppK3JJMoUgv56nmwl3w8K6o9OSF0rbMUWJNfmg5bV+UJWNubL9jA0CNo05qLJpBbaLdvRHzd7lx2uv+2TaZy7MaFI4vDYAXU+mpkxSNQ9M99Q+op0u/yQ/UEAeLLbF2TKb0WBJZJLelqo220+VlPXJB0XIucpwJTORXAEcFTKfb14tyBqGG12cAPlVbx4BOkiCGNK1E7d3LVVE5HOLOxBsHsRXuDTUFO5qS5MZ0+OEl/pb/K1r579WBU5rM1yuyWOGQ/+ssFF2uiKehogO3b0DJ77r4+T6sJtdNZSZ7yZWA9YMO0uMfgj0YmsHgefcHM1tWzruxQtEfMDINKPTq091Tx6O7uFKqQgY0RzWrPdj5ll7+QLi+C5nVioMAUBfb+P2iXywsyxeUM6XcHS9xQhs6QOCvpYyOqXRyyspuSJaJFYZhy2TDAGWPPgB1742FDadTiPXmkBeuizeXyRgv0v+wGKkAziw8aAJRvtHA1ERWbA13WC3j7GK12mDP4CFk7dVPYCcEGLhTDRudZsDnj4BCoDZHqyW3xZUwRuW8f/hqtp7HqUeMPaNr2w7wVlr8ahkJFBSGlbLMn6A/tOa3hwPZaxqRKDEZ2d8iak4AMBbP9C9em0ds3ErD21wFMJ0vQfVV3IxSKoNts2X9GsrFKOAVksfhCq2bvn6A4FK5/qgSlunF9qFBc9ZhXbHcq/O1U6nAtzW3xfoeuTlz4z4KycD/zcqKOQ0GL1DIV0M6iXEl7a4ZJF4bFFtHzZwtY3tBhC3sJ7a0jVfMtIxkQOSe/sz3nXZfSPmOWxxU913POpylT+Q3PUy9unsGBOzgoXHQbdYkiATrw1YYQdfkOyC9yBd/9lcRmv3uoJLBKy9VpvhYLRHDNEP4XPFvlt+4sfuE6PL+LAGC4qvcSpzWBUKDJwRAMulRS/lI3GzYvtDo85jHUmoYpTC6IHCWevmYE3MS4m8Z+O5GxrjeVSFSAheasn8kk9EvsOmDvopeT/vYDrkhdQ8gniEu5xshLgHcb1lkQECMHF9yxYyMa3kw2HECKJdfSzY+pfPB1Gj/W1PT9iuEarRDEE1X2ANhA6QuZfQV1E9tMnhwdNL0sJMgl7Whvw5jdjeDyxPe1q609R+HGQftq9WhTHYC5EMIBQW5FVyv6siAmFSv10cCf6blIPf5cIXr9J2bnK/yZLOOXAW+aM2NCQz0RPdqGu1N5IxBYyivkxlhcg00OodvHzv8c9WrKQL52juu6yLvhJqBzFpRs1sRcrzs8yy0ma3nUXfDHkvA6dURRONK/0rNDGZXEoPEaTvJAAHaG7S3E7NvL/7UNiJkhyQAZ4MmUAyFDn264RKKUzCT3PpgRM4llNvU6v2jAz5QMw+VHgZjwEMUKlPlrM3FXFa/aVXO/vDcy0o3dPtDk+hRWsa2AdlRwDeS+wRfSP2JIMrNwFkC2LgBwuiz14mN2uzvtPFqqR3hr8jmCw1YaFSZAVT3OpyK5sVQgvXMXbK0nXywFMGAxyg7J21OaCxDEACK8syntdsLM5tlOnp++Cr00izfPqVXmJfR2xZ0Ml15HjthKL0XQsN20hZC1fbwC/PbLeTG/CjnqDgOeLefSqMPBpjlOA+Hi9Hb62i55cWegSdb0feY41xIrPKSTjJZDWB+6yud+UjdTVivk64uPaAPq5tG0ZkTpXtKiiPV4kPAeyrixMtlleVdE2dPe03n0otC+RxaPhW7YcC4sI7nQ9CA9il3NjZdh9fCi81tyRCBFzCP6mF0rbdeEEZH7AiWhclQlsaYLXy0Ma8ZcsFtg+jZfbaN1BlAN0bIhtdbM9R7P0MPSnJ9/D53tYWmKr9QlHYq/j360rFzkrIHHxvgb9q+OE61EzYf2Tb6m8ZBKviLQD5flNjHSNAg82oxWqtj5sMZMgUVouvZaFJwNrwXA4LSwh0Pm3sGZXf1yqlUzx+mnw/YyPC/YoZhmoV3yLrJaceYU+RYOV02Zzp1pemMkPWjFikf1q6LAk+kjTrHxDiohbVKd5uB5xXVGDpzGLtMcsyVWS3TY839i0zzCRqtff8HmtUAS2RIzEfBkS3vv02XZMnREjfBwporIrw0u4crYElP5o6+oFtIApK9gkBufv1t1/NBLs3ogYR+EugulpbGni+lwShXFjs8TZsMOSiQqSpBAGRmJlYKrCpkweqFPi90W/l28ptY7CRiAzWK8u1Zqvx+a84Mh7Tu9/GeZehMLd7EtHtVTQilvf8ojvOQMt1is7Tog7CviX6cynscalA8BMkUcJ3N7D8jIFjyZMtS09mSIaC0ICqjM6MKmFQKIAyWUkpLKzLiHy9m06/gieCgI56jOWCtV/0VyHMoG76iEVhZis97pyBq88ZlNh2FG+dZJan0o7XUaafd33tdXIH+3bOCYedCJQMY7QKsfciDi4ldCyuJ8ME0eTaLnnOvfDdQc8Mf6Ga36yBh63Hic7zZD+WVIpxZ/ceBQbgdbSF3GmQeE3y0LjKRpY7GPoek7YtuNVIAvmGGvQBfnYALURHZQ32stBaMDYmCh24srYJ1zyLuH8Pzu2A4Q2Crt48nDjYvvEKWXLxxWEmryfuqL0V6vnACeuf5JsZoWE4+/7xTdD4R6l9oO+Kp32wXHXV0Bvy20rwbSiXyk8UWaiJXT1vx1T1my5+PXwncNz/FUAQuEW8Xl+DjMNQwPw2739q54m8S6szZEE5E0/ClmzfKH0ORUR3aozpXqu1NFH2dKAlyAMXz8J6Vo/XGDyGJQ54NPGdF/WpbL/DlalfgkqUKVZbghjC898I/qO4XMO4ADVlEpHMie9ueP/BStxqhycaWvl3kQ8uoGxnsR0gEnq+v6Kr5Suaw+VF43EqoI5FnJkbTej35WkYzHa8vt2h9rNj8gVqtgBqfaYVshkt4oaq8+Jo9Z/5cu4mz+Dj52gNKiPvdW2SfG9IxTGO7s6cLLpxSNJKHsan+tIUdvllNsSqjUrISMio2GDWkHlf6w+3PfJQv6OsCqCiRuK9nwdcTUpSTulk64THRldmi6DrvifqHg9Rs2Qx1nwIIlI4qWYlABoZtsfG7eA6j9HSS9H4e9PUZ1As55sKRlfMkp4FzUkwE2w/SF6+sUeBmstw2FOAZhzEzXCp4PLaAK1hWkRoX9z2N84W9qK+zQuLc2x6vFJvn7SNhOiPCHw6PqZBkFcrmOtZe2N3mQpm/07D0S/88GN2IueLbbuwnx2x0Bie4cIDVRwHJeO6GsEvTNk2/nX8TGyC4plxE6vvIWcSEPMEHJ4P7NoShgPOw/9dW65pDZxy1hmGXXVqF0KFznnwol6aOEITKPn9t3BVT6oI3W2cZwtNOebsyVKv18jTkwfi6L/7guQYrhwwVR2HNpk+n8xrDlsWk5/jznfOgVpYWxyhp6QBq6qaDn4HJM7nt3SSxHN52BS3DLCOs0sHAA796n0JUIMUkXzVCyb6trmL2X3iPtbGQyVtoeBiYpg1WTHe96M0qIpsApiOHwyR+3+qyTRdV7nzlbngUggw4UJmqfjhQjxkFHWY4USr47oKaWIVhVoZXO2bUxv9zQV5TD+oGXGQS+MLzSoTG5foyFSRHkfm7tCGHw5GTw9KUWy/Ps4QOKsV0fSkP92UTwSJvVpQ/HTwYkdBpc572K6mtvcjFjb8zTNd6MrveOpFxjE3TNtj3ADw6oclbtZd1SqvdAdaQVeikWuH9En07QzdjgDK4tpsQImQuAc1YNG7IcHji3Mfvbzmiwz4pwvYX59ITuM5/k5uuTjDbZrHNPr1PpsHbvDI+vcFOYtfrFIC/jHh/PK1gm1wRzpWDlxLL0iuir7KIJ1gz8hJ0nxMgqD9bfBq+AEBNmwoX40Rc00fnDrXD0bBVgYjSpsAVp2st++LclR13fPOxXVeprKfWKJ7iYMO7+Ipv8OOomZIxiD2tsjUOAKP7oDPPHyNZCMLo4pzSaktqK7aFwLTNNMfQdUBHGaJJYLLEgNOzwelhfbAPXz5KGNL7vskaGNe2ARd1vB3YsR2Rmp570AVbVHePlP23mWbD9I4sox1GC568H9oC+1kAGVxneK8Kq1ID5vpt2IsHsIlYbgAV0BTrbzL9kgd9QcvxA1XNP89zYNOjpWsmcdS8kfjg4Gu9jmYWSQOyobaEDRV7CHXghZ1cPE1LvOoqBq0xy228GsHArPa1WeInGvlxP8ynwBoixFUvq67J+uDkO6ikLwFRKVFYR+UuuBKN5PdOwGKLDXXu57/ivDLRWokOwfp3e5/JlioaKEJGRvjOHm7jQ52GcRhqM4Wym82PC74LA7FTwoRAGjHPIgsFKvE8HTApHHt7MJ2XxDj0jtc45TMzcZKFS5oRLgHY5PfMu9QIYcm265lacrEotMXpStaOfE5B5IDSHjIbSLwdpynvNXLVJN+EtB+zsebKcjD1ZEUDJtQBBZaC3piXhAQ8FvjBVoDqoKDZ0ZuxN8wXKLqbCCXzMWmbbE6+HGdTBn3McqnpeegbxsZvUfUkWsGAVkzUiR7bI3spHSE4OO2/UnRny/HQ9AtsEt0zwSYtKlTeHQUmwilzAQcq7S7e+c0Sd+Er2k+AkzYYmQYfPN0IQ5HDvpWfEOMULoDEfOahDzz1D5fCxcGTGnYsVLCrPzTR68vMF6yCD7t4jQ2frHujD8WzH3EpiJ0NQ9AAMYNm21aXYDIh0Ef+L+VM3PR3blKnoTXcK+RlVi1iu0T7TWdVAHg+TyM1AgY0qQZErL0BO6qU/En8gEYbA3atg5LFJOSbcMDkuzC1vZPTKxc+xi8xr69bIcIenzqknaHq0iPIcTt7r0xinjlJE2K9KkXJ6aaeU2v8SEC/sqa2kj1EHURDq4wtSIGXAogJWHP6Y9lt3GGrXu9vl5w1YUIjJ0MCXLysWFLlEU9H4aG2c8cojTFcv0y2+dR53yxR2jiLPLpYT2mzYDlweaBrFqiM6pm7qF8ah4LQYqrZMFncqleqjhFOdLjOJ3FVPBHZggJTtSmNVQCgUhk5flqDtfhQV/cYZGec0bbhLVtceZUkIBrejFpsjb1VwNgxEKHN2f9RLd+jZswKuVPGKqUHWhdM12O+D69v0SUm5be7VN+WMcwa7tk2i1gFTU10sgnL3y23T8mha55wjQ0GNacxzsO9L/JiO9osPqJ2tY8YgeN0cs8tusM56o/IEcvYxxuiZmT8FTuvXPqeC7OwJC4fX13dFQ1fA50TV1ASW9Y3rJSP5/SEMyY2Ii2hgdcVaoUTxHxMQNVsUSMNLXNc4ZTvoVGTo84FhHILk2SzByC5BGbVKn1c9zK5GwOQWKMBTIaPUldvpd1bUlRIcC+SPHjYVissmH+0cHq9dy/fdWHts47U2h5LMIYWCRJijcYNhUEBIWWeMAmPEVAdc0T5DHOGLBKafZomzpDc4ztsfBR3eEqmWI59T5L+hiiB1t9hgZZvc0fwfXP4Hc9YTvNivPRusHZxqVOCgr0JRfhKERKgThhMuNJaNWBb8jLuNs0DWh35/ktVxT2jwnQkFb2OyjnaDOJ3OnQ7XnB5PJgEZUt38NxT6uFWF/pqmb7spSnn5P7+c9/O/1Nq+PBJ3xN95T4ETO+7K1YWiymO8CL2a8txkBdVMnXQDXD9KKHe19tLGez8sF1M3F1k/VmjkfeLuZCr5DmPXIpGJaHRGBKN9rfse2H80zMqP5WDEMGk9v3MiTGxVOxybe2raTB46QskuF11gx+VlSdkfvrk4bQo2DRdNr4dBkG45ylZRb65fVtlG1iFSYqNPJYI53hDR9NP0UmObnEMO7Zdvikq6loyxKw7JjtgTFuVvBzHKjvzUHcGdNAU4FeQKCA3akIu2vG/Ng9j46+K4KA3+Gye6HIXs4tgJJF1TSC3gqZGhJvmguTi+LGGmlLF3tcQaTgSWnJoJapHlNGAcS27ifmo2cD03XhyD1R5A5VIMD3TtUaX0K6mQnlBoY8IeA3D+2Z2WTG9bCPvMCm/fb3qCZIbNMuCMYUyLraXwgBITBQyrZRsl1aC6QoozII7617c3QeyHBqAXwTWRFyagSISMmDjhvalMXWi38/W8/VGl46hcE6n9y9qrU13G5LlPB1BlFnubT/lhewi0mtuMDYo86WMWn1ekRJxcBcTr0X/vJgVJxseJ3PWN2OhVhUh/aLM6KgC789jgLZVlIDfCc5GCV6idR8bVDBb4IQ6YJGweT2QGIR0IW+dqy5qjCQgKtihdW56N0r8QsXHn9fyzLpKIj8JN0wGQtFuCZ8fE8NNzX6A0soQuUNh2M4MAIE2QrUbwRZFBZGr9xX4mHtcjEOzgf/yLQd+SrUdyCDqtZ7imXmuUn62XvPwAMdhJ8/GG82BTN0OOvflGJcvyckN8OVLJX2/GxadIYqpYu0Zj+8eapSm3UNQTwWLx+kZZbsjz2p65AImbiFm9FzHN8nIXUdQoxqp6yJKKDdNbqp1lbAOeBzTKQ0qeFIQ4C7jJT9KoRzu1/k/LY3ejWtOm9+4tXsbBZnjw+YCyvPzjfsxeb1l6pJ40hnv+aQZ87rQDyMZtneDlRTuLgd6EVfqNIR0SNJo3hHNh0aIenhw7E7xwfAMLAAAAA==", "d4": "data:image/webp;base64,UklGRr5wAABXRUJQVlA4ILJwAACQ/ACdASpQAeAAPn0qkkkkoqGhP3/MyJAPiWwAtzeAay96H0/716NHJ/eh9g/B+tZ/f6mvkvHM99783/U9Tv9v/4HsEf1/oYeYz90v2S95L0hf5L1GP7H6V/qm/4z/1+wv+5XrO+rZ/kv/j6YnqAf//20f4B//9QF3Pfk/AP8p+b/0f9y/Jf3DMA/q/8j+2PqB/QPy36O9pP8f+zniD8Xv+j/F+wF+Yf1rzJfqv247hXZ/9H+2fsBe4v3T9kfIA1CPf78h7AH9M/vXn1/yPAU+1/779z/gA/p/+Y/bX3bf87xg/s3/A9gf7uvbr//n/r+C37x////4fD/+7H//NvP99k7JC3HWLk9W2D/1JRvbLQyETI3U0PuhfSfeAhECvsTOOlC0389I2qbFUfX3ROm4aOdXHTnZQHyB4vqr8cOX95WE6nnfJYbc1F2hdE0xHXwbKhIZXwV3yrM6HDFQ6IZbe7UsdUT+xqCsIK8Q5QFvtTy7cHpfgv20HUV0I/KsvcDb1T5m2iSUB3838BbnnHsP/5WOCFVeVWNIS4d5+SBNeG7CraxHaUl30ppVfdX1r9CV1JMQhk0R28JiLH/PHmcHlnixMKrxVrH022hZ5PlZdLm2v1Hd1bUg1P0D1bQDyhl2XEsMCTMOg69wbQ2KRYJW0UqO2qLQ89wpTsi82xuzHUYFu0sCAU4iforlh09sa96sFc7maHywAP1lg1IQ9u4B1D9RzOJqd4eyNb+M/ztYGbWelFv1okljMKSdl6Hv6puMlkzv8ovju74Ieu4ShxY/WdshfJMh0HWJzbYxJPwe4seRhY7wIsRC7Z7DbC1VE8a0/1r20Q8avqW/Y4m3W/t3Xxf6Xky3E2nu0QruOQ6jXFhRh4gbhMwMc7ad5v9vqvHnCN7CobS+pQ+pnTyezaoMkpXOafs2hB4IdD4YwuDnuyIm0AAAR3G822f0AJ4Pq/QICyG/ZjQYDzXRAmrBfxdCvOAN98VYyTs6D3p/4m7Ob78abCYOdBCYKQ/2wEV5WRy+/OeF/CLhvN46Wvclb8WeBWZ3cV7pS7txL9Z0wrHz+TUWOCFfzaP1sCY9ff+kbV1LXVuvYZbCuC9ykaN2MpDP8C0HlxdZIJ/foxW3PwkdUq0dtQ6g7Mocq6uYmlJD0Wlds5Mfvfr6d5Ozx+C3+1Q6XRENBDnVfYPN6Txdihg2IeNw/zOGtN7JdIxUlNw7RT+0sbwgbMbtxWP/FVk9vAQGR22proPH178FoakIo8UORIvKQJqqTDjwEmJMeJIb/4Zhz/iLpikuThdaYxUywfR9JrrF+mVBnbfAV44QBTJnq+tneqn6r3tFe3Esw8S8vCifBeo4TXNcCYIgi1AebuwKNiAJsRVbrlaLsBknvXBUdXMCbR7JTO8CLpMN4RMtULH726H2T9T0gjGP50YZ4LHJ9I73wrXk5+5E6D0xmxSjqUXGMBXATvHg9ktbK1IUhrxFPCwqG99LwdlmNPsOqIFjgELs6b1f1o857LyXmBHohRH/DDOvZgYTO8kYSN0jftK/SAWZkUezcRseKprATHYmOVHTzvRs+Gl4gyodLNhZffxfa8yrIM0efm+/ym1ZEmUxxGvNMNo1FEiclxkXUz2ACkPGmvnvcnzqDzx/0Yu9DUK6pzjSmaLj5eiQmYip3HDdPiyk3dRGmcjInyXiv+bvLB34s8k59SK11l/UlY8w46zwmfVurfZTbcwnwepIQnpoSutytGQQfxXCw/N5ycxTFOUXRooZpkHGIVirUlhhr5vdHyVE3jzNDVjTu8n8kjwS3XYIhrmdhIUoAQYCltXkxV+jgHUuZGgikWCiMx8ewWA2JKwtOdruNo7sx+7pzWA9OMIRRGxy6oazujjlc49END1/7AuWTnqSel91jJnmBGL4DfI/F8+NDkCz/qMHmu+2TQZ4kPEgVnPycf2O2LHY1/+fceJcc30fURWnBTJP8EPz559U+mmYHYU0sY2f5QKora9LS5nuTTJXO/+XkzLplrksT1XzbfO7iK74NCXsqpO81FG8nF9DvwAw94F8Z9X19kJY7dq/fsWGvFg9kLHk/7miYt7vqagRQHO/w8dCqchO7oRseOEQIKWV/+1xYehQP5tdvzTeDhF49x9YC3SZbYaAFSVtZAruHrI8IOH9/9WtUWTYrW+teWbADL14MV/4ga/kVOod71Mz8yDDgALtDSXHBdubaZWnTOcEDSjBD05+0D33KAWeciclsj03J5aHU+EwsMFWuI7moI/Iri4pUWBbwS+b0fQf5B0+3LoBjhMq/gpiRylNntfGkShiglYL4vxC7bh//yAr/ChnUnwl9Hx+XgT5JsYqnub5kMIhvlCNSJw2DF1xwljy+8TQbiJ35Z2vATEGe0hbN2WgixcDStTbXZiojspJbkk78l4kX3lYOZeuVq3EWTCW+29cRon8zHe7MmcCZEKQkHKB9K5fNNONIylcl+3kvrE2Ra+5NbOIxbKI9h6/9xXeyPuhvjcJ66NeJWL/mq5CPHW+RM+cIgeCoodnnfmrEYjA0xggeZOZrEUu4G5W9VFFkp+yMauueVekiCaTxyrMo7cwF/NASHvcopjTRmnrbkHCbSiouaC9GlMThv4td5S2v9auH2cEQqqCzJJ/VYcZWavc0v81xO/QmgXJM8+vrSp1ytvQBgYYtt/FA4PrvjXNTyGDVLk5p4s3FYnhzCFCCYkAAP7vPfX5PDEUvQusdbeH8UcRiQymZCJBqbEHvFh7ySbdXlbiqL0jI5qwWr6u+q/AKHQ5v3iG+scLra58Yb1+B/oTdI+dionT/ekMF4JrXOeFx2tuJ9wm5J/8aEUpUmYAroyIGZCiOTr+zprWTDEFolUO1rvvlWJIn54jkyxD+jshVojYYTVsRoUl4YWyDuxomSHbyLrhXiLdFJ+AR4ahjdNuX2RaY3N5GNeJP+2Sgac5QzmuSZpon/1VfAuyxZfY/ah3UgUY+VBBOGHcVQFDQMyj5ZneqpzplF2nU7zhuk3mczSaX0/2GTKAjtTWZpqwxFIeAttqr4pKVpXTW6V2y4YOf60fnIjE2PC/HEzpUo8HqSND1GVoFE7osrC5Tx5Ztv69min48Abv1PWV2Sw5xxrho3bafY0aBMOo8kk/rO6uC/K2LjXy7y1UjSokWgnBXAWN+sjrqS+gVdrgd7gw/1nOGhiSkxajFGRjOr2y2DE3AR9sgsQDN9QRrSWgNVPS/MZ7hREto+/j+HKqL3yZv1G92xVuI7bVHLAZeMgQ+1SU1gwj8JkFeEWk4tuPsGRPEp6nVLK9OLciFWQqK/THFFTnDOElJsEyJcuyMcVWcgDnGU3vfRjYFKb1IEAcEsiI+7ABGX8OiOenCbzRiC4jBLXSt1gWqKq9Rt17Fs1+0ZlEW/xvUoF89O/HtWN/NYa2uVWN/EvTBiJI9UYH41ju4eQuFFA9rQpb2LOZaYgdzZKkjeq4wjDFsPdKEFw4wUSJc28k+MysThsVhKvs1dYMqyZIl9MeU8wkL50fRU3LGxw5JUqFTT/YSohI2IUCqwkW60mrTNW6XniDM7Ci1GofekoEd1ayQsnszs+8gXpF8CXFnfjduT4wRzzS7PYazu0/WOmWB7dZf4YOPiwKEXyNG5clwOG2x8QsJ2I/PiOf+Dmx0+BWHTk+MBVirpB0pr/ZfTIIX3mkm/0qgLe3Yum8Oj1H63Y9gVHhy2Jliu4nQSvNcPSDKTc905owWf8KTifkNEY31HloPTHXDUuLdeq1xJLBKOHz59SiGq0RU+K4j++vZctJTwhHwzW+WWAEOsXUAVLQA7D10Y75AuJfDIrle4BAP7/agm6FpdKuZz5ji6tr/4WCadKPNRJtwiqvVjOics7p1tY8M74/AN+ygvXLGs5qPugVbKKvKXsqc/PIULio6/N4Mlwtgvf7LLRTb6c3a3kO+PF3OuOO+5GtVEpBZHfjckmh/h+8e8yRXgq+7598lxDgy46nM2ctWgVGKrCnzE32ZzYHcZB0jBuJ1fDBO2Z3mN1JnT30uni0biCbJd6O/idgb2TYDFkI6yZrKnJjvPNTRQbYygiXHplLVp4W/rDye/xgi5AYrezaZajXiOEswMd1wlM3MjR8zfgvnSODWgHV0aVVRarcoMQ2DfhUR9CqtNG9VrrrC5tnJaZUUxfugA8Q5hREOvEPrws1VYxCsqe14o9IsbtOYf09iZu4jAinhlQYqdxRmMgXObI7WpxVL3Yd/baTI1XQw4k39qwEqPat0Peg0IEYNDhDmpwNaCtrS0AfW27IgEDWl0J6dbroCtit8lGrVL8ArxWUvLkHZcXPTgnRPofX1w/T/ZyrsXoz2pjIhHFXj2yOYoICcYlNotSC6XYWY1B+/9/OPHCwnjx/6VJ+/1Wz0LCqkRhbMvg+rAKxiUKDD//x797aCVRkYqXrvS/ClcNzyN9VY0EcKY/unwLl9TU+AKzCcEIFHcfc3kJAA4eU9EDnmXxTYTYiwhriRPIAfrdlwlKGtS7bKxJNeo6gJPS8Q10N8yLSYzDv11B7ax4NshmgbuYL1Oh7VFue3bD0d83FxC7i1VL9PsyDRmR9FkLDswr9/DSmZWlPQVFMzFy6/dd9GS8kxTjZMuPCa7ymaBEAzIg/j9jXSGevwgOieLwmzdzF0eSsP1//cTeHXbtNYSLXyMi5qMWqxcteac9WnZpujRZi2f/E03fqd4AZ5IN5NngjlSgtosRkMefFVcuMdcUrLm9UVtV9wnW7fhKoqDcCvUe/YblGKOR/xBJX9CJi32KLZiOuCuuP9vtgxT4XGb8qqrYwKzz2jLe/Ohxek3c/EaNyQXEktM5sTcHqz6dmdFA6yGT86mXgdieyK6u3jZl5sl4USkQ5p4lZRiRHvPOkffjQwTa8IK0r9dFlDE7nY05G0B6SSYCFthoW/F3g4FgMkUWd1pcf9XAflDWGMOWStu5W76h30mN/Itr8nqvX1yqrqwReYuM56qBocPx9rKOHkut45aRDu0YGvR7xtCCNdpKROjQ4wq7rsbHus8qW77BeVgqC197Jc74VCrUUYn+rTJnG/guL8tdNeAy7qBoSBBjf7sD+lymrNb0dwewHpkqaMztLsSG0VQO1EcDRMNa87vxd6wHigAwn9f6pynfELE66LEDKL6uH1U87KbxXnkR4B8ZqnS91zaIcjxY7qE2PgIPg+BrB9mX5StFlJqOTVipY4pIPYbBhUtSRKFr4H2Kcz0gBoZcXFVwUnuX+l/EpnJU7ePEQO0uhgihUvbJrz3uZXKI4KUjjQQKliID+kEOA7RHmKZQETERHliF8bVVcVsoeI7tnFYWjEWtpOjkCX87txeesmv1aJ3Ai1Zk2tRl2Cnx58RvEVS/jEIZWYBEpIevC/ZBBraQunyb14uqRG3wXuvZiB2A2U5EyY5lXjRlTfjO9tTwzO5wl1kTi/kC4C81N1Nj3ijM3DumxvQI6xFFTT/+Bbaxk30kKXfV8CpCsr2hIaLruy7mHCZ4bwbYcwqAla5VH/KWId7g/kARLLQQsI7fPCmLYsef490trlmUEZXgsGzR9ufHN+nBHbtbg6W5msWtvWrWGTjh+Mpz+I+Zrsb2+79dWFeu8ETGYzF8pa4SQiGILWHnaWC3tWzUGm6+6t+ZsHwfpo+O6qG2nYUxeFw0par0wk/+D4b7PFp8cwWACkP0dAac7csYIwnMlbKePTaeYp57yqRNATSWiVMv3MrXYMeS2nd+m1O4KWQAVO2HJm7IX3OqtdZ7OwvWecupwmBilN+0B3Z5tOKCCC3qkZ1J4UDL3dlDOzY/BiLOajrF0VWq6hCptvbfxp06tzdamWcLZGrOve4LrNN+zRxM9601Pimqdd+PujFGKje58DOV/Z0z/pwFdG+jClhTBnA5e8WHL0RCKZDfNTlVzdFGXzIPkhvMxrkqwQMDO7UxzyjD3nH20n43OAb+N56VoHz+c1iv5tGAg0Q56slj/t70vPuUysKbcT8F1fLwIOlUFuh8chgd+0w3lV7qnUAVLfUWa4LC2ufaQFC/xtwVtGzvhc72kcEht82VYZyd9o9ZR+CdBtA3E+/PwOa2nuBlvGJV+z/BXRK/T3jvfsOauXoxID533m1AF0w86YvQih8LuFpG8qkcso8ILnG9sVlizi1pIqbYz+P8RQpRMCzeFy4dhqYlCiYwSfOvP2fUMjvQpaua8r5ZdS9Pk426N/jV4p9ipARRivbtJ8NsRtrg663Qmpco7g92kGOGKFvsdvLLzWCIywCQ2geLITCP3KylJs/MnPBcKHN7JfTNHOuYBkyeg2f+TBdyyOraL+KX3i5UJq90AYTB8wzmYjLZ20lSCW3OUxcKesjqa6Bqv9UR0vZo3gbD57B+vvAPcQ++rsz4relORWCxpK+zW3TOX1E/o+i4z/y46BZs+d2lpNpsbadv7UIYMMtClrUMVwWBgedgVpafwQosIDdcPV2WA/bikXGtpRVKq4m/9qY7Ouo91P+q521057psm3DQFDn+KUkmZJhZKEoXaeuv4bi6OidWnIhf9LzVXfVSbEpi4r8goW71kRlg9hxE6VcqRtxleHXZHgAkv3qH7gPuOp6xNfI1o2rkfX/MrUKsvRMrUvfKxnNH/pEa/X6dS+VN/LCdxSWrOgiS6g+st03alKi1g2kLiAkTOOAV0RfHiGiMpqQSRcpJ8MtBoymZQ6XxyqxnMvRHy9BYfYjl0Vx0yHKo6Adl4gIJKG+iZmELKAdYpAXI6ZxQmU61iVInIl/cQP73SUuydrOeuRKBLiF0aPHUtHMr62TuCKH4W1+GCyA0O19uaVGrz6F5xL6/za9fw05GSmgU4+ErlzaH4X+lhTLqq0pmmKKY9bJVPNtb8kj2Hbk0WDWTy3I41uVvhVTAA8wr0EubAzfXcHxrhviv6ehRYSMZZT+GvmEywVFfBkUPyTrIrGd8qifhhNAf7ta/UxcmBmSxgqa5L6LMAkxcExPnXobZBIyAbWhKez8ehvsYjSBtI9mJ7KUuDQNnfPkZwYKWiMH2XLkkr2lXeoSimuagzkL8t4hI2FSu9rCfvGnJ3UJb3TOS7UnPHxL0gF6gaWV/fQcRATRiWgh9maFc1hNs8zkJnZqIvhCjs6itHYSO6M/uP8+4MP8QppMyDlJxrtJTfnGgu29sqPCRafpc63FrtcEnCVkSK2roT84REjEYNuIBxuoUt1JPRgtPbGLsqszfXtcE0ggTBTCwU2KCqFF4QW8N8ZjHzxopmyfB0XkcH4uNCPDqhiQVJiGObVWf4F34yJh6UX96Wu5nerrLOCJX7YNQ+J3SBjjsWwCANzxpd5tmcCie8zOpOLB/uYuUmH+CcZ0J7hybapD165HJldGfg+s1G27dGz0iScPof4UL/OXVVGHaCXITc2oWjuST8+5MzSk2TIMX/ZZ5CQ4vLxD77fxz5e92hAwLk2UYTGk/5y3KIkuRqOlx9784C8vy2pHV5ZsjQ8YOSTpR3wqLev6ZtnAiUPL1EpwNYCxV9ke5LkyFPgcI5bY6brEzGxm+dc7/p5Qd9oQE3ATxZGy6o9N0ogsdWdVyL0dxFnIfoWJV+bY7M5yOuqg4O8bzjzfBeyW7J2L8Lwvc0jnHJygqFpjIWlEfyrQS2UCqvrHG8q5r8EIKJAwoixh47t36pDO+jk7IhZ03TXICS6qYZoeJ3by+a+fR9sdpQCsoP7gSg6I2fBmbm61bav9Qef5m+uvQBtlppdUxOvbeXKD6vSSu2OglUVpxPdeLwWk3X0Q0TlfEYGqtfALMARsg22D8Cnpfu5sulQgVsjbmBTwK6358IBSm6+9zmDWdyLCLVmDGVMWYwyFqJAuOiKNDqigoFACWovLgiFCxCSzIeUGolxhkTRpTVfstZ3WYZLsIKeNsOwjtKLVz7iw0TxoC2miS/W3l2MNNYLcgaMJJK5kOGUQovbPr+fv7uC0P3s43We8i07ar/M41kh29PNup06897yAlSfz8bfdEhMX2JlMXYqEqsVAoUK871lCpBL+l6qBaHlbyL+Ty6Qz3jwDtQ7lLCzmiHUSkmzzpIwGplJbRTqYBp1yXlZLOcx4Dtt+ISmAaRb4Sn/lNhA+8opajOIpLmE63XFGsFLipLUej/gvS8pA5hY1zC5UAksKPUdKS1LQolZttLfF049aHnnmZEFsUIYflPEGycr2MbMqhwoTaLVd67LBha1NAxOudBWT3hm2uwMtHaob/2YQ9IaIQ75g21S0q9YYKLl5Gw+JsYanVehc4NnkI9LZGCqUDZlvvWEDAQhJYGywJL7oCOz+C1lFPzJ4QFTP/uhj0lEkpukbz8445FZkWsKg6+Fk02PDZ1ADU2htjl1XTE57WAU258tf47wePNvAedaomgKRBPcl0mGkkc/UGZ9ZAwUvxsQDuO74YF2HRuwFat5YR8vWpz2sbzCRBPxuLSyytNrltnn2xew2Q9EeoTnSlvHSDpnHaQMnAC66x04q7offSXBFRY3iCKsNt2/xqR+dBFkBuc10zMS5453mzjGW1F0kdIK55xyU/gzuUnGvGBVT/aYOcrxv7AKgSlm3AKy8xCMKaqJ+5mYnuf1KMuTsIx/ljfaYTV7mFpZm6oCnOJVQAlxKoCgk7hrK+JoF7STEx67rZGSuK4nSGjzQcjcDa7oq3KOteY7ho75BvXBy8AQjWi1qX73FgBbmrrbEekcnC94Pz3twoowL4snPT/kBVCpavXnpv2YMYLLQfoQLSuTs9/kUpwSr4J0icHp/6AkOZiR+LNPIbqxxqmQYuOEoOE21DtcvF4R5Ina6QfFkacZrSWoFoX5cV07w2Czp1J+gQ3lgRpJVGf6JIL3kfrxrehPvh9xjQsK9Wet3LNO2iwyPtWKoqUENX+8xf80+k7JaEK1KAIoGhx9vWPV6rCVT1N7ESV3+g0DUAJu02zOvlT5/GKUt3ol51ZxXDpG1K/BX5kk8eWLFPL11BLhc0ZEkPcBLrb4+JRSJFtC90m9/82D5gW/pwKZeIIoUhteN5tm//W+6r6CG0Y1maGvpJ+TkV/rMBU6mrsEzoL8CeEPK3Kcl9XruTpp8YdR+SzWC8i8nNZHg3OZVwa05IhWksA/s+Lzt7FdJtZ4xkgIa4bsHpGIdkuSE3kBD83SukUqoN4yrV/QB5phowzhX3J3eGE0UYMGh3GxAkUYU9DOZQT2sEWfjFbw8U+0W/1xw0caNThIt/sqVNELyX/pCxdgs6wy9qmO/GDk5oKxSmCbRWRaRNAdju/J2CzNkr4gZttCm9loDjLhlxFb2Yus1iKw+4f4ZBsCKBS4gi7ccpcIDam7AmTDEQTUnDUgbCu+ijdLQrX8IOrMh3t+ftS3l6jNEhd18vO1ovUB+KoOs+71fMn52A5r3DwJ3duTDwivGct5VUHd13B0oGnKAA5sPpgau5G24TkmoGQZR0pjPN3iA2E5WIr/rlpiVW/USQ2HlGnvTJdBF/5fuTkKXKyEZNpMSM7eenYaCERzizBfEJGE6ILB7pm+mlIJqsNpwDx1j4aCNssnfYt9X8o1q5h8c1PIBqXIoUwXx16nDyUbe6VJKsthlIXCktO5PVUhjHOlAtrq2Z7NR+lJzOjb5tZu8lVFI7h/J1lErLVxgiT1T4y1fnQAHoryl2IV1hRT4SHIokGWTAH3mPWfGfduZzWhwR55PWca/LzgCX89TIaNZRdYw9ZqXz1k48uiU22UBb+Lo8vbCdEmDGuNk/NdaluwHPOeWT01NdkTqSFHcQanWRLtL2dEPp4m1nNQ21IuPTwLs4e+8pW5VzC8w8oumy/JQ/LBE86grGhGGwNKCEvmY09jyYAh0x39qu0zy1Rhd8EAV5UQ6azYT1yaVobCR8Zwf5y3IegzpAi66icb/w34sluclgEFyE5EeP3tV1xXXYz+Q8sqTC1ZdRIkXAX6+zjgLk2i9aVDZo3gGPCq9SRwyNjV6EtBkmIj9SzxyvU3c14DpLlx6VXZJcMkqzONwto99aFCQ1Vxnyv0h4+PxH24bebwDbdypBo5WOitD448YpaLTSEOa+CNBLOynxMMMHYjFu/CtJHbZxB9ZjE9fkA9G85byrxJ9DKgCsADokTglxM9w2nyH2+H0gOTRi/uvpvFB71wnxB+GbPPofPrkxNHtukB0sdZt6+6rJEhf+T4uuKL9Gy4oj51C3AkxSMpe65yZFREvJaVqCgc2VKH+vIPFjq4WBH6BCtPXhs/aa5U/JYyLmXINYUsbgP49qW4XBUJ3lz3nlOZDTPCAdQISljbmaqddJHhMbAtYUAdL7KG6DxUPZJ+/LNFr1k05Wt3620AJM66ZRGEOvW49ZSgsDB+LxmfyMxlIJvDF4hqNlTPJC5f4rfoZuxik/XEJNfAevi1rEFeR5EMFEhxpIiUkTK0lCQSE+s+X9IYaTJ+TMlLrMB/G/PCZAXAz+FlHc0XC30KqEMPFzHq5BEbjVZFLPOT1ZETVB+6XIpqUHkFxDV0LZrAhpBP/zk8SsXrCy6CzRNhUCK3kmP6kY0jEYP3ZqPVJ4jsPqBZKwSO91Dhv5f8VdbFDqLRVr6lK1l0d5Fu3WiMrV3uHyxWkBAppsNvdfHzoCFERb3er6AusuR1pFmdCCwCNux7LtAEnsv/gP118jNR14xHr9CUqMwLr3PeiTZZvCMOSPJV4hIhUyfXhM7prjswh4XcTd8f/O2AsqnEB2EJxk0Yw9EpfH1FRwPdFFRmO3Wt0KT1E+zwSPct4p1S3tm1rV2jXZlGKoWI2/E7eYSbA0waLn8uuXf8l1S/XczXzIGcqBNI0P1hB0gCNQJ+WxMtvr0f6MCL0PAykcQedCPvtBjJ+y6Tq8UoGLFjk+jBJFEX2BTJmlhfW7Vens+ReY0fALPNo+ifay6SqQ6/way/Fc9I6GTquf6xcaQQLUJ0f0XzHfu37usD86SJGj+3H3Hi5Dc+L4zDDNcrikkBdOeS4puddCWYlizqDkgONPZXKYuzy7+3t0Gh/rOWt0bfPINoFJ1gJhiSqU8LWJ3CLKkgemdKJjDBIJCyKuyuG4nz3yJKGKhUBBoGORSfxBTrRDfush3zdwMqkrfjbq3Gz9rik42RponfYH5Z8hWydO1s9LFablcXTRuXs4CRJdBOzcdZN3oFfehZb/UfDnYQxd813vaa4khbmWrHei+OukYYD/GMXw4N1KwBDE8kGJtm+MB0x+JmTHDM9axSRDpoDOVRZB5CM2QF28UFmawNNIdKqQbtm23FSMfa4wnt7mBwpEIvWmJc/ucAFmKkr/KAXGLkcAx1ar5ii+61RUKZb/z2cgKKEB6yamSRifUUWtp9bU5aE60QIZ0FwDCLiVuvvj1TE68OSG1B1gaqUrh5KQKgpCFkABtrskeKZfcMd8emD6WbtQuQhe1ZwVgFmxUKndi60YJkhIGuTBGB2NS/zqf5i1T9NWEmOQPcYPzEU2GRy7OSv53xmWNbSTRsvAGkmmQVhdSf/LoECF82XpliZFDipfuPJVqmkLJ87nBLXHL2b8q5hNBuBl1wZmadaHkaLRa4rjoGyLXtCXv1su6rdiKWzXoABfYJOGdO/q0yOseY1ainNzbDYiX4ZvFMEpUZsGqfpmueEBzdt6QClyONmWTxfCQzV0koyJ3jcAZgjPvAgtnZ451CZa0eI4mcvkCoUK9dR+vInxETSnWR2C6aawQBe5lqRylc/Vtf64XgfPk9epDin1NNBPwjI02hOQ+XpHJlnPG7yl8LXujJMS3VvxmtOdU1oGaS69SBjZcet61fqFq7jSnjSc1/tD0mwl1nf1YiKkA0bLZCTo5TW5UyL6CmV/+1jZHSEYkncfTG5mfzuK1jblZMjQG0G4AKy9CcQwpRkD7bShRjfQJQX2tte+9fan5VAtwIr7F8GO1uZZo6KOXIOHCc98itRG1AQUnjJlkAry+DIyFGTqBfLWlUk7t1q51fdmexq2K7HK/ew5a58L7VUJQvO8CFpquxhZJW9PqKIYAkbqAR4azfDuYs51V84Nm9Q6hfTlB1YzEnMZIc5dlFjDkFaW3UysciQ4FDHFyFMppHaTCWxz0Dkbq2HPiAvskCpQI/c5X7HKjlodHgOt0u8ChtovmV0o38cwVPYm7m/jIuagH5mE6Zq6TyNVdRHMCBje/Xf3esC58zXlPAhpiNOeiPyokBbM83g65TfSGnZLGt2zE2jf7cvE6NuSurpFSJqC2ul8+E2ZJ9RAWxeEi8K0HaSLG/uR+AAXRKm2h+DeUGpi5m2ArysnnaFu1XDuA10kYaFjGHz/1WW2uUdSm5xEZXS4f2zqlS9BiBLSYWJsWZEOba+U0wV6MCaSP8QXPsgGzuox+LgmCvhHOnq9TKDdRrmXIynOgUDK3L2SJ5sVDLsfzLHOsv4kaYl7ISjKBa4qB/nz3Et3+RbNZYDZqDygMCBhN1cKThMQKgFAKeCt8Xp9zpmxe+z4AgyqFh1TggVzxhklHEiCuNw+GLpFmDHGCiYHtMhEJhIdOVFmEJ4lA7UEVu/D4oIEgxrqbfX3LDMkPVn+eu7QDyYtlhsb5orYDkISd2yxtlaK4CzEmSAqkOENVWDM5i80/opIbNo6DlKaLOBHBlBSXugwkvyBNfdRRA62KiOMXVQ9KLkolApAjJKJR/sv0YxzW/0/b2UGP33hAyoWYbRrmhwJ6zePnFbsZO07q8/59XnjRyU0i2O8TwgPDXSyg/8CEB38OYRcTcRzjcvb9uZJbwyKhsu3XVPXrlw9MV+uT7eI88mBEziMoDVFbWQw7X/AgfKh1Y1SKS6krmNENQ/+bp232DFlzKOfa9bcBibRxb3O9U7SHRJ6ia3pOw5En4i4roKYPIg0FidN6y3eqKJg+ZViXewNPZsm2IOZjdsBmxu9x9me9Q2bxudjg8K0XQLGOqIv9rwLXMmPuZIQ/BGQ2EdRBdV1IEmBs8GYZfRPgf08VrqVZAK4qliTukV60psm6lbnmVk4myIXTc/gzxGo12YWGj6amyo505tCW3LFw7R8kYyE4W1Bijj9mIbrYZL8EhkIa0/p37B+a8hjr+jnh2aCQYxnCV70LfZxV7RQ083Wdk2MOXfNXXPtB6nojxpdBNy66+XtjHkHBoS0t3WOFx5NnrQ83KQgQ9v10DBTI1YizNcbaU983RS3XbIILoEZ3g8AkTBQoUrG1nBA5WKCn+HAFgfMbkKazxOw3hpeDAXW4XU2mE67tTehSsIXEx5GCZSpJxEH/CBsvgC1fi+H4u+DzB4TwhGLE3nc+A7zBuLmi5xhsmuljFRzOqxHgSD1OAqtsx2fZaNQq3ptASksFqnymxlC9UDyy6Qp9c4pdNKNehwKbg2eI1oDXSElJSdjuZK7iJSX28YCAhZq2spClIAswyEBiVrscJTxWdnBHyxyAywv1nuSTC9jkztTRUSC1tN4DPj7fJMarCs2ycC2/4L/+9woNrMACwL1s4nqrdkBbSL/7w1X0mR3ldmXLPMgHZsFX8mWFHc1OiOK8IoDDL0rHKkhd+xlGk05bsyhadbCSbQdK79sjtHi8XXe9CCv5wyMXNPEmnVdkuHj9h9GyZf/6fLkvJAIe2e5LVlU44LnrKJzIXbuBVc+vE9UjI1swzNCwznk2XrJ/DXAIKLD4S0SLSXPFhcSqSeGMVBKW2OMy8K6M+XMeKnW+e3uhuLzSOQ0JNXVSgEyWZDr2cnRuS+kqhgumBsVmtXqXEOw+yg3+calefLNQeQRLSYQZGzGprMRum5CDVpC98H/tG3YGXtIh0K00bTFddzO30wVTKQgOultgRULipNiKClg95HMkjboDNBRQ+FUopVfAXSsRzymVo8fIhz391QBjq3plIh3Rbesqg58F+K4NwO4odn0mHnB1LbcGyehQoxWLChDp435ZvRklbfLUwQ3RH8FvbLLF/BfsKhd4+v0PLmNwyOVEskblO3Ju6H5VxICwOiTF57hyWB4OyU/7kEprY0o4IgLOH0AN1prCC8QJW91atiWgjO+tHO1v+iIauuAWlfrQCQYyCI0bmfgL/G63+ebxmLi5BHx1imy+cxCDVw9QQv1HOHjkXnmZ/bkRm0iUUN7xrnlA/IRtFq+sNPdriL2Udb8qODkVMtWEnFXr06tOKBsVhG/mNwCRPkBP7nW9pL04O6bI85+WuKy3/0w/A0DGAkqt2Czyjje6G4IDgkc+c9JuUPkyc1Th7wSTy9P2CF9ih4wAcP+WUrbW3IFTThHmjK0aFVzCHblJlJfpmFM8OTF7lsvBYpAmd4G7uXPgmf8K4kSPVRrGFqCVQU/gwV0XCy+791sa74C6kvv2XIUPw0SJgpsMm6Y6AiLSHuKCUD1UucJhrTu/e8IBdGpyqAA7iyc77a43C+W+cES7l4hbeb5NVLVt9NzKRcVMRxwxk29TPUHG8fE7MUAMQt9dN+m4yHHKY1GghaP0YzrELIMY7wm49dvQcb/dhZzM68Xz8GmRub/7JwlIUOf6bpnm/pOpzLZmOhW8JbhEbf7kmJXew1RAHXwQoBi9NmqUOa4z2o2k4nt9OeQimIuJr9dKQKFBHfaMQy9Wt5/tuWhHtgWyH7NxPmaH8h4kDN/V8+RgzocY+H1NfSaQMz6MUnjDmcM3iYkhBWBX+D0ROzhlNEXyV2VGOavUo0tnJhcxLwxTlnqpSRx/AF6bLtZpPh9YECXLnLydqTeHZo3lzYj1vUr4sNNp6lcqs+qHL2Fp1CGg+EaC57x1HsnCMy65V+fA5kVuA29PlMTFd7rLzwvIRlg1+gWZ3H926V2/XJqUMHnnL4mFHz+DE1mLNrULusdHuO2JaUBtwqCuQ2fv1GvAJVdYiGyaSSqSi8fzY3k/z6b3KrNSgyWjyNqoWzgOzbLgNN+TXvVbKL7WmDT2rXtRh+8nrZSZp3Kr+epEd+U6jdu0eoC9XSBWzfMZPpusDNjRKslHoYFCrZZoDvOitlQOgLoFplB5+mCJFuM7uUQsOOYQNpKwUOOGL6+uDgs34DPW6Qu+0gpSONbAgXmRQaBlkw5CI/DjBGHVJblXRwV9R8PP6Va6MEAq07Xs9gxf3uu8eUWW3l2uHh/GPWJEt0ylSxhc7HcTzdrSQwb/xRMVNagSso3v1fO/4VHrJwS+Y9G3QdPl/UJCHEvlxlCgohnSivByb/sulyDKF2ZOUSEZyYddZnrV3Kz4DD4yyj49/zEg0UTOhtCcWPWP1KE76zc4dKH0HVN9uhXYBfPUfymkCNnNxY9/EEg9jJ0qCIqsli0gIlX8I1bHASj1Tx4YGUExOrBN3wYXoiOZJpKdDsBdP8fNf8OJeQmWFo9WQNorTq/Mf2swquDFRj6cz3Xc2o9en8yIOh6sIhVKFei2wPRN6RLuZqsn17FT22DXV7jUaAb2XFqy3UndtNh67ovR3bT9LgJGK70c+GBO9tt9GpPAtSCQqbYuqqQFZRdAYZjcJkixaqzg/HOv+KqAYHIsgvXhqCND7NCcfjBYw70ZcnYwmdvfEbvad8qhxwRdOIU29c56bvaJ7NgLQJAr36Eh7XPdQiZhnUXhLSc1+Oyw03vYRVm4SFvfykbjKK7lH71WVyXTdsQatXXu4s95kv/YnbA/i8QTxtQtBUxbiqEEpr8+KGKWvjXXxWkTOnSbxb4/o/9vrTGvaKHZAyl99Op9Ch1Zq6yYUFcs/OcXEkivgLvbHM4XqCFcN6ULMXWDw2v4uewZQ2X/TfV9/NvYFcihoQMNUyoruMYVvt3URijdJrjQ1uyzV36DaBqXn6SnqjPSr+AW+l1ALsN/AUeSAmtFD9d5++AcPiAEhCF+sG+bSdfXutu5dSPgoj+x/9/chT+xjtJtY9hsGt00iElPiwWOc3JQOLO6/KOAfRMrwgRqB0yO5M1GGdClLovjp9atsZMYgu6XX0aDNgVacb3jeGDSSm2djkpNo86Rl1WapyuxPkMVNLzRW3oT2SlAOLGlMt7fdQNmC1J7Tr54noY5bs/88XxB4kOChvqNegrXxDuNtyiBqxpSHrbEPFp1863m/3c4HTaVTY9RcJfasAEF/Y4pMsxOGjWXh+AoSTGJQhi9raGmuet+mT6phBKXK/YRkUkU6VIFmVwXhaww0+OOqEynAlwtWNBe/aPAGvnnIpf39Q47sQSmAUrtxqtjyHuqxKCIDNvVxdkzPAZNeMjU0vwF39Brr+2nesWptL++pFuUCSIFm3dpo30f7zYEybkZC+YG/QjsEXzoJGLf/YvXUdJMKWIZrgh/FADAZv49kl2sq3l79+2xVo61kyxPNkM+zCMdTkRYwn9ym3katjw2i/KgagTCHvtqtznGSy7JsDCB6ql07fWDyAC6ZPyuk45YTiHaRbtKEP8HQLejpWOtzbBjWP8Reu/7fg+DaHxPs834+JPPzvX5mhqP3dWKT7oRtDQMqm7KlXA6Im0dgScMJKNSkGNRfKdWGjDImOW8lmipXwvYXKpzdCPMqEFk5Bv1AVgtgh+xwwg99lCiH/LU9N1EWMjyrjydvedeg/4M0cvB00Y6LmC995ZOMwaz5sIl9sQyT569SOVlJDuayRZP7qvRJKD9tewe34mGl1knWFlTHuP0UG73Qs+rImvEZlH54CJlQYZe24YTm0Y1CiMsguFEee04FgtGWrpOPnZg/vAolq1gqtmBziJv0roMlc5Qf57thtxGxMkNGPFTwRxxtI9DFxTaj5avH2IAmoSEvvh9G2RuyXO8eDJhx+ZOMCOcOmw7Qf+KCllWrsFayv/LjCpgoIj8N9DikQSdpUIqdn6mbQHmtaUTPeO+c5pPXhSEugp+yzdmbnfrsq89SNkeA8Uoo8LOq+O3OdEOKFMFMXoBTPpUhqYK7Gy3FLuLnDEaUyISXeDbEfJD8HGeaXXuRUreoqwlN93FAt8w6U1qYuvl/Mm5jjdO3bQsi6muhYjijS9QpcRzC6mAwhyNo0Lu4bF1lshNu1AzsLOmgj/Azu6tDW39TSVf3NpTKW64aPpfNDdrpH/Q+60BuTBlvA/fYZG0YGBSFWLS7tIn62xCfHa1VhRuHl4vvK5irF5pb2Muy/Lj6H3bH/BCiRFdFr7lwza9Aop11AkCPK7lX7b4U3sU08Dzc3RdPCxqv2/fkZ2It2v9wk+KkM75uCc3BsFtSAYHle16XTFIpsHYwzjdVwxHAWY27q0GmzL/XsSDuFlHUOImQ5EaSBN9nXmaXulkqJgWFyaDJybqHIdmEKPIgkWni9H3OMTua/lNKZmFYCJBf33/sHcAhWaepb1U/u8SA8brViOwCvT5buQwsPYoSBYcCafERZOlQIv11JPShYsCu9uBzojgt/e4G+PXRShq3+4zZ+EjhWWnDapuM+pT132rug4lFhu9oG7L1fsKm9sPDeCgjv1hFy4TkneSJt1uAjAnk9sVY3vEmGJgYawKvVT7LFEUayZU0aTHlqs+N9xNA/uUn0n4E0fg96KHQwrazthfTQRsB0hVny0+vRXQeGtnXvIrL9hvTnQDUuqhwq7K9PLWDPnXWq6ToRPyVo3exUPJfEw8lBtAL44AQBA0DYrzAUsirgt2Zf6pkm0UYArOysc3YshaE2Vfb2Eks6tKFLxJHaZPglVXk2RGvD5I6zszgoKDlLBraix/7aNvzqisaMieYhipmaJWiaj1FIyz6sMHnrovmYijJdf4/NRslvY1zIZWgYDhiVEOvgSVMz+F7zLux1OChBtR4O8SGKmSEpUfOQP5fGMG/emIyqoAZYyGTDIUdxybgPzyVe3Vz9pSg5riiZ9FBXfci2yFpdi2w2udQef731GidGGeFEYl9hdUBx6uboFBlBGHCYBZt4O7zCqwTUUvFYRhj7HyOMmip/jj9N3FEWuckddh6+gHKevC/f9jLG3gfHc5INcsPp/cFdQogz3mUQeEuuNDqj1kYO/XX9clieXZKuUpd2/Zpcpfqk5/h0svpYWOFTYoF88bhii4WrG3a2tcXmTjV0CCuftWE52sU/dN8dEwc3Vv2Ekpyo0l9Hsy6joGnfpnUo4LuNJNZQ7U9qn19JoDg8kuVUgejLfewo7MRGb/PhclyhYgTqShMpqoe2V4q5DHXj3nmctyeb21bFlswUMf4W4a3zT45j7g+tZPFALev0m0viy/nCGWAuD03b6lBTjXNO92uvV71eAbzwNtM4ZPqhZMfhUtpUu/gb6y3sKL7ARxtm3D6VJQihKfCfkXKzC7EnzuLiAEDCWbWgbMBouL016gIZ42FjtQLUNomNflY7wiuzS7UGJTomo3D+D3kpOKhj4n+8McC3eny5AkaQtcdqFoxjPod7tKCRRadSXvS6f/gHaXviD4BB5iD//AIK9qM+Xz2YvsnazEQsIRs6/bgJhQPBVqgG0aqvLt7mAmZDkbsyYHU4JBJznwlU7GBrLFcbjohg36EUY8tb9d4PyV7lB9YVH5TDzLyqn+8tlY2nVhZ4OAqctzHME334/3+omsmIpzFUedThXudh+bU/xqvpzdzbBab69WRdb52qYsvANGmgXYNj+oFjeSW2bgFaYigbdNai4zLSn9tb9AZnCz3zjHiEziQUroVMaEHdRbCEKwwMmHFx6WcfyHTJfJG48kzd2WNNIbbKXgehWL4DsNLZXCU+eyhYS0vF+AvSrznDMvu8vx1/syzkT0CEQkWfd/GkF5QEba27K0C5rpmO7+bKXekzUNPve3N7OcWljsLKCiaS14LCPnD9rkNwN/3C7n8l4VPnbSnGCdCe5J8NSbQ+yt3hfp3mb+JYeDgjMe/6nPCNv39rMaLIFl46iCo+lcmJfORJle4wDKXzgguDTTuMBKvuUvHiOX6FMR10Bt8c6C0/yBe/EUD9t+jDwBCCV1EXvtaFfiVOGvNih1tb4lnjnuGuVs+y3bspIfLvJFXtv4hf3H9LO53rL03LfMaNNugjVyszUBzK3encoegLyThruX93srbmjoMb64jSjJtzBWZBFK/11RHISEIiwKUABMjbF+Vcusx/ibAJiVRKHeWtkEiVRRILxQSo2CDz+d/v0YTUIccR38y8TRCWVxgicestliBDpmuo5Swve3pKphk3negdfRZDnc/VJm+T5BZgCuQ2owmYj196PPllxTbnsgYmlOghpJAcostospu3ckRhrGyb6n5gmIM9plh22GNnN9dz7UV5q40ghXuPXc0/yiQDdf6dBkC7NTdMg6f+AP+FYiJG2mxvqnM7s9FYoKHNhuzJxR411Vp4Y4j0KqOE75lWBL731G3iEVaejDxZMizHH8GflqdmTpKzHIOVD0U2+KeX6okD+9B7y6zjtbNJxE9g4GjmDg9pRa+IFShMHMVvgIBDoX+SbtZTRofNJ0KiIjS6r8+5fHmLx8SaWZUQ2SCMMZUVBERylUZJRzardgZSkBQQEL6bDioYBXgdmA3unljLOmUBy1FDFxx22YXMECQBYn5XKt/ETZmrCUCIB5XzQPFVqLSOB5YaPKoBuUZtyyOBq3P6fGW5cArhf35xFej4DGWxYmVVrZVUcZaVaYCrLOPuA3HgrL6IAEZJRNOAMMYdI4uCcLUhXgMkCdsPo/u3XyhLSXXOcHZyVk86VbCw7us51vIjSTBwopnNJedVQCt4QO2MctSUulIx9uN+iwPyvh+4hxUycSEbBNZUjN2eroYAVl6CjQxg5ckKiAgrehW8zQ/jtk5Tqb3OilgAziTGUh1b8iDQKFlu2Kq7Y2uK6xXqQHU7SnPI/+1I789kwFCaeehvyflaQBC/E/igY9T4K6sBxtIoyCjoIxqOCQ6qVv3ykM1i5cUaHVToGj2j5DYU42EAsuZ0uHRuOQH7f9YrfGgWaHW43t12xTNP+hK6eBdTvSb7xq7wGokLqJSkr9roGNdcM+M1x3mtILeYNZLoBqPyEofTC7GF2NgivNJwL/Jmw9iqXa6xLH8qlOg/+QhHt2V3BxHqeBDxcS1DSmNMmeBQmzKE7Gp5b3dt4m8iL6oSB/YQFGG5Q+qyhdksjziLHcdxhXVPXNAEJNIScFUCxyvkdZR3QhNZX3HRiId0nqp36EE1Pm/gopHg4O+2DV0Xy7Av/exEQckzQTILSsh69+nrt/lvOdwiidPZVrKa3kRodWuMePA/KLso4INOABdZqYpcIqtXqEstChhyjglw1+mvmtuvOOqJGzROT3yAPoyK99vsN3u/Z0GCEoUiK1qK6x7e4ItwniFHdyFBHgF5NWJw5JRvLMDXa2OwdyIkWQTKoxKx/KyWzvRi6Hbe+psrYN9vHb1tv3iIOrICAEgcWLOaXlRIo19r4rXsjdAC8UxRAhl91wqHkI0WPKJoZC3BCotvQocHXwoBGeGFgCDwOljuYfjSRrp5OyD+snqH99I9+q4nOvMnHTVqIMVG5EPdhB/46ndfKxfmGUuwFRDeW1JBD8aG4ZyPh1Tfj2Jt9TmXrn1k1bDjOiQpM9E9QRyUjArkEJLcltWVq2cnBHXeUQc9SOLaIwyHQ1d0c6uk6M1F2OPnLaYXxm4gQlAqi2jl+ikDoEgSJJa7IQYlR5QHIUcXQKZcXXO7WQ9idjEcK9Ut4YHTBD4pecQPqh3iWO/idXbgtjrAb7/4GO8gvWcGHrbfZtdTDLl2129fqgJbf+g0OQqsAU9aP5vQUrub04tzZ4MWOGJmuMkM09INOsm2Ju+L/h5vIsVrhI06aLOhN0u9DKiJfqjdYtnhgTQWiX5L4eEj6sHhqwP+UPFj0XAzAAVykt7AF+6KsD/1N8W9+1VIgT9mmqfdnUaX7Y9xtOn1rkyfLN3HEvJJVAg6wapJUzNqFFWHzqRttZAXtnWzXvzyEFuXYkM46qTfPqJVvZM6US/32wHAt3lQdxfCs0Ro8zZ2+jihlo+cfnEcd2jM35vQrobhqEjPYiEnEt8C6044h2Wk5i3Id7JT7dCzufAPqC6Z7eEv0idO6WToZc+K66uF+X9FTE6jVI8THfw4DQnaxlTqHJYlHwMdieGAef85LbBwb2pDXX14GQQ6kaIsEBn28TKXX9ckwTnC1yWQNmi06DwW7KjtkIHqb3xijpth6G58DyLjW7f7+kOm0CBAWMngWQP40ZcVpeQSw+Asw4m4hVkVZpEp0If5b58/QGoMtaDg74FiwFzPRZx2FNMxKDO1ka+7GthmPG817yND6N+R6FEpRClpGgo3pUFkOw9dHmSf+WikaitFzuTwjeTFFKwEJ9IqxfGkxWX0/dPRbxM2Y/5ZUg0rnh3M+gOa4FBTAViBmsFnQDPLoi2OptvyXqXldrXKNZJMntB6y9BnDUuHelcgalA3pS/c2uvqxIRxoa0fatkMnoiJfybR5m/duBP/UWxH4C+A8IH3ihrbea4cW/7zARWpwEIjN4s7NyFX4AJ5R+90YprTUclCwtbq3F6GCUXscGJT6CxB9RJUQ0kHHZWjQWocveQAunTu2aRoyn+dkEYYRzgfs3IBPCIO3EVYTibMtHW8dcpIPm/OEJUS7G453IGpiZQ8DoSSqK5oLVkZXOccWr1qGJpElstC1Lb/RLkHDxFH+cJfK5hul128Tni+JcZWi+xOt62xXUvJacAjT7Oksw0toktHk6/Ad+GK6Re+1gaDcLhALt5mcfSdaS7SOfnGjp9JirtAOWwRsEK9QpuWBOj7axLlMwjCCqytHpmVljXaFpJ1QIg+bL7gqFRmAPNeXpVjej03X+nUUXX5HXdi4hQ7uatVZONUxWGwG4XpbKb6yi3cpdRmAy8BqD/3EGTH0VW9qvaK1vmlOooqyaYgRY7KTX7sD5Z251r87x6KjenG0TYdCKscIuaVa8MvqTEmCGVFHni2jmNpdzUAbbAlD77CEFTlGNWjGcW6lEQPP6jLYrJwQGOwCD1FJhLAL7TcnZte3wXc1c/uodZDvSVFTSVoVeI68RqJ0PPJHErtyP8BWHuTL5nM1OS5JQFwhYQhWfv8YAgIND5GwN1Ilu4v01zvTQjHDm7cLbNk8We+F5YU9t2lpgqn1u6mH/mqEHXjUP5FF17XUqn05kjeC08WrpMhj0HGqDdjGquPZi4kHWUXnWa+b5rxbJ/gOiVvIG7BfOafABJoU+BCu4DL+OpmxkoIKGOpTrBAJqhWx8XMXmfuiqUehl09cbtndzqCKYKOhdGU35a7ntztUNOGAqGcxmt39LQHHRA1WJEGdC+/ORzq6fJDCxjgeojaIv7BodQMfbCiJH3nHFSxwW8cFdPLNlU4ga3qFQrRQ9E71iRXOykGV1O7XrH9dUR46hOJFhIkmxBSK0QGWAs/tO6GcmotX1FUX80eKMk+UDfBUClRj2hgGxwcrP4Ohj00RqolAIkrLoLiiD0CNpBkftK0nyvnUEdCG1vJd7f15kVIYwooJULH+c+w90kUDp/RxijgynvCy/I+Voso6La/uBpyUJxQqyt9Xva2gNaqbNRwEvI5MSzX6jPGVAtYl1JzU7LY5XcehHscsni985GFYefY78XrCDhAwgAzUeehK/51rl3utIIx+gF4gAwkA12EKr0zElqZwe8P3t7tk7BqZNLag3TmYCrUX4l07Nlku5NM25ilCFR2q86R5gvBBrXkh1qG7Cdp3wlo0xftY6RelkyOwNtxvR/Y89eaB+TJ2gLZALEfEeaulEBsEu4+fOnPK+Ua0Y+BZS7C2X4HauvgbArkh38HIsZOveDhRLFmhO5J2ad5CA+SIEBKXOmr9olgu7RYBn7B8n3lfIt8lFzL8XEXgPu6RB9WxCwLTdaxLWzKSLiLaLuuGz1fiyGmzUrFxNDpPgQkHhUZUN4TjMoaVat+Vu7OS3/xq5BcQhqFGvzrbncvSnSpVlhcG8dzUz7uC8V2L7ue2JGgIQlzT1hHCqOaOXwDr5d30u2OIWjpm2hE4BboU6ZibH7LjVEqxWimQwxE7p4zRr8V9C5Xsu5GCLKtyBgm4qmyZ7NflinzumZQcZGY8M7cB3rDHh4MMVNpeC2wf3YxKCENjY7A7DA33+Hh0eZfR3iSl20U9vEeE8hdafeeS+YkjccfU4Os0t3xUxl0JjbwS4aGHxtOA8rbPbWd6z21BWwq9FrLYFK+bvuKY7nIPAYCBKFJLv0j5j/vWAN754D3tk/i6OA6GkAybcoN/pksA7fxG1R56PzHjFDWEAK3Qx2C7uDOxmga4F2jUEYaGmF/1QJrNiFotaqnk/XuNzlLR+CYYzq1R3+7WkQJE1gwbS+m/35mHb9oFhj1bhSHHiHc2V/vbjZsHI0r2KtldSb/MKJOECw8qFpF5Y0epGvl3SfNgW5A7jVoKfmw/T2ibAoVE2Xja+OF1VdDpE3OgGVeMsiSfpzXg7C/mpPzURAdjNrpClQCSON3WYlbSzzMHZU79HifDmMgMH4G3nF0trDhPQMNF7s67VcItucVPREKS3joXGLRhJ+rR4+M8F3nOWpX8lpoGsbj3FA0Sm+7/IwH3aw9GYtv5PkC1uON33A2ZuL6O1bVmB2OPk4LJFr8ebwWZrFrmpfTtfmFH/RKp5nAqPSDaFKkLgnmODm+K93aJI3avILQARLe73WBTTIwGlO0z+av2fhJuvpqveThUxSApni9aiwpyrIwWjs+XJCT3AZdDRVACrLMVHgU1Y6OFlO1lHUxjA3rz1Ye7O3Dw9plnRTd/GRr7inrvglPNNZgeWMMlfbMrl42eI9EdtlSeYE1MLD+ElFZvZgSHY45GKGi+eD4djYCUuwvJ3/DOJ6w/1BHtn6Jd/YMy+xLa9pu/9n9iflabm/ecJZufwnPSkrugSiVxHbh9ZFWLtu/bo4utTP28AvRWS3wVR8k0o05iwkCEI49OjkY0uB3S9yrbbvMULwDCx9vb7ub2Vsau6X4tx0wLWwdg/4au3eDJWlzaQTLULpD1C6IjOjlDF2u5VokXLRBfrys4l+xe9lfV6G9VIdwqiF8JiUIuEKR7w6aKuBX1igGZmTReSjtYMWFkn6iOJGTYihac/crVaAmgQCHdaU0JtgRRa11XWBkzcDoZ1w6LtyKnPbwWDaNnSArYLA6wUvdbSZOyN95ijEQmsnZSPqfr/zweqaQII4Q6XAC2dCX6fiST+C8WGMGH1KplLaYRSaQENNB45mglJEO+TypNECF79qfnqHDch9wrpLrH/34pDQPrDzFxr6cLF6RLa61s+qxkhH9ccySZ7AiVAJubbUWQyJCQ34P/Er2RFdYETLbkzFwVWPkGyWsBz+XoLaYyB8+Xuhcpc/onCxXeNSDwe2z/jZOv4ruterm79Bjx6BIJp7NcT7lENVYgfuK36w5ZP0LmYuK41ogbnNT0xVnIClS8G9t8JhUqmeIx712MGdeiHGStgr9TXXQTHGgv3tlxpiYEFl1Ym/tLBi+jN3b47gxXDeZdNsc9uDj2T43wnOSjV+2FQjCPgJfNB+v+rRPJblWSYwtQQv7lyHG/DfLELoLZDnjRD9fx0tLWvLucPiVGIKrTPlGUCZqsnA3CYCty69/lgWj1w8tgf/tK9F49L5kMeaP+CsXNip1J2kzC2PcVjrcflxVoWmZq6DGZbROwvrYyD374ZqoNwKxWxie0BlhZBC7xJHyJM7MfoFRjYnEMr4lvcNqC/3GaXJV2/hUNqfPz7PYlFQ+lDmFkGVkBNM+309lrfvIsURhmzG7kW2HuXtgYCGJeszysBgJRou1/Om0rcFWE8xP56sReImphZzN+xnP+Eksw1seIQkIyVettOa4w0pJeNCCFsyrkWhSXTgiIoE7PkdggWV6FHHmSqeSik+v6qrrTzHqvTKnDb8Dqr6YBpE8xPdeiv0wqN1IuaZ1R+7XyYwYUkb5Xz7ucDk6A41U7wN0iSi8pkcx00FZHRdyQSdGE5tjkYlDe+8P4BltQHkJCBOaKlK2Jt/TwUqoINHSqczSeZbzWXJklj/C6F5qz7YuMt5UzowOyUWhxGsf6BEeNR9Ux7cKFIjfN75nfWi34UYBEKT8SbZkg59Fwq6k8zjau6cVfKQBFyJo+VTyuy4oWKEjRowqjYV6IRfttGrV1SVEbVVz/ap7jowdxgp7zL7yRbpKT+v7lTvwA7cuutP8+JZybWV7ru6ci2F59jgZ1p2m/P3t6qHEDgb0mN4Kg5LXkieC38NwLh6Hu3B0Pl3uOSPH2xwcuMeHmA7z4w+bUc8/EBXcsuY7NchOGRrlUbhS9NxS062xK/aINNFpfYtTLnGXcLjKp3Sim54b9uaCo4ZODOFaVr5QlQ61TmixRqC8LQDJ8ecYvpN8QIyN89tfjCRq388qwmI295wV1NzK6QcVfeU3g9P+chJLJDdKlehSZjd2XaCIMj85DEUmUv+6JkqupGMiPnqMnZqs27rqUDsfUPH9HC5+30t1e0tnhDCo4Z3ellZe9807k6yyf39MjdUtIllmy/dZWCtR05xF3v9gBmfkwcFFTdMDN+rMBQBAh+CnlD2QK+tGX/mXpAuJTQMC4Mu3R+WRdecOiavvQUTrJXrqsf5HuV04C7ccYVR2lJORnD4LUZlZd2QoXdc4Or/4+LLXcSIYwUytcJuhE4T3edduWKxUfq3F40ho9K5J2oeI7jNC3gHo+OmG9Wm9j62FbQsI4MdGbYVr+F2Yobj5S/C0oNiZTacWr9AdcEvChyAkZHH3Vud0Mb+z8dD8TFm67iDjILYVCtViNhH3ytozGoC6UPQjza5lo7NvsjZCZ667Is8dJ7vYosIVxXUkbo9eG2EN94kWGfjEdyV8u3dMhby2knjPaIP2U+qIpIFjXQzBkcvAS2aaYnq30DX/V1xHv8fspY/I4+BQoptgZeR/ISrNFj5xNylPvAbMVJr1QyhldVm9Q27vNmGPBkEvenwlL/7ZrX0vsiBQUDrXLjAY8cmk5HF5B3eRmRy90SdUb1juTlE1ZREMsp1XjL8JCO3YkA0e8/39vmD0sQjuUzDRKRFtJ8MsjApABjsHwFONUlvsm+Kg6cSwSkTqyMTLdQpAuqdi5ohzkUzWxDUa/1iqx7szQQWq2c+18Cwee8/9WyRDCPEcTwacatVBnRFFJ+QCVKf5fZ+Tf4Bd/i/jlK/Pw9enM9EegNdJDnRoGuRr/9or3zMN1cBAN5F4iMzYrIvtUeZyTwSZkpb98JU3pxjsQaZv2eTkuCnAAahZn2fUbXPenXhO2iE493HWZfaCXDmkDUoaiuL+3f2QfwODJeATfTh8vjiGMMJ1plfqfOsooSPojnRJU3bemtJiG7o/ao5XmKD02NW4ae4pT90wluh/ggW1mEfnXgpIt76npzmvG4pBdYZT22qLC5ftYSfaHn3UHK3c50zbCDAAP3/1Lq80YtB4XDBXKOjFcuj9U+0VnxJt6f/SzUJzY/bdU93UtwExXC5H1kmH3sbp0K9jPc+olTYzm0YFHtweAsaeu9y3aHFcmnHcz6+KCyffL2i+IZoW4EGSRmD7QjRX1vy0ztlCjBn+VPbI6RNoCnHRiinHhVoDhfIHon4yP2ICO53mjvQZ6KtTAh8AeoqU1sTyOL4RYLo2Dj34gJH9NIFZ2QXdwpCa4b/O1x5UguxK44MDKtila/lWrSc2GBPVJRqnDHVo/pI8iSLapAq2ux2XpHbOSSZaV5ka5LJ7qoHJAlHZL9RJ45J921FaDFV1OH6NMMV8JDi3rCHZ6rVznO02ddxuBNNipDL0XoDpISkSik4gpoN3zd6E2pDjlFzKwh8EkLbS+E5TIpKjinmQ3IpX1IU0e/D/f7SbCDQ2FfkUxkhjLxXHQbPEGFFx7oAoaxZh10IG5ZP/r2ba/eZvBkU2IZMABYGv4xfR5vDDTQ5SctUQWHFK4/xypVgdxKMl2fZgBnfXTfJ/6Ax3okHj3TP5o3aT5SQjGHB5fw1PFaBAoTcxYx/Mu9N1lUQh6tQy40rOUaQItFnEbVNJgpQ3X8ZpWogTABGbKItbis36XO2h17a60u6KUhGOnGPVZmyTP0bDWvLvI4V1FP6QZhphEZuuRjeENdGfNOkskxbbZGirbvTc5xaHeJ5S1eJbOGjYgJAzkJt+EEBMdKYPlQDcRwxEdbolLw/2EFP5tM8IEVk6aTeu5JaU/6Pioj8rGvkUAk2ko+4naewfFiQrJGlyWdrqBZECry1ok2qN0lzhr/y6J59iL9D5XWHGer95CKTnqXs+xYaz1GIbQxfkmD+tyvrYNipPwIA6eZW5uDm0KiJct49J6E4eeG/M7RWEhXJqUMX1GAvIW/g71EQnlhxn02QlvDnSAogmemTOo1PzPF9sTJH3uS6QUYmrZyzYfRn8ep0luzjuXZKnP4ZsZVYYtGFnNOXmAJ7jDgE1zHjOEjhYRIZ6dHQ1MDIe/yiu2K/XpCbqdBDsZ/vxs/AYgMzzuFm3abbY66LOjDS+MGn2CgM6MVW0Lb30KRsDwSfRib1pEijDfNlR1KejxuB9GXC/a77R3TeHKTO5tTOBG5PM0v55Ww4R8yyG+3NAMavJrPl2juNbnQtgx52/HFli7JhutUErerZWp2tLucvIh9LAY2HgLe7watl8XypTzxfjSZm21lUu0KB1tiMmDQ2bBGKAwleBsRcZY7nMzHt2ODmi3OdF6FazVrB156loiarL8x3c2hqnWwL2AI3YumCa8CJ0d/ITKInmyUFyYK46ZCOWgKSlOgvVZnLd9RlK+OnA2yfjQwj1b6NhMXhPpUA5svHSDKDnbj5fURQDptldDWOXkLNvILCX//QVykcT6sivPbVNlOxJjPrenQAgNkBKF2GftwWYVXJAC/foJSk+PB6h+t0G14EoSLTVSWm7fzYPhayefdmjH1gsMUxhGIbcKNHY2hP9hTrhxAY4FPryJKxlVojxsfnDIjYmJeYueTv6WD7CyfgJtjdbvp9HROZOZE8OSieOv6p3n5Ju2H2/FfjR0KatAJZApeoZXfIgeeEFHo3OgRxcZMU48mFlE9oaYZ8+Exv2rtzk3THOVLKeQ88Vv24SOQB5sTJLMaF8ncJOCAnnx/bQk1blrxLrD5ggV5HR0WWpbaVLYeLvgZgrfoQfWnL8ma4J22KPV/cHQRsixxQy/+WZ011JM5HXRfOapIZdlKP9b4HY92Y6FWQ1yA/UHKZ5BHrKTDniLTLfcPg23A44oLMoyYPiOH0D89hIpm28HVUVxNgR1IW7y4G16V+ZBZzEdoNqYCWerDvsywptRNvsFXRWlszj6KhWCfRcRJe03IFlL/J9ZmvHv62Rexs38AelKwZf1ABX42iXgfItRwg57D098QkMUPSUTtA9kfic85ZUo/uz/1iroLM+EGm1iHVwqU6ct42m56T2hdkvR53JJXRisPC3o5wBp/89ofo745wIOLkPF4/ym+HagMnlvSYT5k88in8mRxZNxx7ooW0ZLJWAe2GRbmdcdv34CWITxh06meZxhr3tsgg1XDhK7z9/2zvtnPKdEec2EQeQSxaQqf6i7cSnK5fUZ5q+Zo38XrmTkfmtD2qW2Bz2ENHGCebYvS43aqV158pbjGyIIOfVfY+AYWy2FO5W5ijAVdK4zfE7kF1QRlTKtfnBPFlqKYdqSBAJln3GD8AmvlCe6lNG+aetij9lVtEIkmWFj9KJ22Xy8bHKoVZn7ZzVRl8SsnYzbOIxw7ClZfbSZYD9vCSq0N3zganI9a/pvuPhDQ0MZHBlZxMuGGJgL03v7qXNqDzEOP0XEsIkvcuFqEman4qqlNDy5yj6mP9LAXtW1sypub0SPKSYPRWAU9XM0EDynRx4unFqXZU5x2Z/wrq6VyZuZjmtUQJBJwv+9eaVH7uTGSIi7TEIMinvwKlUKNApLqn8LuZOR+x4F3k3utVtaFlwNZejXZ3ENzdnhVmG5slUI/PURdL4oIPCBC5fs8O86uzqkxM2PB0iX5vrKFOCY6G169GmLqZb7gbHjgAWCpcnMdZfyY33d37+h6iw91Vv+ZHhvC2z9li7geLlyriYCANGPBHXWkN3Jea8sL+7HqtKSrVXiWmEVsYHOeT84F1zIXhJuU30FKYp3B0vBv+LZMCTSLZcdx66DYlY5OqdkZQkiPAc9Dsu5+ry+TddOxIii/j8ECxXQd4UK2mGQctnymHwMBeewdB3WeWqv7gmQQgKxoAc49lQCm3tziUKsYbXwNtpNtBgYE+3Ox+01KIPLKJyNkKv7rZKaAM813XaTEjvWtu5mCqMLx6Y5mOWzL+8teLuPdEkzmBa7oMt9rRUY3QStCWxftWooue/Ld1nqzPqUGUp+7DFFhIvp98Zr95LvyeqBpt6YLj08x3yyaYiPQHDoVSHwLleRnYuXkdRQiYE5Z+hUia9+gp0TAJexwFVhTuHOSyrqG/hTmHHnRy6TcT4OtH7b4aLvgR0rovh1VKG+xyeS6Dta/SoJOLRl557HhaB4k5uMtPOjpfhek0f5YwF2ExvE5PL8dR/+AgVeYnlErnggA3EpawghzeuuAv5Mg49eEpoGbs6sfytLfg3BOqKBJcM3HwQG3j9GpQ+zebLW3qlJLVmgRHrDzYrWNXNM9zMGVfi+IBH91HSbBQb3uoMoBt9Hg5naemwva87fHe3QGEncW6WysjbQG9wMkc1pXeHL4m+kYN/vF0zWKk+OF2jn/EMzqN9dRF3mblqmBgnHQe056wOUqHQIOQCqZfcZg0V4Un+1wwUGf9WuBiTbEwcY5B8NahELI4FVSf4F2ZVAgGBFCe5dYGMatjzQwH4kG8smQLd4GfeLFHHwihZ2RnZPAXI1KQQNwoPa41ClSeSzisGWW/mi1KF689EGd2351z73hRqfmdv+9QIqLtK6dXMnnZ0sh0/GAnn5XGGtbO15so6ppE23f0VabMgZr7LP9m5SGBessbSDrTv8OacSCulenT8XlvAVw6AQwgY8a4dNc1aAeX0BqFOPkz2v56T/I2NK9WfyEyw6mrxKjZ6PK90NMx6sQCmrLqmqgIvI3fiPGCEKF4jGl+mH4AiPFertqlk9H4tnKB+085+YpdF5NMB2+YQdWFZiUKwfGKXzqnZpMAUSctH8nja/72wPXrHESUqWjEhoVt9XFR18ZfFiwGV5uRGZpSeb2WVTti0XyreMxYFqYqwJNaZPBSeARu/McuRrJk/A7qyiRzX/wsQWkuEqlWTsZo4rqXZVNC84q/8LC6H0vL+6fVsVe9CuRpL+NkD1fqHfS/dxSu7HELbGIO4dRhS29QjPMmS+yQg8+qamGIZflM/nUt57Ra295wxRQyx4GQL14MDyrTxIf+ZQB2av3C1jmybxfuXDMEUDdIbzvxH7huwYbvsseD/sAvOkDA+E1FHVkPmyY7XallQAHYj4azYHqBJ/nshvI7TuEEMPB7VgdbXSF/kcuLEIYA7eUHc9VvKJPLtoQuuTELlUCW7bQfNcU/g0iopxD2x4IzoJ583VSSZphV8grYhbTAd79o8LYiSnPuTCcmQ1r7gQY9/jSDOjzxb5qq5CzEIAEZIIktTAeUc+kbh7pPySleDhjTp2qJW1Bu8xgTl+/nvL4ki7QC1PUrxm/qEkyWd1vZM+lW0E4WcYTo09HDlxs8jktbKuKqEbOFZHzCkV9F8QWcbS5vXNJbhNaip1hxweu4nlukXKx8cKxiGNqF6PakOvjGUlA/PmoBV10OT2TFPZo3rn2eYUN+S0OAB25csSGUraZI0HlWHLrciX4lnEqX7+XIlFnoANy2MBs41o23z/ky3jyjuZ8Y1ZwNZrYB8sQ0eFgKqY9lMvRE02tF3Yl9nfgY5KiR0dx+hWj/G5mV5PFsp/zeg73ek65d/kxYdwymebq7K126ezb/TgcvVDDkMCYuT5V/eszrPvEzc0LOrTxZqiRNOR5GtyjDlYN7OFp2Z/eSVyTBpH6VcEJZBJlUrV7fSZj9X2FZr+rtSrVT48ouZIcAi6WWxdvqO9n63Qh/OFIjAKabufeOrP7GtGhwKTuGUQlBjsWQ97W/VUJN7+dLFDlHE05i5jl8MPzG82CNuRRCClqPd5X+8FLuQom7OVLK+b99kg0zaSgrakoBDi6Ladxu4yuJ2M2vXYHgzuOgirma/SiSdXq0GB1Nsbf+7z7SV6smlZtQC9oeu+npEc+nEQ/mVZ4lWkQMvHydAR5O1G2Xxtu+O2jk1pPv2kv4tiVU6kowYCjnY82GCr4FCe9UQEPpbTL4j3xFtyFynOmPpntYCm3GvBAOnnLQDSQ+8CMfbL3P0WfoXe3DpdIkAls5SWc+bKyfRLtmbOA//r9efbHeleMA2KeW1LcTGHJGB1xdUZRdZmfuAJtd8//K3zOBRmFR98qGgmY1XGCPfnlOGhfyetqX33nfSI5tQRq1vN82iRYEjVzgeSlnRiEJEY5kCiv0Zm90ZKfGeH5DATYrTPgkA33VS6eLtuqfyUnCjyNru/qpKjyZjSdkBD6OhDxhsZfAv7TXpnGgk0wJO9f+sFxkPlwbCu7C8YYzDDmwzbFwHLkokToxtyifRxyEtNFTeOND8KbeYNSTjUvwq9UqZtP1z/5HYE1etopTZAimx1hzdcAM9V2WePHsyE7h10uU6zdxMLOwK1PXt0dXaKLpXUkQ6vV6rgtLZrSegFjtyFZNieMpYQTQQODJtK47OgUzvliMxdWiSRjzgYH5Ul5ZHrBDtjh3N1vvNxAlBbDC/wjJtTE4jENloscIMGwsAAmKbnIifd12zRyBba24azGbeqEQB6qMHz6F/G1QW19GxblESp+V3972q4rqz/rFe7tmwWjWsEf44YQh0Dsy4rDbeqR8ATTPfRMwKvhY7/8GNZjIcrHTZjSxLkk6SVtUM+wCB6FFei84U+wJfrdM83AsqYKsM2raqnKiir2NeljJqSqaVG62cDNcTK0v77ay5a10jhQ2FRUIt5hgrCfB8AnTsdIvmagPvpm6h3j15i6CHUHRO7SfngW6ZiteTgWNjeKa5uoU8eq/gOLGXKHKVKksQ02StcFGeDWBKFQ/pjI8KV6NirFkVcYkBxulMppSa+rQHqsKGZAqF9HqS7GRKcRvgaz3maHOAPppFMrNOlk05ZlicyjKJnlqN/TKqBdL/jk94e7l4HTYHqXW07DGFF6XmWPmB0B96Ta5W3Mhy98hoAp6h1VuHXJM4/uINKUmwQ4cM6NOM3iWfkwLRe9Rj9HGFec2og5c6tscZ6TuakDdIc9KmgrrzgvKJoDeMsZjVrbKQ+hVPMxlaPBQ6JWy0ymY3W4m1f4eS6C7KaLZ/nWEZqJU5LTuwxiA2YolyVpUz19lhVhFDvhBmJ+KPWm3Wrle1IiryqsEVWKuVnkouCUHiV//+PLADvpb5fLHJMmQ/PKBt1lZnzs/WAyX2IB1G3EvQFtmLWqdGyvrCIF8j1xdZai6Vy+zo73/wh0ZTBPxPH/YDIqextgcT3PI3Qj+pxqMlK2YAA5rdYue8uK/THo72zYUXdl/sv7cmK4FrIaJdoNXQ66cppvM2Exv1JH8zm7N9jGX9YvGYC7RHXUxF/OFkxCV/ARh7k5jLg+uMgZgsCNyCQjHIQrTcIVudZReRkciEn1XXYbRL3Upuu1BAbAd+YKzvRbKODhzh2peQLw82tj4/fRV/IAyvSWdTXDxYmb7A4g2tbEQQMQRjD6DJx4w4SlxXo39x7nTkKl4KcrdrtVPeeDCO4Vuj9SCzLfMCMZ/cWrY1Woffh3499BiSNZOFdqEmaXb1kjZCxNzD2CKIKUoMg1Okymzm1EWg9/E+C5tSZljpfiubV2vwY7fZG0Bif+qr3lrGJe/OuwOzdlShPzd3rJ6K35i1u1H7TKFpW8a5aINhP0d6ivea9b0h63t0m/fJv7E+s750969yffPCvfqBoWwpbc1AHjM18L0l2+BL+DyTuoH2I4o+OrNUososPyQkREvWkYlS3ESNR+54bANvJ0ddabzUGZPDblfbPhZeJrd9Ypcc0SLenrxwuS3rjJrAzLxbQ0yEqvEKz9znjOgc4LtXVjVa6eivEabhje47ysVIALnt9Okjgv1rguz10mtPNLqrUj708vgVVTnlNsNTumJIHbKXCrROyRDA+gMoFkdcix5AFT714Qn9z7q8pN81KxVC6NoIj6rVAq6AziUXngs4PqBlQcJXAMwl39ETdKxDYI9GjJ2gko4+uHs+zU/JOM+ggGy3tClhzVM8iuaqGNo37QmiZkh1Rknmvq6KXoCx+k4tmKn32V++dm63ulzphfgXtROytc1G3lODvtEIBIubsdPOCFCBpep0egA0efvbssxLxjc+rsDrk4CMEjKQab59nMmzeY5QON19ODG/WI9SZKLpL2yu+hLtpgJGVxGIWGW58EJQRVivqCD/AFSeXoWGAdexxxvaa/H81PBNd3R/MIJsWOWSHKoIHs2CBhf1qJCTfYdoWV3Jz2hKet1Et+EzYj8hYp+4TQA5K7lQ/4evi4Ue2cIoCC5LfqjwgjVwWqk+BQI7Izeydg2gai0vwT+2rtr50/r/iIv9npDOlYtz9zuG/Jp4SmNEoCXQ31oWImTYHJoF44q+ZSO1s1Zvf4BDN37sRddejYWrJwVDtp6WSG4lGkp9f0hrBUkk75HGlIsUA0DVE11IPP+SdkpDxq9oJ1B2nIGBeU2GQWAO/lDzZeu9cKAMJ5l8IA0zp54iVOBBepGRMYUqTWYq95J+jHx2q1PDqDXgmgqjhpopD3Wiw7PrLvEqrWrbDw6aIw3XTJ35r3ubHFDjREYKZMQGutWwaf+bQlFySozanta8gUPO5hjLlhk2ob1bjSPTKcgq2mRxMM5VOcRMv6na0cvhO8T6XGQM1gPgs8FwW6i+BrmaRonmEeV1Muf+vKZLyM8h1yuBgqGp98ZfDbMdzxkQVUHPnDewH3MbpG5yepmJ4MXy5QnikAY291ejdPT7FMIwxu3teS2Zqf4xrYuGSmqsg/yELhTui7DOwz/IJrhdNbUedJhYw+teCtNfmelrCnO6BH1JzYKJGXPavZorwIOMbDIH6JWCcePkMI057ACcPHGLXPNGCBNn7K3QMR1HoWd8VIROb7C48alp1midaKVi31wh4pP1vT8Qpnk9+4GwfjsJHfrZ1SZiVUvSx+RkMJhevOkJDslbnDdj+nxeMqEOwmV0p1PIgL6aRadr67oHJh4Xrax0NN10wwsZ/dbAJ8z0/9RvuK7WjhjimPYXJqCnYOFasVmTpBGWK+PjsUpat1XVxh4GMP+x1UxTNDKhGrgNeovR3Fii8r1YbD83iMWZ4Bt3AnjGsqKVongE1FKjXb5Mbwm+N5rEwm1u7mvxKyrRiPDA+72PWTl9+O1ciJx3Y52tBBPRZEjvdGhMWvsDAifI2A3Xj/eFw9FUaKC+pvMDJUv7fK0w85a7IjK3ob7byw5LAXJGA1WmaDUe9j9FgnwOYSJZJevo/c3PebRLEfecBVSWkULwh1KtEw5M/GLVj2Ft+xstGii5zhplG6pDqGUiXOXxOVyx0wmwbUlaCMhUd1AxYp4xC+vu94uYkM77ItBLTDU7mCfh8En3Mtyl6PG+OOv5gI1q+ALS7bNfyCFS/yFrqjeeWGkLzbJhJ6dtgLHorf7Hg5VqesVjST6tZUiSdeIGojyfFoDKvn1iDxc8N5oWu/bd1240RceVxdMmqu4mldzOti/Vg3oa2UCarITaV4Zz5UYOdsfCCCINAryMR8srFdnxTogMnMvkq1FJktwh82hk04V+BNY27j1dBOvDLjMxvTUTZ+2yYR2D0pCV3CKU+szV9xZP0Ly/hA+mFheJxzEjnbjCczNOgU/LQCsBatlGrvzBf9AhQM6LO8mDiNd+O5Ktpq/mAO+Jj+tfxBqaSLjjU9JI0GDURbiCCYWoOLB6+hKTWYPRG2ASHDSWxhD3YvGkbqPOERvGLfNcncmK8+xORHlU8vk+p0BzQaSqewKLNL77LXcxRVRWY9966TSftFzGfLbOZRs80ew6OxraERW2nacuaUC4wXXoetdFoSmtQXSgGah/n9zr29jub5eT8dehrFbd/Yt6fxduWjVAk4fyTZpa3egL4Qdp9GU+7Eh+8YedwcZBEWUuXBaBsFBlwTAV8xbbw9lE4uh9E4zxgDFD9i61+plRlxb4+Zx2fWPSjKR2i9hulug+02zm0q4caaMbJgnnEfzwZV9ICYpc+DXZtuDcx2Cz2WNxSOemAhpAmIYHKbr4r8RCXyCB1hHikDdGk7ZvRX9mi7TMTeje/7dN6axYFqV/yRHmMT3v55wlFqrKku3F2QWMBUq0bBoVMaqOB4H4T9wLsay8+8gvkU/rLgB5bf/4lt/UiMg6KRUlZ9jIk1ASA+9OQw2RXakMm2xPKBwrsAnDNTMXhoWcCIhoIemaYvkFEWmqVwh12i/3DPNkUpA1faFB3kp6uV9Hgu4P6H4ccy7yDB7uKOV4rZi6JIaWOApe33ZrEfW+fNSXWAJdM1qmpHU447AHKpCgMJ27UTQgGa+l1R2NLzBEHhkRLwvU2GpGFEJGbkt6a5bfBuOc61O9ARqVfjmFwYEf/Rp7NZ6Aq6WZ56LqqKlFu86ldEfbXsNesvI2aTnzHjlrJOfyV5Prqs6FX1XDKNoKMZlXdgShoSBQPkHDkhEA7HhUvjakQk/REkLV53CFglJIHqVzqhUrZnKazT8Sqn2JbGq3ck4R3Y4vf6mB1u5a5aM00hM57axqMjWVyAS4ARUIklfzvjqyQsSCxxmTdQPF9Q8F0KGXic+bsvkW9q7JIOrIyt+05VKSDP6Z98OA6XVkfJnr6KGFiklkCaqfsqkjTBJEzypbV5JJI5JVyNBzTKBoOZGEIo9pnjk6as3ftk+O3hGb2guHUGrvnfSdzOs8qb9J9bE2UqTak3RaHu36ieAznT/g53BoeCkMf87noEL2hN/qxFrxUFzGUOaAahA9bYZZao5Tm56QM7odoWuChERpx2oxjunPOA/Hj606ydUU1ZeVWB0YUvt4tzxJAfYzQ03BmnJ3/I8sLmAcOrDnmrZ4TAB6H8fiWy3ptKahhJEyGsmxbnt3Nm6CC9rZVJ1yzsKkUR3ZpgK+DoDXRMe5Es7+5G8/zN4/aHgHfZFkWnU4/wzdbUgQZYS3lKkVjJnz+dhhaWJvEwAuEIe3xkmEyhnOeHt70sKBfJvc+4jVtnW9SyWqZ3kBkwG7HhvwFJVVw7wdkwdjKJ7TY2SNe35qX31X4FjD4AoBdGKbO5hzI5NL3L50yDcD0eDkEXLTL0jaB4jm2yxzzmCvbjkKfgwS8/s5W/zxTjuauatx97pnltVFv/+cK6X7me7CGQWR4QXwFNAJb40GjDZv4Zql7RUO7LQ4dpOg9v/G3JDuhdEQVrCju/KedefmVw1YVlgifP4P2xPwZoJhkf/0Nj/YdFDraLXdhaUSA740Y8WuqI9N78EHGhm5VMyjSuUaQvoFrYBxjmcFSnpsEJAMqTaboUgTlLacjXLvQz/w3Cn0qCvuOJJaNghT2BtcyxrV5VoaFtDBw7NEdVGyFbbd9vI45I4tQ+rYSuQYfOUPtI0arFYqZcEUcmYUGhKLBBK0TMF0ZAsmbDS9v3kibgSo4C54qjxscBWmpDadqxHMSZqIeKG1O6vKfTJ+hCvu2RVOUNf7EXLsuC75Vc0L4MQ5ziOVLW29S8QjS/HGnmL/rGrFRvQg6mQpbiPqu1lc4E1XBD6MdQzpf5l9WOGsGCiteAEucSAGs6LxFFtPjqAQCZLiSKbO2Vn7ZixN+s56cY7i9wq/6BkbkMxS8pS45TXYFcLLC8Vzg32cDjxYFzurKCASQCSfojCtWVYz+du2v0YbGV6byN9wuJDlNgaHXcg+ST9fArXm7niEY5/cw+BvOlSEl8/euEk3IaPJsnE3diT53a84g35B5uyAQHV6sQQfP3ixmmIz9RsBShrmBZ/a4JJRHjpnAs7UHdB+IxNBguQ7frxCInvfbBtnqm/reiysZxjjIBHUNcmSbkNOigfAwbpw0JSqLKx06iFwrreCGx1B059ZGO5Y0D4m9FfIAP9G6TnzmUDQHV5CDTD0zJFlwmIRicUj2AUs0j2XszM9Id9QgFQ/HXeZF0e4F11NWRsOB/VW1FlHdyaiKyWhOG8sKHME2WUQ0++72mrj0etj/jl4SLFri7GQDmGEvM5T6YrpfWJ1DfMH8Vi2YAHEv0MUwb7VieSaaS9CjpM4nbuFtMsxI+g22gfOp0ScIQgn20k1v0/s4dUKJSpc+4qARZVu/pPU9Fvli1bXvZyNBO556y9X0r7wt8Ijh+WFqu1QGNZuxIfWox8TOqtY7mAVMhlvCf4QWbb08SLWVyww268vVuKajs+XSWAUO6hUuX0gBzuadbEL7W4dTcGSFGtH01001z64CXWv32z66etH4c+OFjeecTAAg60Lyf2K44bAjVvn84tKZlRK+3vFVktZvNi3zz+oXVXyIhzCGep9/h9ei/6hoycJ7iI7TH/XtJC2IzmKL8cpiRZGYuCj2hr4/AMwjiTnByfUtXoJZvU07bVYseRZRGBX8KhjfSlNcB+GfzFxpEgbvvBhEwlXWRvTU4GQmeQtHpbIwJ/SUSXw/JTRsK5O58dmEbI5/DQyF2wkB1jSFLkAxVrmM/fBPIU2lR62HEnrp2bwceMJv5G78eHRy5wdbd7DGw0dEZc1aLqacK7fuAs7Q+eb3R31iuPuRfc4xfY1vOROjbIDOh2qXO1pLxeD2RWUuzvZFobReR/H8+fXL+ELT/IKwoJloyc9E+undim1HUETCRyAtvpz+4y9/+P1PMIqj6BX4BorXHjRLp53iqHRaxNJTmHC14a6egtOGyuBMYT1zGdI1ZDPNUe3D9LMbP8ZWNdF7iKYXV0ICdQthj3D3+0k8tW/sx8m118fjgtW41m/KpB+W07OKWSpVZV5RSBlrsY8dApJhBAwugqFHOSb1U810o7PHF5G1SnFYWRW/mTt3AwDCiRn/shR8kpLV01n5/0p2kuROUICbXNcQ9qNJ/1gqIlAYolT2P1+8B2X9POZLxwS3KUC/SkQu04zViQeCwwk1h33toAah1cxchS7ostlFFsdzc/yx0WIK9VkCyBIoHaBnYv7Wuv0QULn4k8+CDvwYVrKzr1/K0gswnWwCWKYGAkIHIldCSi4WJ/vmAhtUHuNGkfzoTjIqjCg6vW8QlXCZ+bUtW3XY3lTY3chm6BsFHzRD5KRxURFjyNpB3v0cpG7iD//6mTCaFXEzyIlNlKV0QN6EpasGJLTkVH342sAzjjlaSDtuZ8kfh2HhW3+Qz+cEF1zkUCQ6GmA2B1zZ0PAMul8dq7C5fStBqNT9kD4KAQzbETNDw/AhCw9R3+Tz2HDuJLIK9RCx3SbgqW3yS0vG6gs4/kLKA4Dp0qNVIIRLao940sWC7iCJ1cKLsInpgAWQPNNGCIL/fuNIaGyZy2mMMV2EO8VRqj6PG1yekzs0d1QcKzLv93AuDi7N0LEA6ERE4Q0vebB3AKiBYPpOwy7gcRwi8Lu5lp1ac5dpqFVdV1M/AyL/8/wC5j7E22vKhBJ0U+L3yAXnrtuNB9gXBX1unNwvYwnjwlqoXsUypp2Jp/F3O0k3N9bpKieDfTppWIo/+ODjbx08Zd3Tw9qt14u/9VmBf/QXMLCCbPZKE2CUrprGtimimp2zxnwFJqpwq7pCUn9xY2X7ME01DBVHb3y+9C2dqJgVKkG/WgE7I8EGrAK0xqql6QZiyQyq1KX0aCx8pbegAAA==", "d5": "data:image/webp;base64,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", "d6": "data:image/webp;base64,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"};
  const innerRoutes={
    d1:[
      'back 32 810 숲길|oak 104 858 오래된참나무|twig 70 885 덤불끝|fork 221 898 나비길|hill 313 853 언덕|nest 390 808 새둥지|bridge 440 887 윗다리|glow 493 922 야광버섯|east 641 957 동쪽길|north 799 865 폐허|shrine 816 821 돌기둥|rock 877 902 바위터|peak 940 886 산마루|tip 1001 775 절벽끝|cache 1016 914 숨은상자|bend 597 1036 굽은길|roots 483 1077 뿌리길|cross 399 1060 가운데다리|moss 263 983 돌계단|isle 495 1161 강변|low 470 1212 아랫다리|south 250 1223 양치식물|ruin 81 1153 고목터|gate 86 1254 낡은문|trail 230 1307 오솔길|fern 372 1400 풀숲|creek 705 1227 버들개울|spur 735 1153 여울|dead 796 1111 빈굴|yard 738 1275 나무그늘|pond 675 1348 연못길|willow 902 1274 수호목',
      'back 72,814 oak|oak twig|oak 185,867 fork|fork hill|hill 327,822 nest|hill 367,869 390,904 bridge|bridge 483,898 glow|bridge 508,865 556,857 578,917 east|east 694,917 724,872 north|north 859,842 shrine|north rock|rock peak|peak 957,842 983,826 980,793 tip|peak cache|east 642,980 bend|bend 540,1036 roots|roots cross|cross 335,1057 328,1030 342,1001 moss|moss 214,943 fork|roots 459,1142 isle|isle low|low 413,1232 353,1208 south|south 181,1174 97,1178 ruin|south 222,1272 trail|trail 133,1316 gate|trail 273,1344 320,1390 fern|isle 565,1151 596,1200 638,1221 creek|bend 665,1070 684,1121 spur|spur dead|spur creek|creek yard|yard pond|yard willow'
    ],
    d2:[
      'back 720 49 위층|fork 639 119 빛나는물길|blue 596 91 푸른바위|nest 497 52 거품굴|bend 524 184 물방울길|fall 700 265 낙수길|cache 721 177 감춰진수정|pool 593 264 녹색샘|cliff 656 326 절벽|low 581 363 아래갈림길|loop 531 430 버섯길|hollow 473 380 빈수정|span 430 438 남쪽다리|shore 264 439 강기슭|top 476 123 첫다리|north 413 91 북쪽물길|tip 426 48 막힌굴|bridge 351 89 폭포다리|west 239 153 이끼길|rock 85 80 굴끝|cross 237 195 세갈래길|mid 317 198 가운데다리|ridge 408 226 바위틈|left 165 257 폭포아래|dead 53 167 메아리|isle 221 316 왕의물길|last 343 319 좁은다리|east 460 287 빈물길|throne 81 390 호수의섬',
      'back fork|fork blue|blue 542,84 531,57 nest|fork 639,150 579,184 bend|bend 521,238 pool|pool fall|fall 690,194 cache|pool 546,313 low|low 619,354 cliff|low 577,402 loop|loop 509,394 hollow|loop span|span 365,428 368,386 300,381 286,424 shore|blue 542,89 top|top 433,119 north|north tip|north bridge|bridge 303,100 280,130 west|west 146,148 121,125 120,91 rock|west cross|cross mid|mid 365,193 ridge|ridge 463,183 bend|cross 190,210 left|left 96,254 88,225 50,211 dead|left 184,294 isle|isle last|last 403,304 east|east 441,268 ridge|isle 216,370 176,390 throne'
    ],
    d3:[
      'back 815 741 서쪽협곡|camp 875 743 짐꾼길|rise 911 693 붉은비탈|cache 835 618 동굴속상자|cliff 993 619 바람바위|spur 1010 714 무너진다리|bend 1061 604 바람길|end 1129 536 뼈무덤|arch 1113 617 윗다리|rock 1119 727 돌기둥|bend2 1016 773 메마른계곡|fork 947 854 낮은분지|bones 841 824 묻힌화물|slope 1003 939 노을고개|dead 862 938 모래구덩이|low 1167 885 아랫다리|road 1231 843 마차길|south 1362 943 석문|east 1474 804 동쪽벼랑|edge 1399 757 낭떠러지|pit 1480 728 돌무덤|middle 1191 733 가운데다리|turn 1307 719 모래언덕|high 1223 595 고원|peak 1279 568 바위굴|gate 1383 674 문지기길|boss 1432 639 거인의돌문',
      'back camp|camp rise|rise 889,667 881,632 cache|rise cliff|cliff 960,651 spur|cliff bend|bend 1065,568 end|bend arch|arch 1088,668 rock|rock 1085,757 bend2|bend2 1019,815 fork|camp 911,793 911,830 fork|fork bones|fork slope|slope 944,979 865,975 dead|slope 1109,892 low|low road|road 1240,879 1329,911 south|south 1415,931 1444,865 east|east 1440,765 edge|east pit|road 1266,809 1317,772 turn|turn middle|middle rock|turn 1360,708 gate|arch high|high peak|high 1297,659 gate|gate boss'
    ],
    d4:[
      'back 1050 336 본장터|avenue 941 364 천막입구|gate 869 335 길목|end 900 111 마차뒤편|cross 751 340 수레길|blue 750 425 푸른지붕|south 866 515 화물길|dead 926 492 막힌골목|low 789 610 빈터|cache 791 658 잡화상자|side 647 569 운송장|tent 607 456 보라천막|middle 585 272 저울터|yard 697 175 동쪽좌판|high 569 59 북쪽입구|arch 432 129 깃발문|turn 423 198 상단본부|red 296 246 붉은천막|top 339 58 잃어버린짐|west 174 186 마차바퀴|lane 435 369 큰길|fork 472 434 세갈래길|bend 332 543 나무통|bay 579 624 적재장|square 251 375 금빛광장|spur 195 503 좁은통로|tip 213 650 막힌담|boss 151 381 황금창고',
      'back avenue|avenue gate|gate 904,260 846,180 853,140 end|gate cross|cross blue|blue 761,471 south|south dead|south 869,579 low|low cache|low side|side 607,509 tent|tent 692,423 blue|cross 670,326 middle|middle yard|yard 691,90 high|high arch|arch turn|turn 557,232 middle|turn red|red 177,193 west|west 176,122 223,95 top|top 387,64 arch|red 273,337 square|square lane|lane 483,304 middle|lane fork|fork tent|fork 347,502 bend|bend 395,602 bay|bay side|square 175,442 spur|spur 135,592 153,627 tip|square boss'
    ],
    d5:[
      'back 810 234 공방|fork 867 234 옆문|shelf 885 130 진열대|valley 1000 123 실험대|west 920 310 물약통|cache 842 381 수납함|hall 962 452 배수로|low 1052 405 비밀통로|turn 1117 365 가스관|valve2 1066 331 수압계|steps 1078 245 계단|hub 1061 151 시계탑|lane 1163 264 마력통로|bridge 1183 363 동관|south 1186 427 분배기|bend 1282 431 잔여물|stop 1383 454 빈시약병|spur 1335 374 물탱크|tip 1488 399 막힌관|cross 1300 298 결정통로|top 1187 90 램프길|right 1322 124 고압관|edge 1467 48 환기구|gem 1320 232 푸른시험관|dead 1377 211 가열기|boss 1484 276 결정의핵',
      'back fork|fork 898,191 879,153 shelf|shelf valley|valley hub|fork west|west 892,380 cache|west 893,421 913,447 hall|hall 1018,412 low|low 1103,395 turn|turn valve2|valve2 1023,283 955,285 west|valve2 steps|steps 1024,230 1049,167 hub|steps lane|lane 1154,303 1110,319 turn|turn bridge|bridge south|south bend|bend 1303,466 stop|bend spur|spur 1398,365 1441,399 tip|spur cross|cross 1259,278 1231,246 1184,247 lane|hub 1165,123 top|top 1255,70 right|right 1426,116 1438,62 edge|right 1292,195 gem|gem dead|gem 1327,279 cross|cross 1416,281 boss'
    ],
    d6:[
      'back 58 545 왕좌홀|start2 138 614 칠흑문|storm 160 650 폭풍회랑|high 260 590 북쪽복도|arch 457 637 철제아치|north 537 616 성벽|earth 640 606 대지회랑|turn 579 666 성벽길|dead 710 676 부서진갑옷|fork 618 712 동쪽복도|south 605 757 문지기상|cross 511 758 심연길|center 440 703 검은복도|west 292 757 서쪽복도|low 312 832 무너진기둥|verdict 423 857 심판대|left 199 753 문장석|stone 151 717 석상|end 75 701 막힌감옥|cell 130 846 감옥|spur 69 843 석관|bend 184 904 쇠창살|cache 98 973 왕실금고|step 418 930 왕의계단|path 523 959 붉은양탄자|altar 491 921 제단|east 578 850 옆계단|boss 650 901 지하왕좌',
      'back 81,602 start2|start2 storm|storm 222,645 239,608 high|high 398,593 arch|arch north|north 585,659 631,653 earth|north turn|turn fork|fork 677,708 dead|fork south|south cross|cross 479,710 center|center arch|center 320,703 west|west low|low verdict|verdict 495,823 cross|west left|left stone|stone storm|stone 81,731 end|left 176,806 cell|cell spur|cell 136,891 bend|bend 239,857 low|bend 171,969 cache|verdict step|step 446,959 path|path altar|path 559,939 east|east 625,809 south|south 638,796 641,842 boss'
    ]
  };
  // A second chart has its own collision grid, journal and return pin.
  const nextAreas={
    md:['ledge','북서쪽 고갯길','종루 아래 계곡','강가로 돌아가기','종루로 가기','boss'],
    d1:['willow','동쪽 숲길','버들나무 숲','고요한 숲으로','동쪽 숲길로','willow'],
    d2:['rune','물밑 계단','지하 1층 · 점액 호수','동굴 위층으로','호수로 내려가기','throne'],
    d3:['rock','동쪽 바윗길','동쪽 협곡','서쪽 협곡으로','동쪽 협곡으로','boss'],
    d4:['westend','서쪽 골목','서쪽 화물 장터','본 장터로','화물 장터로','boss'],
    d5:['south','남쪽 승강기','지하 실험실','공방 위층으로','승강기 타기','boss'],
    d6:['boss','왕좌 뒤 계단','지하 성채','왕좌 홀로','성채로 내려가기','boss']
  };
  const crossingTalk={
    md:['컴플리','S:The chain V:runs M:south.|V:Follow O:it M:to the stone gate!','1:S:사슬이 M:남쪽으로 V:이어져.|2:O:사슬을 따라 M:돌문까지 V:가자!'],
    d1:['버벨라','S:The roots V:run M:east.|V:Follow O:them M:into the next grove.','1:S:뿌리가 M:동쪽으로 V:이어져.|2:O:뿌리를 따라 M:옆 숲으로 V:가자.'],
    d2:['컴플리','S:The throne V:is C:empty.|S:The slime V:flows M:down the steps!','1:S:왕좌는 C:비었어.|2:S:점액이 M:계단 아래로 V:흘러!'],
    d3:['오브','S:The tracks V:cross O:the ridge.|S:The chief V:went M:east.','1:S:발자국이 O:능선을 V:넘어가.|2:S:대장은 M:동쪽으로 V:갔어.'],
    d4:['디렉','S:The merchant V:sent IO:us DO:a key.|S:It V:opens O:the west yard.','1:S:상인이 IO:우리에게 DO:열쇠를 V:보냈어.|2:O:서쪽 장터 문을 V:여는 열쇠야.'],
    d5:['옥시','S:This crystal V:is C:a reflection!|S:The lift V:will take O:us M:down to the real one.','1:S:이 결정은 C:거울상이야!|2:S:승강기를 타면 M:진짜 결정이 있는 아래층으로 V:갈 수 있어.'],
    d6:['인디','S:Two pages V:are M:still missing.|S:These stairs V:lead M:below the throne.','1:S:두 쪽이 M:아직 V:없어.|2:S:이 계단은 M:왕좌 아래로 V:이어져.']
  };
  function innerMap(id){
    const [nodes,roads]=innerRoutes[id],sites={};
    const scale=id==="d1"||id==="d4"?1536/1086:2,originX=id==="d3"||id==="d5"?768:0,originY=id==="d1"?724:id==="d3"||id==="d6"?512:0;
    for(const row of nodes.split('|')){
      const [k,x,y,label]=row.split(' ');
      sites[k]=[(x-originX)*scale,(y-originY)*scale,k==='back'?nextAreas[id][3]:label];
    }
    const {points,links,rows,join}=branchGrid(sites);
    for(const row of roads.split('|')){
      const [a,...via]=row.split(' '),b=via.pop();
      join(a,b,...via.flatMap(p=>p.split(',').map((v,i)=>(v-(i?originY:originX))*scale)));
    }
    const image='story/maps/'+id+'-inner.webp';
    if(window.fieldPreviews)window.fieldPreviews[image]||=innerPreviews[id];
    return {sites,points,links,tiles:rows.map(r=>r.join('')),image,displaySize:18,stepMs:82,walkCycleMs:380,spawn:points.back};
  }
  function areaArrival(map,key){
    const [x,y]=map.points[key],occupied=new Set(Object.values(map.points).map(p=>p.join(',')));
    for(const [a,b,f] of [[0,1,3],[1,0,1],[-1,0,2],[0,-1,0]])
      if(map.tiles[y+b]?.[x+a]==='.'&&!occupied.has([x+a,y+b].join(',')))return [x+a,y+b,f];
    throw Error('Unreachable passage: '+key);
  }
  // Reuse the canyon terrain, with the pass on the northwest ridge and the bell at the south gate.
  function modalMap(inside){
    const map=inside?innerMap('d3'):kingdomMap('d3');
    if(inside){
      for(const obj of [map.points,map.sites,map.links])[obj.south,obj.boss]=[obj.boss,obj.south];
      for(const keys of Object.values(map.links))keys.forEach((k,i)=>keys[i]=k==='boss'?'south':k==='south'?'boss':k);
      map.sites.south[2]='옛 돌문';
      map.sites.boss[2]='남쪽 종루';
      map.sites.back[2]='강가로 돌아가기';
    }else{
      map.sites.camp[2]='서쪽 인쇄소';
      map.sites.eastBridge[2]='동쪽 신호대';
      map.sites.ledge[2]='북서쪽 고갯길';
      map.sites.boss[2]='바람문';
    }
    return map;
  }
  function modalVoice(who,en,ko){
    const line=sbLine(who,en,ko);
    if(who==='머스타'){
      delete line.portrait;
      line.meadowArt=GRMAP.md.boss.mon;
      line.speaker_en='Mustar';
    }
    return line;
  }
  function modalQuest(q,redraw,fight){
    const flag=SV.sbArc.journey.choice===1;
    const clue=flag?'eastBridge':'camp',l=modalVoice;
    const goal=()=>q.inner?'남쪽 돌문에서 머스타를 찾으세요':q.guard?'북서쪽 고갯길로 이동하세요':q.proof?'북서쪽 고갯길에서 쇠사슬을 따라가세요':flag?'동쪽 신호대에서 아이의 답신을 읽으세요':'서쪽 인쇄소에서 외투에 묻은 글자를 확인하세요';
    const inspect=k=>k===clue&&!q.proof?(flag?'깃발 읽기':'잉크 대조하기'):k==='chest'&&!q.chest?'상자 열기':k==='boss'?(q.inner?'종루 조사':'고갯길 조사'):'';
    function visit(k,tip){
      if(k==='chest'&&!q.chest){
        q.chest=true;SV.cry=(SV.cry||0)+2;redraw();
        return meadowTalk('숨은 보물 · 💎 +2',[l('인디','S:Two crystals V:were M:under the rope.','1:S:수정 두 개가 M:밧줄 밑에 V:있었어.')],()=>{});
      }
      if(k===clue&&!q.proof){
        const ask=flag?l('버벨라','S:The green flag V:means O:permission.|S:You V:___ take O:the ferry.','1:S:초록 깃발은 O:허락을 V:뜻해.|2:S:너희는 O:나룻배를 V:타도 돼.'):
          l('인디','S:The broken bridge V:is C:unsafe.|S:You V:___ cross.','1:S:부서진 다리는 C:위험해.|2:S:너희는 V:건너면 안 돼.');
        return trailRiddle(flag?'초록 깃발의 뜻':'원래 경고문',ask,['must','may','must not'],flag?'may':'must not',
          flag?l('오브','S:It V:is C:a choice.|S:Nobody V:has to go.','1:S:그건 C:선택이야.|2:S:아무도 V:꼭 갈 필요는 없어.'):
          l('컴플리','S:We V:need O:a warning.|V:Keep O:everyone M:off the bridge.','1:S:우리에게 O:경고가 V:필요해.|2:O:모두가 M:다리에 V:못 올라가게 해.'),
          [flag?l('버벨라','S:The boy V:is C:safe M:on the ferry.|S:He V:is pointing M:at a black chain!','1:S:아이는 M:배 위에서 C:무사해.|2:S:아이가 M:검은 사슬을 V:가리켜!'):
            l('인디','S:The ink V:matches O:these letters.|S:A black chain V:is pulling O:the NOT block M:out of the press!','1:S:잉크가 O:이 활자와 V:일치해.|2:S:검은 사슬이 M:인쇄기에서 O:NOT 활자를 V:당겨 빼고 있어!'),
           l('나','S:The chain V:moves M:with each ring.|V:Follow O:it M:to the northwest pass!','1:S:사슬이 M:종이 울릴 때마다 V:움직여.|2:O:사슬을 따라 M:북서쪽 고개로 V:가자!')],()=>{q.proof=true;redraw();});
      }
      if(k==='boss'){
        if(!q.proof)return meadowTalk('끊어진 흔적',[flag?l('오브','V:Check O:the signal M:at the east bridge first.','1:M:먼저 동쪽 다리에서 O:신호를 V:확인하자.'):l('인디','V:Compare O:the ink M:at the western print shop first.','1:M:먼저 서쪽 인쇄소에서 O:잉크를 V:대조하자.')],redraw);
        if(!q.inner)return meadowTalk('사슬을 지키는 괴물',[
          l('컴플리','S:That monster V:is tightening O:the chain!','1:S:저 괴물이 O:사슬을 V:조이고 있어!'),
          l('나','V:Keep O:it M:away from the winch!','1:O:저 녀석을 M:도르래에서 V:떼어 놔!')],fight);
        return meadowTalk('조동사의 수호자 머스타',[
          l('머스타','V:Stay back!|S:My paws V:are tied M:to the bell.','1:V:물러서라!|2:S:내 앞발이 M:종에 V:묶여 있다.'),
          l('버벨라','S:That chain V:bears O:the mark of the Order of Oblivion.','1:S:저 사슬에 O:망각의 교단 문양이 V:있어.'),
          l('머스타','S:I V:tried O:to warn the children.|M:With each ring, S:the chain V:pulls O:the word NOT M:out of the press!','1:S:나는 O:아이들에게 경고하려 V:했다.|2:M:종이 울릴 때마다 S:사슬이 M:인쇄기에서 O:NOT 활자를 V:뽑아 버린다!'),
          l('컴플리','S:The chain V:is lifting O:his claws!|V:Get M:behind my shield!','1:S:사슬이 O:머스타의 발톱을 V:들어 올려!|2:M:내 방패 뒤로 V:숨어!'),
          l('나','V:Strike O:the links M:between his paws!','1:M:앞발 사이의 O:사슬 고리를 V:쳐!')],fight);
      }
      tip.textContent=goal();
    }
    return {goal,inspect,visit,journal:()=>q.proof?[flag?'나룻배 신호 확인':'경고문 복원']:[],
      destinations:()=>[q.proof?'boss':clue],
      art:k=>k==='boss'?()=>meadowSprite(G.run[G.ei].mon):k===clue&&!q.proof?()=>node('div',flag?'🚩':'🖋️','trail-token'):null,
      intro:()=>meadowTalk('모달 계곡 · 강가',[flag?
        l('버벨라','S:The boy V:sent O:a signal M:upstream.|V:Look M:at the east bridge!','1:S:아이가 M:상류로 O:신호를 V:보냈어.|2:M:동쪽 다리를 V:봐!'):
        l('인디','S:My coat V:shows O:three letters M:in reverse.|V:Find O:the print shop M:to the west.','1:S:내 외투에 O:세 글자가 M:거꾸로 V:찍혔어.|2:M:서쪽의 O:인쇄소를 V:찾아보자.')],()=>{q.intro=true;redraw();})};
  }
  function modalAftermath(){
    const finish=()=>closeDialogueIfOpen(),map=modalMap(true),body=hubPanel('모달 계곡',finish);
    body.parentElement.classList.add('c2-fullfield');
    window.openChapterField(body,map,lhero(),[],{position:map.points.boss});
    meadowTalk('되찾은 한 단어',[
      modalVoice('머스타','S:The chain V:has snapped.|S:The word NOT V:is M:back in place.','1:S:사슬이 V:끊어졌다.|2:S:NOT이 M:제자리로 V:돌아왔구나.'),
      modalVoice('머스타','V:Take O:the Page of Possibility.|V:Tell O:the captain M:about the ferry.','1:O:가능성의 페이지를 V:가져가라.|2:O:경비대장에게 M:나룻배 이야기를 V:전해 다오.'),
      modalVoice('나','S:The bridge V:is M:still C:broken.|V:Let’s go M:back to Modalvale M:to check on the children.','1:S:다리는 M:아직 C:부서진 상태야.|2:M:아이들이 무사한지 확인하러 M:모달베일로 V:돌아가자.')],finish,finish);
  }

  function branchField(state){
    const cave=G.dg.id==='d2',info=trailInfo[G.dg.id];
    const id=G.dg.id,q=SV.sbArc[info.key],l=woodLine;
    const [gate,passage,area,backLabel,forwardLabel,finalKey]=nextAreas[id];
    const inside=!!q.inner,castle=id==='d6';
    const modal=id==='md';
    const outerMap=()=>modal?modalMap(false):kingdomRoutes[id]?kingdomMap(id):cave?slimeMap():woodMap(q);
    const deeper=()=>modal?modalMap(true):innerMap(id);
    const map=inside?deeper():outerMap();
    const canCross=()=>castle?q.ice:q.guard;
    const floorName=info.name+' · '+(inside?area:({d2:'지상 입구',d5:'1층',d6:'지상 회랑'}[id]||'입구 구역'));
    // Actual pin ids never change, so old saves retain their position and visited landmarks.
    function eventKey(k){
      if(inside)return k;
      if(k===gate)return finalKey;
      if(k===finalKey||castle&&['storm','earth','verdict'].includes(k))return 'scenery';
      return k;
    }
    const sites=map.sites||(cave?slimeSites:woodSites);
    const fight=()=>{save();beginMeadowFight(state.position,!!q.guard);};
    const quest=modal?modalQuest(q,()=>redraw(),fight):kingdomRoutes[id]?investigation(id,q,map,()=>redraw(),fight):null;
    q.at||=inside?'back':'exit';
    const visited=inside?(q.innerSeen||={}):(q.seen||={});
    if(!map.points[q.at])q.at=inside?'back':'exit';
    function crossArea(){
      const change=()=>{
        const dest=inside?outerMap():deeper();
        q.inner=!inside;q.at=inside?gate:'back';delete q.from;
        state.position=areaArrival(dest,q.at);
        redraw();
      };
      if(inside||q.crossed)return change();
      meadowTalk(area,[sbLine(...crossingTalk[id])],()=>{q.crossed=true;change();});
    }
    const save=()=>{q.position=state.position;saveNow();saveMeadow(state);};
    const leave=()=>{
      closeDialogueIfOpen();q.position=state.position;clearRun();G.c2Meadow=null;
      Object.assign(G,{scr:'dsel',owDungeon:false,owAuto:false});saveNow();render();overworldField();
    };
    const body=hubPanel(floorName,leave);
    body.parentElement.classList.add('c2-fullfield','meadow-quest','story-trail','wood-quest');
    body.querySelector('button').textContent=quest?'필드로 나가기':cave?'동굴 나가기':'숲 나가기';

    const tip=node('p','');tip.setAttribute('role','status');body.append(tip);
    const seen=key=>visited[key],name=k=>{
      if(!inside&&k===gate)return passage;
      if(!inside&&eventKey(k)==='scenery')return ({storm:'빈 회랑',earth:'석상',verdict:'계단 앞',boss:'옛 광장',throne:'빈 왕좌'})[k];
      return sites[k][2];
    };
    const destinations=()=>{
      if(inside)return castle||modal?quest.destinations():[finalKey];
      if(canCross())return [gate];
      if(quest)return quest.destinations().map(k=>k==='boss'?gate:k);
      if(cave)return q.open?[gate]:q.spring&&q.sample?['wheel']:['spring','sample'].filter(k=>!q[k]);
      return q.saw||q.hut?[gate]:['hut','saw'];
    };
    const objective=()=>{
      if(inside)return area+' · '+(castle||modal?quest.goal():name(finalKey)+' 찾기');
      if(canCross())return passage+' · '+forwardLabel;
      if(quest&&destinations().includes(gate))return passage+' · 길을 막은 적을 물리치세요';
      return quest?quest.goal():cave?slimeObjective(q):q.guard?'수호목의 뿌리에서 독을 떼어 내세요':q.hut||q.saw?'북쪽의 커다란 버드나무를 찾으세요':'서쪽 오두막이나 동쪽 개울 끝에서 흔적을 찾으세요';
    };
    const inspect=k=>{
      if(k==='back')return backLabel;
      if(k==='cache')return q.innerChest?'':'숨은 상자 열기';
      if(!inside&&k===gate&&canCross())return forwardLabel;
      k=eventKey(k);
      if(k==='scenery')return '';
      if(quest)return quest.inspect(k);
      if(cave)return slimeInspect(q,k);
      if(k==='willow'&&!q.saw&&!q.hut)return '잠긴 뿌리';
      if(k==='willow')return q.guard?'수호목과 대화':'뿌리 위 괴물';
      if(k==='vines'&&!q.cut)return q.saw?'덩굴 자르기':'막힌 덩굴';
      if(k==='saw'&&!q.saw)return '반짝이는 물건';
      if(k==='hut'&&!q.hut)return '기록 읽기';
      if(k==='chest'&&!q.chest)return '상자 열기';
      return '';
    };
    // Keep route nodes for movement and save data, but only mark interactions.
    const marked=k=>k==='exit'||!!inspect(k);
    const track=k=>{
      if(q.at!==k){q.from=q.at;q.at=k;}
      visited[k]=true;
    };
    const redraw=()=>{save();branchField(state);};
    function visit(k){
      track(k);save();update();
      if(k==='exit')return leave();
      if(k==='back'||(!inside&&k===gate&&canCross()))return crossArea();
      if(k==='cache'){
        if(!q.innerChest){q.innerChest=true;SV.cry=(SV.cry||0)+2;redraw();
          return meadowTalk(area+' · 💎 +2',[sbLine('버벨라','S:We V:found O:two crystals!|V:Let’s go M:back to the fork.','1:O:수정 두 개를 V:찾았어!|2:M:갈림길로 V:돌아가자.')],()=>{});
        }
        tip.textContent='이미 연 상자입니다.';return;
      }
      if(!inside&&k===gate&&castle){tip.textContent=objective();return;}
      if(!inside&&eventKey(k)==='scenery'){tip.textContent=objective();return;}
      if(inside&&k!==finalKey&&!castle){
        tip.textContent=map.links[k].length===1?'막다른 길입니다. ↩ 표시로 돌아가세요.':objective();return;
      }
      const pinKey=k;
      k=eventKey(k);
      if(quest)return quest.visit(k,tip);
      if(cave){
        if(inspect(pinKey))return slimeVisit(k,q,redraw,()=>{save();beginMeadowFight(state.position,!!q.guard);});
        const clues={well:'폭포는 여기서 동쪽이에요. 맑은 폭포로 돌아가세요.',pot:'그릇 안쪽에 초록 점액이 말라붙었다. 위 다리 동쪽에서 물을 조사하자.',rune:'돌에 두 줄이 새겨져 있다. 맑은 물은 마을로, 끈적한 물은 굴 안으로.',north:'서늘한 바람 너머로 폭포 소리가 난다. 서쪽 언덕에서 남쪽으로 내려가자.',air:'나무가 삐걱거리는 소리가 아래쪽에서 들린다. 수로 입구로 가 보자.'};
        if(clues[k])tip.textContent=clues[k];
        else if(map.links[k].length===1)tip.textContent='막다른 길입니다. ↩ 표시로 갈림길에 돌아가세요.';
        return;
      }
      if(k==='willow'){
        if(!q.hut&&!q.saw)return meadowTalk('소리가 닿지 않는 곳',[
          l('버벨라','S:The roots V:are C:thick.|S:We V:need O:a clue.','1:S:뿌리가 C:두꺼워.|2:S:우리에게 O:단서가 V:필요해.'),
          l('나','V:Check O:the cabin M:to the west N:or V:follow O:the stream M:south.','1:M:서쪽 O:오두막을 V:살피거나 O:개울을 따라 M:남쪽으로 V:가자.')
        ]);
        const encounter=()=>woodEvent(q.guard?'boss':'guard',q,()=>{save();beginMeadowFight(state.position,!!q.guard);});
        if(q.echo||q.guard)return encounter();
        return trailRiddle('수호목의 봉인 · 주어와 동사만 남기기',
          l('버벨라','S:The seal V:reads O:“Subject + Verb.”|S:Which two words V:form O:a complete sentence?','1:M:봉인에 O:‘주어 + 동사’라고 V:적혀 있어.|2:S:어떤 두 단어가 O:완전한 문장을 V:이룰까?'),
          ['The birds','Birds sing.','Singing birds'],'Birds sing.',
          l('나','S:Birds V:sing.|S:The sound V:travels M:through the roots.','1:S:새들이 V:노래해.|2:S:소리가 M:뿌리를 타고 V:퍼져.'),
          [l('나무꾼','S:I V:hear O:you!|S:I V:am M:under the willow!','1:O:목소리가 V:들려요!|2:S:저는 M:버드나무 아래에 V:있어요!')],
          ()=>{q.echo=true;save();encounter();});
      }
      if(['hut','saw','block','vines','chest'].includes(k)&&!q[k]){
        return woodEvent(k,q,()=>{
          if(q[k])return;
          q[k]=true;
          if(k==='vines')q.cut=true;
          if(k==='chest')SV.cry=(SV.cry||0)+2;
          redraw();
        });
      }
      const hints={
        woodpile:'버들가지에 빨간 리본 조각이 걸려 있다. 아이가 수놓은 하얀 별의 반쪽이다! 남쪽 오두막을 살펴보자.',
        stone:'돌 틈에서 사슴 털을 발견했다. 발자국이 갈라진 곳으로 돌아가자.',
        lookout:'동쪽의 큰 나무에서 새 떼가 맴돈다. 저 아래 오두막에 단서가 있을까?',
        falls:'물이 남쪽으로 흐른다. 떨어진 물건이라면 아래쪽 다리 너머에 있을 것이다.',
        cave:'벽에 보라색 가루가 묻어 있다. 남쪽에 수정이 반짝인다.',
        nest:'낡은 새 둥지다. 서쪽 길 건너에도 노란 깃털이 보인다.',
        birds:'새들이 커다란 나무를 향해 일제히 울기 시작한다.',
        chest:'이미 열어 본 상자다.',hut:'쪽지에 적힌 대로 새들이 북쪽으로 날아간다.',saw:'작은 톱을 발견한 곳이다.'
      };
      if(hints[k]||map.links[k].length===1)tip.textContent=hints[k]||'길이 끊겼습니다. 방금 지나온 갈림길로 돌아가세요.';
    }
    const keys=Object.keys(map.points);
    const targets=keys.map(id=>{
      const t={id,label:name(id),action:()=>visit(id)};
      if(quest&&eventKey(id)!=='scenery')t.art=quest.art(eventKey(id));
      if(id==='vines'&&!q.cut)t.art=()=>node('div','🌿','trail-token');
      if(inside&&id==='throne')t.art=()=>meadowSprite(q.open?G.run[G.ei].mon:'slimeking');
      if(cave&&['spring','sample','wheel'].includes(id))t.art=()=>node('div',({spring:'💧',sample:'🛡️',wheel:'⚙️'})[id],'trail-token');
      if(inside&&id==='willow')t.art=()=>meadowSprite(q.guard?'treant':G.run[G.ei].mon);
      if(!inside&&id===gate||id==='back')t.art=()=>node('div',id==='back'?'↩':canCross()?'➜':'🔒','trail-token');
      if(id==='chest'&&!q.chest||id==='cache'&&!q.innerChest)t.art=()=>node('div',undefined,'c2-chest-art meadow-loot');
      return t;
    });
    function step(next,trip){
      state.position=next;
      const k=keys.find(k=>{const [x,y]=map.points[k];return Math.max(Math.abs(x-next[0]),Math.abs(y-next[1]))<=1;});
      if(k&&k!==q.at){track(k);update();if(!trip)save();}
      return false;
    }
    window.openChapterField(body,map,lhero(),targets,{position:state.position,onStep:step});
    const select=body.querySelector('select[aria-label="탐험 목적지"]');
    const world=body.querySelector('.c2-field-world');
    const pins=Array.from(world.querySelectorAll('.c2-field-pin'));
    const journal=node('div',undefined,'wood-journal');journal.hidden=true;body.append(journal);
    const guide=button(quest?'탐험 지도':cave?'동굴 지도':'숲 지도',()=>{journal.hidden=!journal.hidden;if(!journal.hidden)drawJournal();});
    guide.classList.add('c2-field-infobtn');body.append(guide);
    const bar=node('div',undefined,'wood-actions');body.append(bar);
    const go=k=>{journal.hidden=true;select.value=k;select.dispatchEvent(new Event('change'));};
    function drawJournal(){
      journal.replaceChildren(node('strong',floorName+' · '+name(q.at)),button('닫기',()=>{journal.hidden=true;}));
      const chart=node('div',undefined,'wood-chart');
      chart.style.backgroundImage=world.style.backgroundImage;
      const near=map.links[q.at];
      for(const k of keys){
        const goal=destinations().includes(k);
        if(k!==q.at&&(!marked(k)||(!seen(k)&&!near.includes(k)&&!goal)))continue;
        const [x,y]=sites[k],here=k===q.at;
        const dot=node('i',here?'◆':goal?'★':'●',here||goal?'here':'');
        dot.style.left=x/15.36+'%';dot.style.top=y/10.24+'%';dot.title=name(k);chart.append(dot);
      }
      journal.append(chart,node('p','◆ 현재 위치　● 이벤트·출입구　★ 목표'),node('b',objective()),
        node('p',(quest?quest.journal():cave?[q.spring?'맑은 폭포':'',q.sample?'끈적한 점액':'',q.open?'수문 개방':'',q.chest?'수정 두 개':'']:[q.hut?'새의 기록':'',q.saw?'작은 톱':'',q.cut?'지름길 개방':'',q.chest?'수정 두 개':'']).filter(Boolean).join(' · ')||'발견한 단서가 여기에 기록됩니다.'));
      const list=node('div',undefined,'wood-list');
      for(const k of near.filter(marked))list.append(button(name(k),()=>go(k)));
      journal.append(list);
    }
    function direction(k){
      if(k===q.from)return '↩';
      const [x,y]=map.points[q.at],[u,v]=map.points[k];
      return ['→','↘','↓','↙','←','↖','↑','↗'][(8+Math.round(4*Math.atan2(v-y,u-x)/Math.PI))%8];
    }
    function update(){
      const at=q.at,near=map.links[at],act=inspect(at);
      select.replaceChildren(new Option(name(at)+' · 길 선택',''));
      bar.replaceChildren();
      if(act)bar.append(button(act,()=>go(at)));
      if(at==='exit')bar.append(button(quest?'안으로 ▸':cave?'동굴 안으로 ▸':'숲 안으로 ▸',()=>go('start')));
      for(const k of near){
        const label=direction(k)+' '+name(k)+(seen(k)?' ✓':'');
        select.add(new Option(label,k));
      }
      if(act)select.add(new Option(act,at));
      const back=near.length===1?near[0]:null;
      if(back&&at!=='exit')bar.append(button('↩ '+name(back),()=>go(back)));
      pins.forEach((pin,i)=>{
        const k=keys[i],allowed=near.includes(k)||k===at;
        pin.classList.toggle('wood-away',!allowed||!marked(k));
        pin.classList.toggle('wood-past',!!seen(k)&&!inspect(k));
        pin.disabled=!allowed;
      });
      tip.textContent=at==='exit'?(quest?objective():cave?'물길 양쪽을 조사하세요.':'세 갈래 길에서 방향을 선택하세요.'):act?name(at)+' · '+act:objective();
      if(!journal.hidden)drawJournal();
    }
    track(q.at);update();
    if(!q.intro&&quest)quest.intro();
    else if(!q.intro&&cave)slimeVisit('intro',q,redraw);
    else if(!q.intro)woodEvent('intro',q,()=>{q.intro=true;save();});
  }
  function woodAftermath(){
    const finish=()=>closeDialogueIfOpen(),l=woodLine;
    const body=hubPanel('고요한 숲 · 열린 뿌리',finish);
    body.parentElement.classList.add('c2-fullfield');
    const grove=innerMap('d1');
    window.openChapterField(body,grove,lhero(),[],{position:areaArrival(grove,'willow')});
    meadowTalk('나무 안에서 들려온 소리',[
      l('수호목','S:The poison V:came M:from the stream.|S:My roots V:opened M:at last.','1:S:독이 M:개울에서 V:흘러왔다.|2:S:뿌리가 M:마침내 V:열렸구나.'),
      l('나무꾼','S:I V:sent O:the horse M:home.|M:Then S:the roots V:closed M:around me.','1:S:내가 O:말을 M:집으로 V:보냈어요.|2:M:그때 S:뿌리가 M:제 주위로 V:오므라들었죠.'),
      l('버벨라','S:Your fingers V:are C:green.|V:Let me wrap O:your hand.','1:S:손가락이 C:초록색이에요.|2:O:손에 V:붕대를 감아 드릴게요.'),
      SV.sbArc.promise==='lamp'?l('나무꾼','S:A little light V:shines M:through the trees.|S:My daughter V:is waiting!','1:M:나무 사이로 S:작은 불빛이 V:보여요.|2:S:우리 아이가 V:기다려요!'):
        l('나','S:I V:promised IO:your daughter DO:a ride.|V:Save IO:me DO:a seat!','1:S:제가 IO:따님에게 DO:수레를 같이 타겠다고 V:약속했어요.|2:IO:제게 DO:자리 하나를 V:남겨 주세요!'),
      l('버벨라','V:Let’s walk M:back to Syntaxbury.|S:She V:is waiting M:at the gate.','1:M:신택스베리로 V:걸어 돌아가자.|2:S:아이가 M:성문에서 V:기다려.')
    ],finish,finish);
  }
  function trailMap(id,q){
    const info=trailInfo[id],rows=Array.from({length:40},()=>Array(60).fill('#'));
    function path(...points){
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,v]=points[i],n=Math.max(Math.abs(x-u),Math.abs(y-v));
        for(let j=0;j<=n;j++){
          const a=Math.round(x+(u-x)*j/n),b=Math.round(y+(v-y)*j/n);
          for(let k=b-1;k<=b+1;k++)rows[k].fill('.',a-1,a+2);
        }
      }
    }
    if(id==='g2'){
      path([3,37],[7,33],[8,28],[11,25],[16,23],[18,23],[19,25]);
      if(q.sign){
        path([18,23],[18,18],[16,14],[17,11],[20,7],[28,8]);
        path([19,25],[21,28],[24,29],[38,29]);
      }
      if(q.guard)path([28,8],[33,8],[38,10],[41,12],[42,16],[45,18],[51,20]);
    }else{
      path([3,37],[6,34],[5,30],[7,28],[11,27],[12,24],[15,23],[17,23]);
      if(q.bridge)path([17,23],[25,23],[28,23]);
      if(q.guard)path([28,23],[32,24],[36,23]);
      if(q.seed)path([36,23],[40,22],[42,21],[41,19],[42,18],[48,15],[50,9]);
    }
    return {...info,image:'story/maps/'+info.file+'.webp',tiles:rows.map(r=>r.join('')),displaySize:26,stepMs:86};
  }
  function trailLine(who,en,ko){
    const l=sbLine(who,en,ko);
    const identity={'마부':['Driver'],'석상':['Stone Owl','owl'],'다우트':['Doubt',GRMAP.g2.boss.mon],'크로노스':['Chronos','demonking']}[who];
    if(identity){
      l.speaker_en=identity[0];
      if(who==='마부')l.portrait='art/npc/face/npc_rp_extra_5.webp';
      else{delete l.portrait;l.meadowArt=identity[1];}
    }
    return l;
  }
  function trailRiddle(title,question,words,answer,hint,success,done){
    const attempt=()=>{
      let passed=false;
      const lines=[question,hint];
      hint.advanceLabel='다시 도전';
      question.responses=words.map(word=>[word,()=>{
        passed=word===answer;
        lines.splice(1,Infinity,...(passed?success:[hint]));
      }]);
      meadowTalk(title,lines,()=>passed?done():attempt());
    };
    attempt();
  }
  function trailPhase(id,q){
    const order=id==='g2'?['owl','sign','upper','guard','driver']:['bridge','guard','seed','dial'];
    return order.find(key=>!q[key])||'boss';
  }
  function trailScene(id,key,next){
    const l=trailLine,talk=meadowTalk,ask=trailRiddle;
    switch(key){
      case 'owl':return ask('대답만 하는 석상',l('컴플리','V:___ S:this path V:lead M:to the cart?','1:S:이 길이 M:수레까지 V:이어질까?'),
        ['Do','Does','Is'],'Does',l('버벨라','S:“This path” V:is C:singular.|V:Use O:the base form “lead.”','1:S:this path는 C:단수야.|2:O:동사원형 lead를 V:써 봐.'),
        [l('석상','N:Yes.|S:Two paths V:start M:here.|S:Only one V:reaches O:the cart.','1:N:그렇다.|2:S:두 길이 M:여기서 V:시작된다.|3:S:한 길만 O:수레에 V:닿는다.'),
         l('오브','S:I V:hear O:rocks M:below us.|V:Check O:the sign M:at the fork.','1:M:아래에서 O:돌이 떨어지는 소리가 V:들려.|2:M:갈림길의 O:표지판을 V:살펴보자.'),
         l('나','S:The driver V:crossed out O:“safe” M:six times!|S:One word V:is C:missing M:before it.','1:S:마부가 O:‘안전하다’에 M:여섯 번이나 V:줄을 그었어!|2:M:그 앞에 S:단어 하나가 C:빠져 있어.')],next);
      case 'sign':return ask('마부가 여섯 번 그은 줄',l('버벨라','S:The lower path V:is M:___ C:safe.','1:S:아랫길은 C:안전하지 V:___.'),
        ['very','always','not'],'not',l('컴플리','S:Both “very safe” and “always safe” V:sound C:good.|S:He V:was warning O:us!','1:S:‘매우 안전하다’와 ‘항상 안전하다’는 V:둘 다 C:좋은 말이야.|2:O:우리에게 V:경고한 거야!'),
        [l('나','S:The lower path V:is M:not C:safe.|S:The missing word V:is C:back!','1:S:아랫길은 C:안전하지 M:않아.|2:S:사라진 단어가 C:돌아왔어!'),
         l('컴플리','O:Which path V:should S:we V:take?','1:O:어느 길로 S:우리가 V:가야 할까?')],next);
      case 'lower':return talk('벼랑 끝의 바퀴 자국',[
        l('오브','V:Stop!|S:The tracks V:end M:at the cliff!','1:V:멈춰!|2:S:바퀴 자국이 M:절벽에서 V:끊겼어!'),
        l('나','S:The sign V:was C:right.|V:Let’s take O:the upper path.','1:S:표지판이 C:맞았어.|2:O:윗길로 V:가자.')]);
      case 'upper':return talk('메아리 사이의 목소리',[
        l('마부','N:Help!|S:Something V:is pulling O:my cart M:backward!','1:N:살려 주세요!|2:S:뭔가가 O:수레를 M:뒤로 V:끌어당겨요!'),
        l('나','S:That V:is C:the driver!|V:Let’s chase O:that monster M:away.','1:S:저건 C:마부 목소리야!|2:O:저 괴물을 V:쫓아내자.')],next);
      case 'driver':return ask('빨간 리본의 행방',l('나','V:___ S:you V:see O:a red ribbon M:yesterday?','1:M:어제 O:빨간 리본을 V:보셨나요?'),
        ['Did','Do','Does'],'Did',l('컴플리','V:Look at O:“yesterday.”|S:The question V:is M:about the past.','1:O:yesterday를 V:봐.|2:S:과거에 대해 V:묻고 있잖아.'),
        [l('마부','N:Yes!|S:The box V:broke.|S:I V:moved O:the ribbon M:to the flour sack.','1:N:네!|2:S:상자가 V:깨졌어요.|3:S:제가 O:리본을 M:밀가루 포대로 V:옮겨 묶었어요.'),
         l('마부','S:Doubt V:tried to warn O:me.|M:Then S:his voice V:changed.','1:S:다우트가 O:제게 V:경고하려 했어요.|2:M:그런데 S:목소리가 V:바뀌었죠.'),
         l('버벨라','V:Take O:the cart M:home.|S:We V:will find O:Doubt M:at the gate.','1:O:수레를 M:집으로 V:몰고 가세요.|2:S:우리가 M:문 앞에서 O:다우트를 V:찾을게요.')],next);
      case 'bridge':return ask('어제의 다리',l('옥시','M:Yesterday S:a bridge V:___ O:this river.','1:M:어제는 S:다리가 O:이 강을 V:가로질렀어.'),
        ['crosses','crossed','will cross'],'crossed',l('버벨라','S:Yesterday V:is C:over.|V:Turn O:the clock M:back.','1:S:어제는 C:이미 끝난 시간이야.|2:O:시계를 M:뒤로 V:돌려 봐.'),
        [l('옥시','S:I V:can hear O:wooden planks!|V:Cross O:the bridge N:and V:stop O:the monster M:on the far bank.','1:O:나무판자 소리가 V:들려!|2:O:다리를 V:건너서 M:건너편 강둑의 O:괴물을 V:막자.')],next);
      case 'seed':return ask('아직 자라지 않은 나무',l('버벨라','M:In ten years, S:this seed V:___ M:into a tall tree.','1:M:10년 뒤 S:이 씨앗은 M:큰 나무로 V:자랄 거야.'),
        ['grew','will grow','is growing'],'will grow',l('옥시','S:The tree V:is M:in the future.|V:Move O:time M:forward.','1:S:나무는 M:미래에 V:있어.|2:O:시간을 M:앞으로 V:돌려 봐.'),
        [l('오브','S:A golden key V:is falling M:from the branches!','1:S:황금 열쇠가 M:나뭇가지에서 V:떨어져!'),
         l('나','V:Take O:the key M:to the clock.|S:We V:need O:our own time M:back.','1:O:열쇠를 들고 M:시계로 V:가자.|2:S:우리는 O:우리 시간을 M:다시 V:찾아야 해.')],next);
      case 'dial':return ask('오늘로 돌아가는 열쇠',l('나','M:Right now, S:the clock V:___ M:backward.','1:M:바로 지금 S:시계가 M:거꾸로 V:돌고 있어.'),
        ['ran','will run','is running'],'is running',l('옥시','V:Watch O:the hands.|S:What V:is happening M:right now?','1:O:시곗바늘을 V:봐.|2:M:바로 지금 S:무슨 일이 V:일어나고 있지?'),
        [l('버벨라','S:The key V:fits!|S:We V:are M:back in the present.','1:S:열쇠가 V:맞아!|2:S:우린 M:현재로 V:돌아왔어.'),
         l('나','S:The sand V:is still rising.|V:Let’s reach O:Chronos M:before the next bell.','1:S:모래가 V:아직도 올라가고 있어.|2:M:다음 종이 울리기 전에 O:크로노스에게 V:가자.')],next);
      case 'boss':return id==='g2'?talk('자기 질문을 잃은 심문관',[
        l('다우트','S:I V:must ask O:a question.|S:I V:must …|S:I V:cannot remember O:it!','1:S:나는 O:질문을 V:해야 한다.|2:S:나는 V:해야…|3:O:그 질문이 V:기억나지 않아!'),
        l('컴플리','S:That mark V:is stealing O:his words!|V:Break O:the spell!','1:S:저 표식이 O:그의 말을 V:빼앗고 있어!|2:O:주문을 V:깨자!')],next):
        talk('끝나지 않는 생일 전날',[
          l('크로노스','S:I V:can keep O:today M:forever.|S:No one V:will ever grow old.','1:S:나는 O:오늘을 M:영원히 V:지킬 수 있다.|2:S:아무도 V:늙지 않을 거야.'),
          l('나','S:Pasty V:wants to turn C:twelve.|V:Give IO:her DO:tomorrow M:back!','1:S:패스티는 C:열두 살이 V:되고 싶어 해.|2:IO:그 아이에게 DO:내일을 M:다시 V:돌려줘!')],next);
    }
  }
  function trailScenery(body,id,q){
    if(id!=='tn')return;
    const world=body.querySelector('.c2-field-world');
    if(q.bridge)world.append(node('div',undefined,'trail-bridge'));
    if(q.seed)world.append(node('div',undefined,'trail-tree'));
  }
  function trailField(state,changed){
    const id=G.dg.id,info=trailInfo[id],q=SV.sbArc[info.key],l=trailLine;
    const cave=id==='g2',phase=trailPhase(id,q),map=trailMap(id,q);
    const leave=()=>{
      closeDialogueIfOpen();q.position=state.position;
      clearRun();G.c2Meadow=null;
      Object.assign(G,{scr:'dsel',owDungeon:false,owAuto:false});
      saveNow();render();overworldField();
    };
    const body=hubPanel(info.name,leave);
    body.parentElement.classList.add('c2-fullfield','meadow-quest','story-trail');
    body.querySelector('button').textContent='월드맵으로';

    const save=()=>{q.position=state.position;saveNow();saveMeadow(state);};
    const advance=()=>{
      if(phase==='boss'||phase==='guard'){save();beginMeadowFight(state.position,phase==='boss');return;}
      q[phase]=true;save();trailField(state,phase);
    };
    const goals={owl:'부엉이 석상',sign:'갈림길 표지판',upper:'윗길',lower:'아랫길',guard:cave?'수레를 끄는 괴물':'강둑의 괴물',driver:'마부의 수레',bridge:'사라진 다리',seed:'황금 씨앗',dial:'멈춘 시계',boss:info.title};
    const tip=node('p',phase==='upper'?'표지판의 경고를 떠올려 길을 고르세요.':(cave?'':q.dial?'현재 · ':q.seed?'미래 · ':q.bridge?'과거 · ':'현재 · ')+'▸ 버튼으로 목표까지 이동하세요.');
    tip.setAttribute('role','status');body.append(tip);
    const interact=()=>{
      if(phase!=='guard')return trailScene(id,phase,advance);
      meadowTalk(goals.guard,[cave?
        l('오브','S:That rope V:is C:tight!|V:Cut O:it M:before the cart falls!','1:S:밧줄이 C:팽팽해!|2:M:수레가 떨어지기 전에 O:밧줄을 V:끊자!'):
        l('옥시','S:The monster V:is digging up O:a golden seed!|V:Stop O:it!','1:S:괴물이 O:황금 씨앗을 V:파내고 있어!|2:O:저 녀석을 V:막자!')],advance);
    };
    const art=()=>{
      if(phase==='owl')return meadowSprite('owl');
      if(phase==='guard'||phase==='boss')return meadowSprite(G.run[G.ei].mon);
      if(phase==='driver')return node('div',undefined,'sb-cart meadow-loot');
      return node('div',({sign:'!',upper:'↖',bridge:'⏳',seed:'🌱',dial:'🗝️'})[phase],'trail-token');
    };
    const targets=[{id:'town',label:'출구',action:leave},{id:phase,label:goals[phase],art,action:interact}];
    const guide=key=>{
      const b=button('▸ '+goals[key],()=>{
        const select=body.querySelector('select[aria-label="탐험 목적지"]');
        select.value=key;select.dispatchEvent(new Event('change'));
      });
      b.classList.add('c2-field-infobtn','has-news','trail-guide-'+key);body.append(b);
    };
    guide(phase);
    if(phase==='upper'){
      targets.push({id:'lower',label:goals.lower,art:()=>node('div','↘','trail-token'),action:()=>trailScene(id,'lower')});
      guide('lower');
    }
    if(!q.chest&&(!cave||q.sign))targets.push({id:'chest',label:'보물 상자',art:()=>node('div',undefined,'c2-chest-art meadow-loot'),action:()=>{
      if(q.chest)return;
      q.chest=true;SV.cry=(SV.cry||0)+2;save();trailField(state);
      meadowTalk('숨은 보물 · 💎 +2',[l('오브','S:These crystals V:glow M:in my hand!','1:S:수정이 M:내 손에서 V:빛나!')]);
    }});
    window.openChapterField(body,map,lhero(),targets,{position:state.position,onStep(next){state.position=next;return false;}});
    trailScenery(body,id,q);
    if(changed==="seed")body.querySelector(".trail-tree").classList.add("growing");
    if(changed==="bridge")body.querySelector(".trail-bridge").classList.add("building");
    if(!q.intro){
      const intro=()=>{q.intro=true;save();};
      meadowTalk(cave?'끝맺지 못한 질문':'거꾸로 흐르는 강',cave?[
        l('마부','N:Can …|N:Can …|S:My words V:keep disappearing!','1:N:혹시…|2:N:혹시…|3:S:말이 V:자꾸 사라져요!'),
        l('나','S:That voice V:is coming M:from two directions!','1:S:저 목소리가 M:두 방향에서 V:들려!'),
        l('컴플리','S:The stone owl V:only answers O:questions.|V:Let’s ask O:it M:about the cart.','1:S:부엉이 석상은 O:질문에만 V:답해.|2:M:수레에 대해 O:석상에게 V:물어보자.')
      ]:[
        l('오브','S:The water V:is flowing M:uphill!|S:The bridge V:is C:gone!','1:S:물이 M:언덕 위로 V:흘러!|2:S:다리도 C:사라졌어!'),
        l('옥시','S:This stone V:shows O:yesterday’s bridge.|V:Let’s turn O:the clock M:back one day.','1:S:이 돌에 O:어제의 다리가 V:보여.|2:O:시계를 M:하루만 뒤로 V:돌려 보자.')
      ],intro,intro);
    }
  }
  function trailAftermath(id){
    const cave=id==='g2',l=trailLine,finish=()=>closeDialogueIfOpen();
    const body=hubPanel(trailInfo[id].name,finish),q={sign:true,bridge:true,guard:true,seed:true};
    body.parentElement.classList.add('c2-fullfield');
    window.openChapterField(body,trailMap(id,q),lhero(),[],{position:cave?[50,20,3]:[50,10,0]});
    trailScenery(body,id,q);
    meadowTalk(cave?'되찾은 첫 질문':'열두 번째 종소리',cave?[
      l('다우트','V:Is S:the driver C:safe?','1:S:마부는 C:무사한가?'),
      l('나','N:Yes!|S:That V:was C:a question!','1:N:네!|2:S:방금 그거 C:질문이었어요!'),
      l('다우트','S:A hooded man V:stole O:my questions.|V:Take O:the Page of Questions.','1:S:두건을 쓴 남자가 O:내 질문을 V:훔쳤다.|2:O:질문의 페이지를 V:받아라.'),
      l('버벨라','N:Two gold stripes!|S:The torn edge V:matches O:the threads on our label.|V:Let’s take O:the flour M:back to Belle in Tensefield.','1:N:금색 줄 두 개야!|2:S:리본이 찢어진 자리가 O:배송표의 실과 V:딱 맞아.|3:M:텐스필드의 벨에게 O:밀가루를 V:가져다주자.')
    ]:[
      l('크로노스','S:I V:feared O:tomorrow.|S:I V:almost erased O:her birthday.','1:S:나는 O:내일이 V:두려웠다.|2:O:그 아이의 생일을 M:하마터면 V:지워 버릴 뻔했구나.'),
      l('크로노스','V:Take O:the Page of Time.|S:The sand V:is falling M:again.','1:O:시간의 페이지를 V:받아라.|2:S:모래가 M:다시 V:떨어지고 있다.'),
      l('오브','S:That V:was C:the eleventh bell!|V:Let’s hurry M:back to Tensefield M:for Pasty’s birthday!','1:S:방금 C:열한 번째 종소리였어!|2:M:패스티 생일에 맞춰 M:텐스필드로 V:서둘러 돌아가자!')
    ],finish,finish);
  }
  function meadowSprite(key){
    const frame=node('div',undefined,'c2-field-monster meadow-sprite');
    frame.innerHTML=(key==='rabbit'||key==='owl')?petc('','pet:'+key):sp(key,'','MON');
    fill(frame);
    return frame;
  }
  function meadowVoice(who,en,ko){
    const line=sbLine(who,en,ko);
    if(who==='토끼'||who==='비이'){
      line.speaker_en=who==='토끼'?'Rabbit':'Bee';
      line.meadowArt=who==='토끼'?'rabbit':GRMAP.g1.boss.mon;
      delete line.portrait;
    }
    return line;
  }
  function meadowTalk(title,lines,finish,cancel){
    show(title,lines,finish,null,{dock:true,questTitle:title,confirm:true,skip:false,cancel});
  }
  function meadowPuzzle(pair,finish){
    const say=meadowVoice;
    const question=pair?
      say('토끼','S:The two labels V:___ M:under the cart.','1:S:배송표 두 장은 M:수레 밑에 V:___!'):
      say('토끼','S:I V:___ C:a rabbit.','1:S:나는 C:토끼 V:___.');
    const answer=pair?'are':'am';
    const success=pair?[
      say('토끼','S:The two labels V:are M:under the cart!','1:S:배송표 두 장이 M:수레 밑에 V:있어!'),
      say('오브','S:One V:says O:“FLOUR.”|S:The rest V:is C:blank.','1:S:한 장에 O:‘밀가루’라고 V:적혀 있어.|2:S:나머지는 C:빈칸이야.'),
      say('버벨라','S:The ink V:is fading!|V:Let’s find O:Bee M:at the altar.','1:S:잉크가 V:사라지고 있어!|2:M:제단으로 가서 O:비이를 V:찾자.')
    ]:[
      say('토끼','S:I V:am C:a rabbit!|S:I V:remember O:that smell!','1:S:난 C:토끼야!|2:S:나 O:저 냄새가 V:기억나!'),
      say('나','N:Carrots?|S:Ash V:delivered O:carrots M:instead of flour!','1:N:당근?|2:S:애쉬가 M:밀가루 대신 O:당근을 V:배달했잖아!'),
      say('토끼','V:Follow O:the little trail M:to the east.|S:A monster V:is guarding O:the cart.','1:M:동쪽으로 난 O:오솔길을 V:따라가.|2:S:괴물 한 마리가 O:수레를 V:지키고 있어.')
    ];
    const hint=pair?say('컴플리','S:We V:have O:two labels.|V:Think of O:“they.”','1:S:우리에겐 O:배송표가 두 장 V:있어.|2:O:‘they’를 V:떠올려 봐.'):
      say('버벨라','V:Think of O:“I am.”|V:Try M:again.','1:O:‘I am’을 V:떠올려 봐.|2:M:다시 V:해 보자.');
    // Retry in place. A wrong choice never reaches the success callback.
    hint.advanceLabel='다시 도전';
    const ask=()=>{
      let solved=false;
      const lines=[question,hint];
      question.responses=(pair?['is','are','am']:['are','is','am']).map(word=>[word,()=>{
        solved=word===answer;
        lines.splice(lines.indexOf(question)+1,Infinity,...(solved?success:[hint]));
      }]);
      meadowTalk(pair?'수레 밑에 숨은 두 장':'이름표의 빈칸',lines,()=>solved?finish():ask());
    };
    ask();
  }
  function storyMeadow(state){
    const q=SV.sbArc.meadow;
    const say=meadowVoice;
    const leave=()=>{
      closeDialogueIfOpen();
      q.position=state.position;
      clearRun();G.c2Meadow=null;
      Object.assign(G,{scr:'dsel',owDungeon:false,owAuto:false});
      saveNow();render();overworldField();
    };
    const body=hubPanel('비 초원 · 사라진 이름',leave);
    body.parentElement.classList.add('c2-fullfield','meadow-quest');
    body.querySelector('button').textContent='월드맵으로';
    const map=window.chapterFields.meadow;
    const save=()=>{q.position=state.position;saveNow();saveMeadow(state);};
    const redraw=()=>{save();storyMeadow(state);};
    const fight=boss=>{save();beginMeadowFight(state.position,boss);};
    const phase=!q.rabbit?'rabbit':!q.guard?'guard':!q.labels?'cart':'guardian';
    const goals={rabbit:'토끼의 이름표',guard:'수레를 지키는 괴물',cart:'수레 밑 배송표',guardian:'비이의 제단'};
    const tip=node('p','왼쪽 ▸ 버튼을 누르면 목표까지 걸어갑니다.');
    tip.setAttribute('role','status');body.append(tip);
    const points={...map.points,rabbit:[6,12],guard:[13,12],cart:[13,12],chest:[6,5]};
    const targets=[{id:'town',label:'초원 출구',action:leave}];
    const puzzle=pair=>meadowPuzzle(pair,()=>{q[pair?'labels':'rabbit']=true;redraw();});
    if(!q.rabbit)targets.push({id:'rabbit',label:'이름 없는 토끼',art:()=>meadowSprite('rabbit'),action:()=>puzzle(false)});
    if(q.rabbit&&!q.guard)targets.push({id:'guard',label:'수레 앞 괴물',art:()=>meadowSprite(G.run[G.ei].mon),action:()=>{
      meadowTalk('당근 냄새를 따라',[
        say('오브','S:That monster V:is eating O:the last carrot!','1:S:저 괴물이 O:마지막 당근을 V:먹고 있어!'),
        say('나','V:Look M:under the wheel!|V:Let’s save O:the labels!','1:M:바퀴 밑을 V:봐!|2:O:배송표를 V:지키자!')
      ],()=>fight(false));
    }});
    if(q.guard&&!q.labels)targets.push({id:'cart',label:'애쉬의 수레',art:()=>node('div',undefined,'sb-cart meadow-loot'),action:()=>puzzle(true)});
    if(!q.chest)targets.push({id:'chest',label:'폭포 옆 보물',art:()=>node('div',undefined,'c2-chest-art meadow-loot'),action:()=>{
      if(q.chest)return;
      q.chest=true;SV.cry=(SV.cry||0)+2;redraw();
      meadowTalk('폭포 옆 상자 · 💎 +2',[say('오브','N:Two crystals!|S:This carrot V:has O:tiny teeth marks.','1:N:수정 두 개다!|2:S:이 당근엔 O:작은 이빨 자국이 V:있어.')]);
    }});
    targets.push({id:'guardian',label:q.labels?'비이의 제단':'봉인된 제단',art:()=>meadowSprite(GRMAP.g1.boss.mon),action:()=>{
      if(!q.labels){tip.textContent='제단이 잠겨 있어요. 먼저 '+goals[phase]+'부터 확인하세요.';return;}
      meadowTalk('이름을 잊은 수호자',[
        say('비이','S:I V:am C:nobody.|S:You V:are C:nobody, too.','1:S:나는 C:아무도 아니다.|2:S:너희도 C:아무도 아니다.'),
        say('토끼','N:Bee!|S:You V:gave IO:me DO:my name!','1:N:비이!|2:S:네가 IO:나에게 DO:이름을 V:지어 줬잖아!'),
        say('버벨라','V:Look at O:that mark M:on his bark!|S:It V:is draining O:the ink.','1:M:나무껍질에 새겨진 O:저 표식을 V:봐!|2:S:저게 O:잉크를 V:빨아들이고 있어.'),
        say('나','V:Hold on, N:Bee!|S:We V:will break O:the spell!','1:V:조금만 버텨, N:비이!|2:S:우리가 O:주문을 V:깨 줄게!')
      ],()=>fight(true));
    }});
    const guide=button('▸ '+goals[phase],()=>{
      const select=body.querySelector('select[aria-label="탐험 목적지"]');
      select.value=phase;select.dispatchEvent(new Event('change'));
    });
    guide.classList.add('c2-field-infobtn','has-news');body.append(guide);
    window.openChapterField(body,{...map,points,stepMs:155},lhero(),targets,{
      position:state.position,onStep(next){state.position=next;return false;}
    });
    if(!q.intro){
      const intro=()=>{q.intro=true;save();};
      meadowTalk('글자가 사라지는 초원',[
        say('버벨라','S:This sign V:says O:“I am …”|S:The name V:is C:gone.','1:S:표지판에 O:‘나는…’이라고 V:적혀 있어.|2:S:이름이 C:없어.'),
        say('오브','S:That rabbit V:is rubbing O:its name tag.|S:The letters V:are falling M:off!','1:S:저 토끼가 O:이름표를 V:문지르고 있어.|2:S:글자가 M:뚝뚝 V:떨어져!'),
        say('나','V:Let’s help O:the rabbit M:first.|S:It V:may know O:the way to the cart.','1:M:먼저 O:토끼를 V:도와주자.|2:S:토끼가 O:수레로 가는 길을 V:알지도 몰라.')
      ],intro,intro);
    }
  }
  function meadowAftermath(){
    const say=meadowVoice;
    const field=hubPanel('비 초원 · 돌아온 이름',()=>closeDialogueIfOpen());
    field.parentElement.classList.add('c2-fullfield');
    window.openChapterField(field,window.chapterFields.meadow,lhero(),[],{position:[22,5,0]});
    const finish=()=>closeDialogueIfOpen();
    meadowTalk('돌아온 이름',[
      say('비이','S:I V:am C:Bee.|S:I V:am C:the guardian of this meadow!','1:S:나는 C:비이야.|2:S:내가 C:이 초원의 수호자야!'),
      say('토끼','S:My name V:is M:back!|N:Bee, S:your name V:is M:back, M:too!','1:S:내 이름이 M:다시 V:보여!|2:N:비이, S:네 이름도 M:다시 V:보여!'),
      say('비이','S:A man in a hood V:carved O:this mark.|V:Take O:the Page of Identity.','1:S:두건을 쓴 남자가 O:이 표식을 V:새겼어.|2:O:정체성의 페이지를 V:받아 줘.'),
      say('오브','S:The ink V:is coming M:back!|N:Two labels. N:Two addresses.|N:But S:which one V:is C:ours?','1:S:잉크가 M:다시 V:보여!|2:N:배송표 두 장에 주소도 두 개야.|3:N:그런데 S:어느 게 C:우리 거지?'),
      say('버벨라','V:Look M:under the knot.|N:Red threads…|N:And two gold ones!','1:M:매듭 아래를 V:봐.|2:N:빨간 실 몇 가닥이랑…|3:N:금실 두 가닥이야!'),
      say('버벨라','S:The ribbon V:tore.|S:These threads V:stayed M:in the hole in the label.','1:S:리본이 V:찢어지면서|2:S:실 몇 가닥이 M:배송표 구멍에 V:남았어.'),
      say('나','S:Ash V:used O:that ribbon M:only for flour.|S:Which address V:is M:on this label?','1:S:애쉬가 M:밀가루에만 O:그 리본을 V:썼어.|2:M:이 배송표에 S:어느 주소가 V:적혀 있지?'),
      say('오브','N:Question Cave!|V:Let’s show IO:Ash DO:this label M:back in Tensefield.','1:N:퀘스천 동굴!|2:M:텐스필드로 돌아가서 IO:애쉬에게 DO:이 배송표를 V:보여 주자.')
    ],finish,finish);
  }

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
    const resumeTrip=meadowTrips.get(state);
    meadowTrips.delete(state);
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
      position,resumeTrip,
      onStep(next,trip) {
        at=next;
        if (state) state.position=next;
        if (remaining===0 || Math.abs(next[0]-start[0])+Math.abs(next[1]-start[1])<=2) return false;
        if (G.dev&&G.devNoEnc) return false;
        if (state) return --state.steps<=0 && beginMeadowFight(next,false,trip);
        G.c2MeadowSteps=--steps;
        return steps<=0 && beginMeadowFight(next,false,trip);
      },
    });
  }

  function meadowBeforeRender() {
    if(G.rvm||G.owFight||(G.dg?.id!==meadowId&&!firstMeadow()))return false;
    const id=G.dg.id,info=trailInfo[id],openTrail=id==='md'||/^d[1-6]$/.test(id)?branchField:info?trailField:storyMeadow;
    const rpg=G.scr==='rbattle';
    if (!rpg && G.scr!=='battle') return false;
    const source=rpg?G.rp:G.run?.[0];
    if (!source) return false;
    if(!rpg&&firstMeadow()&&!source.c2Meadow&&G.ei===0&&window.chapterFields?.meadow){
      const q=SV.sbArc[info?.key||'meadow'] ||= {};
      // Preserve each guardian's phases and resume only undefeated castle halls.
      if(id==='d6'){
        let phase=0;
        for(const enemy of G.run)if(enemy.boss){
          enemy.c2Hall=castleHalls[Math.floor(phase++/2)]||'boss';
          if(enemy.c2Hall==='boss'){
            enemy.talk=['도망쳐라… 내 팔이 말을 듣지 않는다!','컴플리, 방패를 들어! 또 검이 움직인다!','지금이다! 손목의 검은 가시를 쳐라!'][phase-9];
            enemy.taunt='가시가 더 깊이 파고든다… 다시 한번!';
            enemy.kill=phase===11?'검이… 내 손에서 떨어졌구나. 고맙다, 컴플리.':'';
          }
        }
      }
      G.run=G.run.filter((enemy,i)=>enemy.boss?!(id==='d6'&&q[enemy.c2Hall]):(!q.guard&&i===0));
      if(id==='md'){
        const bosses=G.run.filter(enemy=>enemy.boss);
        bosses.forEach((enemy,i)=>{
          enemy.mname=info.title;
          enemy.talk=i?'사슬이 느슨해졌다! 한 번 더!':'내 발을 묶은 사슬을 겨냥해라!';
          enemy.taunt='종이 다시 울리기 전에 서둘러!';
          enemy.kill=i===bosses.length-1?'이제 내 목소리가 들리느냐?':'';
        });
      }else if(info&&!kingdomRoutes[id]){
        const words=id==='d2'?['My crown feels heavy!','Break the thorn!','I feel stronger!']:id==='d1'?['My roots burn!','The poison spreads!']:id==='g2'?['Where …?','Who …?','What was my question?']:['Stay here forever.','Tomorrow can wait.','I hear the bell!'];
        G.run.filter(e=>e.boss).forEach((enemy,i)=>{
          enemy.mname=info.title;enemy.talk=words[i];enemy.kill=id==='d2'?'The thorn is gone!':id==='d1'?'The roots open!':id==='g2'?'I remember!':'Time flows again.';
          if(id==='tn')enemy.mon='demonking';
        });
      }
      const initial={storyTrail:true,rpg:false,onField:true,lastFight:0,steps:0,
        position:q.position||(info||window.chapterFields.meadow).spawn.slice()};
      G.c2Meadow=G.run[0].c2Meadow=initial;
      G.scr='c2meadow';syncBgm();saveMeadow(initial);openTrail(initial);
      return true;
    }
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
    const hallCleared=id==='d6'&&state.storyTrail&&advanced&&previous?.c2Hall&&previous.c2Hall!=='boss'&&G.run[G.ei]?.c2Hall!==previous.c2Hall;
    if (!state.onField && (!advanced || !previous || (previous.boss&&!hallCleared))) return false;
    if(state.storyTrail){
      if(!firstMeadow())return false;
      const q=SV.sbArc[info?.key||'meadow'] ||= {};
      if(hallCleared){q[previous.c2Hall]=true;q.position=state.position;saveNow();}
      if(advanced&&previous&&!previous.boss){q.guard=true;q.position=state.position;saveNow();}
      state.lastFight=G.ei;state.onField=true;G.scr='c2meadow';
      syncBgm();saveMeadow(state);openTrail(state);return true;
    }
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
    if (!episode || app.querySelector('[data-c2]')||journey()&&G.scr==='clear') return;
    if (G.scr==='town') {
      decorateTown(episode);
      app.querySelector('.twn')?.setAttribute('data-c2','');
    }
    const boss=G.scr==='battle' ? G.run?.[G.ei]?.boss : G.scr==='rbattle' && G.rp?.en?.[G.rp.ei]?.boss;
    if (boss && !G.rvm && !G.run?.[0]?.c2Meadow?.storyTrail && !(episode.id==='g1'&&chapterEvent()?.id==='g1')) {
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
      if(!entry){
        const run=previous.apply(this,arguments);
        if(dungeon.id==='g1'&&chapterEvent()?.id==='g1'&&journey().phase==='out'&&!G.owFight){
          for(const enemy of run)if(enemy.boss)Object.assign(enemy,{
            mon:'forgeimp',mname:'망각의 교단 · 둥지 약탈자',filter:'',
            talk:'그 깃털을 내놔!',taunt:'둥지를 지킬 수 있을까?',kill:'비이가 새끼들을 구해 냈다!'
          });
        }
        return run;
      }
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
    if (!finaleDungeon || registeredCount()!==18||(journey()&&chapterEvent())) return;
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

  // December recordings. Keep independent exploration positions across fights.
  const tracks46=['village46','town_md','town_rp','town_tn','town_rv','world_sw','world_se','world_ne','world_nw','cave','forest','dune','battle1_46','battle2_46','b_castle','b_forest','b_sea','b_dune','b_cave'];
  const positions46={};
  const world46=([x,y]=[19,64])=>'world_'+(y<43?'n':'s')+(x<96?'w':'e');
  const terrain46=id=>{
    if(['d1','d8','g1','tn','rp','pe'].includes(id))return 'forest';
    if(['d2','d3','g2','pc','d10','d11'].includes(id))return 'cave';
    if(['ps','id','rv','rs','pv','ot','d15'].includes(id))return 'sea';
    if(['pf','cp','iv','d13'].includes(id))return 'dune';
    if(['d6','d7','sj','sx','d14','TEMPLE'].includes(id))return 'castle';
    return null;
  };
  function route46(){
    const world=document.querySelector('.c2-world[open]');
    const town=document.querySelector('.c2-fullfield[open]');
    const id=G.scr==='rbattle'?G.rp?.d||G.dg?.id:G.dg?.id;
    const terrain=terrain46(id);
    if(G.scr==='battle'||G.scr==='rbattle'){
      const enemy=G.scr==='rbattle'?G.rp?.en?.[G.rp.ei]:G.run?.[G.ei];
      if(enemy?.boss)return 'battle2_46';
      return terrain?'b_'+terrain:'battle1_46';
    }
    if(world)return world.dataset.fightMusic||world46(G.c2VillagePositions?.world||SV.sbWalkBack||undefined);
    if(town?.dataset.townMusic)return town.dataset.townMusic;
    if(G.scr==='c2meadow')return ({sea:'world_ne',castle:'world_nw',forest:'forest',dune:'dune',cave:'cave'})[terrain]||
      ({md:'town_md',d4:'village46',d5:'cave'})[id]||'forest';
    if(['pvbattle','rdbattle'].includes(G.scr))return 'battle2_46';
    if(G.scr==='ending')return G.endPhase==='dark'?'world_nw':'town_tn';
    if(G.scr==='dsel'&&SV.mode==='story')return world46(G.c2VillagePositions?.world||SV.sbWalkBack||undefined);
    return 'village46';
  }
  syncBgm=function(){
    if(!AU.ctx)return;
    if(!document.hidden&&!AU.muted&&['suspended','interrupted'].includes(AU.ctx.state))
      AU.ctx.resume().catch(()=>{});
    AU.STREAM=tracks46;
    const track=route46();
    const explore=track.startsWith('world_')||G.scr==='c2meadow';
    bgm(track,explore?(positions46[track]||={offset:0}):null);
  };

  const originalRender=render;
  render=function() {
    if ((G.dg?.id===meadowId||trailInfo[G.dg?.id]) && ['clear','rresult','fail'].includes(G.scr)) {
      G.c2Meadow=null;
      G.c2MeadowSteps=null;
    }
    if (dataReady && meadowBeforeRender()) return;
    const result=originalRender.apply(this,arguments);
    decorate();
    if(G.scr==='clear'&&G.clearPaid&&SV.mode==='story'&&G.dg?.id&&!G.owFight&&((G.dg.id==='md'&&regionalReturn('md'))||tnReturning(G.dg.id)||(/^d[1-5]$/.test(G.dg.id)&&SV.sbArc?.stage===Number(G.dg.id[1])&&SV.sbArc.pending))&&G.run?.[0]?.c2Meadow?.storyTrail&&!G.run[0].c2Meadow.celebrated){
      G.run[0].c2Meadow.celebrated=true;
      delete SV.sbArc[trailInfo[G.dg.id]?.key||'meadow'];saveNow();
      if(G.dg.id==='md')modalAftermath();else if(G.dg.id==='d1')woodAftermath();else if(G.dg.id==='d2')slimeAftermath();else if(kingdomRoutes[G.dg.id])kingdomAftermath(G.dg.id);else if(G.dg.id===meadowId)meadowAftermath();else trailAftermath(G.dg.id);
    }
    if (G.scr==='formed' && ((G.dg?.id===meadowId&&G.c2Meadow?.pending&&!G.c2Meadow.rpg)||firstMeadow())) {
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
