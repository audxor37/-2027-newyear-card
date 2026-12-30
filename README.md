# 🧧 2027 정미년 신년 부적 · 영수증 카드 생성기

5문항으로 알아보는 **2027 신년 부적 테스트**와 **카드 이미지 생성기**입니다.
서버·DB·유료 API 없이 **순수 정적 파일(HTML/CSS/JS)** 만으로 동작해서, Cloudflare Pages · GitHub Pages · Vercel 무료 티어에 **0원**으로 바로 올려 운영할 수 있습니다.

- 2027년은 **정미년(丁未年) · 붉은 양의 해** — 천간 丁(붉은빛) + 지지 未(양). (2026 병오년 `붉은 말의 해`의 다음 해)
- 5문항 → **16종 신년 부적**(재물운·인연운·커리어운·건강·회복운 × 홍매·금월·묵향·솜결) → 닉네임·오늘 날짜 기반 **행운 컬러·숫자·한마디** 개인화
- 결과물 이미지 2종 (Canvas 고해상도 PNG, 원클릭 저장)
  - **신년 부적 카드 1080×1920 (9:16 인스타 스토리 최적화)** — 4테마 실시간 전환: 정미 홍매화 / 금빛 달빛 / 먹색 미니멀 / 크림 코튼
  - **2026→2027 정산 영수증 800×1600** — 2026 수고 내역 · 2027 행운 적립 · 행운 지수 · 바코드
- 바이럴 공유: PNG 저장(`<a download>`), 결과 문구·링크 복사, Web Share API, **공유 링크로 열면 친구 화면에도 같은 결과 카드가 바로 열림**(`?t=…&a=…&d=…&n=…&th=…`)
- 수익화 슬롯: `config.js` 한 곳에서 `adMode: 'off' | 'preview' | 'live'` 전환(Google AdSense · Kakao AdFit), 결과 유형별 「2027 행운템」 제휴 카드(쿠팡파트너스 링크·공정위 대가성 문구)
- 앱 안에서 바로 눌러 보는 **미니앱 단일 HTML** 도 같이 빌드됨 (`mini-apps/newyear-2027-card/index.html`, 외부 요청 0건)

---

## 1. 파일 구조

```
web-platforms/2027-newyear-card/
├── index.html          화면 구조 (인트로 · 5문항 · 로딩 · 결과)
├── styles.css          디자인 (한지·홍주·금박, 다크 모드, 모바일 우선 반응형)
├── config.js        ★  운영 설정 — 사이트 주소 · 광고 모드 · 제휴 링크
├── data.js             5문항 · 16종 부적 · 개인화 문구 데이터
├── card-render.js      Canvas 렌더러 (부적 카드 4테마 + 영수증)
├── app.js              흐름 · 개인화 계산 · 저장 · 공유 · 광고 슬롯
├── og-image.png        카카오톡·SNS 공유 미리보기 (1200×630)
├── favicon.svg
├── robots.txt
├── sitemap.xml
├── ads.txt.example     AdSense 켤 때 ads.txt 로 이름 바꿔 사용
├── README.md
└── scripts/
    ├── build-miniapp.mjs   미니앱용 단일 HTML 빌드 (외부 요청 0건 검증 포함)
    ├── test-logic.mjs      로직 검증: 문법 · 데이터 · 1,280조합 전수 · 공유 · 빌드
    └── render-og.mjs       og-image.png 재생성 (선택, @napi-rs/canvas 필요)
```

> `scripts/` 폴더는 배포에 필요 없습니다(올려도 무해). 그대로 폴더 전체를 올려도 됩니다.

### 배포 전 바꿔야 할 주소 (기본값은 예시 도메인)

아래 파일의 `https://2027-newyear-card.pages.dev` 를 실제 배포 주소로 바꿉니다.

| 파일 | 항목 |
|---|---|
| `index.html` | `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` (4~6곳) |
| `robots.txt` | `Sitemap:` 한 줄 |
| `sitemap.xml` | `<loc>` |
| `config.js` | `site.url` (비워 두면 접속 주소를 자동 사용, OG·공유 링크에는 명시 권장) |

가장 빠른 방법 — 폴더에서 한 번에 치환:

```bash
grep -rl "2027-newyear-card.pages.dev" . | xargs sed -i 's#https://2027-newyear-card.pages.dev#https://내-실제-주소#g'
```

---

## 2. 0원 배포 — 3가지 중 하나

세 곳 모두 **HTTPS·CDN·무료 도메인(`*.pages.dev` / `*.github.io` / `*.vercel.app`)** 을 제공하고, 정적 파일이라 비용이 0원입니다. 커스텀 도메인은 별도 비용(연 1~2만 원대)이며 필수는 아닙니다.

### ⭐ A. Cloudflare Pages (가장 간단 · 추천)

**방법 1 — 폴더 업로드 (Git 없이 3분)**
1. <https://dash.cloudflare.com> 로그인 → 왼쪽 **Workers & Pages** → **Create** → **Pages** → **Upload assets**
2. 프로젝트 이름 입력(예: `2027-newyear-card`) → **Create project**
3. 이 폴더(`web-platforms/2027-newyear-card`)를 통째로 끌어다 놓고 **Deploy site**
4. `https://2027-newyear-card.pages.dev` 발급 → 위 표대로 주소 치환 후 다시 업로드

**방법 2 — CLI 한 줄**
```bash
npx wrangler pages deploy web-platforms/2027-newyear-card --project-name 2027-newyear-card
```
(처음에 Cloudflare 로그인 창이 뜹니다. `npx` 는 Node 18+ 필요)

**방법 3 — GitHub 자동 배포**
1. 이 저장소를 GitHub에 push
2. Cloudflare Pages → **Connect to Git** → 저장소 선택
3. Build command: **비움**, Build output directory: `web-platforms/2027-newyear-card`
4. Save and Deploy → 이후 push 할 때마다 자동 재배포

### B. GitHub Pages

1. GitHub에 새 저장소를 만들고 이 폴더 내용을 push
   ```bash
   cd web-platforms/2027-newyear-card
   git init && git add . && git commit -m "2027 newyear card"
   git branch -M main
   git remote add origin https://github.com/<아이디>/<저장소>.git
   git push -u origin main
   ```
2. 저장소 **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch** → Branch: `main` / `/ (root)` → Save
   - (저장소 루트가 아니라 하위 폴더에 올렸다면 `/docs` 또는 Actions 사용)
3. 1~2분 뒤 `https://<아이디>.github.io/<저장소>/` 공개
4. 공유 링크는 접속 주소(`location`)를 자동으로 쓰므로 하위 경로여도 그대로 동작합니다.

### C. Vercel

1. <https://vercel.com> → **Add New… → Project** → Git 저장소 Import
2. **Framework Preset: Other**, **Root Directory: `web-platforms/2027-newyear-card`**, Build Command·Output Directory 비움 → **Deploy**
3. `https://<프로젝트>.vercel.app` 발급
4. CLI 로 하려면: `npx vercel --prod web-platforms/2027-newyear-card`

> 💡 배포 직후 해 둘 것: 주소 치환(위 표) → 사이트를 카카오톡/텔레그램에 붙여 OG 이미지가 뜨는지 확인(카카오는 캐시가 있어 [카카오 디벨로퍼스 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 캐시 초기화 가능). Google Search Console · 네이버 서치어드바이저에 `sitemap.xml` 을 제출하면 검색 유입이 빨라집니다.

---

## 3. 수익화 설정 (모두 `config.js` 한 곳)

### 3-1. 광고 모드 — `adMode`

```js
adMode: 'off',   // 'off' | 'preview' | 'live'
```

| 모드 | 화면 | 광고 스크립트 |
|---|---|---|
| `off` (기본) | 광고 자리 숨김 (하단에 "광고 없이 운영 중" 안내만) | 로드 안 함 |
| `preview` | 점선 자리 표시(인트로 1 + 결과 2곳) — 관리자용 확인 | 로드 안 함 |
| `live` | `ads` 에 ID를 채운 슬롯만 실제 광고 게재 | AdSense / AdFit 만 |

슬롯 위치: `intro`(인트로 하단) · `result`(결과 본문 중간) · `bottom`(결과 하단).
결과 이미지(부적 카드·영수증) 위에는 광고를 올리지 않습니다 — 저장 버튼 오조작·정책 위반을 피하려고 본문 사이에만 배치했습니다.

### 3-2. Google AdSense 신청·연결

1. 사이트를 먼저 배포해 `https://…` 주소를 만듭니다(AdSense는 https·콘텐츠 있는 사이트만 심사).
2. <https://adsense.google.com> → 가입(구글 계정) → **사이트 → 사이트 추가** → 배포 주소 입력.
3. **소유권 확인** — 둘 중 편한 방법 하나:
   - **ads.txt 방식**: `ads.txt.example` 을 `ads.txt` 로 이름 바꾸고 `pub-0000000000000000` 을 내 게시자 ID로 바꿔 같은 폴더(사이트 루트)에 배포
   - **메타 태그 방식**: AdSense가 주는 `<meta name="google-adsense-account" content="ca-pub-…">` 를 `index.html` `<head>` 에 붙여 다시 배포
4. **검토 요청** → 보통 수일~2주 내 승인(거절 시 "가치 없는 콘텐츠" 사유가 흔하니, 결과 유형 소개 글·자주 묻는 질문을 조금 늘리거나 `og-image`·소개 문구를 보강하세요).
5. 승인 후 **광고 → 광고 단위별 → 디스플레이 광고** 새로 만들기(반응형) → 생성된 `data-ad-slot` 숫자를 복사.
6. `config.js` 에 입력하고 모드를 켭니다:
   ```js
   adMode: 'live',
   ads: {
     adsense: {
       client: 'ca-pub-1234567890123456',
       slots: { intro: '1111111111', result: '2222222222', bottom: '3333333333' }
     },
     ...
   }
   ```
   앱이 `adsbygoogle.js` 스크립트와 `<ins class="adsbygoogle">` 를 슬롯 위치에 자동으로 삽입합니다.
   (자동 광고를 함께 쓰고 싶다면 AdSense가 주는 스크립트를 `index.html` `<head>` 에 직접 넣어도 됩니다.)

> ⚠️ 광고 정책 기본: 광고임을 오인시키는 배치 금지(이미지 위·버튼처럼 꾸민 광고 금지), 클릭 유도 문구 금지, 개인정보·광고 안내 문구 페이지 내 유지(하단 "개인정보 · 광고 안내"에 이미 포함). 정책은 바뀔 수 있으니 게재 전 AdSense 정책 센터를 한 번 확인하세요.

### 3-3. Kakao AdFit 신청·연결

1. <https://adfit.kakao.com> (카카오광고) → 카카오 계정 로그인 → **매체 등록**(사이트 이름·URL·카테고리) → 심사(보통 1~3영업일).
2. **광고 단위 관리 → 광고 단위 생성** → 유형 **배너 320×100** → 단위 ID(`DAN-xxxxxxxxxxxx`) 복사. (슬롯 3곳에 각각 만들거나 같은 단위를 재사용)
3. `config.js`:
   ```js
   adMode: 'live',
   ads: {
     ...
     adfit: {
       units: { intro: 'DAN-xxxxxxxxxxxx', result: 'DAN-yyyyyyyyyyyy', bottom: 'DAN-zzzzzzzzzzzz' },
       width: 320, height: 100
     }
   }
   ```
4. 앱이 슬롯을 활성화할 때마다 `ba.min.js` 스크립트를 다시 실행해 광고를 그립니다(AdFit은 동적 삽입 시 스크립트 재실행이 필요).
5. AdSense와 AdFit을 같이 켜면 **같은 슬롯에 세로로 함께** 표시됩니다. 한 화면 광고가 많으면 이탈이 커지니 처음엔 한 곳(`intro` 또는 `result`)만 켜 보길 권합니다.

### 3-4. 쿠팡파트너스 「2027 행운템」 링크 교체 (수동 딥링크)

기본 상태의 「행운템」 카드는 쿠팡 **검색 결과로 연결되는 일반 링크**입니다(제휴 아님 → 대가성 문구가 뜨지 않음). 파트너스 링크로 바꾸는 법:

1. <https://partners.coupang.com> 가입 → 활동 승인 후 **링크 생성 도구** 열기
2. 상품을 고르거나, **검색 URL** `https://www.coupang.com/np/search?q=2027+가계부+다이어리` 를 넣어 내 파트너스 코드가 붙은 링크를 만들고 **짧은 링크**(`https://link.coupang.com/a/xxxxx`)를 복사
   - 카테고리/상품 페이지라면 주소창의 상품 URL을 그대로 넣어도 됩니다.
   - 수동으로 딥링크를 조립할 수도 있습니다: `https://link.coupang.com/re/AFFSDP?lptag=AF…&pageKey=…` 형태에 내 `lptag`(파트너스 ID)를 붙임 — **가급적 링크 생성 도구가 만들어 주는 주소를 그대로 붙여넣으세요.** (임의로 조립하면 추적이 끊길 수 있습니다)
3. `config.js` 의 해당 축 항목에 붙여넣고 `affiliate: true` 로 바꿉니다:
   ```js
   wealth: {
     name: '2027 머니 다이어리',
     hook: '들어오고 나가는 돈을 눈으로 보면, 새는 돈이 보여요.',
     query: '2027 가계부 다이어리',
     cta: '쿠팡에서 찾아보기',
     url: 'https://link.coupang.com/a/xxxxx',   // ← 파트너스 단축링크
     affiliate: true                            // ← true면 공정위 대가성 문구 자동 표시
   },
   ```
4. `affiliate: true` 인 항목이 하나라도 보이면 카드 아래에 `affiliate.disclosure` 문구가 자동으로 나오고 링크에 `rel="sponsored"` 가 붙습니다.
5. 상품명·가격·재고를 페이지에 직접 적지 않고 "쿠팡에서 찾아보기"로만 보내는 현재 방식이 정책상 안전합니다(가격은 자주 바뀜). 상품을 바꾸면 `name`·`hook`·`thumbnail` 도 같이 바꿔 주세요.

---

## 4. 수익 시뮬레이션 (보수적 가정)

> **모두 가정입니다. 실제 수익은 광고 단가·승인 여부·트래픽 질·계절에 따라 크게 달라지며 보장하지 않습니다.**
> 신년 콘텐츠는 **12월 마지막 주 ~ 1월 첫 2주**에 트래픽이 몰리고 2월 이후 급감하는 시즌형이라, 아래 숫자는 "한 해"가 아니라 **시즌 몇 주간의 누적**으로 보는 것이 현실적입니다.

**가정**

| 항목 | 값 |
|---|---|
| 방문 1명당 페이지뷰 | 1.8 |
| 광고 노출 | 인트로 1회 + 결과 2회 × 결과 도달률 55% = **2.1회/방문** |
| 광고 eCPM(노출 1,000회당) | 보수 1,000원 / 기본 2,000원 / 낙관 3,500원 (국내 디스플레이 광고 + AdFit 필러 혼합, 100% 채움 가정) |
| 제휴 | 결과 도달자 중 클릭 4% · 구매 3% · 객단가 2만 원 · 수수료 3%(600원/건) → **약 0.4원/방문** (보수 0.2 / 낙관 0.8) |

**월 방문자 1만 / 5만 / 10만 시나리오 (단위: 원)**

| 월 방문자 | 광고 노출 | 광고 수익 (보수/기본/낙관) | 제휴 수익 (보수/기본/낙관) | **합계 (보수/기본/낙관)** |
|---:|---:|---:|---:|---:|
| 1만 | 21,000 | 21,000 / 42,000 / 73,500 | 2,000 / 4,000 / 8,000 | **23,000 / 46,000 / 81,500** |
| 5만 | 105,000 | 105,000 / 210,000 / 367,500 | 10,000 / 20,000 / 40,000 | **115,000 / 230,000 / 407,500** |
| 10만 | 210,000 | 210,000 / 420,000 / 735,000 | 20,000 / 40,000 / 80,000 | **230,000 / 460,000 / 815,000** |

**해석**
- 원가: 도메인 없이 무료 호스팅이면 **0원**, 커스텀 도메인만 연 1~2만 원. 즉 방문이 조금만 나와도 손익분기입니다.
- 카톡 공유·인스타 스토리 저장이 핵심 바이럴 경로입니다. 시즌 전(12월 중순) 배포하고, 공유 문구에 링크가 붙는지 꼭 확인하세요.
- 광고 수익은 **AdSense 승인**이 걸려 있어야 나옵니다. 심사 기간을 감안해 시즌 2주 전에는 신청해 두는 게 좋습니다.
- 지급 기준·세금(사업소득/기타소득)은 각 플랫폼 정책과 국세청 안내를 확인하세요.

---

## 5. 로컬 실행 · 검증

```bash
# 정적 서버로 띄워 보기 (file://로는 공유 링크·클립보드가 제한될 수 있음)
cd web-platforms/2027-newyear-card
python3 -m http.server 8080
# → http://localhost:8080
```

```bash
# 1) JS 문법
for f in web-platforms/2027-newyear-card/*.js; do node --check "$f"; done

# 2) 로직 검증 (문법 · 데이터 · 5문항 1,280조합 전수 · 개인화 · 공유 링크 · HTML 결선 · 미니앱 빌드 검사)
node web-platforms/2027-newyear-card/scripts/test-logic.mjs

# 3) (선택) 실제 Canvas 렌더 스모크 — 16유형×4테마 카드 64장 + 영수증 16장
npm i @napi-rs/canvas      # 임시 폴더에 설치 후
NODE_PATH=$(pwd)/node_modules node web-platforms/2027-newyear-card/scripts/test-logic.mjs

# 4) 미니앱 단일 HTML 다시 빌드 (스타일·로직을 고친 뒤)
node web-platforms/2027-newyear-card/scripts/build-miniapp.mjs
mini-app create mini-apps/newyear-2027-card/index.html --icon 🧧
```

### 자주 쓰는 검증 포인트

- `?t=wealth-hongmae&a=31312&d=2026-12-30&n=행운아&th=hongmae` 처럼 **공유 링크를 직접 열어** 결과가 바로 뜨는지
- 결과 화면에서 **테마 4종 전환 → PNG 저장 → 결과 복사** 후 클립보드에 링크 포함 문구가 들어갔는지
- `config.js` 에서 `adMode: 'preview'` 로 바꿔 인트로 1 + 결과 2개의 점선 자리 확인
- 모바일(390px)·와이드(1280px)·다크 모드에서 가로 스크롤이 없는지

---

## 6. 구조와 데이터 (직접 고칠 때)

### 16종 부적 = 4축 × 4스타일

| 축 (Q2) | 홍매 `hongmae` | 금월 `moon` | 묵향 `ink` | 솜결 `cotton` |
|---|---|---|---|---|
| 재물운 `wealth` (財) | 홍매 개화 재물부 | 금월 만석 재물부 | 묵향 곳간 재물부 | 솜결 온정 재물부 |
| 인연운 `love` (緣) | 홍매 연화 인연부 | 금월 달빛 인연부 | 묵향 정담 인연부 | 솜결 온유 인연부 |
| 커리어운 `career` (昇) | 홍매 비상 승진부 | 금월 영달 승진부 | 묵향 장인 커리어부 | 솜결 화합 커리어부 |
| 건강·회복운 `vitality` (安) | 홍매 활력 건강부 | 금월 안면 회복부 | 묵향 명상 회복부 | 솜결 휴식 회복부 |

- **Q1(2026 회고)** → 영수증의 2026 수고 내역 + "다시 보는 2026" 문장
- **Q2(2027 소원)** → 4대 축, 부적의 큰 한자(財/緣/昇/安), 행운템 종류
- **Q3(에너지)** → 영수증 에너지 소모 항목 + 2027 꿀팁
- **Q4(끌리는 무드)** → 4스타일 = 카드 테마
- **Q5(꼭 지킬 한 가지)** → 한마디 마무리 문장 + 영수증 약속 항목
- **닉네임(선택, 최대 10자) + 오늘 날짜(KST)** → FNV 해시 시드로 행운 컬러(8색)·행운 숫자(11~99)·일련번호·행운 지수(82~98)·바코드 결정 (같은 입력 → 항상 같은 결과)

### 고치기

| 하고 싶은 것 | 파일 |
|---|---|
| 문항·유형 문구·부적 주석(문구) 바꾸기 | `data.js` (`QUESTIONS`, `TYPES`) |
| 카드 테마 색·모티프 바꾸기 | `card-render.js` (`THEMES`, `motifHongmae/Moon/Ink/Cotton`) |
| 앱 UI 색·폰트 | `styles.css` `:root` 변수 |
| 행운 컬러 목록 | `data.js` `PALETTE` |
| 공유 문구·해시태그 | `app.js` `buildShareText` / `config.js` `site.shareHashtags` |
| 광고·제휴 | `config.js` |
| OG 이미지 다시 그리기 | `scripts/render-og.mjs` (또는 `og-image.png` 를 직접 교체) |

### 저장(localStorage) 키

| 키 | 내용 |
|---|---|
| `ny2027.card.<epoch ms>` | 만든 부적 1건 (유형·답변 코드·닉네임·날짜·테마) — 최근 12개 유지, 인트로에 최근 4개 표시 |
| `ny2027.theme` | 마지막으로 고른 카드 테마 |
| `ny2027.nickname` | 마지막 닉네임 |

모두 **브라우저(기기) 안에만** 저장되고 서버로 전송되지 않습니다. 페이지 로드 시 저장값을 덮어쓰지 않으며, 사용자가 만들거나 고를 때만 기록합니다.

### 외부 요청

- 기본(`adMode: 'off'`) 상태에서 외부 요청은 **Google Fonts(Hahmlet · JetBrains Mono · Nanum Brush Script) 1곳뿐**입니다. 이 링크를 지우면 시스템 폰트로 대체되어 **외부 요청 0건**이 됩니다.
- `live` 모드에서만 AdSense/AdFit 스크립트를, 제휴 카드 클릭 시에만 쿠팡으로 이동합니다.
- **미니앱 빌드(`mini-apps/newyear-2027-card/index.html`)는 Google Fonts 링크를 제거**하고 앱 내장 폰트 이름만 사용하므로 외부 요청이 0건입니다.

---

## 7. 미니앱 (앱 안에서 즉시 확인)

`scripts/build-miniapp.mjs` 가 이 폴더의 `index.html`·`styles.css`·`config.js`·`data.js`·`card-render.js`·`app.js` 를 하나의 HTML 로 합쳐 `mini-apps/newyear-2027-card/index.html` 을 만듭니다.

- `<html lang="ko" data-wide>` · `env(safe-area-inset-bottom)` 패딩 · `alert/confirm/prompt` 미사용
- 외부 폰트/CDN/스크립트 0건 — Hahmlet · JetBrains Mono · Nanum Brush Script · Pretendard 등 앱 내장 폰트 이름만 사용
- `config.js` 의 `adMode: 'off'` 그대로(미니앱에서는 광고 자리·안내 문구 숨김), 공유 링크는 붙이지 않음
- Canvas PNG 저장은 `<a download href="data:image/png;…">` 로 처리 → 앱(iOS)에서는 공유 시트로 열림
- 최근 만든 카드·선택 테마는 `localStorage` 에 키별로 저장 → 다시 열어도 "최근 만든 부적"에 남음

웹 버전을 고친 뒤에는 항상 `build-miniapp.mjs` → `mini-app update ...` 순서로 미니앱을 갱신하세요.

---

## 8. 개인정보 · 광고 · 면책

- 닉네임·답변·최근 기록은 서버 없이 브라우저 `localStorage` 에만 저장됩니다. 회원가입·로그인·쿠키(자체) 없음.
- 광고(AdSense·AdFit)나 쿠팡파트너스 링크를 켜면 해당 제3자가 쿠키를 사용할 수 있으며, 페이지 하단 "개인정보 · 광고 안내"에 고지하고 있습니다. 정식 운영 시 필요하면 별도 개인정보처리방침 페이지를 추가하세요.
- 이 콘텐츠는 **재미로 보는 신년 운세**이며, 의학적·재정적·법적 조언이 아닙니다.
- "정미년 = 붉은 양의 해"는 60갑자에서 丁(천간, 붉은 계열)과 未(지지, 양)를 전통적 색·동물 배속으로 읽은 것입니다.

---

## 9. 배포 전 체크리스트

- [ ] `2027-newyear-card.pages.dev` → 실제 주소로 치환 (`index.html` · `robots.txt` · `sitemap.xml` · `config.js`)
- [ ] 배포 후 폰에서 인트로 → 5문항 → 결과 → 테마 전환 → PNG 저장 → 공유 링크 열기 확인
- [ ] 카카오톡에 링크 붙여 OG 이미지·제목 미리보기 확인
- [ ] (수익화 시작 시) `adMode: 'live'` + AdSense/AdFit ID 입력, `ads.txt` 배치
- [ ] (제휴) 쿠팡파트너스 링크 교체 + `affiliate: true` → 대가성 문구 노출 확인
- [ ] Search Console / 서치어드바이저에 `sitemap.xml` 제출
- [ ] 미니앱 갱신 시 `node scripts/build-miniapp.mjs` 실행 후 `mini-app update`
