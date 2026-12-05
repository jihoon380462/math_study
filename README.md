# 수학의 길

중학교 1학년부터 대학 로봇공학에 필요한 수학까지 공부하는 개인용 학습 사이트. PC 화면(가로 1280px 이상) 기준. 디자인은 시안 1 「책」(종이 · 먹 · 주홍, 명조 본문, 여백 주석)으로 정했다.

## 여는 법

빌드가 필요 없다. `index.html` 을 브라우저로 열면 된다(파일을 바로 열어도 동작한다).
GitHub Pages 를 켜면(저장소 Settings → Pages → 브랜치 선택) 어디서든 주소로 열 수 있다.

본문 서체(Noto Serif KR)는 Google Fonts 에서 불러오므로 인터넷이 있어야 의도한 모양이 된다. 수식(KaTeX)은 저장소에 들어 있어 오프라인에서도 그려진다.

## 구성

```
index.html                  첫 화면: 표지, 이어 읽기, 전 9권 목차
chapters/
  3-4-quadratic.html        제3권 Ⅳ 이차함수 (완성)
  _template.html            새 장을 만들 때 복사할 틀
assets/
  curriculum.js             전 9권 목차 데이터 (장을 쓰면 여기에 file 을 적는다)
  book.css                  책 디자인 (색, 서체, 여백 주석, 그림, 목차 …)
  book.js                   책머리 · 목차 · 쪽 넘김 · 읽던 곳 저장 · 수식 렌더링 · 그림/숫자 끌기 도구
  vendor/katex/             KaTeX 0.19.1 (MIT)
designs/                    처음에 만든 디자인 시안 5종 (보관용)
```

## 새 장 쓰기

1. `chapters/_template.html` 을 복사해 `chapters/<권>-<장>-<이름>.html` 로 저장한다.
2. `<body data-vol="…" data-ch="…">` 의 권·장 번호를 맞춘다. 책머리, 목차, 앞뒤 장 링크는 자동으로 붙는다.
3. `assets/curriculum.js` 에서 해당 장에 `file: 'chapters/…html'` 을 적는다.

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
