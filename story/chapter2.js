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
      [[0,'g1_o0',46,34,46,37],[0,'g1_o1',45,41,45,37,'!'],[2,'curse',46,37,46,37]],
      [[0,'g1_o0',46,37,46,37],[0,'g1_o1',45,37,45,37],[2,'ps_o2',49,43,49,38,'!']],
      [[0,'ps_o1',48,42,48,37],[1,'crate',46,40,46,38,'?'],[2,'tn_o3',45,34,45,37]],
      [[0,'ps_o1',45,40,45,37],[2,'crystal',49,37,49,37],[3,'burst',49,37,49,37,'!']],
      [[0,'g1_o1',45,42,45,37],[1,'cart',46,42,46,37],[3,'g2_o0',49,34,49,38,'!']],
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
    const town={'제빵사 벨':'g1_extra_6','배달원 애쉬':'g1_extra_9','종업원 바질':'g2_extra_5','경비대장 쿠든':'md_o3','패스티':'tn_o1','제빵사 프레스턴':'tn_o0','시계 할아버지 틱':'tn_o2','우체부 윌':'tn_o3','아이':'g1_o1','나무꾼':'g1_o0','녹스':'g2_extra_4','넬':'g2_extra_3','상인':'ps_o1','연금술사':'g2_o0'};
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
    const spots=[[20,24],[34,24],[58,24],[76,24],[21,33],[36,33],[60,33],[75,33],[26,28],[68,28],[40,27],[56,34],[30,22],[46,22],[62,22],[50,34]];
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
    if(marketTrip||tnReturning()||journey()){
      const target=marketTrip||(journey()?regionTarget():'tn_t');
      const guide=button(marketTrip?(target==='cv'?'🛒 카라반으로 걸어가기':'🏘️ 신택스베리로 걸어가기'):journey()?'📜 '+regionGoal():'🏘️ 텐스필드로 걸어가기',()=>{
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
    const key=G.dg?.id===meadowId?'meadow':trailInfo[G.dg?.id]?.key;
    return !!key&&!G.owFight&&!G.rvm&&!isRpgM()&&tnStep()===key;
  }
  // Coordinates are shared by the painted paths, collision grid and story pins.
  const trailInfo={
    g2:{key:'cave',name:'퀘스천 동굴',file:'question-cave',spawn:[4,36,3],boss:'다우트',title:'동굴 심문관 다우트',
      points:{town:[3,37],owl:[15,22],sign:[19,25],upper:[17,15],lower:[31,29],guard:[28,8],driver:[37,9],boss:[51,20],chest:[21,7]}},
    tn:{key:'plain',name:'텐스 평원',file:'tense-plain',spawn:[4,36,3],boss:'크로노스',title:'시간의 수문장 크로노스',
      points:{town:[3,37],bridge:[17,23],guard:[28,23],seed:[36,23],dial:[48,14],boss:[50,9],chest:[10,26]}}
  };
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
      if(who==='마부')l.portrait='art/npc/face/npc_ps_extra_6.webp';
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
    const id=G.dg.id,info=trailInfo[id],openTrail=info?trailField:storyMeadow;
    const rpg=G.scr==='rbattle';
    if (!rpg && G.scr!=='battle') return false;
    const source=rpg?G.rp:G.run?.[0];
    if (!source) return false;
    if(!rpg&&firstMeadow()&&!source.c2Meadow&&G.ei===0&&window.chapterFields?.meadow){
      const q=SV.sbArc[info?.key||'meadow'] ||= {};
      // Keep one guard and all three existing guardian phases.
      G.run=G.run.filter((enemy,i)=>enemy.boss||(!q.guard&&i===0));
      if(info){
        const words=id==='g2'?['Where …?','Who …?','What was my question?']:['Stay here forever.','Tomorrow can wait.','I hear the bell!'];
        G.run.filter(e=>e.boss).forEach((enemy,i)=>{
          enemy.mname=info.title;enemy.talk=words[i];enemy.kill=id==='g2'?'I remember!':'Time flows again.';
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

  const originalRender=render;
  render=function() {
    if ((G.dg?.id===meadowId||trailInfo[G.dg?.id]) && ['clear','rresult','fail'].includes(G.scr)) {
      G.c2Meadow=null;
      G.c2MeadowSteps=null;
    }
    if (dataReady && meadowBeforeRender()) return;
    const result=originalRender.apply(this,arguments);
    decorate();
    if(G.scr==='clear'&&G.clearPaid&&SV.mode==='story'&&G.dg?.id&&!G.owFight&&tnReturning(G.dg.id)&&G.run?.[0]?.c2Meadow?.storyTrail&&!G.run[0].c2Meadow.celebrated){
      G.run[0].c2Meadow.celebrated=true;
      delete SV.sbArc[trailInfo[G.dg.id]?.key||'meadow'];saveNow();
      if(G.dg.id===meadowId)meadowAftermath();else trailAftermath(G.dg.id);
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
