# Grammar Saga 문장 검수 결과

원본 CSV 29개 15,040행에서 수정 및 중복·테스트 문항 제외를 적용했습니다. 최종 CSV에는 14,940행이 있습니다. 초기에는 464행을 수정하고 100행을 제외했습니다. 이어 두 차례에 걸쳐 각각 100행과 431행을 추가 수정했습니다. 같은 문항이 여러 차례 바뀐 경우 각 차수에 기록됩니다.

수정본 CSV는 `GrammarSaga_Sentences_Combined_14940.zip`의 `review/sentences/`에 있습니다. 검토에는 파일 전체의 정답·보기 및 성분 표시 검사와 반복 문형 및 개별 사례의 의미 검토가 포함됩니다. 게임에서 사용하는 원본 데이터에 반영하는 경우, 문항 번호로 변경 이력을 대조하고 변경된 문장과 정답·해석·보기를 함께 적용해 주세요. syntax 파일은 기존 행 번호로 식별합니다.

## 파일별 최종 행 수

| 파일 | 최종 행 수 |
|---|---|
| island_cj.csv | 537 |
| island_cp.csv | 526 |
| island_g1.csv | 950 |
| island_g2.csv | 1017 |
| island_id.csv | 258 |
| island_iv.csv | 459 |
| island_md.csv | 885 |
| island_ng.csv | 117 |
| island_ot.csv | 733 |
| island_pc.csv | 558 |
| island_pe.csv | 349 |
| island_pf.csv | 880 |
| island_pn.csv | 828 |
| island_ps.csv | 565 |
| island_pv.csv | 96 |
| island_rp.csv | 551 |
| island_rs.csv | 85 |
| island_rv.csv | 445 |
| island_sd.csv | 0 |
| island_sj.csv | 698 |
| island_sx.csv | 104 |
| island_tn.csv | 885 |
| syntax_d1.csv | 593 |
| syntax_d2.csv | 600 |
| syntax_d3.csv | 600 |
| syntax_d4.csv | 599 |
| syntax_d5.csv | 599 |
| syntax_d7.csv | 213 |
| syntax_d8.csv | 210 |

## 초기 수정·제외


| 파일 | 번호 또는 원본 행 | 조치 | 유형 | 기존 영어 | 수정 영어 |
|---|---|---|---|---|---|
| island_cj.csv | 10 | 제외 | 중복 | I was tired, so I went to bed early. |  |
| island_cp.csv | 6 | 수정 | 표현·문맥 | This soup is bigger than that soup. | This bowl of soup is bigger than that one. |
| island_cp.csv | 7 | 수정 | 표현·문맥 | This soup is as big as that soup. | This bowl of soup is as big as that one. |
| island_cp.csv | 8 | 수정 | 표현·문맥 | This soup is the biggest one in the school. | This bowl of soup is the biggest one in the cafeteria. |
| island_cp.csv | 9 | 수정 | 표현·문맥 | This soup is not as big as that soup. | This bowl of soup is not as big as that one. |
| island_cp.csv | 15 | 수정 | 의미 | The red car is more difficult than the blue car. | The red car is more difficult to drive than the blue car. |
| island_cp.csv | 16 | 수정 | 의미 | The red car is as difficult as the blue car. | The red car is as difficult to drive as the blue car. |
| island_cp.csv | 17 | 수정 | 의미 | The red car is the most difficult one in the world. | The red car is the most difficult one to drive. |
| island_cp.csv | 18 | 수정 | 표현·문맥 | The red car is not as difficult as the blue car. | The red car is not as difficult to drive as the blue car. |
| island_cp.csv | 21 | 수정 | 의미 | This road is the most dangerous one in the team. | This road is the most dangerous one in town. |
| island_cp.csv | 26 | 수정 | 의미 | Our house is the most popular one of all the students. | Our house is the most popular among the students. |
| island_cp.csv | 48 | 수정 | 의미 | The test is the most dangerous one in her class. | The test is the most difficult one her class has taken this year. |
| island_cp.csv | 49 | 제외 | 표현·문맥 · 수정 후 중복 | The test is far more dangerous than the quiz. |  |
| island_cp.csv | 50 | 수정 | 표현·문맥 | This bag is more dangerous than that one. | This tool is more dangerous than that one. |
| island_cp.csv | 51 | 수정 | 표현·문맥 | This bag is as dangerous as that one. | This tool is as dangerous as that one. |
| island_cp.csv | 52 | 수정 | 표현·문맥 | This bag is the most dangerous one in the school. | This tool is the most dangerous one in the workshop. |
| island_cp.csv | 53 | 수정 | 표현·문맥 | This bag is not as dangerous as that one. | This tool is not as dangerous as that one. |
| island_cp.csv | 69 | 수정 | 의미 | This soup is the most difficult one in the team. | This soup is the most difficult one to make. |
| island_cp.csv | 140 | 수정 | 표현·문맥 | This bag is the most boring one in her class. | This book is the most boring one we read in class. |
| island_cp.csv | 141 | 수정 | 표현·문맥 | This bag is far more boring than that one. | This story is far more boring than that one. |
| island_cp.csv | 144 | 수정 | 의미 | Our house is the most important one in the team. | Our house is the most important building in the story. |
| island_cp.csv | 161 | 수정 | 표현·문맥 | This soup is the hottest one in her class. | This soup is the hottest one on the table. |
| island_cp.csv | 164 | 수정 | 의미 | The test is the most comfortable one of the three. | This chair is the most comfortable of the three. |
| island_cp.csv | 170 | 수정 | 의미 | The test is the lightest one in the team. | This backpack is the lightest of the three. |
| island_cp.csv | 177 | 제외 | 의미 · 수정 후 중복 | The red car is the most difficult one in the team. |  |
| island_cp.csv | 183 | 제외 | 의미 · 수정 후 중복 | This bag is the most delicious one in Korea. |  |
| island_cp.csv | 184 | 수정 | 표현·문맥 | This soup is even shorter than that soup. | This pencil is even shorter than that one. |
| island_cp.csv | 203 | 수정 | 표현·문맥 | This movie is the most exciting one in my family. | This movie is the most exciting one we watched together. |
| island_cp.csv | 204 | 수정 | 표현·문맥 | This bag is far more dangerous than that one. | This tool is far more dangerous than that one. |
| island_cp.csv | 227 | 수정 | 표현·문맥 | This soup is the heaviest one in my family. | This pot is the heaviest one in our kitchen. |
| island_cp.csv | 312 | 수정 | 표현·문맥 | This test is by far the longest in the shop. | This test is by far the longest in the practice book. |
| island_cp.csv | 313 | 수정 | 표현·문맥 | My room is by far the easiest in the shop. | This puzzle is by far the easiest in the shop. |
| island_cp.csv | 315 | 수정 | 의미 | This test is heavier than any other one of all. | This backpack is heavier than any other one in the shop. |
| island_cp.csv | 317 | 수정 | 의미 | My room is easier than any other one in the shop. | This puzzle is easier than any other one in the shop. |
| island_cp.csv | 322 | 수정 | 표현·문맥 | My room is by far the lightest in my house. | My suitcase is by far the lightest in my house. |
| island_cp.csv | 325 | 수정 | 의미 | My room is heavier than any other one of all. | My suitcase is heavier than any other one in the house. |
| island_cp.csv | 328 | 수정 | 표현·문맥 | This test is the cheapest in my house. | This workbook is the cheapest in the shop. |
| island_cp.csv | 330 | 수정 | 표현·문맥 | My father is older than any other student in the club. | My father is older than any other person in the club. |
| island_cp.csv | 344 | 수정 | 표현·문맥 | This bag is the hottest in this town. | This soup is the hottest one in town. |
| island_cp.csv | 348 | 수정 | 표현·문맥 | This bag is hotter than any other one in this town. | This soup is hotter than any other one in town. |
| island_cp.csv | 350 | 수정 | 의미 | This test is longer than any other one in the shop. | This test is longer than any other one in the practice book. |
| island_cp.csv | 352 | 수정 | 표현·문맥 | My room is by far the heaviest of all. | My suitcase is by far the heaviest of all. |
| island_cp.csv | 358 | 수정 | 의미 | My room is heavier than your room. | My backpack is heavier than yours. |
| island_cp.csv | 376 | 수정 | 표현·문맥 | This test is by far the cheapest in my house. | This workbook is by far the cheapest in the shop. |
| island_cp.csv | 378 | 수정 | 표현·문맥 | Mr. Kim is older than any other student in the club. | Mr. Kim is older than any other person in the club. |
| island_cp.csv | 386 | 수정 | 의미 | This test is the longest in the shop. | This test is the longest one in the practice book. |
| island_cp.csv | 387 | 수정 | 표현·문맥 | My room is the lightest in my house. | My suitcase is the lightest in my house. |
| island_cp.csv | 394 | 수정 | 표현·문맥 | My father is happier than any other student in my school. | Tom is happier than any other student in my school. |
| island_cp.csv | 407 | 수정 | 표현·문맥 | Mr. Kim is funnier than any other student in my family. | My uncle is funnier than any other person in my family. |
| island_cp.csv | 410 | 수정 | 표현·문맥 | My father is smarter than any other student in my family. | My father is smarter than any other person in my family. |
| island_cp.csv | 421 | 수정 | 표현·문맥 | My father is stronger than any other student in my class. | Tom is stronger than any other student in my class. |
| island_cp.csv | 434 | 수정 | 표현·문맥 | This road is by far the nicest in the shop. | This road is by far the nicest in town. |
| island_cp.csv | 435 | 수정 | 의미 | This road is bigger than any other one in my house. | This road is bigger than any other one in town. |
| island_cp.csv | 442 | 수정 | 표현·문맥 | My room is not as heavy as your room. | My suitcase is not as heavy as yours. |
| island_cp.csv | 453 | 수정 | 의미 | My room is as heavy as your room. | My backpack is as heavy as yours. |
| island_cp.csv | 459 | 수정 | 표현·문맥 | This test is by far the heaviest of all. | This backpack is by far the heaviest of all. |
| island_cp.csv | 463 | 수정 | 표현·문맥 | This test is cheaper than any other one in my house. | This workbook is cheaper than any other one in the shop. |
| island_cp.csv | 471 | 수정 | 의미 | This test is the heaviest of all. | This backpack is the heaviest of all. |
| island_cp.csv | 472 | 수정 | 의미 | This road is the biggest in my house. | This road is the biggest in town. |
| island_cp.csv | 473 | 수정 | 표현·문맥 | This road is by far the biggest in my house. | This road is by far the biggest in town. |
| island_cp.csv | 482 | 수정 | 표현·문맥 | This bag is by far the hottest in this town. | This soup is by far the hottest one in town. |
| island_cp.csv | 492 | 수정 | 의미 | My room is the easiest in the shop. | This puzzle is the easiest one in the shop. |
| island_cp.csv | 501 | 수정 | 의미 | My room is the heaviest of all. | My suitcase is the heaviest of all. |
| island_cp.csv | 503 | 수정 | 의미 | This road is nicer than any other one in the shop. | This road is nicer than any other one in town. |
| island_cp.csv | 512 | 수정 | 표현·문맥 | Mr. Kim is busier than any other student in my class. | Mr. Kim is busier than any other teacher at my school. |
| island_cp.csv | 516 | 수정 | 표현·문맥 | My room is much heavier than your room. | My suitcase is much heavier than yours. |
| island_cp.csv | 519 | 수정 | 의미 | This road is the nicest in the shop. | This road is the nicest one in town. |
| island_cp.csv | 521 | 수정 | 의미 | My room is lighter than any other one in my house. | My suitcase is lighter than any other one in the house. |
| island_cp.csv | 523 | 수정 | 표현·문맥 | Mr. Kim is faster than any other student in my school. | Mr. Kim is faster than any other teacher in my school. |
| island_g1.csv | 791 | 제외 | 중복 | The children are students. |  |
| island_g1.csv | 838 | 제외 | 중복 | The boys are students. |  |
| island_g2.csv | 259 | 수정 | 보기 모호성 | When did my parents visit grandparents? | When did my parents visit grandparents yesterday? |
| island_g2.csv | 264 | 수정 | 보기 모호성 | When did she listen to music? | When did she listen to music yesterday? |
| island_g2.csv | 267 | 수정 | 보기 모호성 | When do her friends learn Chinese? | What time do her friends usually study Chinese? |
| island_g2.csv | 278 | 수정 | 보기 모호성 | When did Tom play the guitar? | When did Tom play the guitar yesterday? |
| island_id.csv | 30 | 수정 | 관용 표현·문법·번역 | The old man kicked the bucket last year. | The old man kicked the bucket last year. |
| island_id.csv | 43 | 수정 | 관용 표현·문법·번역 | Wake up, it's time for school. | Wake up! It’s time for school. |
| island_id.csv | 55 | 수정 | 관용 표현·문법·번역 | He got off the bus at City Hall. | He got off the bus at City Hall. |
| island_id.csv | 99 | 수정 | 관용 표현·문법·번역 | She is a chip of the old block. | She is a chip off the old block. |
| island_id.csv | 145 | 수정 | 관용 표현·문법·번역 | We should keep up pace with change. | We should keep up with change. |
| island_id.csv | 171 | 수정 | 관용 표현·문법·번역 | Turn up the heating, it's cold. | Turn up the heating because it’s cold. |
| island_id.csv | 215 | 수정 | 관용 표현·문법·번역 | He was accused of stealing. | He was accused of stealing. |
| island_id.csv | 237 | 수정 | 관용 표현·문법·번역 | You should not look a the gift horse in the mouth. | You should not look a gift horse in the mouth. |
| island_id.csv | 239 | 수정 | 관용 표현·문법·번역 | There is no use worrying about the past. | It is no use worrying about the past. |
| island_id.csv | 256 | 수정 | 관용 표현·문법·번역 | He's in hot water with his boss. | He's in hot water with his boss. |
| island_iv.csv | 81 | 수정 | 의미·표현 | She forgot to learn English, so it was not done. | She forgot to bring her textbook. |
| island_iv.csv | 92 | 수정 | 의미·표현 | She forgot to clean the room, so it was not done. | She forgot to clean the room. |
| island_iv.csv | 101 | 수정 | 의미·표현 | She forgot to play soccer, so it was not done. | She forgot to bring her soccer shoes. |
| island_iv.csv | 121 | 수정 | 의미·표현 | She forgot to dance on stage, so it was not done. | She forgot to practice her dance. |
| island_iv.csv | 127 | 수정 | 의미·표현 | She forgot to sing songs, so it was not done. | She forgot to bring her songbook. |
| island_iv.csv | 137 | 수정 | 의미·표현 | She forgot to read books, so it was not done. | She forgot to return the library books. |
| island_iv.csv | 143 | 수정 | 의미·표현 | She forgot to swim in the sea, so it was not done. | She forgot to pack her swimsuit. |
| island_iv.csv | 167 | 수정 | 의미·표현 | She forgot to write letters, so it was not done. | She forgot to write letters. |
| island_iv.csv | 213 | 수정 | 의미·번역 | We stopped to learn English for a break. | We were walking home, but we stopped to check the map. |
| island_iv.csv | 252 | 수정 | 의미·표현 | She forgot to travel abroad, so it was not done. | She forgot to bring her passport. |
| island_iv.csv | 271 | 수정 | 의미·번역 | We stopped to ride a bike for a break. | We were walking home, but we stopped to drink some water. |
| island_iv.csv | 292 | 수정 | 의미·번역 | We stopped to draw pictures for a break. | We were walking home, but we stopped to take a photo. |
| island_iv.csv | 310 | 수정 | 의미·번역 | We stopped to dance on stage for a break. | We were walking home, but we stopped to read the sign. |
| island_iv.csv | 325 | 수정 | 의미·번역 | We stopped to sing songs for a break. | We were walking home, but we stopped to listen to the music. |
| island_iv.csv | 330 | 수정 | 의미·번역 | We stopped to play soccer for a break. | We were walking home, but we stopped to tie our shoes. |
| island_iv.csv | 336 | 수정 | 의미·표현 | She forgot to cook dinner, so it was not done. | She forgot to cook dinner. |
| island_iv.csv | 344 | 수정 | 의미·번역 | We stopped to clean the room for a break. | We were walking home, but we stopped to pick up some trash. |
| island_iv.csv | 355 | 수정 | 의미·번역 | We stopped to cook dinner for a break. | We were walking home, but we stopped to buy some bread. |
| island_iv.csv | 356 | 수정 | 의미·번역 | We stopped to read books for a break. | We were walking home, but we stopped to rest for a minute. |
| island_iv.csv | 379 | 수정 | 의미·번역 | We stopped to swim in the sea for a break. | We were walking home, but we stopped to look at the sea. |
| island_iv.csv | 380 | 수정 | 의미·번역 | We stopped to write letters for a break. | We were walking home, but we stopped to answer a call. |
| island_iv.csv | 416 | 수정 | 의미·번역 | We stopped to travel abroad for a break. | We were walking home, but we stopped to check the bus schedule. |
| island_iv.csv | 422 | 수정 | 의미·표현 | She forgot to ride a bike, so it was not done. | She forgot to lock her bike. |
| island_iv.csv | 424 | 수정 | 의미·표현 | She forgot to draw pictures, so it was not done. | She forgot to bring her sketchbook. |
| island_md.csv | 221 | 제외 | 중복 | He must be tired. He worked all night. |  |
| island_md.csv | 243 | 수정 | 보기 모호성 | You must not lose the pen. It is very expensive. | You must not lose the pen. It is very expensive. |
| island_md.csv | 244 | 수정 | 보기 모호성 | You must not lose the umbrella. It is very expensive. | You must not lose the umbrella. It is very expensive. |
| island_md.csv | 245 | 수정 | 보기 모호성 | You must not lose the phone. It is very expensive. | You must not lose the phone. It is very expensive. |
| island_md.csv | 246 | 수정 | 보기 모호성 | You must not lose the dictionary. It is very expensive. | You must not lose the dictionary. It is very expensive. |
| island_md.csv | 247 | 수정 | 보기 모호성 | You must not lose the bike. It is very expensive. | You must not lose the bike. It is very expensive. |
| island_md.csv | 248 | 수정 | 보기 모호성 | You must not lose the book. It is very expensive. | You must not lose the book. It is very expensive. |
| island_md.csv | 249 | 수정 | 보기 모호성 | You must not lose the eraser. It is very expensive. | You must not lose the eraser. It is very expensive. |
| island_md.csv | 250 | 수정 | 보기 모호성 | You must not lose the notebook. It is very expensive. | You must not lose the notebook. It is very expensive. |
| island_md.csv | 251 | 수정 | 보기 모호성 | You must not lose the charger. It is very expensive. | You must not lose the charger. It is very expensive. |
| island_md.csv | 252 | 수정 | 보기 모호성 | You must not lose the camera. It is very expensive. | You must not lose the camera. It is very expensive. |
| island_md.csv | 333 | 수정 | 보기 모호성 | Mr. Kim has to carry the bag today. | Mr. Kim has to carry the bag today. |
| island_md.csv | 335 | 수정 | 보기 모호성 | My brother has to sell old books today. | My brother has to sell old books today. |
| island_md.csv | 339 | 수정 | 보기 모호성 | He has to help my mother today. | He has to help my mother today. |
| island_md.csv | 341 | 수정 | 보기 모호성 | Our class has to play the piano today. | Our class has to play the piano today. |
| island_md.csv | 345 | 수정 | 보기 모호성 | She has to ride a bike today. | She has to ride a bike today. |
| island_md.csv | 350 | 수정 | 보기 모호성 | My uncle has to go to school today. | My uncle has to go to school today. |
| island_md.csv | 378 | 수정 | 보기 모호성 | Mina has to go to bed today. | Mina has to go to bed today. |
| island_md.csv | 380 | 수정 | 보기 모호성 | My sister has to build a house today. | My sister has to build a house today. |
| island_md.csv | 407 | 수정 | 보기 모호성 | Jisu has to open the window today. | Jisu has to open the window today. |
| island_md.csv | 419 | 수정 | 보기 모호성 | Our class has to play soccer today. | Our class has to play soccer today. |
| island_md.csv | 429 | 수정 | 보기 모호성 | Jisu has to find a wallet today. | Jisu has to find a wallet today. |
| island_md.csv | 451 | 수정 | 보기 모호성 | Mina has to sing a song today. | Mina has to sing a song today. |
| island_md.csv | 521 | 수정 | 보기 모호성 | Jisu has to sell old books today. | Jisu has to sell old books today. |
| island_md.csv | 573 | 수정 | 보기 모호성 | Mina has to fix the computer today. | Mina has to fix the computer today. |
| island_md.csv | 621 | 수정 | 보기 모호성 | Our class has to fix the computer today. | Our class has to fix the computer today. |
| island_md.csv | 624 | 수정 | 보기 모호성 | Jisu has to go to the library today. | Jisu has to go to the library today. |
| island_md.csv | 704 | 수정 | 보기 모호성 | The teacher has to fix the computer today. | The teacher has to fix the computer today. |
| island_md.csv | 722 | 수정 | 보기 모호성 | Tom has to hold a meeting today. | Tom has to hold a meeting today. |
| island_md.csv | 765 | 수정 | 보기 모호성 | He has to meet my friends today. | He has to meet my friends today. |
| island_md.csv | 804 | 수정 | 보기 모호성 | Tom has to watch TV today. | Tom has to watch TV today. |
| island_md.csv | 811 | 수정 | 보기 모호성 | My uncle has to bring my lunch today. | My uncle has to bring my lunch today. |
| island_md.csv | 864 | 수정 | 보기 모호성 | He has to eat an apple today. | He has to eat an apple today. |
| island_md.csv | 865 | 수정 | 보기 모호성 | My sister has to go to bed today. | My sister has to go to bed today. |
| island_md.csv | 879 | 수정 | 보기 모호성 | He has to go to the library today. | He has to go to the library today. |
| island_ng.csv | 42 | 수정 | 표현·문맥 | There is a lot of news in the box. | There is a lot of news on the school website. |
| island_ng.csv | 47 | 수정 | 표현·문맥 | There is a lot of homework in the box. | There is a lot of homework to do tonight. |
| island_ng.csv | 48 | 수정 | 표현·문맥 | There is a lot of advice in the box. | There is a lot of useful advice in this book. |
| island_ng.csv | 59 | 수정 | 표현·문맥 | There is a lot of information in the box. | There is a lot of information on the website. |
| island_ng.csv | 63 | 수정 | 표현·문맥 | There is a lot of luggage in the box. | There is a lot of luggage in the car. |
| island_ng.csv | 70 | 수정 | 표현·문맥 | There are two dogs on the desk. | There are two dogs under the table. |
| island_ng.csv | 76 | 수정 | 표현·문맥 | There is some milk near the school. | There is some milk in the school fridge. |
| island_ng.csv | 88 | 수정 | 표현·문맥 | There are two dogs in the bag. | There are two dogs in the yard. |
| island_ng.csv | 93 | 수정 | 표현·문맥 | There is a lot of furniture in the box. | There is a lot of furniture in the room. |
| island_ng.csv | 103 | 수정 | 표현·문맥 | There is a lot of music in the box. | There is a lot of music on this playlist. |
| island_ng.csv | 109 | 수정 | 표현·문맥 | There is a lot of water in the bag. | There is a lot of water in the tank. |
| island_ng.csv | 113 | 수정 | 표현·문맥 | There are three students on the desk. | There are three students by the desk. |
| island_ng.csv | 116 | 수정 | 표현·문맥 | There is some milk under the tree. | There is some milk in the glass. |
| island_ot.csv | 54 | 수정 | 의미·시간 표현 | The class starts in 2020. | The class started in 2020. |
| island_ot.csv | 55 | 제외 | 의미·시간 표현 · 수정 후 중복 | We usually meet in 2020. |  |
| island_ot.csv | 320 | 수정 | 문장부호 | Don't give up ! | Don't give up! |
| island_ot.csv | 326 | 제외 | 의미·시간 표현 · 수정 후 중복 | I will see you in 2020. |  |
| island_ot.csv | 365 | 수정 | 의미·시간 표현 | We have class in 2020. | We have class in September. |
| island_ot.csv | 394 | 수정 | 의미·시간 표현 | The cat is above the clouds. | The plane is above the clouds. |
| island_ot.csv | 411 | 수정 | 의미·시간 표현 | Tom is waiting above the clouds. | Tom is waiting above the entrance to the cave. |
| island_ot.csv | 427 | 수정 | 의미·시간 표현 | My bike is above the clouds. | The lamp is above the desk. |
| island_ot.csv | 434 | 수정 | 의미·시간 표현 | The shop opens in 2020. | The shop opened in 2020. |
| island_ot.csv | 497 | 수정 | 의미·시간 표현 | The concert starts in 2025. | The concert started in 2025. |
| island_ot.csv | 498 | 수정 | 의미·시간 표현 | We usually meet in 2025. | We usually meet in December. |
| island_ot.csv | 499 | 수정 | 의미·시간 표현 | My grandmother visits us in 2025. | My grandmother visited us in 2025. |
| island_ot.csv | 522 | 수정 | 의미·시간 표현 | The concert starts in 2010. | The concert started in 2010. |
| island_ot.csv | 523 | 수정 | 의미·시간 표현 | We usually meet in 2010. | We usually meet in January. |
| island_ot.csv | 524 | 수정 | 의미·시간 표현 | My grandmother visits us in 2010. | My grandmother visited us in 2010. |
| island_pc.csv | 80 | 제외 | 중복 | Feeling tired, she went to bed early. |  |
| island_pe.csv | 84 | 제외 | 의미·번역 · 수정 후 중복 | We felt Tom dancing on the stage then. |  |
| island_pe.csv | 86 | 제외 | 의미·번역 · 수정 후 중복 | I felt the girl open the door. |  |
| island_pe.csv | 91 | 제외 | 의미·번역 · 수정 후 중복 | We felt the girl opening the door then. |  |
| island_pe.csv | 92 | 수정 | 의미·번역 | I felt my dad play the piano. | I saw my dad play the piano. |
| island_pe.csv | 94 | 수정 | 의미·번역 | I felt the girl cry loudly. | I heard the girl cry loudly. |
| island_pe.csv | 109 | 수정 | 의미·번역 | We felt him opening the door then. | We saw him opening the door then. |
| island_pe.csv | 111 | 수정 | 의미·번역 | We felt my dad playing the piano then. | We saw my dad playing the piano then. |
| island_pe.csv | 122 | 수정 | 의미·번역 | We felt the boy singing a song then. | We heard the boy singing a song then. |
| island_pe.csv | 125 | 제외 | 의미·번역 · 수정 후 중복 | I felt my dad open the door. |  |
| island_pe.csv | 137 | 제외 | 의미·번역 · 수정 후 중복 | We felt him crossing the street then. |  |
| island_pe.csv | 138 | 수정 | 의미 | My mom helped my dad cry loudly. | My mom helped my dad carry the box. |
| island_pe.csv | 153 | 수정 | 의미·번역 | We felt him crying loudly then. | We heard him crying loudly then. |
| island_pe.csv | 177 | 제외 | 의미·번역 · 수정 후 중복 | I felt Tom sing a song. |  |
| island_pe.csv | 178 | 제외 | 의미·번역 · 수정 후 중복 | We felt her entering the room then. |  |
| island_pe.csv | 183 | 수정 | 의미 | Dad let my dad play the piano. | Dad let me play the piano. |
| island_pe.csv | 204 | 수정 | 의미·번역 | I felt the boy sing a song. | I heard the boy sing a song. |
| island_pe.csv | 205 | 수정 | 의미·번역 | I felt my dad run in the park. | I saw my dad run in the park. |
| island_pe.csv | 217 | 제외 | 의미·번역 · 수정 후 중복 | We felt her dancing on the stage then. |  |
| island_pe.csv | 224 | 수정 | 의미·번역 | We felt the girl crying loudly then. | We heard the girl crying loudly then. |
| island_pe.csv | 235 | 수정 | 의미·번역 | We felt Tom crossing the street then. | We saw Tom crossing the street then. |
| island_pe.csv | 241 | 제외 | 의미·번역 · 수정 후 중복 | We felt my dad opening the door then. |  |
| island_pe.csv | 261 | 수정 | 의미·번역 | I felt him cry loudly. | I heard him cry loudly. |
| island_pe.csv | 266 | 수정 | 의미·번역 | We felt the boy crying loudly then. | We heard the boy crying loudly then. |
| island_pe.csv | 269 | 수정 | 의미·번역 | I felt the boy play the piano. | I saw the boy play the piano. |
| island_pe.csv | 276 | 수정 | 의미·번역 | We felt my dad running in the park then. | We saw my dad running in the park then. |
| island_pe.csv | 278 | 제외 | 의미·번역 · 수정 후 중복 | I felt him cross the street. |  |
| island_pe.csv | 297 | 수정 | 의미·번역 | I felt her run in the park. | I saw her run in the park. |
| island_pe.csv | 303 | 수정 | 의미·번역 | I felt the girl enter the room. | I saw the girl enter the room. |
| island_pe.csv | 306 | 수정 | 의미·번역 | I felt Tom cross the street. | I saw Tom cross the street. |
| island_pe.csv | 314 | 제외 | 의미·번역 · 수정 후 중복 | I felt her enter the room. |  |
| island_pe.csv | 315 | 제외 | 의미·번역 · 수정 후 중복 | I felt her dance on the stage. |  |
| island_pe.csv | 318 | 제외 | 의미·번역 · 수정 후 중복 | I felt Tom dance on the stage. |  |
| island_pe.csv | 322 | 수정 | 의미·번역 | I felt him open the door. | I saw him open the door. |
| island_pe.csv | 323 | 수정 | 의미·번역 | We felt her running in the park then. | We saw her running in the park then. |
| island_pe.csv | 324 | 수정 | 의미 | My mom helped Tom cry loudly. | My mom helped Tom carry the box. |
| island_pe.csv | 325 | 수정 | 의미·번역 | We felt the boy playing the piano then. | We saw the boy playing the piano then. |
| island_pe.csv | 327 | 제외 | 의미·번역 · 수정 후 중복 | We felt Tom singing a song then. |  |
| island_pe.csv | 328 | 수정 | 의미 | Dad let my dad enter the room. | Dad let me enter the room. |
| island_pe.csv | 342 | 수정 | 의미·번역 | I felt the boy cry loudly. | I heard the boy cry loudly. |
| island_pe.csv | 347 | 수정 | 의미·번역 | We felt the girl entering the room then. | We saw the girl entering the room then. |
| island_pe.csv | 363 | 수정 | 의미 | Dad let my dad dance on the stage. | Dad let me dance on the stage. |
| island_pn.csv | 201 | 수정 | 번역 | I have an apple. | I have an apple. |
| island_pn.csv | 208 | 수정 | 의미 | She saw an hour. | She waited for an hour. |
| island_pn.csv | 213 | 수정 | 번역 | I have an orange. | I have an orange. |
| island_pn.csv | 216 | 수정 | 의미 | I have an honest boy. | I met an honest boy. |
| island_pn.csv | 219 | 수정 | 의미 | I have a university. | There is a university near my house. |
| island_pn.csv | 225 | 수정 | 의미 | I have a European. | I met a European tourist. |
| island_pn.csv | 231 | 수정 | 번역 | I have a dog. | I have a dog. |
| island_pn.csv | 234 | 제외 | 중복 | The sun rises in the east. |  |
| island_pn.csv | 367 | 수정 | 의미 | He bought a European city. | He visited a European city. |
| island_pn.csv | 390 | 수정 | 의미 | He bought a university. | He applied to a university. |
| island_pn.csv | 442 | 수정 | 의미 | I have a boy. | I saw a boy. |
| island_pn.csv | 456 | 수정 | 의미 | I have a European city. | I visited a European city. |
| island_pn.csv | 644 | 수정 | 의미 | I have a boy. The boy is tall. | I met a boy. The boy was tall. |
| island_pn.csv | 646 | 수정 | 의미 | I have a girl. The girl is kind. | I met a girl. The girl was kind. |
| island_ps.csv | 28 | 제외 | 중복 | The meeting is held by the team leader every day. |  |
| island_ps.csv | 126 | 제외 | 중복 | The emails were sent by the office staff last year. |  |
| island_ps.csv | 178 | 제외 | 중복 | The cars were washed by the car wash staff last year. |  |
| island_ps.csv | 206 | 제외 | 중복 | The meeting was held by the team leader yesterday. |  |
| island_ps.csv | 314 | 제외 | 중복 | English is spoken in many countries. |  |
| island_pv.csv | 1 | 수정 | 번역 | A friend in need is a friend indeed. | A friend in need is a friend indeed. |
| island_pv.csv | 36 | 제외 | 유사 중복 | The early bird catches the worm. |  |
| island_pv.csv | 46 | 수정 | 수업용 어감 | Boys will be boys. | Boys will be boys. |
| island_pv.csv | 54 | 제외 | 유사 중복 | Actions speak louder than words. |  |
| island_rp.csv | 112 | 제외 | 의미 · 수정 후 중복 | The girl whom I met yesterday is a famous writer. |  |
| island_rp.csv | 116 | 제외 | 의미 · 수정 후 중복 | The girl whom I saw at the park is a famous writer. |  |
| island_rp.csv | 120 | 제외 | 의미 · 수정 후 중복 | The girl whom everyone likes is a famous writer. |  |
| island_rp.csv | 124 | 제외 | 의미 · 수정 후 중복 | The girl whom the teacher praised is a famous writer. |  |
| island_rp.csv | 128 | 수정 | 의미 | The girl whom we invited is a famous writer. | The woman whom we invited is a famous writer. |
| island_rp.csv | 132 | 수정 | 의미 | The girl whom I called last night is a famous writer. | The woman whom I called last night is a famous writer. |
| island_rp.csv | 136 | 수정 | 의미 | The girl whom my mother knows is a famous writer. | The woman whom my mother knows is a famous writer. |
| island_rp.csv | 140 | 수정 | 의미 | The girl whom I helped last week is a famous writer. | The woman whom I helped last week is a famous writer. |
| island_rp.csv | 144 | 제외 | 의미 · 수정 후 중복 | The boy whom I met yesterday is a famous writer. |  |
| island_rp.csv | 148 | 제외 | 의미 · 수정 후 중복 | The boy whom I saw at the park is a famous writer. |  |
| island_rp.csv | 152 | 제외 | 의미 · 수정 후 중복 | The boy whom everyone likes is a famous writer. |  |
| island_rp.csv | 156 | 제외 | 의미 · 수정 후 중복 | The boy whom the teacher praised is a famous writer. |  |
| island_rp.csv | 160 | 제외 | 의미 · 수정 후 중복 | The boy whom we invited is a famous writer. |  |
| island_rp.csv | 164 | 제외 | 의미 · 수정 후 중복 | The boy whom I called last night is a famous writer. |  |
| island_rp.csv | 168 | 제외 | 의미 · 수정 후 중복 | The boy whom my mother knows is a famous writer. |  |
| island_rp.csv | 172 | 제외 | 의미 · 수정 후 중복 | The boy whom I helped last week is a famous writer. |  |
| island_rp.csv | 222 | 제외 | 의미 · 수정 후 중복 | The girl with whom I danced is a teacher. |  |
| island_rp.csv | 226 | 제외 | 의미 · 수정 후 중복 | The girl to whom I spoke is a teacher. |  |
| island_rp.csv | 230 | 제외 | 의미 · 수정 후 중복 | The girl for whom she works is a teacher. |  |
| island_rp.csv | 234 | 제외 | 의미 · 수정 후 중복 | The girl from whom I borrowed it is a teacher. |  |
| island_rp.csv | 238 | 제외 | 의미 · 수정 후 중복 | The girl about whom we talked is a teacher. |  |
| island_rp.csv | 242 | 수정 | 의미 | The girl on whom she is waiting is a teacher. | The woman on whom she is waiting is a teacher. |
| island_rp.csv | 246 | 제외 | 의미 · 수정 후 중복 | The boy with whom I danced is a teacher. |  |
| island_rp.csv | 250 | 제외 | 의미 · 수정 후 중복 | The boy to whom I spoke is a teacher. |  |
| island_rp.csv | 254 | 제외 | 의미 · 수정 후 중복 | The boy for whom she works is a teacher. |  |
| island_rp.csv | 258 | 제외 | 의미 · 수정 후 중복 | The boy from whom I borrowed it is a teacher. |  |
| island_rp.csv | 262 | 제외 | 의미 · 수정 후 중복 | The boy about whom we talked is a teacher. |  |
| island_rp.csv | 266 | 제외 | 의미 · 수정 후 중복 | The boy on whom she is waiting is a teacher. |  |
| island_rp.csv | 370 | 수정 | 의미 | I met a girl, who teaches English. | I met Ms. Kim, who teaches English. |
| island_rp.csv | 382 | 제외 | 의미 · 수정 후 중복 | I met a boy, who teaches English. |  |
| island_rs.csv | 5 | 수정 | 해설 | He said, 'I am happy.' → He said that he was happy. | He said, 'I am happy.' → He said that he was happy. |
| island_rs.csv | 7 | 수정 | 보기 모호성 | Tom said, 'I will help you.' → Tom said he would help me. | Tom said, 'I will help you.' → Tom said he would help me. |
| island_rs.csv | 16 | 수정 | 보기 모호성 | Who do you think broke the window? | Who do you think broke the window? |
| island_rs.csv | 17 | 수정 | 보기 모호성 | She said, 'I'm busy now.' → She said she was busy then. | She said, 'I'm busy now.' → She said she was busy then. |
| island_rs.csv | 18 | 수정 | 보기 모호성 | He said, 'I'll come tomorrow.' → He said he would come the next day. | He said, 'I'll come tomorrow.' → He said he would come the next day. |
| island_rs.csv | 28 | 수정 | 보기 모호성 | The teacher said, 'Water boils at 100°C.' → The teacher said that water boils at 100°C. | The teacher said, 'Water boils at 100°C.' → The teacher said that water boils at 100°C. |
| island_rs.csv | 34 | 수정 | 보기 모호성 | I'm not sure who broke the window. | I'm not sure who broke the window. |
| island_rs.csv | 38 | 수정 | 보기 모호성 | She said that she would go to the party the following day. | She said that she would go to the party the following day. |
| island_rs.csv | 40 | 수정 | 보기 모호성 | He said that he would come back the next week. | He said that he would come back the next week. |
| island_rs.csv | 43 | 수정 | 해설 | Jisu said, "I am busy." → Jisu said that she was busy. | Jisu said, "I am busy." → Jisu said that she was busy. |
| island_rs.csv | 45 | 수정 | 해설 | He asked me what my name was. | He asked me what my name was. |
| island_rs.csv | 46 | 수정 | 해설 | Jisu said, "I like this song." → Jisu said that she liked that song. | Jisu said, "I like this song." → Jisu said that she liked that song. |
| island_rs.csv | 47 | 수정 | 해설 | Jisu said, "I live in Daegu." → Jisu said that she lived in Daegu. | Jisu said, "I live in Daegu." → Jisu said that she lived in Daegu. |
| island_rs.csv | 48 | 수정 | 해설 | She said that she could swim. | She said that she could swim. |
| island_rs.csv | 49 | 수정 | 해설 | My father said, "I am busy." → My father said that he was busy. | My father said, "I am busy." → My father said that he was busy. |
| island_rs.csv | 50 | 수정 | 해설 | Tom said, "I live in Daegu." → Tom said that he lived in Daegu. | Tom said, "I live in Daegu." → Tom said that he lived in Daegu. |
| island_rs.csv | 52 | 수정 | 해설 | Mina said, "I like this song." → Mina said that she liked that song. | Mina said, "I like this song." → Mina said that she liked that song. |
| island_rs.csv | 53 | 수정 | 해설 | They said that they were happy. | They said that they were happy. |
| island_rs.csv | 54 | 수정 | 해설 | He said that he was tired. | He said that he was tired. |
| island_rs.csv | 55 | 수정 | 해설 | Tom said, "I am busy." → Tom said that he was busy. | Tom said, "I am busy." → Tom said that he was busy. |
| island_rs.csv | 56 | 수정 | 해설 | Mina said, "I have a cold." → Mina said that she had a cold. | Mina said, "I have a cold." → Mina said that she had a cold. |
| island_rs.csv | 57 | 수정 | 해설 | Tom said, "I want a new bike." → Tom said that he wanted a new bike. | Tom said, "I want a new bike." → Tom said that he wanted a new bike. |
| island_rs.csv | 58 | 수정 | 해설 | My father said, "I want a new bike." → My father said that he wanted a new bike. | My father said, "I want a new bike." → My father said that he wanted a new bike. |
| island_rs.csv | 59 | 수정 | 해설 | Jisu said, "I want a new bike." → Jisu said that she wanted a new bike. | Jisu said, "I want a new bike." → Jisu said that she wanted a new bike. |
| island_rs.csv | 62 | 수정 | 해설 | Mina said, "I live in Daegu." → Mina said that she lived in Daegu. | Mina said, "I live in Daegu." → Mina said that she lived in Daegu. |
| island_rs.csv | 63 | 수정 | 해설 | Jisu said, "I am studying English." → Jisu said that she was studying English. | Jisu said, "I am studying English." → Jisu said that she was studying English. |
| island_rs.csv | 64 | 수정 | 해설 | My father said, "I like this song." → My father said that he liked that song. | My father said, "I like this song." → My father said that he liked that song. |
| island_rs.csv | 65 | 수정 | 해설 | My father said, "I live in Daegu." → My father said that he lived in Daegu. | My father said, "I live in Daegu." → My father said that he lived in Daegu. |
| island_rs.csv | 66 | 수정 | 해설 | He said that he had met her the day before. | He said that he had met her the day before. |
| island_rs.csv | 67 | 수정 | 해설 | Mina said, "I am studying English." → Mina said that she was studying English. | Mina said, "I am studying English." → Mina said that she was studying English. |
| island_rs.csv | 68 | 수정 | 해설 | My father said, "I have a cold." → My father said that he had a cold. | My father said, "I have a cold." → My father said that he had a cold. |
| island_rs.csv | 69 | 수정 | 해설 | She said that she liked cats. | She said that she liked cats. |
| island_rs.csv | 70 | 수정 | 해설 | Tom said, "I have a cold." → Tom said that he had a cold. | Tom said, "I have a cold." → Tom said that he had a cold. |
| island_rs.csv | 71 | 수정 | 해설 | He said that he had finished. | He said that he had finished. |
| island_rs.csv | 72 | 수정 | 해설 | Tom said, "I like this song." → Tom said that he liked that song. | Tom said, "I like this song." → Tom said that he liked that song. |
| island_rs.csv | 73 | 수정 | 해설 | Mina said, "I am busy." → Mina said that she was busy. | Mina said, "I am busy." → Mina said that she was busy. |
| island_rs.csv | 74 | 수정 | 해설 | She told me to open the door. | She told me to open the door. |
| island_rs.csv | 75 | 수정 | 해설 | He asked me if I was hungry. | He asked me if I was hungry. |
| island_rs.csv | 76 | 수정 | 해설 | He told us not to be late. | He told us not to be late. |
| island_rs.csv | 77 | 수정 | 해설 | She asked him to help her. | She asked him to help her. |
| island_rs.csv | 78 | 수정 | 해설 | Jisu said, "I have a cold." → Jisu said that she had a cold. | Jisu said, "I have a cold." → Jisu said that she had a cold. |
| island_rs.csv | 79 | 수정 | 해설 | Mina said, "I want a new bike." → Mina said that she wanted a new bike. | Mina said, "I want a new bike." → Mina said that she wanted a new bike. |
| island_rs.csv | 80 | 수정 | 해설 | He asked me where I lived. | He asked me where I lived. |
| island_rs.csv | 81 | 수정 | 해설 | Tom said that he would help me. | Tom said that he would help me. |
| island_rs.csv | 82 | 수정 | 해설 | She asked me whether I liked music. | She asked me whether I liked music. |
| island_rs.csv | 83 | 수정 | 해설 | Tom said, "I am studying English." → Tom said that he was studying English. | Tom said, "I am studying English." → Tom said that he was studying English. |
| island_rs.csv | 84 | 수정 | 해설 | My father said, "I am studying English." → My father said that he was studying English. | My father said, "I am studying English." → My father said that he was studying English. |
| island_rs.csv | 85 | 수정 | 해설 | She said that she was going then. | She said that she was going then. |
| island_rv.csv | 6 | 제외 | 중복 | This is the city where I was born. |  |
| island_rv.csv | 106 | 제외 | 중복 | I remember the day when we met. |  |
| island_rv.csv | 137 | 수정 | 의미 | I remember the moment when I was born. | I remember the moment when my son was born. |
| island_rv.csv | 329 | 수정 | 번역 | That was the night when the storm began. | That was the night when the storm began. |
| island_rv.csv | 337 | 수정 | 보기 모호성 | Tell me how he solved the problem. | Tell me how he solved the problem. |
| island_rv.csv | 338 | 수정 | 번역 | That was the year when I entered middle school. | That was the year when I entered middle school. |
| island_rv.csv | 343 | 수정 | 문법·전치사 | I remember the time on which he was young. | I remember the years during which he was growing up. |
| island_rv.csv | 348 | 수정 | 보기 모호성 | Tell me how they built the house. | Tell me how they built the house. |
| island_rv.csv | 351 | 수정 | 보기 모호성 | I don't know how they built the house. | I don't know how they built the house. |
| island_rv.csv | 359 | 수정 | 문법·전치사 | I remember the year on which I entered middle school. | I remember the year in which I entered middle school. |
| island_rv.csv | 371 | 수정 | 번역 | That was the summer when we went to Jeju. | That was the summer when we went to Jeju. |
| island_rv.csv | 377 | 수정 | 보기 모호성 | Tell me how he fixed the bike. | Tell me how he fixed the bike. |
| island_rv.csv | 388 | 수정 | 보기 모호성 | I don't know how my father cooks pasta. | I don't know how my father cooks pasta. |
| island_rv.csv | 394 | 수정 | 번역 | That was the moment when she heard the news. | That was the moment when she heard the news. |
| island_rv.csv | 396 | 수정 | 보기 모호성 | I don't know how he solved the problem. | I don't know how he solved the problem. |
| island_rv.csv | 400 | 수정 | 보기 모호성 | I don't know how she makes bread. | I don't know how she makes bread. |
| island_rv.csv | 401 | 수정 | 보기 모호성 | Tell me how I learned English. | Tell me how I learned English. |
| island_rv.csv | 413 | 수정 | 문법·전치사 | I remember the summer on which we went to Jeju. | I remember the summer during which we went to Jeju. |
| island_rv.csv | 416 | 수정 | 보기 모호성 | Tell me how my father cooks pasta. | Tell me how my father cooks pasta. |
| island_rv.csv | 430 | 수정 | 문법·전치사 | I remember the moment on which she heard the news. | I remember the moment at which she heard the news. |
| island_rv.csv | 436 | 수정 | 번역 | That was the week when the exam started. | That was the week when the exam started. |
| island_rv.csv | 439 | 수정 | 보기 모호성 | Tell me how she makes bread. | Tell me how she makes bread. |
| island_rv.csv | 446 | 수정 | 보기 모호성 | I don't know how I learned English. | I don't know how I learned English. |
| island_rv.csv | 447 | 수정 | 보기 모호성 | I don't know how he fixed the bike. | I don't know how he fixed the bike. |
| island_sd.csv | 1 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 2 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 3 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 4 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 5 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 6 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 7 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 8 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 9 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 10 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 11 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 12 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 13 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 14 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 15 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 16 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 17 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 18 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 19 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 20 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 21 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 22 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 23 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 24 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 25 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 26 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 27 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 28 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 29 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 30 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 31 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 32 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 33 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 34 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 35 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 36 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 37 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 38 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 39 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 40 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 41 | 제외 | 테스트 데이터 | dummy a |  |
| island_sd.csv | 42 | 제외 | 테스트 데이터 | dummy a |  |
| island_sx.csv | 28 | 수정 | 표현·문맥 | Not until yesterday did I know the news. | Not until yesterday did I hear the news. |
| island_sx.csv | 66 | 수정 | 보기 모호성 | He is smart, kind, and funny. | He is smart, kind, and funny. |
| island_sx.csv | 68 | 수정 | 보기 모호성 | I like it more than you do. | I like it more than you do. |
| island_sx.csv | 83 | 수정 | 해설 | You can come if you want. | You can come if you want. |
| island_sx.csv | 88 | 수정 | 번역 | I will go. — So will I. | I will go. — So will I. |
| island_tn.csv | 234 | 수정 | 보기 형식 | She is always complaining about the weather. | She is always complaining about the weather. |
| island_tn.csv | 316 | 수정 | 보기 모호성 | My parents were buying some bread when I arrived yesterday. | My parents were buying some bread when I arrived yesterday. |
| island_tn.csv | 320 | 수정 | 어휘·번역 | Jisu was finding a wallet when I arrived yesterday. | Jisu was looking for a wallet when I arrived yesterday. |
| island_tn.csv | 329 | 수정 | 보기 모호성 | The children were selling old books when I arrived yesterday. | The children were selling old books when I arrived yesterday. |
| island_tn.csv | 334 | 수정 | 어휘·번역 | He was finding a wallet when I called. | He was looking for a wallet when I called. |
| island_tn.csv | 339 | 수정 | 보기 모호성 | My friends were singing a song when I arrived yesterday. | My friends were singing a song when I arrived yesterday. |
| island_tn.csv | 348 | 수정 | 보기 모호성 | My friends were taking a shower when I arrived yesterday. | My friends were taking a shower when I arrived yesterday. |
| island_tn.csv | 349 | 수정 | 의미 | The girl loves music every day. | The girl listens to music every day. |
| island_tn.csv | 350 | 수정 | 보기 모호성 | The twins were meeting my friends when I arrived yesterday. | The twins were meeting my friends when I arrived yesterday. |
| island_tn.csv | 365 | 수정 | 어휘·번역 | The girl was finding a wallet when I called. | The girl was looking for a wallet when I called. |
| island_tn.csv | 369 | 수정 | 보기 모호성 | You were going to the library when I arrived yesterday. | You were going to the library when I arrived yesterday. |
| island_tn.csv | 371 | 수정 | 보기 모호성 | They were swimming in the pool when I arrived yesterday. | They were swimming in the pool when I arrived yesterday. |
| island_tn.csv | 384 | 수정 | 보기 모호성 | The boys were going to the market when I arrived yesterday. | The boys were going to the market when I arrived yesterday. |
| island_tn.csv | 387 | 수정 | 의미 | I was inviting some friends when I called. | I was inviting some friends when my sister called. |
| island_tn.csv | 401 | 수정 | 어휘·번역 | My uncle was finding a wallet when I called. | My uncle was looking for a wallet when I called. |
| island_tn.csv | 409 | 수정 | 보기 모호성 | You were inviting some friends when I arrived yesterday. | You were inviting some friends when I arrived yesterday. |
| island_tn.csv | 411 | 수정 | 보기 모호성 | My friends were playing the piano when I arrived yesterday. | My friends were playing the piano when I arrived yesterday. |
| island_tn.csv | 412 | 수정 | 보기 모호성 | My friends were bringing my lunch when I arrived yesterday. | My friends were bringing my lunch when I arrived yesterday. |
| island_tn.csv | 426 | 수정 | 보기 모호성 | We were walking to school when I arrived yesterday. | We were walking to school when I arrived yesterday. |
| island_tn.csv | 449 | 수정 | 의미 | I was drawing a picture when I arrived yesterday. | I was drawing a picture when my brother came home yesterday. |
| island_tn.csv | 471 | 수정 | 보기 모호성 | The boys were buying some bread when I arrived yesterday. | The boys were buying some bread when I arrived yesterday. |
| island_tn.csv | 474 | 수정 | 보기 모호성 | They were drinking milk when I arrived yesterday. | They were drinking milk when I arrived yesterday. |
| island_tn.csv | 477 | 수정 | 보기 모호성 | My friends were helping my mother when I arrived yesterday. | My friends were helping my mother when I arrived yesterday. |
| island_tn.csv | 488 | 수정 | 보기 모호성 | My friends were watching a movie when I arrived yesterday. | My friends were watching a movie when I arrived yesterday. |
| island_tn.csv | 490 | 수정 | 보기 모호성 | My friends were carrying the bag when I arrived yesterday. | My friends were carrying the bag when I arrived yesterday. |
| island_tn.csv | 498 | 수정 | 보기 모호성 | You were building a house when I arrived yesterday. | You were building a house when I arrived yesterday. |
| island_tn.csv | 500 | 수정 | 보기 모호성 | We were studying math when I arrived yesterday. | We were studying math when I arrived yesterday. |
| island_tn.csv | 502 | 수정 | 보기 모호성 | We were playing computer games when I arrived yesterday. | We were playing computer games when I arrived yesterday. |
| island_tn.csv | 510 | 수정 | 보기 모호성 | The children were buying some bread when I arrived yesterday. | The children were buying some bread when I arrived yesterday. |
| island_tn.csv | 524 | 수정 | 의미 | The girl will love music tomorrow morning. | The girl will listen to music tomorrow morning. |
| island_tn.csv | 525 | 수정 | 보기 모호성 | They were calling my grandmother when I arrived yesterday. | They were calling my grandmother when I arrived yesterday. |
| island_tn.csv | 526 | 수정 | 보기 모호성 | You were bringing my lunch when I arrived yesterday. | You were bringing my lunch when I arrived yesterday. |
| island_tn.csv | 530 | 수정 | 보기 모호성 | The children were building a house when I arrived yesterday. | The children were building a house when I arrived yesterday. |
| island_tn.csv | 532 | 수정 | 의미 | I was fixing the computer when I arrived yesterday. | I was fixing the computer when my brother came home yesterday. |
| island_tn.csv | 540 | 수정 | 의미 | The boys will love music next month. | The boys will listen to music next month. |
| island_tn.csv | 557 | 수정 | 보기 모호성 | You were holding a meeting when I arrived yesterday. | You were holding a meeting when I arrived yesterday. |
| island_tn.csv | 563 | 수정 | 보기 모호성 | The twins were riding a bike when I arrived yesterday. | The twins were riding a bike when I arrived yesterday. |
| island_tn.csv | 568 | 수정 | 의미 | I was going to the market when I called. | I was going to the market when my sister called. |
| island_tn.csv | 574 | 수정 | 보기 모호성 | The twins were watching TV when I arrived yesterday. | The twins were watching TV when I arrived yesterday. |
| island_tn.csv | 575 | 수정 | 보기 모호성 | The children were using a smartphone when I arrived yesterday. | The children were using a smartphone when I arrived yesterday. |
| island_tn.csv | 579 | 수정 | 보기 모호성 | We were watching TV when I arrived yesterday. | We were watching TV when I arrived yesterday. |
| island_tn.csv | 586 | 수정 | 어휘·번역 | He was finding a wallet when I arrived yesterday. | He was looking for a wallet when I arrived yesterday. |
| island_tn.csv | 589 | 수정 | 보기 모호성 | We were learning Chinese when I arrived yesterday. | We were learning Chinese when I arrived yesterday. |
| island_tn.csv | 591 | 수정 | 보기 모호성 | The students were swimming in the pool when I arrived yesterday. | The students were swimming in the pool when I arrived yesterday. |
| island_tn.csv | 592 | 수정 | 보기 모호성 | You were walking to school when I arrived yesterday. | You were walking to school when I arrived yesterday. |
| island_tn.csv | 593 | 수정 | 보기 모호성 | The students were going to the park when I arrived yesterday. | The students were going to the park when I arrived yesterday. |
| island_tn.csv | 594 | 수정 | 어휘·번역 | Tom was finding a wallet when I arrived yesterday. | Tom was looking for a wallet when I arrived yesterday. |
| island_tn.csv | 599 | 수정 | 보기 모호성 | The boys were building a house when I arrived yesterday. | The boys were building a house when I arrived yesterday. |
| island_tn.csv | 602 | 수정 | 의미 | My brother doesn't love music every day. | My brother doesn't listen to music every day. |
| island_tn.csv | 609 | 수정 | 의미 | I was playing computer games when I arrived yesterday. | I was playing computer games when my brother came home yesterday. |
| island_tn.csv | 611 | 수정 | 보기 모호성 | The twins were learning Chinese when I arrived yesterday. | The twins were learning Chinese when I arrived yesterday. |
| island_tn.csv | 615 | 수정 | 보기 모호성 | You were visiting my uncle when I arrived yesterday. | You were visiting my uncle when I arrived yesterday. |
| island_tn.csv | 622 | 수정 | 보기 모호성 | We were riding a bike when I arrived yesterday. | We were riding a bike when I arrived yesterday. |
| island_tn.csv | 634 | 수정 | 보기 모호성 | You were helping my mother when I arrived yesterday. | You were helping my mother when I arrived yesterday. |
| island_tn.csv | 649 | 수정 | 보기 모호성 | The boys were teaching English when I arrived yesterday. | The boys were teaching English when I arrived yesterday. |
| island_tn.csv | 651 | 수정 | 보기 모호성 | The students were cleaning the room when I arrived yesterday. | The students were cleaning the room when I arrived yesterday. |
| island_tn.csv | 653 | 수정 | 보기 모호성 | My friends were fixing the computer when I arrived yesterday. | My friends were fixing the computer when I arrived yesterday. |
| island_tn.csv | 667 | 수정 | 의미 | I was going to the library when I arrived yesterday. | I was going to the library when my brother came home yesterday. |
| island_tn.csv | 669 | 수정 | 보기 모호성 | My parents were watching a movie when I arrived yesterday. | My parents were watching a movie when I arrived yesterday. |
| island_tn.csv | 676 | 수정 | 어휘·번역 | The boys were finding a wallet when I arrived yesterday. | The boys were looking for a wallet when I arrived yesterday. |
| island_tn.csv | 677 | 수정 | 보기 모호성 | The twins were using a smartphone when I arrived yesterday. | The twins were using a smartphone when I arrived yesterday. |
| island_tn.csv | 684 | 수정 | 보기 모호성 | The children were washing the dishes when I arrived yesterday. | The children were washing the dishes when I arrived yesterday. |
| island_tn.csv | 686 | 수정 | 보기 모호성 | My friends were studying math when I arrived yesterday. | My friends were studying math when I arrived yesterday. |
| island_tn.csv | 688 | 수정 | 보기 모호성 | The twins were singing a song when I arrived yesterday. | The twins were singing a song when I arrived yesterday. |
| island_tn.csv | 689 | 수정 | 의미 | I was cooking dinner when I arrived yesterday. | I was cooking dinner when my brother came home yesterday. |
| island_tn.csv | 693 | 수정 | 보기 모호성 | My parents were going to school when I arrived yesterday. | My parents were going to school when I arrived yesterday. |
| island_tn.csv | 700 | 수정 | 보기 모호성 | The children were going to school when I arrived yesterday. | The children were going to school when I arrived yesterday. |
| island_tn.csv | 714 | 수정 | 보기 모호성 | The boys were going to the library when I arrived yesterday. | The boys were going to the library when I arrived yesterday. |
| island_tn.csv | 719 | 수정 | 보기 모호성 | The students were fixing the computer when I arrived yesterday. | The students were fixing the computer when I arrived yesterday. |
| island_tn.csv | 723 | 수정 | 어휘·번역 | They were finding a wallet when I arrived yesterday. | They were looking for a wallet when I arrived yesterday. |
| island_tn.csv | 726 | 수정 | 시제·용법 | The girl is loving music at the moment. | The girl is listening to music at the moment. |
| island_tn.csv | 736 | 수정 | 시제·용법 | The boys were loving music when I arrived yesterday. | The boys were listening to music when I arrived yesterday. |
| island_tn.csv | 742 | 수정 | 보기 모호성 | They were building a house when I arrived yesterday. | They were building a house when I arrived yesterday. |
| island_tn.csv | 746 | 수정 | 어휘·번역 | The girl is finding a wallet right now. | The girl is looking for a wallet right now. |
| island_tn.csv | 748 | 수정 | 시제·용법 | Tom was loving music when I arrived yesterday. | Tom was listening to music when I arrived yesterday. |
| island_tn.csv | 751 | 수정 | 시제·용법 | My brother was loving music when I arrived yesterday. | My brother was listening to music when I arrived yesterday. |
| island_tn.csv | 752 | 수정 | 의미 | I was playing soccer when I arrived yesterday. | I was playing soccer when my brother came home yesterday. |
| island_tn.csv | 753 | 수정 | 보기 모호성 | The twins were fixing the computer when I arrived yesterday. | The twins were fixing the computer when I arrived yesterday. |
| island_tn.csv | 754 | 수정 | 어휘·번역 | My uncle was finding a wallet when I arrived yesterday. | My uncle was looking for a wallet when I arrived yesterday. |
| island_tn.csv | 785 | 수정 | 보기 모호성 | The students were reading the newspaper when I arrived yesterday. | The students were reading the newspaper when I arrived yesterday. |
| island_tn.csv | 792 | 수정 | 보기 모호성 | The children were helping my mother when I arrived yesterday. | The children were helping my mother when I arrived yesterday. |
| island_tn.csv | 814 | 수정 | 보기 모호성 | You were buying a new bag when I arrived yesterday. | You were buying a new bag when I arrived yesterday. |
| island_tn.csv | 819 | 수정 | 보기 모호성 | The children were visiting my uncle when I arrived yesterday. | The children were visiting my uncle when I arrived yesterday. |
| island_tn.csv | 821 | 수정 | 보기 모호성 | You were teaching English when I arrived yesterday. | You were teaching English when I arrived yesterday. |
| island_tn.csv | 822 | 수정 | 보기 모호성 | My parents were painting the wall when I arrived yesterday. | My parents were painting the wall when I arrived yesterday. |
| island_tn.csv | 824 | 수정 | 보기 모호성 | My parents were riding a bike when I arrived yesterday. | My parents were riding a bike when I arrived yesterday. |
| island_tn.csv | 826 | 수정 | 의미 | My brother loves music every day. | My brother listens to music every day. |
| island_tn.csv | 828 | 수정 | 보기 모호성 | We were studying English when I arrived yesterday. | We were studying English when I arrived yesterday. |
| island_tn.csv | 830 | 수정 | 보기 모호성 | We were carrying the bag when I arrived yesterday. | We were carrying the bag when I arrived yesterday. |
| island_tn.csv | 844 | 수정 | 보기 모호성 | You were watching a movie when I arrived yesterday. | You were watching a movie when I arrived yesterday. |
| island_tn.csv | 849 | 수정 | 보기 모호성 | The twins were building a house when I arrived yesterday. | The twins were building a house when I arrived yesterday. |
| island_tn.csv | 852 | 수정 | 의미 | I was making a cake when I arrived yesterday. | I was making a cake when my brother came home yesterday. |
| island_tn.csv | 855 | 수정 | 보기 모호성 | They were cooking dinner when I arrived yesterday. | They were cooking dinner when I arrived yesterday. |
| island_tn.csv | 860 | 수정 | 시제·용법 | The girl was loving music when I arrived yesterday. | The girl was listening to music when I arrived yesterday. |
| island_tn.csv | 861 | 수정 | 어휘·번역 | The girl was finding a wallet when I arrived yesterday. | The girl was looking for a wallet when I arrived yesterday. |
| island_tn.csv | 862 | 수정 | 보기 모호성 | The boys were carrying the bag when I arrived yesterday. | The boys were carrying the bag when I arrived yesterday. |
| island_tn.csv | 866 | 수정 | 보기 모호성 | We were taking a shower when I arrived yesterday. | We were taking a shower when I arrived yesterday. |
| island_tn.csv | 870 | 수정 | 보기 모호성 | The students were reading a book when I arrived yesterday. | The students were reading a book when I arrived yesterday. |
| island_tn.csv | 881 | 수정 | 보기 모호성 | The twins were swimming in the pool when I arrived yesterday. | The twins were swimming in the pool when I arrived yesterday. |
| syntax_d1.csv | 234 | 수정 | 성분 표시 | The man sitting on the bench fell asleep | The man sitting on the bench fell asleep |
| syntax_d1.csv | 306 | 수정 | 성분 표시 | The kids in the back seat fell asleep | The kids in the back seat fell asleep |
| syntax_d1.csv | 394 | 수정 | 성분 표시 | The guardian tree that had attacked us fell asleep again | The guardian tree that had attacked us fell asleep again |
| syntax_d1.csv | 484 | 수정 | 성분 표시 | It is important to exercise regularly | It is important to exercise regularly |
| syntax_d1.csv | 511 | 수정 | 성분 표시 | It is surprising that he passed | It is surprising that he passed |
| syntax_d1.csv | 557 | 수정 | 성분 표시 | The child who had been crying fell asleep in his mother's arms | The child who had been crying fell asleep in his mother's arms |
| syntax_d2.csv | 403 | 수정 | 성분 표시 | It is clear that he made a mistake | It is clear that he made a mistake |
| syntax_d2.csv | 409 | 수정 | 성분 표시 | It is dangerous to swim in this river | It is dangerous to swim in this river |
| syntax_d2.csv | 420 | 수정 | 성분 표시 | It seems strange that nobody noticed | It seems strange that nobody noticed |
| syntax_d2.csv | 428 | 수정 | 성분 표시 | It is not easy to learn a new language | It is not easy to learn a new language |
| syntax_d2.csv | 431 | 수정 | 성분 표시 | It is unclear whether the plan will work | It is unclear whether the plan will work |
| syntax_d2.csv | 437 | 수정 | 성분 표시 | It is essential to drink enough water | It is essential to drink enough water |
| syntax_d2.csv | 448 | 수정 | 성분 표시 | It seems likely that it will rain | It seems likely that it will rain |
| syntax_d2.csv | 456 | 수정 | 성분 표시 | It is kind of you to help me | It is kind of you to help me |
| syntax_d2.csv | 459 | 수정 | 성분 표시 | It is important that you tell the truth | It is important that you tell the truth |
| syntax_d2.csv | 466 | 수정 | 성분 표시 | It was a surprise that she quit her job | It was a surprise that she quit her job |
| syntax_d2.csv | 475 | 수정 | 성분 표시 | We found it difficult to finish on time | We found it difficult to finish on time |
| syntax_d2.csv | 484 | 수정 | 성분 표시 | It is obvious that she likes him | It is obvious that she likes him |
| syntax_d2.csv | 491 | 수정 | 성분 표시 | It was a pity that you couldn't come | It was a pity that you couldn't come |
| syntax_d2.csv | 500 | 수정 | 성분 표시 | They found it easy to learn Korean | They found it easy to learn Korean |
| syntax_d2.csv | 510 | 수정 | 성분 표시 | It is necessary to get enough sleep | It is necessary to get enough sleep |
| syntax_d2.csv | 518 | 수정 | 성분 표시 | It is strange that she forgot the meeting | It is strange that she forgot the meeting |
| syntax_d2.csv | 524 | 수정 | 성분 표시 | It is amazing that he passed the exam | It is amazing that he passed the exam |
| syntax_d2.csv | 530 | 수정 | 성분 표시 | It is important to arrive on time | It is important to arrive on time |
| syntax_d2.csv | 538 | 수정 | 성분 표시 | It is strange that he didn't call | It is strange that he didn't call |
| syntax_d2.csv | 545 | 수정 | 성분 표시 | It is not easy to form a new habit | It is not easy to form a new habit |
| syntax_d2.csv | 560 | 수정 | 성분 표시 | It is dangerous to drive fast on icy roads | It is dangerous to drive fast on icy roads |
| syntax_d2.csv | 564 | 수정 | 성분 표시 | It is difficult to sleep in this heat | It is difficult to sleep in this heat |
| syntax_d2.csv | 579 | 수정 | 성분 표시 | It seemed impossible to escape the cave | It seemed impossible to escape the cave |
| syntax_d2.csv | 585 | 수정 | 성분 표시 | It was clear that we needed a plan | It was clear that we needed a plan |
| syntax_d2.csv | 591 | 수정 | 성분 표시 | It became clear that the king was afraid of light | It became clear that the king was afraid of light |
| syntax_d2.csv | 597 | 수정 | 해설 | What saved us was the paladin's shield | What saved us was the paladin's shield |
| syntax_d2.csv | 598 | 수정 | 성분 표시 | It became clear that the king was afraid of fire | It became clear that the king was afraid of fire |
| syntax_d2.csv | 601 | 수정 | 해설 | This is where the slime king fell | This is where the slime king fell |
| syntax_d3.csv | 474 | 수정 | 성분 표시 | I found it hard to concentrate | I found it hard to concentrate |
| syntax_d3.csv | 500 | 수정 | 성분 표시 | He found it impossible to sleep | He found it impossible to sleep |
| syntax_d5.csv | 403 | 수정 | 성분 표시 | I found it difficult to understand his accent | I found it difficult to understand his accent |
| syntax_d5.csv | 405 | 수정 | 성분 표시 | We consider it an honor to work with you | We consider it an honor to work with you |
| syntax_d5.csv | 423 | 수정 | 성분 표시 | We found it strange that nobody answered the phone | We found it strange that nobody answered the phone |
| syntax_d5.csv | 431 | 수정 | 성분 표시 | I think it wrong to lie to your friends | I think it wrong to lie to your friends |
| syntax_d5.csv | 432 | 수정 | 성분 표시 | The noise made it impossible to concentrate | The noise made it impossible to concentrate |
| syntax_d5.csv | 446 | 수정 | 성분 표시 | We found it hard to believe his story | We found it hard to believe his story |
| syntax_d5.csv | 458 | 수정 | 성분 표시 | She found it hard to say no | She found it hard to say no |
| syntax_d5.csv | 466 | 수정 | 성분 표시 | I consider it my duty to help others | I consider it my duty to help others |
| syntax_d5.csv | 482 | 수정 | 성분 표시 | She made it clear that she disagreed | She made it clear that she disagreed |
| syntax_d5.csv | 490 | 수정 | 성분 표시 | I consider it a privilege to teach these students | I consider it a privilege to teach these students |
| syntax_d5.csv | 507 | 수정 | 성분 표시 | I found it impossible to finish the work in a day | I found it impossible to finish the work in a day |
| syntax_d5.csv | 515 | 수정 | 성분 표시 | We consider it rude to talk loudly on the bus | We consider it rude to talk loudly on the bus |
| syntax_d5.csv | 527 | 수정 | 성분 표시 | I find it relaxing to listen to music | I find it relaxing to listen to music |
| syntax_d5.csv | 534 | 수정 | 성분 표시 | I consider it my duty to protect my family | I consider it my duty to protect my family |
| syntax_d5.csv | 549 | 수정 | 성분 표시 | I found it easy to make friends at my new school | I found it easy to make friends at my new school |
| syntax_d5.csv | 564 | 수정 | 성분 표시 | I found it difficult to sleep on the plane | I found it difficult to sleep on the plane |
| syntax_d5.csv | 577 | 수정 | 성분 표시 | The mad alchemist whose experiments had failed for decades considered it his destiny to make gold | The mad alchemist whose experiments had failed for decades considered it his destiny to make gold |
| syntax_d5.csv | 581 | 수정 | 성분 표시 | The alchemist found it amusing that we had come so far | The alchemist found it amusing that we had come so far |
| syntax_d5.csv | 590 | 수정 | 성분 표시 | We found it hard to believe that we had won | We found it hard to believe that we had won |
| syntax_d5.csv | 594 | 수정 | 성분 표시 | We consider it our duty to protect this workshop | We consider it our duty to protect this workshop |
| syntax_d7.csv | 6 | 수정 | 성분 표시 | It is important to drink water | It is important to drink water |
| syntax_d7.csv | 7 | 수정 | 성분 표시 | It is dangerous to swim here | It is dangerous to swim here |
| syntax_d7.csv | 8 | 수정 | 성분 표시 | It is hard to wake up early | It is hard to wake up early |
| syntax_d7.csv | 52 | 수정 | 성분 표시 | It is fun to play board games | It is fun to play board games |
| syntax_d7.csv | 53 | 수정 | 성분 표시 | It is easy to make mistakes | It is easy to make mistakes |
| syntax_d7.csv | 54 | 수정 | 성분 표시 | It was exciting to ride the roller coaster | It was exciting to ride the roller coaster |
| syntax_d7.csv | 55 | 수정 | 성분 표시 | It is necessary to wear a helmet | It is necessary to wear a helmet |
| syntax_d7.csv | 56 | 수정 | 성분 표시 | It is kind of you to help me | It is kind of you to help me |
| syntax_d7.csv | 57 | 수정 | 성분 표시 | It takes an hour to get there | It takes an hour to get there |
| syntax_d7.csv | 58 | 수정 | 성분 표시 | It is rude to cut in line | It is rude to cut in line |
| syntax_d7.csv | 59 | 수정 | 성분 표시 | It is good to sleep early | It is good to sleep early |
| syntax_d7.csv | 60 | 수정 | 성분 표시 | It is my job to feed the dog | It is my job to feed the dog |
| syntax_d7.csv | 61 | 수정 | 성분 표시 | It was hard to say goodbye | It was hard to say goodbye |
| syntax_d7.csv | 62 | 수정 | 성분 표시 | It is safe to cross here | It is safe to cross here |
| syntax_d7.csv | 63 | 수정 | 성분 표시 | It is interesting to watch birds | It is interesting to watch birds |
| syntax_d7.csv | 64 | 수정 | 성분 표시 | It is impossible to finish this today | It is impossible to finish this today |
| syntax_d7.csv | 65 | 수정 | 성분 표시 | It is wise to save money | It is wise to save money |
| syntax_d7.csv | 66 | 수정 | 성분 표시 | It was a pleasure to meet you | It was a pleasure to meet you |
| syntax_d7.csv | 67 | 수정 | 성분 표시 | It is important for students to ask questions | It is important for students to ask questions |
| syntax_d7.csv | 68 | 수정 | 성분 표시 | It is boring to wait in line | It is boring to wait in line |
| syntax_d7.csv | 189 | 수정 | 성분 표시 | It is dangerous to drive fast | It is dangerous to drive fast |
| syntax_d7.csv | 190 | 수정 | 성분 표시 | It is nice to have a pet | It is nice to have a pet |
| syntax_d8.csv | 38 | 수정 | 성분 표시 | The man sitting next to me fell asleep | The man sitting next to me fell asleep |

## 전반부 추가 수정

| 파일 | 번호 또는 CSV 행 | 조치 | 기존 영어 | 수정 영어 |
|---|---|---|---|---|
| island_g1.csv | 111 | 번역 어미 또는 표현 교정 | The children are absent. | The children are absent. |
| island_g1.csv | 151 | 번역 어미 또는 표현 교정 | The girls are absent. | The girls are absent. |
| island_g1.csv | 160 | 번역 어미 또는 표현 교정 | The children were students. | The children were students. |
| island_g1.csv | 413 | 번역 어미 또는 표현 교정 | My brother is a good singer. | My brother is a good singer. |
| island_g1.csv | 438 | 번역 어미 또는 표현 교정 | Tom is a good singer. | Tom is a good singer. |
| island_g1.csv | 453 | 번역 어미 또는 표현 교정 | Jisu is a good singer. | Jisu is a good singer. |
| island_g1.csv | 485 | 번역 어미 또는 표현 교정 | The students are good singers. | The students are good singers. |
| island_g1.csv | 501 | 번역 어미 또는 표현 교정 | Mina is a good singer. | Mina is a good singer. |
| island_g1.csv | 511 | 번역 어미 또는 표현 교정 | Are you a good singer? | Are you a good singer? |
| island_g1.csv | 513 | 번역 어미 또는 표현 교정 | He is a good singer. | He is a good singer. |
| island_g1.csv | 527 | 번역 어미 또는 표현 교정 | The boys were in class last week. | The boys were in class last week. |
| island_g1.csv | 608 | 번역 어미 또는 표현 교정 | She is a good singer. | She is a good singer. |
| island_g1.csv | 619 | 번역 어미 또는 표현 교정 | Are they good singers? | Are they good singers? |
| island_g1.csv | 635 | 번역 어미 또는 표현 교정 / 특정 날의 직업·특성 대신 그날의 준비 상태 사용 | Were my parents good singers yesterday? | Were my parents ready for the concert yesterday? |
| island_g1.csv | 689 | 번역 어미 또는 표현 교정 | The children are good singers. | The children are good singers. |
| island_g1.csv | 761 | 번역 어미 또는 표현 교정 | Is my uncle a good singer? | Is my uncle a good singer? |
| island_g1.csv | 796 | 번역 어미 또는 표현 교정 | The girl is a good singer. | The girl is a good singer. |
| island_g1.csv | 813 | 번역 어미 또는 표현 교정 / 특정 날의 직업·특성 대신 그날의 준비 상태 사용 | Were the children good singers last week? | Were the children ready for the concert last week? |
| island_g1.csv | 832 | 번역 어미 또는 표현 교정 | My friends are good singers. | My friends are good singers. |
| island_g1.csv | 850 | 번역 어미 또는 표현 교정 | Is the teacher a good singer? | Is the teacher a good singer? |
| island_g1.csv | 876 | 번역 어미 또는 표현 교정 | Is Jisu a good singer? | Is Jisu a good singer? |
| island_g1.csv | 902 | 번역 어미 또는 표현 교정 | Is the girl a good singer? | Is the girl a good singer? |
| island_g1.csv | 911 | 번역 어미 또는 표현 교정 | I am a good singer. | I am a good singer. |
| island_g1.csv | 920 | 번역 어미 또는 표현 교정 | My uncle is a good singer. | My uncle is a good singer. |
| island_g1.csv | 936 | 번역 어미 또는 표현 교정 | The children were in class yesterday. | The children were in class yesterday. |
| island_g2.csv | 280 | 부가의문문의 시간 부사구를 앞 절로 이동 | My parents ride a bike, don't they every day? | My parents ride a bike every day, don't they? |
| island_g2.csv | 283 | 부가의문문의 시간 부사구를 앞 절로 이동 | Mina cooks dinner, doesn't she every day? | Mina cooks dinner every day, doesn't she? |
| island_g2.csv | 285 | 부가의문문의 시간 부사구를 앞 절로 이동 | The girls walked to work, didn't they yesterday? | The girls walked to work yesterday, didn't they? |
| island_g2.csv | 286 | 부가의문문의 시간 부사구를 앞 절로 이동 | They played the guitar, didn't they yesterday? | They played the guitar yesterday, didn't they? |
| island_g2.csv | 290 | 부가의문문의 시간 부사구를 앞 절로 이동 | The students call a friend, don't they every day? | The students call a friend every day, don't they? |
| island_g2.csv | 293 | 부가의문문의 시간 부사구를 앞 절로 이동 | The students study English, don't they every day? | The students study English every day, don't they? |
| island_g2.csv | 295 | 부가의문문의 시간 부사구를 앞 절로 이동 | She cooks dinner, doesn't she every day? | She cooks dinner every day, doesn't she? |
| island_g2.csv | 297 | 부가의문문의 시간 부사구를 앞 절로 이동 | My parents study English, don't they every day? | My parents study English every day, don't they? |
| island_g2.csv | 298 | 부가의문문의 시간 부사구를 앞 절로 이동 | My brother listens to music, doesn't he every day? | My brother listens to music every day, doesn't he? |
| island_g2.csv | 301 | 부가의문문의 시간 부사구를 앞 절로 이동 | My parents draw pictures, don't they every day? | My parents draw pictures every day, don't they? |
| island_g2.csv | 305 | 부가의문문의 시간 부사구를 앞 절로 이동 | Mina reads books, doesn't she every day? | Mina reads books every day, doesn't she? |
| island_g2.csv | 310 | 부가의문문의 시간 부사구를 앞 절로 이동 | We sing songs, don't we every day? | We sing songs every day, don't we? |
| island_g2.csv | 312 | 부가의문문의 시간 부사구를 앞 절로 이동 | You swam in the sea, didn't you yesterday? | You swam in the sea yesterday, didn't you? |
| island_g2.csv | 313 | 부가의문문의 시간 부사구를 앞 절로 이동 | Tom drank milk, didn't he yesterday? | Tom drank milk yesterday, didn't he? |
| island_g2.csv | 314 | 부가의문문의 시간 부사구를 앞 절로 이동 | My brother wakes up early, doesn't he every day? | My brother wakes up early every day, doesn't he? |
| island_g2.csv | 315 | 부가의문문의 시간 부사구를 앞 절로 이동 | The students visit grandparents, don't they every day? | The students visit grandparents every day, don't they? |
| island_g2.csv | 318 | 부가의문문의 시간 부사구를 앞 절로 이동 | They rode a bike, didn't they yesterday? | They rode a bike yesterday, didn't they? |
| island_tn.csv | 333 | 반복 습관에 맞는 활동으로 교체 | The children build a house after school. | The children build model houses after school. |
| island_tn.csv | 430 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | The girl doesn't find a wallet on Sundays. | The girl doesn't carry a wallet on Sundays. |
| island_tn.csv | 480 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | Mina will not find a wallet next week. | Mina will not carry a wallet next week. |
| island_tn.csv | 491 | 한국어 용언 활용 교정 | They will build a house tomorrow. | They will build a house tomorrow. |
| island_tn.csv | 542 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | The girl will not find a wallet tomorrow morning. | The girl will not carry a wallet tomorrow morning. |
| island_tn.csv | 646 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | Tom will find a wallet next Sunday. | Tom will buy a wallet next Sunday. |
| island_tn.csv | 678 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | The boys will not find a wallet next Sunday. | The boys will not carry a wallet next Sunday. |
| island_tn.csv | 775 | 반복 습관에 맞는 활동으로 교체 | They build a house every morning. | They build model houses every morning. |
| island_tn.csv | 812 | 지갑 발견을 정기적·예정된 행동처럼 표현한 문장 교체 | They will find a wallet next Sunday. | They will buy a wallet next Sunday. |
| island_ot.csv | 256 | below와 under도 문맥 없이 성립하는 복수정답 제거 | The plane is flying above the clouds. | The plane is flying above the clouds. |
| island_ot.csv | 342 | 동작이 이루어지는 장소 조사 교정 | Tom is waiting between the two trees. | Tom is waiting between the two trees. |
| island_ot.csv | 421 | 사람이 목적어인 angry at도 가능한 보기이므로 교체 | She is angry with me. | She is angry with me. |
| island_ot.csv | 722 | 두 소년 뒤에 앉는 해석도 가능하므로 behind 교체 | She sat between the two boys. | She sat between the two boys. |
| island_pn.csv | 202 | 받침에 맞게 한국어 목적격 조사 교정 | She saw an apple. | She saw an apple. |
| island_pn.csv | 203 | 받침에 맞게 한국어 목적격 조사 교정 | He wants an apple. | He wants an apple. |
| island_pn.csv | 214 | 받침에 맞게 한국어 목적격 조사 교정 | She saw an orange. | She saw an orange. |
| island_pn.csv | 215 | 받침에 맞게 한국어 목적격 조사 교정 | He wants an orange. | He wants an orange. |
| island_pn.csv | 232 | 받침에 맞게 한국어 목적격 조사 교정 | She saw a dog. | She saw a dog. |
| island_pn.csv | 233 | 받침에 맞게 한국어 목적격 조사 교정 | He wants a dog. | He wants a dog. |
| island_cp.csv | 61 | 비교 대상과 범위 교정 | My phone is the longest one in her class. | My phone is the longest one on the shelf. |
| island_cp.csv | 84 | 비교 대상과 범위 교정 | My phone is the shortest one in the world. | My phone is the shortest one of the three. |
| island_cp.csv | 102 | 비교 대상과 범위 교정 | This bag is the hottest one in the world. | This soup is the hottest one on the menu. |
| island_cp.csv | 305 | 비교 대상과 범위 교정 | This book is by far the hottest in the shop. | This oven is by far the hottest of the three. |
| island_cp.csv | 308 | 비교 집단을 구체적이고 동종인 대상으로 교정 | This book is easier than any other one of all. | This book is easier than any other one in this series. |
| island_cp.csv | 327 | 비교 집단을 구체적이고 동종인 대상으로 교정 | The red car is cheaper than any other one of all. | The red car is cheaper than any other one on the lot. |
| island_cp.csv | 334 | 비교 집단을 구체적이고 동종인 대상으로 교정 | This movie is longer than any other one of all. | This movie is longer than any other one at the festival. |
| island_cp.csv | 344 | 한국어 보조사 교정 | This soup is the hottest one in town. | This soup is the hottest one in town. |
| island_cp.csv | 348 | 한국어 보조사 교정 | This soup is hotter than any other one in town. | This soup is hotter than any other one in town. |
| island_cp.csv | 367 | 비교 집단을 구체적이고 동종인 대상으로 교정 | The new phone is more exciting than any other one of all. | The new phone is more exciting than any other one on display. |
| island_cp.csv | 416 | 비교 대상과 범위 교정 | This book is hotter than any other one in the shop. | This soup is hotter than any other soup on the menu. |
| island_cp.csv | 455 | 비교 대상과 범위 교정 | This book is the hottest in the shop. | This oven is the hottest of the three. |
| island_cp.csv | 467 | 비교 집단을 구체적이고 동종인 대상으로 교정 | This road is more important than any other one of all. | This road is more important than any other one on the island. |
| island_cp.csv | 480 | 비교 집단을 구체적이고 동종인 대상으로 교정 | This bag is shorter than any other one of all. | This bag is shorter than any other one in the store. |
| island_cp.csv | 482 | 한국어 보조사 교정 | This soup is by far the hottest one in town. | This soup is by far the hottest one in town. |
| island_cj.csv | 257 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless you study hard, you will fail. | Unless you study hard, you will fail. |
| island_cj.csv | 312 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless we leave now, we will miss the train. | Unless we leave now, we will miss the train. |
| island_cj.csv | 319 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless you tell her the truth, she will be angry. | Unless you tell her the truth, she will be angry. |
| island_cj.csv | 320 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | She will be angry unless you tell her the truth. | She will be angry unless you tell her the truth. |
| island_cj.csv | 335 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | You will be late unless you hurry up. | You will be late unless you hurry up. |
| island_cj.csv | 341 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless you water them, the plants will die. | Unless you water them, the plants will die. |
| island_cj.csv | 354 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | I will not go out unless it stops raining. | I will not go out unless it stops raining. |
| island_cj.csv | 367 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | You can't get in unless you have a ticket. | You can't get in unless you have a ticket. |
| island_cj.csv | 369 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless you have a ticket, you can't get in. | Unless you have a ticket, you can't get in. |
| island_cj.csv | 376 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless you hurry up, you will be late. | Unless you hurry up, you will be late. |
| island_cj.csv | 382 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | Unless it stops raining, I will not go out. | Unless it stops raining, I will not go out. |
| island_cj.csv | 395 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | We will miss the train unless we leave now. | We will miss the train unless we leave now. |
| island_cj.csv | 399 | 문법 형태만으로 구분되지 않는 조건 접속사에 뜻 단서 명시 | The plants will die unless you water them. | The plants will die unless you water them. |
| island_md.csv | 600 | 학생이 할 수 있는 구체적 활동으로 교체 | Our class can build a house. | Our class can build a model house. |
| island_pc.csv | 276 | 분사구문의 숙제 소유자와 주절 주어 일치 | Having finished his homework, they went out. | Having finished their homework, they went out. |
| island_pc.csv | 285 | 분사구문의 숙제 소유자와 주절 주어 일치 | Having finished his homework, she went out. | Having finished her homework, she went out. |
| island_pc.csv | 296 | 분사구문의 숙제 소유자와 주절 주어 일치 | Having finished his homework, we went out. | Having finished our homework, we went out. |
| island_pc.csv | 300 | 분사구문의 숙제 소유자와 주절 주어 일치 | Having finished his homework, I went out. | Having finished my homework, I went out. |
| island_rp.csv | 233 | 빌려 준 사람과 빌린 사람의 방향 교정 | The girl from whom I borrowed it is my cousin. | The girl from whom I borrowed it is my cousin. |
| island_rp.csv | 235 | 빌려 준 사람과 빌린 사람의 방향 교정 | The girl from whom I borrowed it is kind. | The girl from whom I borrowed it is kind. |
| island_rp.csv | 236 | 빌려 준 사람과 빌린 사람의 방향 교정 | The girl from whom I borrowed it is famous. | The girl from whom I borrowed it is famous. |
| island_rp.csv | 257 | 빌려 준 사람과 빌린 사람의 방향 교정 | The boy from whom I borrowed it is my cousin. | The boy from whom I borrowed it is my cousin. |
| island_rp.csv | 259 | 빌려 준 사람과 빌린 사람의 방향 교정 | The boy from whom I borrowed it is kind. | The boy from whom I borrowed it is kind. |
| island_rp.csv | 260 | 빌려 준 사람과 빌린 사람의 방향 교정 | The boy from whom I borrowed it is famous. | The boy from whom I borrowed it is famous. |

## 후반부 추가 수정

| 파일 | 번호 또는 CSV 행 | 조치 | 기존 영어 | 수정 영어 |
|---|---|---|---|---|
| island_id.csv | 48 | full of가 자연스럽게 쓰이는 예문으로 교체 | I'm full of pizza. | The box is full of old photographs. |
| island_iv.csv | 99 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | He minds singing songs. | He doesn't mind singing songs. |
| island_iv.csv | 168 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | She minds learning English. | She doesn't mind learning English. |
| island_iv.csv | 195 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | Tom minds learning English. | Tom doesn't mind learning English. |
| island_iv.csv | 286 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | My father minds riding a bike. | My father doesn't mind riding a bike. |
| island_iv.csv | 304 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | She minds reading books. | She doesn't mind reading books. |
| island_iv.csv | 307 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | Mina minds riding a bike. | Mina doesn't mind riding a bike. |
| island_iv.csv | 404 | 단독 긍정문보다 자연스러운 mind 부정 예문 사용 | Tom minds cooking dinner. | Tom doesn't mind cooking dinner. |
| island_pe.csv | 44 | 지각동사를 영어 원문에 맞게 번역 | I watched her open the door. | I watched her open the door. |
| island_pe.csv | 45 | 지시·부탁에 어울리는 행동과 번역으로 교체 | The teacher told her to cry loudly. | The teacher told her to speak clearly. |
| island_pe.csv | 50 | 지각동사를 영어 원문에 맞게 번역 | I watched Tom play the piano. | I watched Tom play the piano. |
| island_pe.csv | 55 | 지각동사를 영어 원문에 맞게 번역 | I watched my dad cross the street. | I watched my dad cross the street. |
| island_pe.csv | 62 | 지각동사를 영어 원문에 맞게 번역 | I saw him sing a song. | I saw him sing a song. |
| island_pe.csv | 75 | 지각동사를 영어 원문에 맞게 번역 | I heard my dad run in the park. | I heard my dad run in the park. |
| island_pe.csv | 76 | 지각동사를 영어 원문에 맞게 번역 | I saw the boy run in the park. | I saw the boy run in the park. |
| island_pe.csv | 77 | 지각동사를 영어 원문에 맞게 번역 | I noticed my dad enter the room. | I noticed my dad enter the room. |
| island_pe.csv | 78 | 지각동사를 영어 원문에 맞게 번역 | I noticed my dad run in the park. | I noticed my dad run in the park. |
| island_pe.csv | 81 | 지각동사를 영어 원문에 맞게 번역 | I watched her dance on the stage. | I watched her dance on the stage. |
| island_pe.csv | 95 | 지각동사를 영어 원문에 맞게 번역 | I heard Tom dance on the stage. | I heard Tom dance on the stage. |
| island_pe.csv | 96 | 지각동사를 영어 원문에 맞게 번역 | I saw my dad open the door. | I saw my dad open the door. |
| island_pe.csv | 97 | 지각동사를 영어 원문에 맞게 번역 | I saw her dance on the stage. | I saw her dance on the stage. |
| island_pe.csv | 100 | 지각동사를 영어 원문에 맞게 번역 | I saw my dad sing a song. | I saw my dad sing a song. |
| island_pe.csv | 116 | 지각동사를 영어 원문에 맞게 번역 | I heard Tom open the door. | I heard Tom open the door. |
| island_pe.csv | 118 | 지각동사를 영어 원문에 맞게 번역 | I heard my dad dance on the stage. | I heard my dad dance on the stage. |
| island_pe.csv | 120 | 지시·부탁에 어울리는 행동과 번역으로 교체 | She asked my dad to cry loudly. | She asked my dad to speak clearly. |
| island_pe.csv | 128 | 지각동사를 영어 원문에 맞게 번역 | I watched the girl enter the room. | I watched the girl enter the room. |
| island_pe.csv | 133 | 지각동사를 영어 원문에 맞게 번역 | I noticed him enter the room. | I noticed him enter the room. |
| island_pe.csv | 140 | 지각동사를 영어 원문에 맞게 번역 | I heard the boy open the door. | I heard the boy open the door. |
| island_pe.csv | 143 | 지각동사를 영어 원문에 맞게 번역 | I noticed the girl cry loudly. | I noticed the girl cry loudly. |
| island_pe.csv | 146 | 지각동사를 영어 원문에 맞게 번역 | I noticed the boy sing a song. | I noticed the boy sing a song. |
| island_pe.csv | 147 | 지각동사를 영어 원문에 맞게 번역 | I heard the girl run in the park. | I heard the girl run in the park. |
| island_pe.csv | 154 | 지각동사를 영어 원문에 맞게 번역 | I saw the girl run in the park. | I saw the girl run in the park. |
| island_pe.csv | 156 | 지각동사를 영어 원문에 맞게 번역 | I noticed him cry loudly. | I noticed him cry loudly. |
| island_pe.csv | 158 | 지각동사를 영어 원문에 맞게 번역 | I saw Tom open the door. | I saw Tom open the door. |
| island_pe.csv | 160 | 지각동사를 영어 원문에 맞게 번역 | I watched the girl play the piano. | I watched the girl play the piano. |
| island_pe.csv | 167 | 지각동사를 영어 원문에 맞게 번역 | I heard him sing a song. | I heard him sing a song. |
| island_pe.csv | 169 | 지각동사를 영어 원문에 맞게 번역 | I watched the boy cross the street. | I watched the boy cross the street. |
| island_pe.csv | 173 | 지각동사를 영어 원문에 맞게 번역 | I heard my dad enter the room. | I heard my dad enter the room. |
| island_pe.csv | 175 | 지각동사를 영어 원문에 맞게 번역 | I watched him open the door. | I watched him open the door. |
| island_pe.csv | 180 | 지시·부탁에 어울리는 행동과 번역으로 교체 | The teacher told my dad to cry loudly. | The teacher told my dad to speak clearly. |
| island_pe.csv | 181 | 지각동사를 영어 원문에 맞게 번역 | I saw the girl open the door. | I saw the girl open the door. |
| island_pe.csv | 182 | 지각동사를 영어 원문에 맞게 번역 | I saw him run in the park. | I saw him run in the park. |
| island_pe.csv | 184 | 지각동사를 영어 원문에 맞게 번역 | I heard Tom sing a song. | I heard Tom sing a song. |
| island_pe.csv | 185 | 지각동사를 영어 원문에 맞게 번역 | I saw my dad cross the street. | I saw my dad cross the street. |
| island_pe.csv | 186 | 지각동사를 영어 원문에 맞게 번역 | I saw the girl sing a song. | I saw the girl sing a song. |
| island_pe.csv | 190 | 지각동사를 영어 원문에 맞게 번역 | I watched the boy open the door. | I watched the boy open the door. |
| island_pe.csv | 199 | 지각동사를 영어 원문에 맞게 번역 | I watched him dance on the stage. | I watched him dance on the stage. |
| island_pe.csv | 201 | 지시·부탁에 어울리는 행동과 번역으로 교체 | She asked her to cry loudly. | She asked her to speak clearly. |
| island_pe.csv | 210 | 지각동사를 영어 원문에 맞게 번역 | I watched my dad open the door. | I watched my dad open the door. |
| island_pe.csv | 216 | 지각동사를 영어 원문에 맞게 번역 | I watched my dad sing a song. | I watched my dad sing a song. |
| island_pe.csv | 225 | 지각동사를 영어 원문에 맞게 번역 | I heard him play the piano. | I heard him play the piano. |
| island_pe.csv | 228 | 지각동사를 영어 원문에 맞게 번역 | I watched the boy enter the room. | I watched the boy enter the room. |
| island_pe.csv | 230 | 지각동사를 영어 원문에 맞게 번역 | I heard the boy play the piano. | I heard the boy play the piano. |
| island_pe.csv | 238 | 지각동사를 영어 원문에 맞게 번역 | I noticed her play the piano. | I noticed her play the piano. |
| island_pe.csv | 239 | 지각동사를 영어 원문에 맞게 번역 | I noticed her cry loudly. | I noticed her cry loudly. |
| island_pe.csv | 252 | 지각동사를 영어 원문에 맞게 번역 | I watched her cry loudly. | I watched her cry loudly. |
| island_pe.csv | 255 | 지각동사를 영어 원문에 맞게 번역 | I noticed Tom cross the street. | I noticed Tom cross the street. |
| island_pe.csv | 256 | 지각동사를 영어 원문에 맞게 번역 | I watched him sing a song. | I watched him sing a song. |
| island_pe.csv | 258 | 지각동사를 영어 원문에 맞게 번역 | I heard her cross the street. | I heard her cross the street. |
| island_pe.csv | 259 | 지시·부탁에 어울리는 행동과 번역으로 교체 | She asked Tom to cry loudly. | She asked Tom to speak clearly. |
| island_pe.csv | 260 | 지각동사를 영어 원문에 맞게 번역 | I heard the girl play the piano. | I heard the girl play the piano. |
| island_pe.csv | 262 | 지각동사를 영어 원문에 맞게 번역 | I noticed him play the piano. | I noticed him play the piano. |
| island_pe.csv | 263 | 지각동사를 영어 원문에 맞게 번역 | I noticed Tom dance on the stage. | I noticed Tom dance on the stage. |
| island_pe.csv | 267 | 지각동사를 영어 원문에 맞게 번역 | I saw Tom run in the park. | I saw Tom run in the park. |
| island_pe.csv | 277 | 지각동사를 영어 원문에 맞게 번역 | I saw her enter the room. | I saw her enter the room. |
| island_pe.csv | 280 | 지각동사를 영어 원문에 맞게 번역 | I noticed the boy open the door. | I noticed the boy open the door. |
| island_pe.csv | 282 | 지각동사를 영어 원문에 맞게 번역 | I watched Tom cry loudly. | I watched Tom cry loudly. |
| island_pe.csv | 283 | 지각동사를 영어 원문에 맞게 번역 | I saw Tom dance on the stage. | I saw Tom dance on the stage. |
| island_pe.csv | 284 | 지각동사를 영어 원문에 맞게 번역 | I watched the girl cross the street. | I watched the girl cross the street. |
| island_pe.csv | 295 | 지각동사를 영어 원문에 맞게 번역 | I watched Tom dance on the stage. | I watched Tom dance on the stage. |
| island_pe.csv | 300 | 지각동사를 영어 원문에 맞게 번역 | I heard the boy dance on the stage. | I heard the boy dance on the stage. |
| island_pe.csv | 305 | 지각동사를 영어 원문에 맞게 번역 | I noticed the boy play the piano. | I noticed the boy play the piano. |
| island_pe.csv | 311 | 지각동사를 영어 원문에 맞게 번역 | I heard the girl cross the street. | I heard the girl cross the street. |
| island_pe.csv | 312 | 지각동사를 영어 원문에 맞게 번역 | I heard her sing a song. | I heard her sing a song. |
| island_pe.csv | 319 | 지각동사를 영어 원문에 맞게 번역 | I saw her cry loudly. | I saw her cry loudly. |
| island_pe.csv | 320 | 지각동사를 영어 원문에 맞게 번역 | I noticed my dad sing a song. | I noticed my dad sing a song. |
| island_pe.csv | 326 | 지각동사를 영어 원문에 맞게 번역 | I saw the boy open the door. | I saw the boy open the door. |
| island_pe.csv | 334 | 지각동사를 영어 원문에 맞게 번역 | I heard her dance on the stage. | I heard her dance on the stage. |
| island_pe.csv | 336 | 지각동사를 영어 원문에 맞게 번역 | I noticed Tom play the piano. | I noticed Tom play the piano. |
| island_pe.csv | 339 | 지시·부탁에 어울리는 행동과 번역으로 교체 | The teacher told Tom to cry loudly. | The teacher told Tom to speak clearly. |
| island_pe.csv | 344 | 지각동사를 영어 원문에 맞게 번역 | I heard him enter the room. | I heard him enter the room. |
| island_pe.csv | 351 | 지각동사를 영어 원문에 맞게 번역 | I noticed her enter the room. | I noticed her enter the room. |
| island_pe.csv | 353 | 지각동사를 영어 원문에 맞게 번역 | I noticed the girl play the piano. | I noticed the girl play the piano. |
| island_pe.csv | 357 | 지각동사를 영어 원문에 맞게 번역 | I saw the boy cross the street. | I saw the boy cross the street. |
| island_pe.csv | 362 | 지각동사를 영어 원문에 맞게 번역 | I noticed the girl sing a song. | I noticed the girl sing a song. |
| island_pf.csv | 551 | 경험 표현에 어울리는 소재 사용 | Mr. Kim has never eaten an apple. | Mr. Kim has never eaten a dragon fruit. |
| island_ps.csv | 17 | 수동태 행위자를 일상적인 역할로 교체 | The door was opened by a famous artist last night. | The door was opened by a security guard last night. |
| island_ps.csv | 24 | 수동태 행위자를 일상적인 역할로 교체 | The tickets were sold by a famous artist last week. | The tickets were sold by a ticket clerk last week. |
| island_ps.csv | 25 | 수동태 행위자를 일상적인 역할로 교체 | The wallet was found by a famous artist last year. | The wallet was found by a passerby last year. |
| island_ps.csv | 37 | 수동태 행위자를 일상적인 역할로 교체 | The bike is repaired by a famous artist every day. | The bike is repaired by a mechanic every day. |
| island_ps.csv | 88 | 수동태 행위자를 일상적인 역할로 교체 | The bike was repaired by a famous artist last year. | The bike was repaired by a mechanic last year. |
| island_ps.csv | 89 | 수동태 행위자를 일상적인 역할로 교체 | The cakes are made by a famous artist every morning. | The cakes are made by a baker every morning. |
| island_ps.csv | 108 | 수동태 행위자를 일상적인 역할로 교체 | The door was opened by a famous artist last night. | The door was opened by a security guard last night. |
| island_ps.csv | 109 | 수동태 행위자를 일상적인 역할로 교체 | The shop is closed by a famous artist every week. | The shop is closed by the shop owner every week. |
| island_ps.csv | 112 | 수동태 행위자를 일상적인 역할로 교체 | The bag was stolen by a famous artist last week. | The bag was stolen by a thief last week. |
| island_ps.csv | 118 | 수동태 행위자를 일상적인 역할로 교체 | The letters were written by a famous artist last night. | The letters were written by a student last night. |
| island_ps.csv | 137 | 수동태 행위자를 일상적인 역할로 교체 | The cakes were made by a famous artist last year. | The cakes were made by a baker last year. |
| island_ps.csv | 156 | 수동태 행위자를 일상적인 역할로 교체 | The dinner was cooked by a famous artist yesterday. | The dinner was cooked by the chef yesterday. |
| island_ps.csv | 189 | 수동태 행위자를 일상적인 역할로 교체 | The shop was closed by a famous artist yesterday. | The shop was closed by the shop owner yesterday. |
| island_ps.csv | 194 | 수동태 행위자를 일상적인 역할로 교체 | The cakes were made by a famous artist last week. | The cakes were made by a baker last week. |
| island_ps.csv | 215 | 수동태 행위자를 일상적인 역할로 교체 | The door was opened by a famous artist last year. | The door was opened by a security guard last year. |
| island_ps.csv | 219 | 수동태 행위자를 일상적인 역할로 교체 | The dinner was cooked by a famous artist last year. | The dinner was cooked by the chef last year. |
| island_ps.csv | 225 | 수동태 행위자를 일상적인 역할로 교체 | Were the letters written by a famous artist yesterday? | Were the letters written by a student yesterday? |
| island_ps.csv | 241 | 수동태 행위자를 일상적인 역할로 교체 | Were the cakes made by a famous artist yesterday? | Were the cakes made by a baker yesterday? |
| island_ps.csv | 265 | 수동태 행위자를 일상적인 역할로 교체 | Was the dinner cooked by a famous artist yesterday? | Was the dinner cooked by the chef yesterday? |
| island_ps.csv | 294 | 수동태 행위자를 일상적인 역할로 교체 | Were the tickets sold by a famous artist yesterday? | Were the tickets sold by a ticket clerk yesterday? |
| island_rv.csv | 37 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the hospital where my family lives. | This is the hospital where my father works. |
| island_rv.csv | 40 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the hospital where he grew up. | This is the hospital where he was treated. |
| island_rv.csv | 43 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the hospital where I learned English. | This is the hospital where I volunteered. |
| island_rv.csv | 45 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the hospital where the festival is held. | This is the hospital where the ceremony was held. |
| island_rv.csv | 56 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the school where I was born. | This is the school where I learned to read. |
| island_rv.csv | 57 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the school where my family lives. | This is the school where my sister teaches. |
| island_rv.csv | 60 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the school where he grew up. | This is the school where he studied art. |
| island_rv.csv | 62 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the school where they stayed. | This is the school where they took the test. |
| island_rv.csv | 66 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where I was born. | This is the restaurant where I celebrated my birthday. |
| island_rv.csv | 67 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where my family lives. | This is the restaurant where my family eats on Sundays. |
| island_rv.csv | 70 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where he grew up. | This is the restaurant where he had his first job. |
| island_rv.csv | 72 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where they stayed. | This is the restaurant where they had dinner. |
| island_rv.csv | 73 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where I learned English. | This is the restaurant where I first tried sushi. |
| island_rv.csv | 75 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the restaurant where the festival is held. | This is the restaurant where the reception was held. |
| island_rv.csv | 76 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the park where I was born. | This is the park where I learned to ride a bike. |
| island_rv.csv | 77 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the park where my family lives. | This is the park where my family goes for walks. |
| island_rv.csv | 80 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the park where he grew up. | This is the park where he played as a child. |
| island_rv.csv | 82 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the park where they stayed. | This is the park where they camped overnight. |
| island_rv.csv | 83 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the park where I learned English. | This is the park where I watched the fireworks. |
| island_rv.csv | 86 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where I was born. | This is the shop where I bought my first guitar. |
| island_rv.csv | 87 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where my family lives. | This is the shop where my family buys bread. |
| island_rv.csv | 90 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where he grew up. | This is the shop where he bought his new shoes. |
| island_rv.csv | 92 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where they stayed. | This is the shop where they found the missing keys. |
| island_rv.csv | 93 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where I learned English. | This is the shop where I bought my English dictionary. |
| island_rv.csv | 94 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where we had lunch. | This is the shop where we bought our picnic supplies. |
| island_rv.csv | 95 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the shop where the festival is held. | This is the shop where the display was set up. |
| island_rv.csv | 96 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the library where I was born. | This is the library where I borrowed my first library book. |
| island_rv.csv | 97 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the library where my family lives. | This is the library where my family spends Saturday afternoons. |
| island_rv.csv | 100 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the library where he grew up. | This is the library where he studied for his exams. |
| island_rv.csv | 102 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the library where they stayed. | This is the library where they did their research. |
| island_rv.csv | 104 | 관계부사 선행사와 어울리는 상황으로 교체 | This is the library where we had lunch. | This is the library where we found the old map. |
| island_rv.csv | 107 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the day when I was born. | I remember the day when my sister was born. |
| island_rv.csv | 108 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the day when school starts. | I remember the day when school started. |
| island_rv.csv | 117 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the year when I was born. | I remember the year when my sister was born. |
| island_rv.csv | 118 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the year when school starts. | I remember the year when school started. |
| island_rv.csv | 127 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the week when I was born. | I remember the week when my sister was born. |
| island_rv.csv | 128 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the week when school starts. | I remember the week when school started. |
| island_rv.csv | 138 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the moment when school starts. | I remember the moment when school started. |
| island_rv.csv | 147 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the season when I was born. | I remember the season when my sister was born. |
| island_rv.csv | 148 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the season when school starts. | I remember the season when school started. |
| island_rv.csv | 157 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the night when I was born. | I remember the night when my sister was born. |
| island_rv.csv | 158 | 관계부사 선행사와 어울리는 상황으로 교체 | I remember the night when school starts. | I remember the night when school was canceled because of the snow. |
| island_rv.csv | 167 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the morning when I was born. | I remember the morning when my sister was born. |
| island_rv.csv | 168 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the morning when school starts. | I remember the morning when school started. |
| island_rv.csv | 177 | 출생 당시 상황을 직접 기억한다는 의미 교정 | I remember the time when I was born. | I remember the time when my sister was born. |
| island_rv.csv | 178 | 기억하는 과거 사건에 맞게 시제 교정 | I remember the time when school starts. | I remember the time when school started. |
| island_rv.csv | 401 | 관계부사 선행사와 어울리는 상황으로 교체 | Tell me how I learned English. | Tell me how you learned English. |
| island_sj.csv | 319 | 조건의 결과를 앞 행동과 연결 | If they opened the window, they would be happy. | If they opened the window, they would be cooler. |
| island_sj.csv | 320 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had gone to the park, the children would have been happy. | If the children had gone to the park, they would have been happy. |
| island_sj.csv | 321 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children read the newspaper, the children would be happy. | If the children read the newspaper, they would be happy. |
| island_sj.csv | 322 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my parents took a shower, my parents would be happy. | If my parents took a shower, they would be cleaner. |
| island_sj.csv | 323 | 조건의 결과를 앞 행동과 연결 | If Jisu had sold old books, Jisu would have been happy. | If Jisu had sold old books, Jisu would have been able to save some money. |
| island_sj.csv | 324 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students watched TV, the students would be happy. | If the students watched TV, they would be happy. |
| island_sj.csv | 325 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If our class learned Chinese, our class would be happy. | If our class learned Chinese, we would be able to speak with our visitors. |
| island_sj.csv | 326 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had brought my lunch, Mina would have been happy. | If Mina had brought my lunch, she would have been happy. |
| island_sj.csv | 327 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children met my friends, the children would be happy. | If the children met my friends, they would be happy. |
| island_sj.csv | 329 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had played computer games, my friends would have been happy. | If my friends had played computer games, they would have been happy. |
| island_sj.csv | 330 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle went to school, my uncle would be happy. | If my uncle went to school, he would be happy. |
| island_sj.csv | 331 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Mr. Kim had opened the window, Mr. Kim would have been happy. | If Mr. Kim had opened the window, he would have been cooler. |
| island_sj.csv | 332 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had gone to the market, the twins would have been happy. | If the twins had gone to the market, they would have been happy. |
| island_sj.csv | 333 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins found a wallet, the twins would be happy. | If the twins found a wallet, they would be happy. |
| island_sj.csv | 335 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents went to the library, my parents would be happy. | If my parents went to the library, they would be happy. |
| island_sj.csv | 337 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had written a letter, my parents would have been happy. | If my parents had written a letter, they would have been happy. |
| island_sj.csv | 338 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had built a house, my friends would have been happy. | If my friends had built a house, they would have been happy. |
| island_sj.csv | 339 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had used a smartphone, my friends would have been happy. | If my friends had used a smartphone, they would have been happy. |
| island_sj.csv | 340 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends walked to school, my friends would be happy. | If my friends walked to school, they would be happy. |
| island_sj.csv | 342 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends brought my lunch, my friends would be happy. | If my friends brought my lunch, they would be happy. |
| island_sj.csv | 343 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class found a wallet, our class would be happy. | If our class found a wallet, we would be happy. |
| island_sj.csv | 345 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom met my friends, Tom would be happy. | If Tom met my friends, he would be happy. |
| island_sj.csv | 347 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim taught English, Mr. Kim would be happy. | If Mr. Kim taught English, he would be happy. |
| island_sj.csv | 348 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had found a wallet, our class would have been happy. | If our class had found a wallet, we would have been happy. |
| island_sj.csv | 349 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins helped my mother, the twins would be happy. | If the twins helped my mother, they would be happy. |
| island_sj.csv | 351 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had ridden a bike, my brother would have been happy. | If my brother had ridden a bike, he would have been happy. |
| island_sj.csv | 352 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had found a wallet, the twins would have been happy. | If the twins had found a wallet, they would have been happy. |
| island_sj.csv | 353 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had learned Chinese, our class would have been happy. | If our class had learned Chinese, we would have been happy. |
| island_sj.csv | 354 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom studied English, Tom would be happy. | If Tom studied English, he would be happy. |
| island_sj.csv | 355 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim played the piano, Mr. Kim would be happy. | If Mr. Kim played the piano, he would be happy. |
| island_sj.csv | 356 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim played computer games, Mr. Kim would be happy. | If Mr. Kim played computer games, he would be happy. |
| island_sj.csv | 357 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina went to school, Mina would be happy. | If Mina went to school, she would be happy. |
| island_sj.csv | 358 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had played computer games, Mr. Kim would have been happy. | If Mr. Kim had played computer games, he would have been happy. |
| island_sj.csv | 359 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins washed the dishes, the twins would be happy. | If the twins washed the dishes, they would be happy. |
| island_sj.csv | 360 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins played the piano, the twins would be happy. | If the twins played the piano, they would be happy. |
| island_sj.csv | 361 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents finished the work, my parents would be happy. | If my parents finished the work, they would be happy. |
| island_sj.csv | 362 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children played soccer, the children would be happy. | If the children played soccer, they would be happy. |
| island_sj.csv | 366 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had helped my mother, my friends would have been happy. | If my friends had helped my mother, they would have been happy. |
| island_sj.csv | 371 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had gone to bed, my parents would have been happy. | If my parents had gone to bed, they would have been happy. |
| island_sj.csv | 372 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If the boys had taken a shower, the boys would have been happy. | If the boys had taken a shower, they would have been cleaner. |
| island_sj.csv | 374 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom sent an email, Tom would be happy. | If Tom sent an email, he would be happy. |
| island_sj.csv | 375 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had called my grandmother, my parents would have been happy. | If my parents had called my grandmother, they would have been happy. |
| island_sj.csv | 377 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class visited my uncle, our class would be happy. | If our class visited my uncle, we would be happy. |
| island_sj.csv | 378 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my parents had taken a shower, my parents would have been happy. | If my parents had taken a shower, they would have been cleaner. |
| island_sj.csv | 379 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had visited my uncle, the boys would have been happy. | If the boys had visited my uncle, they would have been happy. |
| island_sj.csv | 380 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents painted the wall, my parents would be happy. | If my parents painted the wall, they would be happy. |
| island_sj.csv | 381 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had bought some bread, my parents would have been happy. | If my parents had bought some bread, they would have been happy. |
| island_sj.csv | 382 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina built a house, Mina would be happy. | If Mina built a house, she would be happy. |
| island_sj.csv | 383 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had studied at the library, Mr. Kim would have been happy. | If Mr. Kim had studied at the library, he would have been happy. |
| island_sj.csv | 384 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina went to the market, Mina would be happy. | If Mina went to the market, she would be happy. |
| island_sj.csv | 387 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my sister fixed the computer, my sister would be happy. | If my sister fixed the computer, she would be able to use it again. |
| island_sj.csv | 388 | 조건의 결과를 앞 행동과 연결 | If they opened the window, they would be happy. | If they opened the window, they would be cooler. |
| island_sj.csv | 389 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had written a letter, the children would have been happy. | If the children had written a letter, they would have been happy. |
| island_sj.csv | 390 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister bought a new bag, my sister would be happy. | If my sister bought a new bag, she would be happy. |
| island_sj.csv | 393 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had cooked dinner, the twins would have been happy. | If the twins had cooked dinner, they would have been happy. |
| island_sj.csv | 394 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother rode a bike, my brother would be happy. | If my brother rode a bike, he would be happy. |
| island_sj.csv | 395 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If the boys took a shower, the boys would be happy. | If the boys took a shower, they would be cleaner. |
| island_sj.csv | 396 | 조건의 결과를 앞 행동과 연결 | If I had sold old books, I would have been happy. | If I had sold old books, I would have been able to save some money. |
| island_sj.csv | 397 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had called my grandmother, our class would have been happy. | If our class had called my grandmother, we would have been happy. |
| island_sj.csv | 398 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim studied at the library, Mr. Kim would be happy. | If Mr. Kim studied at the library, he would be happy. |
| island_sj.csv | 401 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had built a house, Mina would have been happy. | If Mina had built a house, she would have been happy. |
| island_sj.csv | 402 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had walked to school, the children would have been happy. | If the children had walked to school, they would have been happy. |
| island_sj.csv | 403 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina invited some friends, Mina would be happy. | If Mina invited some friends, she would be happy. |
| island_sj.csv | 404 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had helped my mother, the twins would have been happy. | If the twins had helped my mother, they would have been happy. |
| island_sj.csv | 405 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister had cleaned the room, my sister would have been happy. | If my sister had cleaned the room, she would have been happy. |
| island_sj.csv | 406 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother studied at the library, my brother would be happy. | If my brother studied at the library, he would be happy. |
| island_sj.csv | 407 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had studied at the library, the students would have been happy. | If the students had studied at the library, they would have been happy. |
| island_sj.csv | 410 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had washed the dishes, the twins would have been happy. | If the twins had washed the dishes, they would have been happy. |
| island_sj.csv | 411 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had swum in the pool, my parents would have been happy. | If my parents had swum in the pool, they would have been happy. |
| island_sj.csv | 412 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had run in the park, the children would have been happy. | If the children had run in the park, they would have been happy. |
| island_sj.csv | 413 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had gone to bed, Tom would have been happy. | If Tom had gone to bed, he would have been happy. |
| island_sj.csv | 415 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had found a wallet, our class would have been happy. | If our class had found a wallet, we would have been happy. |
| island_sj.csv | 416 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim taught English, Mr. Kim would be happy. | If Mr. Kim taught English, he would be happy. |
| island_sj.csv | 417 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children ran in the park, the children would be happy. | If the children ran in the park, they would be happy. |
| island_sj.csv | 420 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents called my grandmother, my parents would be happy. | If my parents called my grandmother, they would be happy. |
| island_sj.csv | 422 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys carried the bag, the boys would be happy. | If the boys carried the bag, they would be happy. |
| island_sj.csv | 423 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had written a diary, Tom would have been happy. | If Tom had written a diary, he would have been happy. |
| island_sj.csv | 424 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina built a house, Mina would be happy. | If Mina built a house, she would be happy. |
| island_sj.csv | 425 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had studied math, Tom would have been happy. | If Tom had studied math, he would have been happy. |
| island_sj.csv | 426 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had cleaned the room, Mr. Kim would have been happy. | If Mr. Kim had cleaned the room, he would have been happy. |
| island_sj.csv | 427 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim sent an email, Mr. Kim would be happy. | If Mr. Kim sent an email, he would be happy. |
| island_sj.csv | 429 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my sister fixed the computer, my sister would be happy. | If my sister fixed the computer, she would be able to use it again. |
| island_sj.csv | 431 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had visited my uncle, our class would have been happy. | If our class had visited my uncle, we would have been happy. |
| island_sj.csv | 433 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina went to school, Mina would be happy. | If Mina went to school, she would be happy. |
| island_sj.csv | 434 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had swum in the river, my brother would have been happy. | If my brother had swum in the river, he would have been happy. |
| island_sj.csv | 435 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim sent an email, Mr. Kim would be happy. | If Mr. Kim sent an email, he would be happy. |
| island_sj.csv | 436 | 조건의 결과를 앞 행동과 연결 | If they had opened the window, they would have been happy. | If they had opened the window, they would have been cooler. |
| island_sj.csv | 437 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had gone to the library, my parents would have been happy. | If my parents had gone to the library, they would have been happy. |
| island_sj.csv | 438 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had written a diary, Tom would have been happy. | If Tom had written a diary, he would have been happy. |
| island_sj.csv | 439 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents finished the work, my parents would be happy. | If my parents finished the work, they would be happy. |
| island_sj.csv | 440 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had played the piano, the twins would have been happy. | If the twins had played the piano, they would have been happy. |
| island_sj.csv | 442 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had written a diary, the boys would have been happy. | If the boys had written a diary, they would have been happy. |
| island_sj.csv | 443 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents cleaned the room, my parents would be happy. | If my parents cleaned the room, they would be happy. |
| island_sj.csv | 444 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends built a house, my friends would be happy. | If my friends built a house, they would be happy. |
| island_sj.csv | 445 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had used a smartphone, Tom would have been happy. | If Tom had used a smartphone, he would have been happy. |
| island_sj.csv | 446 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had studied math, our class would have been happy. | If our class had studied math, we would have been happy. |
| island_sj.csv | 448 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had studied at the library, Mr. Kim would have been happy. | If Mr. Kim had studied at the library, he would have been happy. |
| island_sj.csv | 449 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had held a meeting, my brother would have been happy. | If my brother had held a meeting, he would have been happy. |
| island_sj.csv | 450 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had brought my lunch, my friends would have been happy. | If my friends had brought my lunch, they would have been happy. |
| island_sj.csv | 451 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends walked to school, my friends would be happy. | If my friends walked to school, they would be happy. |
| island_sj.csv | 452 | 조건의 결과를 앞 행동과 연결 | If I had sold old books, I would have been happy. | If I had sold old books, I would have been able to save some money. |
| island_sj.csv | 455 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had invited some friends, Tom would have been happy. | If Tom had invited some friends, he would have been happy. |
| island_sj.csv | 456 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom loved music, Tom would be happy. | If Tom loved music, he would be happy. |
| island_sj.csv | 458 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had built a house, the children would have been happy. | If the children had built a house, they would have been happy. |
| island_sj.csv | 460 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents went to the park, my parents would be happy. | If my parents went to the park, they would be happy. |
| island_sj.csv | 461 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had swum in the pool, my parents would have been happy. | If my parents had swum in the pool, they would have been happy. |
| island_sj.csv | 462 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had taught English, Mr. Kim would have been happy. | If Mr. Kim had taught English, he would have been happy. |
| island_sj.csv | 464 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends cooked dinner, my friends would be happy. | If my friends cooked dinner, they would be happy. |
| island_sj.csv | 465 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister read the newspaper, my sister would be happy. | If my sister read the newspaper, she would be happy. |
| island_sj.csv | 466 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had painted the wall, my parents would have been happy. | If my parents had painted the wall, they would have been happy. |
| island_sj.csv | 467 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had gone to the park, my parents would have been happy. | If my parents had gone to the park, they would have been happy. |
| island_sj.csv | 468 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children met my friends, the children would be happy. | If the children met my friends, they would be happy. |
| island_sj.csv | 469 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim cleaned the room, Mr. Kim would be happy. | If Mr. Kim cleaned the room, he would be happy. |
| island_sj.csv | 470 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class found a wallet, our class would be happy. | If our class found a wallet, we would be happy. |
| island_sj.csv | 471 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If the boys had taken a shower, the boys would have been happy. | If the boys had taken a shower, they would have been cleaner. |
| island_sj.csv | 472 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students loved music, the students would be happy. | If the students loved music, they would be happy. |
| island_sj.csv | 473 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had played the piano, the students would have been happy. | If the students had played the piano, they would have been happy. |
| island_sj.csv | 474 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had bought some bread, my parents would have been happy. | If my parents had bought some bread, they would have been happy. |
| island_sj.csv | 476 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom met my friends, Tom would be happy. | If Tom met my friends, he would be happy. |
| island_sj.csv | 478 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students washed the dishes, the students would be happy. | If the students washed the dishes, they would be happy. |
| island_sj.csv | 479 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents bought some bread, my parents would be happy. | If my parents bought some bread, they would be happy. |
| island_sj.csv | 480 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom wrote a diary, Tom would be happy. | If Tom wrote a diary, he would be happy. |
| island_sj.csv | 481 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had watched TV, Mr. Kim would have been happy. | If Mr. Kim had watched TV, he would have been happy. |
| island_sj.csv | 482 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins played the piano, the twins would be happy. | If the twins played the piano, they would be happy. |
| island_sj.csv | 483 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had loved music, the students would have been happy. | If the students had loved music, they would have been happy. |
| island_sj.csv | 485 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had played the piano, Mr. Kim would have been happy. | If Mr. Kim had played the piano, he would have been happy. |
| island_sj.csv | 488 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had brought my lunch, Mina would have been happy. | If Mina had brought my lunch, she would have been happy. |
| island_sj.csv | 489 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had built a house, my friends would have been happy. | If my friends had built a house, they would have been happy. |
| island_sj.csv | 490 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children painted the wall, the children would be happy. | If the children painted the wall, they would be happy. |
| island_sj.csv | 491 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister bought a new bag, my sister would be happy. | If my sister bought a new bag, she would be happy. |
| island_sj.csv | 492 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle had finished the work, my uncle would have been happy. | If my uncle had finished the work, he would have been happy. |
| island_sj.csv | 493 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had taught English, Mr. Kim would have been happy. | If Mr. Kim had taught English, he would have been happy. |
| island_sj.csv | 497 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Tom had fixed the computer, Tom would have been happy. | If Tom had fixed the computer, he would have been able to use it again. |
| island_sj.csv | 498 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Tom had sold old books, Tom would have been happy. | If Tom had sold old books, he would have been able to save some money. |
| island_sj.csv | 499 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom went to bed, Tom would be happy. | If Tom went to bed, he would be happy. |
| island_sj.csv | 502 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom used a smartphone, Tom would be happy. | If Tom used a smartphone, he would be happy. |
| island_sj.csv | 503 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim watched TV, Mr. Kim would be happy. | If Mr. Kim watched TV, he would be happy. |
| island_sj.csv | 505 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister studied English, my sister would be happy. | If my sister studied English, she would be happy. |
| island_sj.csv | 509 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents went to the park, my parents would be happy. | If my parents went to the park, they would be happy. |
| island_sj.csv | 510 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had carried the bag, Mr. Kim would have been happy. | If Mr. Kim had carried the bag, he would have been happy. |
| island_sj.csv | 511 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom studied English, Tom would be happy. | If Tom studied English, he would be happy. |
| island_sj.csv | 514 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had cleaned the room, my parents would have been happy. | If my parents had cleaned the room, they would have been happy. |
| island_sj.csv | 515 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom loved music, Tom would be happy. | If Tom loved music, he would be happy. |
| island_sj.csv | 517 | 조건의 결과를 앞 행동과 연결 | If we opened the window, we would be happy. | If we opened the window, we would be cooler. |
| island_sj.csv | 521 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children went to the park, the children would be happy. | If the children went to the park, they would be happy. |
| island_sj.csv | 524 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had invited some friends, Mina would have been happy. | If Mina had invited some friends, she would have been happy. |
| island_sj.csv | 525 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had helped my mother, my friends would have been happy. | If my friends had helped my mother, they would have been happy. |
| island_sj.csv | 526 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle had studied English, my uncle would have been happy. | If my uncle had studied English, he would have been happy. |
| island_sj.csv | 529 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys learned Chinese, the boys would be happy. | If the boys learned Chinese, they would be happy. |
| island_sj.csv | 532 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had called my grandmother, my parents would have been happy. | If my parents had called my grandmother, they would have been happy. |
| island_sj.csv | 535 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had finished the work, the boys would have been happy. | If the boys had finished the work, they would have been happy. |
| island_sj.csv | 537 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class ate an apple, our class would be happy. | If our class ate an apple, we would be happy. |
| island_sj.csv | 538 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother made a cake, my brother would be happy. | If my brother made a cake, he would be happy. |
| island_sj.csv | 539 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Mr. Kim took a shower, Mr. Kim would be happy. | If Mr. Kim took a shower, he would be cleaner. |
| island_sj.csv | 540 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had loved music, Tom would have been happy. | If Tom had loved music, he would have been happy. |
| island_sj.csv | 541 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had eaten an apple, the twins would have been happy. | If the twins had eaten an apple, they would have been happy. |
| island_sj.csv | 542 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children built a house, the children would be happy. | If the children built a house, they would be happy. |
| island_sj.csv | 543 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle studied English, my uncle would be happy. | If my uncle studied English, he would be happy. |
| island_sj.csv | 545 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim studied at the library, Mr. Kim would be happy. | If Mr. Kim studied at the library, he would be happy. |
| island_sj.csv | 547 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children wrote a letter, the children would be happy. | If the children wrote a letter, they would be happy. |
| island_sj.csv | 548 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister had cleaned the room, my sister would have been happy. | If my sister had cleaned the room, she would have been happy. |
| island_sj.csv | 549 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister carried the bag, my sister would be happy. | If my sister carried the bag, she would be happy. |
| island_sj.csv | 550 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had gone to the park, the children would have been happy. | If the children had gone to the park, they would have been happy. |
| island_sj.csv | 551 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom used a smartphone, Tom would be happy. | If Tom used a smartphone, he would be happy. |
| island_sj.csv | 553 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina brought my lunch, Mina would be happy. | If Mina brought my lunch, she would be happy. |
| island_sj.csv | 554 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had finished the work, my parents would have been happy. | If my parents had finished the work, they would have been happy. |
| island_sj.csv | 558 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had drunk milk, our class would have been happy. | If our class had drunk milk, we would have been happy. |
| island_sj.csv | 559 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina invited some friends, Mina would be happy. | If Mina invited some friends, she would be happy. |
| island_sj.csv | 560 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had visited my uncle, the boys would have been happy. | If the boys had visited my uncle, they would have been happy. |
| island_sj.csv | 561 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom sent an email, Tom would be happy. | If Tom sent an email, he would be happy. |
| island_sj.csv | 562 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys bought some bread, the boys would be happy. | If the boys bought some bread, they would be happy. |
| island_sj.csv | 563 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had read a book, the children would have been happy. | If the children had read a book, they would have been happy. |
| island_sj.csv | 567 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class ate an apple, our class would be happy. | If our class ate an apple, we would be happy. |
| island_sj.csv | 568 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Tom sold old books, Tom would be happy. | If Tom sold old books, he would be able to save some money. |
| island_sj.csv | 569 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had drunk milk, our class would have been happy. | If our class had drunk milk, we would have been happy. |
| island_sj.csv | 573 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had cleaned the room, my parents would have been happy. | If my parents had cleaned the room, they would have been happy. |
| island_sj.csv | 574 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom invited some friends, Tom would be happy. | If Tom invited some friends, he would be happy. |
| island_sj.csv | 575 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys wrote a diary, the boys would be happy. | If the boys wrote a diary, they would be happy. |
| island_sj.csv | 576 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had gone to the market, the twins would have been happy. | If the twins had gone to the market, they would have been happy. |
| island_sj.csv | 577 | 조건의 결과를 앞 행동과 연결 | If Jisu had sold old books, Jisu would have been happy. | If Jisu had sold old books, Jisu would have been able to save some money. |
| island_sj.csv | 579 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had found a wallet, the boys would have been happy. | If the boys had found a wallet, they would have been happy. |
| island_sj.csv | 580 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had loved music, the children would have been happy. | If the children had loved music, they would have been happy. |
| island_sj.csv | 581 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys brought my lunch, the boys would be happy. | If the boys brought my lunch, they would be happy. |
| island_sj.csv | 582 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class called my grandmother, our class would be happy. | If our class called my grandmother, we would be happy. |
| island_sj.csv | 583 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had loved music, the students would have been happy. | If the students had loved music, they would have been happy. |
| island_sj.csv | 584 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother made a cake, my brother would be happy. | If my brother made a cake, he would be happy. |
| island_sj.csv | 586 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students played the piano, the students would be happy. | If the students played the piano, they would be happy. |
| island_sj.csv | 587 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had studied at the library, the students would have been happy. | If the students had studied at the library, they would have been happy. |
| island_sj.csv | 588 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina went to the market, Mina would be happy. | If Mina went to the market, she would be happy. |
| island_sj.csv | 589 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had invited some friends, Mina would have been happy. | If Mina had invited some friends, she would have been happy. |
| island_sj.csv | 590 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Tom sold old books, Tom would be happy. | If Tom sold old books, he would be able to save some money. |
| island_sj.csv | 591 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had studied English, Tom would have been happy. | If Tom had studied English, he would have been happy. |
| island_sj.csv | 592 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother rode a bike, my brother would be happy. | If my brother rode a bike, he would be happy. |
| island_sj.csv | 593 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys bought some bread, the boys would be happy. | If the boys bought some bread, they would be happy. |
| island_sj.csv | 594 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Mr. Kim had taken a shower, Mr. Kim would have been happy. | If Mr. Kim had taken a shower, he would have been cleaner. |
| island_sj.csv | 595 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had eaten lunch, my friends would have been happy. | If my friends had eaten lunch, they would have been happy. |
| island_sj.csv | 596 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys made a cake, the boys would be happy. | If the boys made a cake, they would be happy. |
| island_sj.csv | 597 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had cooked dinner, my friends would have been happy. | If my friends had cooked dinner, they would have been happy. |
| island_sj.csv | 598 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had eaten lunch, the students would have been happy. | If the students had eaten lunch, they would have been happy. |
| island_sj.csv | 599 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys drank milk, the boys would be happy. | If the boys drank milk, they would be happy. |
| island_sj.csv | 600 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom went to bed, Tom would be happy. | If Tom went to bed, he would be happy. |
| island_sj.csv | 601 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister ran in the park, my sister would be happy. | If my sister ran in the park, she would be happy. |
| island_sj.csv | 603 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had drunk milk, the boys would have been happy. | If the boys had drunk milk, they would have been happy. |
| island_sj.csv | 605 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had brought my lunch, my friends would have been happy. | If my friends had brought my lunch, they would have been happy. |
| island_sj.csv | 606 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim watched a movie, Mr. Kim would be happy. | If Mr. Kim watched a movie, he would be happy. |
| island_sj.csv | 607 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children walked to school, the children would be happy. | If the children walked to school, they would be happy. |
| island_sj.csv | 608 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys finished the work, the boys would be happy. | If the boys finished the work, they would be happy. |
| island_sj.csv | 609 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys found a wallet, the boys would be happy. | If the boys found a wallet, they would be happy. |
| island_sj.csv | 610 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class drank milk, our class would be happy. | If our class drank milk, we would be happy. |
| island_sj.csv | 612 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had played computer games, Mr. Kim would have been happy. | If Mr. Kim had played computer games, he would have been happy. |
| island_sj.csv | 613 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class studied math, our class would be happy. | If our class studied math, we would be happy. |
| island_sj.csv | 614 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had gone to the market, Mina would have been happy. | If Mina had gone to the market, she would have been happy. |
| island_sj.csv | 615 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister had bought a new bag, my sister would have been happy. | If my sister had bought a new bag, she would have been happy. |
| island_sj.csv | 618 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students loved music, the students would be happy. | If the students loved music, they would be happy. |
| island_sj.csv | 620 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Tom had met my friends, Tom would have been happy. | If Tom had met my friends, he would have been happy. |
| island_sj.csv | 623 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had gone to the library, my friends would have been happy. | If my friends had gone to the library, they would have been happy. |
| island_sj.csv | 625 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends cooked dinner, my friends would be happy. | If my friends cooked dinner, they would be happy. |
| island_sj.csv | 629 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Mr. Kim took a shower, Mr. Kim would be happy. | If Mr. Kim took a shower, he would be cleaner. |
| island_sj.csv | 630 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had cooked dinner, the twins would have been happy. | If the twins had cooked dinner, they would have been happy. |
| island_sj.csv | 631 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had cleaned the room, Mr. Kim would have been happy. | If Mr. Kim had cleaned the room, he would have been happy. |
| island_sj.csv | 632 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my sister had fixed the computer, my sister would have been happy. | If my sister had fixed the computer, she would have been able to use it again. |
| island_sj.csv | 633 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children went to the park, the children would be happy. | If the children went to the park, they would be happy. |
| island_sj.csv | 636 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had gone to the library, my friends would have been happy. | If my friends had gone to the library, they would have been happy. |
| island_sj.csv | 637 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If my sister had fixed the computer, my sister would have been happy. | If my sister had fixed the computer, she would have been able to use it again. |
| island_sj.csv | 638 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class had learned Chinese, our class would have been happy. | If our class had learned Chinese, we would have been happy. |
| island_sj.csv | 640 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents went to the library, my parents would be happy. | If my parents went to the library, they would be happy. |
| island_sj.csv | 642 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle had written a diary, my uncle would have been happy. | If my uncle had written a diary, he would have been happy. |
| island_sj.csv | 645 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister had carried the bag, my sister would have been happy. | If my sister had carried the bag, she would have been happy. |
| island_sj.csv | 647 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle went to bed, my uncle would be happy. | If my uncle went to bed, he would be happy. |
| island_sj.csv | 649 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother swam in the river, my brother would be happy. | If my brother swam in the river, he would be happy. |
| island_sj.csv | 650 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students drank milk, the students would be happy. | If the students drank milk, they would be happy. |
| island_sj.csv | 652 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends had walked to school, my friends would have been happy. | If my friends had walked to school, they would have been happy. |
| island_sj.csv | 653 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had written a diary, the boys would have been happy. | If the boys had written a diary, they would have been happy. |
| island_sj.csv | 654 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents swam in the pool, my parents would be happy. | If my parents swam in the pool, they would be happy. |
| island_sj.csv | 655 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If our class studied math, our class would be happy. | If our class studied math, we would be happy. |
| island_sj.csv | 656 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins went to the market, the twins would be happy. | If the twins went to the market, they would be happy. |
| island_sj.csv | 657 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had carried the bag, the boys would have been happy. | If the boys had carried the bag, they would have been happy. |
| island_sj.csv | 658 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had found a wallet, the boys would have been happy. | If the boys had found a wallet, they would have been happy. |
| island_sj.csv | 659 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my sister had studied English, my sister would have been happy. | If my sister had studied English, she would have been happy. |
| island_sj.csv | 660 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had studied at the library, my brother would have been happy. | If my brother had studied at the library, he would have been happy. |
| island_sj.csv | 661 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had sent an email, Mr. Kim would have been happy. | If Mr. Kim had sent an email, he would have been happy. |
| island_sj.csv | 662 | 조건의 결과를 앞 행동과 연결 | If I sold old books, I would be happy. | If I sold old books, I would be able to save some money. |
| island_sj.csv | 663 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had studied at the library, my brother would have been happy. | If my brother had studied at the library, he would have been happy. |
| island_sj.csv | 664 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had carried the bag, the boys would have been happy. | If the boys had carried the bag, they would have been happy. |
| island_sj.csv | 665 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had eaten lunch, the students would have been happy. | If the students had eaten lunch, they would have been happy. |
| island_sj.csv | 667 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students had washed the dishes, the students would have been happy. | If the students had washed the dishes, they would have been happy. |
| island_sj.csv | 668 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had written a letter, my parents would have been happy. | If my parents had written a letter, they would have been happy. |
| island_sj.csv | 669 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents studied math, my parents would be happy. | If my parents studied math, they would be happy. |
| island_sj.csv | 670 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If the students had fixed the computer, the students would have been happy. | If the students had fixed the computer, they would have been able to use it again. |
| island_sj.csv | 671 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students drank milk, the students would be happy. | If the students drank milk, they would be happy. |
| island_sj.csv | 672 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the twins had read the newspaper, the twins would have been happy. | If the twins had read the newspaper, they would have been happy. |
| island_sj.csv | 674 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children had played soccer, the children would have been happy. | If the children had played soccer, they would have been happy. |
| island_sj.csv | 676 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends ate lunch, my friends would be happy. | If my friends ate lunch, they would be happy. |
| island_sj.csv | 677 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mina had gone to school, Mina would have been happy. | If Mina had gone to school, she would have been happy. |
| island_sj.csv | 678 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Mr. Kim had opened the window, Mr. Kim would have been happy. | If Mr. Kim had opened the window, he would have been cooler. |
| island_sj.csv | 679 | 조건의 결과를 앞 행동과 연결 | If we had opened the window, we would have been happy. | If we had opened the window, we would have been cooler. |
| island_sj.csv | 680 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim carried the bag, Mr. Kim would be happy. | If Mr. Kim carried the bag, he would be happy. |
| island_sj.csv | 683 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my parents had finished the work, my parents would have been happy. | If my parents had finished the work, they would have been happy. |
| island_sj.csv | 684 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends used a smartphone, my friends would be happy. | If my friends used a smartphone, they would be happy. |
| island_sj.csv | 685 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my friends played computer games, my friends would be happy. | If my friends played computer games, they would be happy. |
| island_sj.csv | 688 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my uncle wrote a diary, my uncle would be happy. | If my uncle wrote a diary, he would be happy. |
| island_sj.csv | 689 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the students ate lunch, the students would be happy. | If the students ate lunch, they would be happy. |
| island_sj.csv | 690 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If my brother had ridden a bike, my brother would have been happy. | If my brother had ridden a bike, he would have been happy. |
| island_sj.csv | 692 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the boys had learned Chinese, the boys would have been happy. | If the boys had learned Chinese, they would have been happy. |
| island_sj.csv | 693 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim watched a movie, Mr. Kim would be happy. | If Mr. Kim watched a movie, he would be happy. |
| island_sj.csv | 694 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children loved music, the children would be happy. | If the children loved music, they would be happy. |
| island_sj.csv | 695 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If the children loved music, the children would be happy. | If the children loved music, they would be happy. |
| island_sj.csv | 696 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If Tom fixed the computer, Tom would be happy. | If Tom fixed the computer, he would be able to use it again. |
| island_sj.csv | 697 | 조건절과 주절에서 반복한 주어를 대명사로 변경 / 조건의 결과를 앞 행동과 연결 | If the boys took a shower, the boys would be happy. | If the boys took a shower, they would be cleaner. |
| island_sj.csv | 698 | 조건절과 주절에서 반복한 주어를 대명사로 변경 | If Mr. Kim had played the piano, Mr. Kim would have been happy. | If Mr. Kim had played the piano, he would have been happy. |
| island_sx.csv | 74 | to부정사 생략에 맞춰 해설 교정 | I wanted to go, but she didn't want to. | I wanted to go, but she didn't want to. |
| syntax_d1.csv | 234 | 1형식 세트에 맞게 자동사구 사용 | The man sitting on the bench fell asleep | The man sitting on the bench dozed off |
| syntax_d1.csv | 306 | 1형식 세트에 맞게 자동사구 사용 | The kids in the back seat fell asleep | The kids in the back seat dozed off |
| syntax_d1.csv | 394 | 1형식 세트에 맞게 자동사구 사용 | The guardian tree that had attacked us fell asleep again | The guardian tree that had attacked us dozed off again |
| syntax_d1.csv | 557 | 1형식 세트에 맞게 자동사구 사용 | The child who had been crying fell asleep in his mother's arms | The child who had been crying dozed off in his mother's arms |
| syntax_d8.csv | 106 | 자연스러운 동명사 보어 예문으로 교체 | Our plan is leaving at six | Our favorite activity is watching birds |
| syntax_d8.csv | 158 | 문두 분사구문에 쉼표 추가 | Opening the door I saw a puppy | Opening the door, I saw a puppy |
| syntax_d8.csv | 211 | 문두 분사구문에 쉼표 추가 | Smiling at last the elder welcomed us | Smiling at last, the elder welcomed us |
