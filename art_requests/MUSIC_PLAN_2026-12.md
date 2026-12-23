# Grammar Saga 음악 새로 만들기 계획 (2026-12)

기존 곡은 수노 **무료 플랜**으로 만들어 상업 이용이 안 되므로 전부 새로 만듭니다.
(무료 플랜 곡은 비상업 용도만 가능하고, 나중에 유료로 바꿔도 소급되지 않습니다.)
**유료 플랜(또는 상업 이용 가능한 도구)에서 새로 만들고, 다운로드는 유료 구독 중에 받으세요.**

## 공통 규칙
- 템포(BPM)는 프롬프트에 이미 넣었습니다. 수노는 대체로 따르지만 정확하지는 않습니다.
- **곡 길이는 수노가 정합니다. 프롬프트에 "약 4분"을 넣어 두었지만 수노가 2분으로 끝내도 괜찮습니다.** 표의 길이는 목표일 뿐이니 신경 쓰지 않으셔도 됩니다. 제가 처음과 끝을 이어 붙여 반복 재생되게 만듭니다. 너무 길면 제가 잘라서 루프로 이어 붙이고, 짧으면 수노의 Extend로 늘리거나 그대로 쓰겠습니다.
- 곡 끝이 갑자기 끊기거나 페이드아웃돼도 괜찮습니다. 제가 처리합니다.
- 보컬 없음 (instrumental). 영어 학습 화면에서 가사가 거슬립니다.
- 악기 팔레트: 마을·필드·컷신은 오케스트라 + 하프·리코더·플루트 같은 판타지 RPG 사운드, **전투·보스곡은 오케스트라가 깔린 심포닉 메탈**(디스토션 기타, 더블 베이스 드럼). 보컬·고함은 없습니다.
- 필드/마을/컷신: 루프가 자연스럽게 이어지는 곡. 전투/보스: 시작부터 강하게.
- 길이: 마을·필드 2~3분, 전투 2.5~3.5분, 보스 3~3.5분, 컷신 40~60초.
- 파일명은 아래 표 그대로 `bgm_이름.mp3`로 저장 (게임이 이 이름으로 불러옵니다).
- 아래 프롬프트는 공통 문구까지 포함된 완성본입니다. 그대로 복사해서 쓰세요.

## P1. 필수 9곡 (지금 쓰는 곡 교체, 코드 수정 없음)
| 파일명 | 쓰이는 곳 | 길이 | 분위기 | 프롬프트  |
|---|---|---|---|---|
| bgm_main.mp3 | 타이틀·메뉴 | 3분+ | 웅장하고 설레는 모험의 시작 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 100 BPM, heroic and hopeful title theme, building from soft strings to full orchestra, sense of grand adventure` |
| bgm_village.mp3 | 마을·마을 필드 | 2~3분 | 따뜻하고 경쾌한 마을 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 110 BPM, warm peaceful medieval village, light acoustic guitar, recorder and strings, cheerful folk dance feel, relaxed` |
| bgm_battle.mp3 | 던전 전투 1 | 2.5~3분 | 용감하게 돌격 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 150 BPM, heroic battle charge, driving strings and brass, fast tempo, determined and exciting` |
| bgm_battle1.mp3 | 던전 전투 2 | 3분+ | 비장한 대치 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 135 BPM, intense epic battle, dramatic choir-less orchestra, pounding taiko drums, tense and powerful` |
| bgm_battle2.mp3 | 던전 전투 3 | 3분 | 몰아치는 접전 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 165 BPM, fast aggressive combat, staccato strings, urgent brass stabs, high energy` |
| bgm_boss.mp3 | 보스 1 | 3.5분 | 위압적인 보스 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 140 BPM, epic boss battle, heavy low brass and strings, ominous and powerful, climactic` |
| bgm_boss0.mp3 | 보스 2 | 3분 | 최후의 문 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 120 BPM, dark epic final-door boss theme, pipe organ and low strings, dramatic crescendos` |
| bgm_ending.mp3 | 엔딩 | 40~90초 | 벅찬 감동 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 80 BPM, emotional triumphant ending, warm strings and piano, bittersweet then hopeful` |
| bgm_dark.mp3 | 어두운 엔딩 단계 | 50~90초 | 불길한 정적 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 60 BPM, dark ominous ambient, low drones, sparse piano, unsettling, slow` |

## P2. 최종 보스 (코드 연결은 제가 합니다)
| 파일명 | 쓰이는 곳 | 길이 | 프롬프트 |
|---|---|---|---|
| bgm_miscom.mp3 | 미스콤(오해의 신) 최종 전투 | 3.5분 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 150 BPM, final boss, god of misunderstanding, distorted and dissonant brass, twisted music-box melody turning heroic, tragic epic, climactic` |
| bgm_dk.mp3 | 다크나이트(DK) 전투 | 3분 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 110 BPM, dark knight duel, cold and noble, solemn low strings with sharp percussion, honorable rival fight` |

## P3. 오관 아지트 (5곳 공용 + 전투)
| 파일명 | 쓰이는 곳 | 길이 | 프롬프트 |
|---|---|---|---|
| bgm_lair.mp3 | 아지트 안 (탐색·대화) | 2분 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 90 BPM, secret cult hideout, tense and mysterious, whispering strings, low drums, suspenseful` |
| bgm_lair_battle.mp3 | 아지트 전투 | 3분 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 140 BPM, cult officer battle, aggressive dark orchestral, ritual percussion, relentless` |

## P4. 마을 7곳 (마을마다 악기만 다르게, 각 2분 루프)

| 파일명 | 마을 | 프롬프트 |
|---|---|---|
| bgm_town_tn.mp3 | 텐스필드 (시제, 고향 느낌) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 85 BPM, quiet countryside hometown, gentle acoustic guitar and clarinet, nostalgic, warm sunset` |
| bgm_town_md.mp3 | 모달베일 (조동사) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 90 BPM, misty valley town, flute and soft strings, mysterious but friendly` |
| bgm_town_rp.mp3 | 렐라우드 (관계사) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 115 BPM, forest village, lute and recorder, light curious bouncy folk` |
| bgm_town_ps.mp3 | 패시브 레이크 (수동태, 호수) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 80 BPM, lakeside town, harp arpeggios and soft piano, calm and shimmering` |
| bgm_town_rv.mp3 | 웨어포트 (항구) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 120 BPM, harbor port town, accordion and fiddle, sea shanty feel, lively` |
| bgm_town_sj.mp3 | 이프헤이븐 (가정법) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 85 BPM, dreamy haven town, celesta and strings, hopeful what-if wonder` |
| bgm_town_cp.mp3 | 컴페어 힐스 (비교, 언덕) | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 100 BPM, windy hills town, open fifths strings and pan flute, expansive and bright` |

## P5. 컷신 3곡 (40~60초, 루프 없이 자연스럽게 끝나도 됨)
| 파일명 | 쓰이는 곳 | 프롬프트 |
|---|---|---|
| bgm_cut_calm.mp3 | 평화로운 대화 장면 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 80 BPM, gentle calm dialogue scene, soft piano and strings, warm` |
| bgm_cut_tense.mp3 | 긴장·위기 장면 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 70 BPM, tense suspense scene, low strings tremolo, creeping dread` |
| bgm_cut_farewell.mp3 | 이별·감동 장면 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 65 BPM, emotional farewell scene, solo cello and piano, tender and moving` |

## P6. 지역 5종 전투곡 = 5곡 (필드곡은 P8-1 월드맵 4구역 곡이 대신하므로 만들지 않습니다)
던전을 하나씩 만들지 않고 환경별로 묶습니다. 전투곡은 P1 전투 3곡에 더해 풀로 돌립니다.
| 환경 | 해당 던전 예 | 파일명 | 프롬프트 |
|---|---|---|---|
| 숲·평원 | 고요한 숲, 비 초원, 텐스 평원, 렐러티브 숲, 코저티브 숲 | bgm_b_forest.mp3 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 140 BPM, deep forest / meadow, woodwinds and strings, battle version, intense and driving` |
| 동굴·협곡 | 슬라임 동굴, 퀘스천 동굴, 파티서플 협곡 | bgm_b_cave.mp3 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 130 BPM, underground cave, echoing percussion, low drones, battle version, intense and driving` |
| 호수·항구·섬 | 패시브 호수, 이디엄·화법·관계부사 항구, 속담 섬 | bgm_b_sea.mp3 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 145 BPM, lake and harbor, flowing harp and strings, sea breeze, battle version, intense and driving` |
| 사막·언덕·고원 | 퍼펙트 사막, 컴패러티브 언덕, 버벌 고원 | bgm_b_dune.mp3 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 135 BPM, desert and highland, oud and percussion, wide open, battle version, intense and driving` |
| 성·신전 | DK성, 인버전 성, 서브정티브 성채, 인피니티브 신전 | bgm_b_castle.mp3 | `Instrumental symphonic power metal game battle music, heavy distorted electric guitars with fast riffs and guitar solos, double bass drums, orchestral strings and brass layered on top, no vocals, no screaming, seamless loop, around 4 minutes long, around 140 BPM, ancient castle and temple, organ, choir-less strings, battle version, intense and driving` |

## P7. 짧은 효과 음악 (3~12초, 루프 없음)
기존 합성 효과음(fanfare 등)과 별개로, 분위기를 살리는 자리에만 씁니다. (루프 없는 짧은 곡용 문구가 이미 들어 있습니다.)
| 파일명 | 쓰이는 곳 | 길이 | 프롬프트 |
|---|---|---|---|
| jg_dk_twist.mp3 | **다크나이트가 도와주는 장면 등장 순간 (반전)** | 8~15초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, dramatic plot twist reveal sting, sudden silence then rising brass and strings hit, ominous turning heroic, a dark ally revealed` |
| jg_victory.mp3 | 전투 승리 | 5~8초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, short triumphant victory fanfare, bright brass` |
| jg_levelup.mp3 | 레벨업 | 3~5초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, short sparkling level up jingle, harp glissando and bells` |
| jg_treasure.mp3 | 보물 발견 | 3~5초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, short treasure found jingle, magical chime` |
| jg_quest.mp3 | 퀘스트 완료 | 5~8초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, short quest complete fanfare, warm and rewarding` |
| jg_gameover.mp3 | 게임 오버 | 8~12초 | `Instrumental fantasy RPG game music sting, orchestral with harp and flute, no vocals, short game over theme, sad descending strings` |

다크나이트 장면은 이야기 안에서 4곳(컴페어 힐스, 모달밸리 쪽 버벌 고원, 렐라우드 쪽 노운 마을, 웨어포트 쪽 인버전 성)에서 나오므로 `jg_dk_twist`는 4곳 모두 같은 곡을 쓰고,
나중에 다크나이트 전투곡(bgm_dk)의 첫 멜로디를 살짝 넣으면 "이 사람이 DK다"라는 복선이 됩니다.

## P8-1. 월드맵 4구역 음악 (구역마다 다른 곡, 구역 경계를 넘으면 곡이 바뀜)
월드맵을 좌상·좌하·우상·우하 4구역으로 나누고, 플레이어가 있는 구역의 곡을 틀어 줍니다. 각 2.5~3분, 루프형입니다.
| 파일명 | 구역 | 구역에 있는 곳 | 분위기 | 프롬프트  |
|---|---|---|---|---|
| bgm_world_sw.mp3 | 좌하 (출발 지역) | 신택스베리, 텐스필드, 고요한 숲, 슬라임 동굴, 골렘 협곡, 비 초원, 퀘스천 동굴, 다크나이트성, 제룬드 숲 | 밝고 푸근한 모험의 시작, 초원·숲 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 105 BPM, bright hopeful overworld, green meadows and forests, flute, acoustic guitar and strings, light walking pace, adventure beginning` |
| bgm_world_se.mp3 | 우하 | 모달밸리, 릴러우드, 퍼펙트 사막, 파티서플 협곡, 노운 마을, 이디엄 항구, 텐스 평원 | 넓은 사막·협곡 위를 걷는 이국적 여정 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 95 BPM, wide open desert and canyon overworld, oud, hand drums and strings, exotic wandering journey, sun-baked` |
| bgm_world_ne.mp3 | 우상 | 패시브 레이크, 웨어포트, 컨정션 다리, 프리포지션 섬길, 화법 항구, 관계부사 항구, 인버전 성, 전직의 신전 | 호수와 바다, 바람이 부는 항해 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 100 BPM, lakes and sea overworld, flowing harp and strings, flute melody, sea breeze, sailing, shimmering water` |
| bgm_world_nw.mp3 | 좌상 (후반·위험 지역) | 이프헤이븐, 컴페어힐스, 늪지·얼음 동굴·화산 협곡·피라미드·저택·성채·탑 등 고난도 던전 | 웅장하고 위험한 후반 지역, 긴장감 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 90 BPM, perilous late-game overworld, epic and mysterious, low strings, brass swells and distant percussion, ominous grandeur` |

구현은 제가 합니다: 월드맵에서 플레이어 위치로 구역을 판정해 곡을 바꾸고, 파일이 아직 없으면 기존 월드맵 곡을 그대로 씁니다.
마을·던전 안에 들어가면 마을곡·전투곡으로 바뀌고, 월드맵으로 나오면 그 구역 곡으로 돌아옵니다.

## P8. 추가 화면용 BGM (GPT 의견 반영)
| 파일명 | 쓰이는 곳 | 길이 | 프롬프트 |
|---|---|---|---|
| bgm_guild.mp3 | 길드·상점 | 2분 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 120 BPM, lively indoor tavern guild hall, upbeat folk, fiddle and lute` |
| bgm_shrine.mp3 | 전직 신전 | 2분 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 70 BPM, sacred majestic temple, pipe organ and choir-less strings, solemn` |
| bgm_opening.mp3 | 오프닝(모험의 시작) | 1~2분 | `Instrumental fantasy RPG game music, orchestral with harp and flute, no vocals, seamless loop, around 4 minutes long, around 85 BPM, the beginning of the journey, variation of the main title melody, gentle then rising` |

권장: 메인 테마(bgm_main)의 멜로디를 오프닝과 엔딩에서 변주하면 게임만의 정체성이 생깁니다.

## 정리 대상 (코드에서 쓰이지 않는 기존 16곡, 확인 후 삭제)
bgm_b1~b4, bgm_castle, bgm_cave, bgm_desert, bgm_fire, bgm_forest, bgm_golem, bgm_ice, bgm_intro, bgm_market, bgm_pirate, bgm_temple, bgm_title
(수노 무료 곡이라 새 곡으로 대체한 뒤 저장소에서도 삭제하는 것을 권장합니다.)

## 제작 순서 제안
1. P1 9곡 → 올려 주시면 즉시 교체 (저작권 문제가 가장 먼저 해결됨)
2. P2 최종 보스 2곡 → 코드 연결은 제가 함
3. P4 마을 7곡 → 마을별 재생 코드는 제가 함
4. P7 짧은 효과 음악 (다크나이트 반전 포함) → 제가 재생 코드 연결
5. P8-1 월드맵 4구역, P8 길드·신전·오프닝, 그다음 P3, P5, P6 → 순서대로

총 곡 수: BGM 28곡(P1~P6, P6는 전투 5곡) + 월드맵 4곡(P8-1) + 화면용 4곡(P8) + 짧은 효과 음악 6곡(P7) = **42곡**. 한꺼번에 만들 필요 없이 아래 순서대로 나눠서 진행합니다.
