# 수학의 길

중학교 1학년부터 대학 로봇공학에 필요한 수학까지 공부하는 개인용 학습 사이트. PC 화면(가로 1280px 이상) 기준. 디자인은 시안 1 「책」(종이 · 먹 · 주홍, 명조 본문, 여백 주석)으로 정했다.

## 여는 법

빌드가 필요 없다. `index.html` 을 브라우저로 열면 된다(파일을 바로 열어도 동작한다).

웹 주소로 열려면 GitHub Pages 를 켠다: 저장소 **Settings → Pages → Build and deployment** 에서 Source 를 *Deploy from a branch*, 브랜치를 고르고 폴더는 **/ (root)** 로 두고 Save. 몇 분 뒤 `https://jihoon380462.github.io/math_study/` 에서 열린다. 저장소가 공개(public)라서 이 주소도 누구나 열 수 있다. Pages 는 고른 브랜치 하나만 보여 주므로, 다른 브랜치에서 쓴 장은 그 브랜치에 합친 뒤에 보인다.

본문 서체(Noto Serif KR)는 Google Fonts 에서 불러오므로 인터넷이 있어야 의도한 모양이 된다. 수식(KaTeX)은 저장소에 들어 있어 오프라인에서도 그려진다.

## 구성

```
index.html                  첫 화면: 표지, 이어 읽기, 전 10권 목차
curriculum.html             전체 커리큘럼: 장마다 다루는 절과 로봇공학과의 연결
chapters/
  3-4-quadratic.html        제3권 Ⅳ 이차함수 (완성)
  _template.html            새 장을 만들 때 복사할 틀
assets/
  curriculum.js             전 10권 87장 커리큘럼 데이터 (장을 쓰면 여기에 file 을 적는다)
  book.css                  책 디자인 (색, 서체, 여백 주석, 그림, 목차 …)
  book.js                   책머리 · 목차 · 쪽 넘김 · 읽던 곳 저장 · 수식 렌더링 · 그림/숫자 끌기 도구
  vendor/katex/             KaTeX 0.19.1 (MIT)
designs/                    처음에 만든 디자인 시안 5종 (보관용)
```

## 새 장 쓰기

1. `chapters/_template.html` 을 복사해 `chapters/` 안에 새 이름으로 저장한다. 예: `chapters/3-3-quadratic-eq.html`
2. `assets/curriculum.js` 에서 그 장 줄에 파일 이름을 적는다. 예: `{ title: '이차방정식', file: 'chapters/3-3-quadratic-eq.html' },`
3. 본문을 쓴다.

권·장 번호, 장 첫머리의 숫자와 제목, 책머리, 목차, 앞뒤 장 링크는 2번의 한 줄을 보고 자동으로 채워진다.
2번이 필요한 이유: 빌드 없이 파일만으로 돌아가는 사이트라서 브라우저가 `chapters/` 폴더에 어떤 파일이 있는지 스스로 알 수 없다. 목차가 그 장을 알려면 이 한 줄이 있어야 한다.

본문에서 쓰는 것:

| 하고 싶은 것 | 쓰는 법 |
|---|---|
| 문장 속 수식 | `\( y = ax^2 \)` |
| 가운데 수식 · 번호 | `\[ … \tag{4.1} \]` |
| 절 | `<h2 data-sec="4.1"><span class="no">4.1</span>제목</h2>` — 목차와 책머리에 자동 반영 |
| 여백 주석 | 설명할 문단 바로 앞에 `<aside class="sn">…</aside>` |
| 정의 · 정리 상자 | `<div class="def">` |
| 심화 상자 | `<div class="further">` |
| 끌어서 바꾸는 숫자 | `<span class="scrub" data-var="a" data-min="-3" data-max="3" data-step="0.1"></span>` + 페이지 끝에서 `Book.live(상태, 다시그리기)` |
| 그래프 | `Book.fig(svg, {w, h}).panel({x:[…], y:[…]})` 후 `axes`, `curve`, `point`, `text` … |
| 접어 둔 답 · 유도 | `<details class="ex">`, `<details class="proof">` |

예시는 `chapters/3-4-quadratic.html` 에 모두 들어 있다.
