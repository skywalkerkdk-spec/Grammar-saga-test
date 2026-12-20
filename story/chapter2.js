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
        identity.append(node('span',options.questTitle?'퀘스트 대화':'일반 대화','c2-talk-label'));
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
      ["아이","S:Dad|V:tied|O:that red ribbon|M:on the cart|M:for me.","3:O:저 빨간 리본,|1:S:아빠가|5:M:저 보라고|4:M:수레에|2:V:묶어 준 거예요."],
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
      ["녹스","S:That’s C:the seal of|C:the Dark Knight’s castle.","2:C:다크나이트 성의|1:C:인장이군."],
      ["오브","N:So|S:the Dark Knight|V:sent O:it?","1:N:그럼|2:S:다크나이트가|3:V:보낸 거야?"],
      ["버벨라","V:Wait.|S:Who|M:actually V:signed|O:the note?","1:V:잠시만요.|4:O:쪽지에|3:M:직접 V:서명한|2:S:사람이 누구죠?"],
      ["연금술사","N:Nobody.|S:It M:just V:says,|V:“Open M:before the festival.”","1:N:아무도요.|3:M:‘축제 전에 V:열 것’이라고만|2:V:적혀 있어요."],
      ["인디","S:Someone V:cut O:names M:out of a whole ledger.|S:A missing signature|V:matters.","1:M:장부에서 O:이름만 V:골라 오린 S:자가 V:있었어.|2:S:서명이 없다는 게|3:V:마음에 걸려."],
      ["디렉","S:Even a chest|V:knows|O:a label can be wrong.","1:S:상자인 저도|3:O:이름표가 틀릴 수 있다는 건|2:V:알아요."],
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
      ["버벨라","V:Look at O:the date.|S:His seal V:was stolen|M:the night before the festival.","1:O:날짜를 V:보세요.|3:M:축제 전날 밤에|2:S:그의 인장을 V:도둑맞았어요."],
      ["나","M:Before S:he V:fell,|S:he V:told IO:me DO:one thing.","1:M:쓰러지기 직전에|2:S:그가 DO:한마디 V:했어요."],
      ["다크나이트","S:The Order of Oblivion V:used O:me.|V:Find O:the letter S:I M:never V:sent.|S:It V:bears O:my seal.","1:S:망각의 교단이 O:나를 V:이용했다.|2:S:내가 M:한 번도 V:보내지 않은 O:편지를 V:찾아라.|3:M:거기 S:내 인장이 V:찍혀 있다."],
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
3 S:The sign V:says O:“You must cross.” / S:표지판에 O:‘반드시 건너시오’라고 V:쓰여 있어요.
1 S:Two beams V:are C:broken! / S:들보 두 개가 C:부러졌어요!
나 S:Will V:was C:right. S:The word “not” V:is C:gone. / S:윌이 C:옳았어. S:not이 C:없어졌어.
?표지판을 가린다~건너편에 신호한다
인디 S:My coat V:covers O:the sign. / S:내 외투로 O:표지판을 V:가렸어.
버벨라 S:The children V:see O:our flag. S:They V:have stopped. / S:아이들이 O:깃발을 V:봤어. S:다들 V:멈췄어.
3 S:Every order V:comes M:from the bell in Modal Valley. / S:모든 명령이 M:모달 계곡의 종에서 V:나와요.
나 V:Guard O:the bridge. S:We V:will silence O:the bell. / O:다리를 V:지켜 주세요. S:우리가 O:종을 V:멈출게요.
+
2 S:You V:must not cross! N:Oh, S:I V:can say O:it! / V:건너면 안 돼요! N:와, S:제가 O:그 말을 V:할 수 있어요!
3 S:Mustar V:released O:the warning. S:Everyone V:is C:safe. / S:머스타가 O:경고를 V:풀어 줬군요. S:모두 C:무사해요.
@md pf 0 십 년째 도착하는 편지
0 S:This letter V:came M:across the bridge. S:I V:get O:it M:every morning. / S:이 편지는 M:다리 건너에서 V:왔단다. M:매일 아침 O:같은 걸 V:받아.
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
1 S:Our guest V:brought O:two sketches from Participle Canyon. / S:손님이 O:파티서플 협곡 그림 두 장을 V:가져왔어요.
컴플리 S:One V:shows O:falling rocks. S:The other V:shows O:fallen rocks. / S:한 장엔 O:떨어지는 바위가 V:보여. S:다른 장엔 O:이미 떨어진 바위가 V:있어.
1 S:My crew V:is working M:below that cliff! / S:우리 작업반이 M:그 절벽 아래에서 V:일하고 있어요!
?그림 속 먼지를 본다~협곡의 메아리를 듣는다
옥시 S:Dust V:is rising M:behind the workers. / S:먼지가 M:인부들 뒤에서 V:일고 있어.
오브 S:I V:hear O:rocks OC:hitting the ground! / O:돌이 OC:땅에 부딪히는 소리가 V:들려!
나 S:The rocks V:are still falling. V:Take O:the lower path! / S:바위가 V:아직 떨어지고 있어. O:아랫길로 V:가자!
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
옥시 S:A red thread V:hangs M:on a thorn. / S:빨간 실이 M:가시에 V:걸려 있어.
버벨라 S:A small voice V:answers M:from the trees. / S:작은 목소리가 M:나무 사이에서 V:답해.
0 S:That trail V:leads M:into Relative Forest. V:Follow O:the red markers. / S:그 길이 M:렐러티브 숲으로 V:이어져요. O:빨간 표식을 V:따라가세요.
+
0 S:You V:found O:her! S:She V:will not let go of O:my hand. / O:아이를 V:찾았군요! S:아이가 O:제 손을 V:놓지 않네요.
3 S:Her cape V:has O:a black handprint. / S:망토에 O:검은 손자국이 V:있어요.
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
컴플리 S:Nobody V:said O:Done took the cup. / S:아무도 O:던이 잔을 가져갔다고 V:말하지 않았어.
?계단 아래를 살핀다~목격자의 위치를 확인한다
나 S:The tracks V:end M:at the water. / S:발자국이 M:물가에서 V:끝나.
버벨라 S:The witness V:could only see O:a reflection. / S:목격자는 O:물에 비친 모습만 V:볼 수 있었어.
3 S:Something V:is shining M:under the lake gate. / S:뭔가 M:호수 관문 밑에서 V:빛나요.
+
2 S:The cup V:was carried away M:by the current. N:Done, S:I V:am C:sorry. / S:잔은 M:물살에 V:떠내려갔군요. N:던, C:미안해요.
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
디렉 S:It V:fits O:the sketch from the canyon! / S:그게 O:협곡에서 가져온 그림에 V:딱 맞아!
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
나 S:We V:have O:all eighteen pages. V:Open O:the sanctuary! / S:우리는 O:열여덟 페이지를 모두 V:모았어. O:성역을 V:열자!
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
    if(npc)line.speaker_en=npc.name_en;
    if(npc)line.portrait='art/npc/face/npc_'+e.town+'_o'+who+'.webp';
    return line;
  }
  // The selected clue is acknowledged after the walk back, including after a reload.
  const regionEcho={
    md:['2 S:The children V:made IO:you DO:a new coat. / S:아이들이 IO:당신에게 DO:새 외투를 V:만들어 줬어요.',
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
    if(i>=4)notes.push('배송표 · 밀가루는 퀘스천 동굴에 있다. 마부의 경고에서 not이 사라졌다.');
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
        say('배달원 애쉬','S:My cart V:is M:still there.|S:The rain V:washed O:both labels M:off the boxes.','1:S:제 수레도 M:아직 거기 V:있어요.|2:S:비에 O:상자 배송표가 둘 다 V:떨어졌어요.'),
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
        say('배달원 애쉬','S:The flour box V:has O:a red ribbon.|S:It V:is M:on his cart.','1:S:밀가루 상자에는 O:빨간 리본이 V:달렸어요.|2:M:그 마부의 수레에 V:있어요.'),
        say('버벨라','V:Look at O:his note.|N:There V:is S:a gap M:before “safe.”|S:He V:wrote O:“not”!','1:O:쪽지를 V:봐.|2:M:‘안전하다’ 앞에 S:빈칸이 V:있어.|3:O:‘아니다’라고 V:썼던 거야!'),
        say('컴플리','S:The driver V:needs O:help.|S:Doubt V:is C:the inquisitor of Question Cave.|S:His spell V:has taken O:our questions and our “not.”','1:S:마부는 O:도움이 V:필요해.|2:S:다우트는 C:퀘스천 동굴에서 질문을 던지는 심문관이야.|3:S:그의 주문이 O:질문과 부정어를 V:빼앗았어.'),
        say('나','V:Stop O:the next cart!|S:We V:will go M:into Question Cave on foot.','1:O:다음 수레를 V:막아 주세요!|2:S:우리는 M:걸어서 퀘스천 동굴에 V:들어갈게요.'),
      ];
      const tail=lines.slice(5);
      const insert=line=>()=>lines.splice(5,lines.length-5,line,...tail);
      lines[4].responses=[
        ['포장을 그려 달라고 한다',insert(say('나','N:Ash, V:draw O:the box.|N:A red ribbon!','1:N:애쉬, O:상자를 V:그려 주세요.|2:N:빨간 리본이네!'))],
        ['일행과 단서를 맞춰 본다',insert(say('옥시','S:A red thread V:is stuck M:to the label.|S:It V:matches O:this ribbon.','1:S:빨간 실이 M:배송표에 V:붙어 있어.|2:O:이 리본과 S:색이 C:같아.'))]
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
        say('배달원 애쉬','S:The ribbon V:is M:back on the box!|S:I M:just V:tied O:it M:to the chair!','1:S:리본이 M:다시 상자에 V:달려 있어요!|2:M:방금 의자에 V:묶었는데요!'),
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
    const townReturn=SV.mode==='story'&&[1,2].includes(SV.sbArc?.stage)&&SV.sbArc.pending;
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
      const portrait=node('div',undefined,'c2-field-monster');
      portrait.innerHTML=sp(monster,'','MON');
      fill(portrait);
      if (variant[1]) portrait.style.filter=variant[1];
      panel.append(portrait,node('b','⚔️ '+name+'이(가) 나타났다!'),node('span',item.s.replace(/____/g,'＿＿＿')));
      const done=button('계속 걷기',()=>{panel.replaceChildren();delete panel.dataset.answer;resume?.();});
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
    if(G.dg?.id==='d1'||G.dg?.id==='d2')return SV.mode==='story'&&!G.owFight&&!G.rvm&&!isRpgM()&&!devFree()&&SV.sbArc?.stage===(G.dg.id==='d1'?0:1)&&!SV.sbArc.pending;
    const key=G.dg?.id===meadowId?'meadow':trailInfo[G.dg?.id]?.key;
    return !!key&&!G.owFight&&!G.rvm&&!isRpgM()&&tnStep()===key;
  }
  // Coordinates are shared by the painted paths, collision grid and story pins.
  const trailInfo={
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
    if(q.guard)return '북쪽 왕좌에서 슬라임 킹을 만나세요';
    if(q.open)return '북쪽 왕좌로 가서 슬라임 떼를 막으세요';
    if(q.spring&&q.sample)return '동쪽 물레방아에서 깨끗한 물길을 여세요';
    if(q.spring)return '초록 물가에서 방패에 남는 흔적을 확인하세요';
    if(q.sample)return '북서쪽 폭포에서 맑은 물과 비교하세요';
    return '북서쪽 폭포와 초록 물가에서 단서를 찾으세요';
  }
  function slimeInspect(q,k){
    if(k==='throne')return q.guard?'왕과 대화':q.open?'슬라임 떼':'왕좌 살피기';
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
      if(q.open)return talk('돌아가는 물레방아',[l('나','S:The channel V:is C:open.|V:Follow O:the water M:north.','1:S:수로가 V:열렸어.|2:O:물길을 V:따라 M:북쪽으로 가자.')],redraw);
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
         l('나','S:More slime V:is coming M:from the northern throne!|V:Let’s stop O:it M:there.','1:M:북쪽 왕좌에서 S:점액이 더 V:흘러와!|2:M:거기서 V:막자.')],mark('open'));
    }
    if(k==='throne'){
      if(!q.open)return talk('넘치는 왕좌',[
        l('컴플리','S:The current V:is C:too strong!|V:Try O:the waterwheel M:in the east.','1:S:물살이 C:너무 세!|2:M:동쪽 O:물레방아를 V:살펴보자.')
      ],redraw);
      return talk(q.guard?'초록빛 왕관':'왕좌를 감싼 슬라임',q.guard?[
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
    const map=slimeMap();
    window.openChapterField(body,map,lhero(),[],{position:map.points.throne});
    meadowTalk('왕이 지키던 샘',[
      l('슬라임 킹','S:My head V:feels C:light!|S:That thorn V:made O:my slime OC:poisonous.','1:S:머리가 C:가벼워졌어!|2:S:그 가시가 O:내 점액에 OC:독이 V:생기게 했어.'),
      l('버벨라','S:The slime V:is gone.|S:Only the crystals V:glow M:now.','1:S:점액이 V:사라졌어.|2:M:이젠 S:수정만 V:빛나고 있어.'),
      l('컴플리','S:My shield V:is C:clean.|N:What about the woodcutter’s hand?','1:S:방패는 C:깨끗해졌어.|2:N:나무꾼 아저씨의 손은 어떨까?'),
      l('나','V:Let’s go M:back to Syntaxbury.|V:Let’s find O:the woodcutter M:at the gate.','1:M:신택스베리로 V:돌아가자.|2:M:성문에서 O:나무꾼 아저씨를 V:찾아보자.')
    ],finish,finish);
  }
  function woodMap(q){
    if(window.fieldPreviews)window.fieldPreviews['story/maps/quiet-wood.webp']||='data:image/webp;base64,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';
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
  function branchField(state){
    const cave=G.dg.id==='d2',info=trailInfo[G.dg.id];
    const q=SV.sbArc[info.key],sites=cave?slimeSites:woodSites,map=cave?slimeMap():woodMap(q),l=woodLine;
    q.seen||={};q.at||='exit';
    const save=()=>{q.position=state.position;saveNow();saveMeadow(state);};
    const leave=()=>{
      closeDialogueIfOpen();q.position=state.position;clearRun();G.c2Meadow=null;
      Object.assign(G,{scr:'dsel',owDungeon:false,owAuto:false});saveNow();render();overworldField();
    };
    const body=hubPanel(info.name,leave);
    body.parentElement.classList.add('c2-fullfield','meadow-quest','story-trail','wood-quest');
    body.querySelector('button').textContent=cave?'동굴 나가기':'숲 나가기';

    const tip=node('p','');tip.setAttribute('role','status');body.append(tip);
    const seen=key=>q.seen[key],name=k=>sites[k][2];
    const objective=()=>cave?slimeObjective(q):q.guard?'수호목의 뿌리에서 독을 떼어 내세요':q.hut||q.saw?'북쪽의 커다란 버드나무를 찾으세요':'서쪽 오두막이나 동쪽 개울 끝에서 흔적을 찾으세요';
    const inspect=k=>{
      if(cave)return slimeInspect(q,k);
      if(k==='willow'&&!q.saw&&!q.hut)return '잠긴 뿌리';
      if(k==='willow')return q.guard?'수호목과 대화':'뿌리 위 괴물';
      if(k==='vines'&&!q.cut)return q.saw?'덩굴 자르기':'막힌 덩굴';
      if(k==='saw'&&!q.saw)return '반짝이는 물건';
      if(k==='hut'&&!q.hut)return '기록 읽기';
      if(k==='chest'&&!q.chest)return '상자 열기';
      return '';
    };
    const track=k=>{
      if(q.at!==k){q.from=q.at;q.at=k;}
      q.seen[k]=true;
    };
    const redraw=()=>{save();branchField(state);};
    function visit(k){
      track(k);save();update();
      if(k==='exit')return leave();
      if(cave){
        if(inspect(k))return slimeVisit(k,q,redraw,()=>{save();beginMeadowFight(state.position,!!q.guard);});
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
        woodpile:'가느다란 버들가지에 수레와 같은 빨간 실이 걸려 있다. 남쪽의 오두막을 살펴보자.',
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
      if(id==='vines'&&!q.cut)t.art=()=>node('div','🌿','trail-token');
      if(id==='throne')t.art=()=>meadowSprite(q.open?G.run[G.ei].mon:'slimeking');
      if(cave&&['spring','sample','wheel'].includes(id))t.art=()=>node('div',({spring:'💧',sample:'🛡️',wheel:'⚙️'})[id],'trail-token');
      if(id==='willow')t.art=()=>meadowSprite(q.guard?'treant':G.run[G.ei].mon);
      if(id==='chest'&&!q.chest)t.art=()=>node('div',undefined,'c2-chest-art meadow-loot');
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
    const guide=button(cave?'동굴 지도':'숲 지도',()=>{journal.hidden=!journal.hidden;if(!journal.hidden)drawJournal();});
    guide.classList.add('c2-field-infobtn');body.append(guide);
    const bar=node('div',undefined,'wood-actions');body.append(bar);
    const go=k=>{journal.hidden=true;select.value=k;select.dispatchEvent(new Event('change'));};
    function drawJournal(){
      journal.replaceChildren(node('strong',info.name+' · '+name(q.at)),button('닫기',()=>{journal.hidden=true;}));
      const chart=node('div',undefined,'wood-chart');
      chart.style.backgroundImage=world.style.backgroundImage;
      const near=map.links[q.at];
      for(const k of keys){
        if(!seen(k)&&!near.includes(k))continue;
        const [x,y]=sites[k],here=k===q.at;
        const dot=node('i',here?'◆':seen(k)?'●':'○',here?'here':'');
        dot.style.left=x/15.36+'%';dot.style.top=y/10.24+'%';dot.title=name(k);chart.append(dot);
      }
      journal.append(chart,node('p','◆ 현재 위치　● 지난 길　○ 갈 수 있는 길'),node('b',objective()),
        node('p',(cave?[q.spring?'맑은 폭포':'',q.sample?'끈적한 점액':'',q.open?'수문 개방':'',q.chest?'수정 두 개':'']:[q.hut?'새의 기록':'',q.saw?'작은 톱':'',q.cut?'지름길 개방':'',q.chest?'수정 두 개':'']).filter(Boolean).join(' · ')||'발견한 단서가 여기에 기록됩니다.'));
      const list=node('div',undefined,'wood-list');
      for(const k of near)list.append(button(direction(k)+' '+name(k),()=>go(k)));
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
      if(at==='exit')bar.append(button(cave?'동굴 안으로 ▸':'숲 안으로 ▸',()=>go('start')));
      for(const k of near){
        const label=direction(k)+' '+name(k)+(seen(k)?' ✓':'');
        select.add(new Option(label,k));
      }
      if(act)select.add(new Option(act,at));
      const back=near.length===1?near[0]:null;
      if(back&&at!=='exit')bar.append(button('↩ '+name(back),()=>go(back)));
      pins.forEach((pin,i)=>{
        const k=keys[i],allowed=near.includes(k)||k===at;
        pin.classList.toggle('wood-away',!allowed);
        pin.classList.toggle('wood-past',!!seen(k)&&!inspect(k));
        pin.disabled=!allowed;
      });
      tip.textContent=at==='exit'?(cave?'물길 양쪽을 조사하세요.':'세 갈래 길에서 방향을 선택하세요.'):act?name(at)+' · '+act:objective();
      if(!journal.hidden)drawJournal();
    }
    track(q.at);update();
    if(!q.intro&&cave)slimeVisit('intro',q,redraw);
    else if(!q.intro)woodEvent('intro',q,()=>{q.intro=true;save();});
  }
  function woodAftermath(){
    const finish=()=>closeDialogueIfOpen(),l=woodLine;
    const body=hubPanel('고요한 숲 · 열린 뿌리',finish);
    body.parentElement.classList.add('c2-fullfield');
    window.openChapterField(body,woodMap({cut:true}),lhero(),[],{position:[78,19,3]});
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
        [l('마부','N:Yes!|S:I V:tied O:it M:to the flour sack.|S:The cart V:is C:safe M:now!','1:N:네!|2:S:제가 O:그걸 M:밀가루 포대에 V:묶었어요.|3:S:수레도 M:이제 C:안전해요!'),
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
      l('버벨라','S:The red ribbon V:is M:still on the sack.|V:Let’s take O:the flour M:back to Belle in Tensefield.','1:S:빨간 리본이 M:아직 포대에 V:있어.|2:M:텐스필드의 벨에게 O:밀가루를 V:가져다주자.')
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
      say('오브','S:The ink V:is coming M:back!|S:The flour V:went M:to Question Cave!','1:S:잉크가 M:다시 V:나타나!|2:S:밀가루는 M:퀘스천 동굴로 V:갔어!'),
      say('버벨라','V:Look at O:this red thread.|V:Let’s go M:back to Tensefield N:and V:show IO:Ash DO:the label.','1:O:이 빨간 실을 V:봐.|2:M:텐스필드로 돌아가 IO:애쉬에게 DO:배송표를 V:보여 주자.')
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
    const id=G.dg.id,info=trailInfo[id],openTrail=(id==='d1'||id==='d2')?branchField:info?trailField:storyMeadow;
    const rpg=G.scr==='rbattle';
    if (!rpg && G.scr!=='battle') return false;
    const source=rpg?G.rp:G.run?.[0];
    if (!source) return false;
    if(!rpg&&firstMeadow()&&!source.c2Meadow&&G.ei===0&&window.chapterFields?.meadow){
      const q=SV.sbArc[info?.key||'meadow'] ||= {};
      // Keep one guard and all three existing guardian phases.
      G.run=G.run.filter((enemy,i)=>enemy.boss||(!q.guard&&i===0));
      if(info){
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
    if (!state.onField && (!advanced || !previous || previous.boss)) return false;
    if(state.storyTrail){
      if(!firstMeadow())return false;
      const q=SV.sbArc[info?.key||'meadow'] ||= {};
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

  // Keep the field tracks in the existing Web Audio cache across battle transitions.
  const fieldMusic={offset:0};
  const baseSyncBgm=syncBgm;
  syncBgm=function(){
    if(typeof SV==='undefined'||SV?.mode!=='story'||!AU.ctx||document.querySelector('.sb-start'))
      return baseSyncBgm();
    const world=document.querySelector('.c2-world[open]');
    const village=['clear','c2meadow','town','dsel','party','formed'].includes(G.scr)||
      document.querySelector('.c2-fullfield[open]');
    if(!world&&!village)return baseSyncBgm();
    if(!document.hidden&&!AU.muted&&['suspended','interrupted'].includes(AU.ctx.state))
      AU.ctx.resume().catch(()=>{});
    bgm('village',fieldMusic);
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
    if(G.scr==='clear'&&G.clearPaid&&SV.mode==='story'&&G.dg?.id&&!G.owFight&&(tnReturning(G.dg.id)||((G.dg.id==='d1'||G.dg.id==='d2')&&SV.sbArc?.stage===Number(G.dg.id[1])&&SV.sbArc.pending))&&G.run?.[0]?.c2Meadow?.storyTrail&&!G.run[0].c2Meadow.celebrated){
      G.run[0].c2Meadow.celebrated=true;
      delete SV.sbArc[trailInfo[G.dg.id]?.key||'meadow'];saveNow();
      if(G.dg.id==='d1')woodAftermath();else if(G.dg.id==='d2')slimeAftermath();else if(G.dg.id===meadowId)meadowAftermath();else trailAftermath(G.dg.id);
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
