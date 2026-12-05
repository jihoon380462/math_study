/* =========================================================
   수학의 길 · 공통 스크립트
   - 장 페이지: 파일 이름을 curriculum.js 의 file 과 맞춰 몇 권 몇 장인지 스스로 찾는다.
       책머리 · 장 번호 · 진행선 · 목차 · 쪽 넘김 · 수식 렌더링 · 읽던 곳 저장을 자동으로 붙인다.
   - 첫 화면:   <body data-page="home">
   - 페이지 스크립트에서 쓰는 도구: Book.live(끌어서 바꾸는 숫자), Book.fig(그림), Book.num/tex…(서식)
   file:// 로 열어도 동작하도록 모듈·fetch 를 쓰지 않는다.
   ========================================================= */
(function () {
  const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ'];
  const KEY = 'mathbook.last';
  const SEEN_KEY = 'mathbook.seen';   // 한 번이라도 연 장의 file 목록
  const seen = (() => {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
      // 이 기능 전부터 남아 있던 '마지막으로 읽던 장' 기록도 본 장으로 친다
      const last = JSON.parse(localStorage.getItem('mathbook.last') || 'null');
      if (last && last.file) list.push(last.file.split('#')[0]);
    } catch (e) { }
    return new Set(list);
  })();
  // '뒤로 가기'로 돌아오면 브라우저가 예전 화면을 그대로 보여 주므로, 그때는 새로 그린다
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const seenCls = file => seen.has(file) ? ' seen' : '';
  function markSeen(file) {
    if (seen.has(file)) return;
    seen.add(file);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch (e) { /* 저장 불가 환경 */ }
  }
  const body = document.body;
  // 사이트 맨 위 주소 = 이 파일(assets/book.js)이 있는 곳에서 두 단계 위
  const me = document.currentScript && document.currentScript.src;
  const BASE = me ? me.replace(/assets\/book\.js(?:[?#].*)?$/, '') : './';
  const C = window.CURRICULUM || [];
  const href = file => BASE + file;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ================= 서식 ================= */
  // 1.0 → "1", -0.5 → "−0.5" (유니코드 마이너스)
  function num(v, d = 2) {
    const r = +(+v).toFixed(d);
    const s = Math.abs(r).toString();
    return (r < 0 ? '−' : '') + s;
  }
  // KaTeX 용 숫자
  const texNum = (v, d = 2) => { const r = +(+v).toFixed(d); return (Object.is(r, -0) ? 0 : r).toString(); };
  // 계수: 1 → '', -1 → '-', 2 → '2'
  const texCoef = a => a === 1 ? '' : a === -1 ? '-' : texNum(a);
  // ± 항: (+3) → '+ 3', (-3) → '- 3', 0 → ''
  const texTerm = (v, tail = '') => v === 0 ? '' : `${v > 0 ? '+' : '-'} ${texNum(Math.abs(v))}${tail}`;
  // y = a(x-p)^2 + q
  function texStd(a, p, q, y = 'y', x = 'x') {
    const inner = p === 0 ? x : `(${x} ${p > 0 ? '-' : '+'} ${texNum(Math.abs(p))})`;
    return `${y} = ${texCoef(a)}${inner}^2 ${texTerm(q)}`.trim();
  }
  // y = ax^2 + bx + c
  function texGen(a, b, c, y = 'y', x = 'x') {
    let s = `${y} = ${texCoef(a)}${x}^2`;
    if (b !== 0) s += ` ${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : texNum(Math.abs(b))}${x}`;
    if (c !== 0) s += ` ${texTerm(c)}`;
    return s;
  }
  function tex(el, src, display = false) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (el && window.katex) katex.render(src, el, { displayMode: display, throwOnError: false });
  }
  // SVG 글자: 영문자는 수학 이탤릭, ^2 는 위첨자, - 는 −, 한글은 명조
  function svgMath(s) {
    let out = '', i = 0;
    s = String(s);
    while (i < s.length) {
      const ch = s[i];
      if (ch === '^') {
        let j = i + 1, sup = '';
        if (s[j] === '{') { j++; while (j < s.length && s[j] !== '}') sup += s[j++]; j++; }
        else { while (j < s.length && /[0-9]/.test(s[j])) sup += s[j++]; if (!sup) sup = s[j++] || ''; }
        out += `<tspan baseline-shift="super" font-size="70%">${svgMath(sup)}</tspan>`;
        i = j; continue;
      }
      if (/[가-힣]/.test(ch)) {
        const run = s.slice(i).match(/^[가-힣]+(?:[ ·][가-힣]+)*/)[0];
        out += `<tspan class="ko">${esc(run)}</tspan>`; i += run.length; continue;
      }
      if (/[a-zA-Zα-ω]/.test(ch)) { out += `<tspan class="it">${ch}</tspan>`; i++; continue; }
      out += ch === '-' ? '−' : esc(ch); i++;
    }
    return out;
  }

  /* ================= 끌어서 바꾸는 숫자 =================
     <span class="scrub" data-var="a" data-min="-3" data-max="3" data-step="0.1" data-nonzero></span>
     Book.live({a:1}, render, {constrain(state, key){…}}) */
  function live(state, render, opt = {}) {
    const els = [...document.querySelectorAll('.scrub[data-var]')];
    const digits = el => { const s = el.dataset.step || '1'; return (s.split('.')[1] || '').length; };
    const update = () => {
      els.forEach(el => {
        const v = state[el.dataset.var];
        el.textContent = num(v, digits(el));
        el.setAttribute('aria-valuenow', v);
      });
      document.querySelectorAll('[data-show]').forEach(el => {
        const k = el.dataset.show; if (k in state) el.textContent = num(state[k], +(el.dataset.digits || 2));
      });
      render(state);
    };
    const set = (el, v) => {
      const k = el.dataset.var, step = +el.dataset.step || 1, min = +el.dataset.min, max = +el.dataset.max;
      const d = digits(el);
      v = +Math.min(max, Math.max(min, v)).toFixed(d);
      if (el.hasAttribute('data-nonzero') && v === 0) v = state[k] > 0 ? -step : step;
      if (v === state[k]) return;
      state[k] = +v.toFixed(d);
      if (opt.constrain) opt.constrain(state, k);
      update();
    };
    els.forEach(el => {
      el.tabIndex = 0;
      el.setAttribute('role', 'slider');
      el.setAttribute('aria-valuemin', el.dataset.min);
      el.setAttribute('aria-valuemax', el.dataset.max);
      el.title = '좌우로 끌거나 ← → 키로 바꿀 수 있습니다';
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); el.focus();
        el.setPointerCapture(e.pointerId);
        const step = +el.dataset.step || 1, start = state[el.dataset.var], x0 = e.clientX;
        el.classList.add('on'); body.classList.add('scrubbing');
        const move = ev => {
          const n = Math.round((ev.clientX - x0) / 9);
          let v = start + n * step;
          if (el.hasAttribute('data-nonzero') && Math.abs(v) < step / 2) v = n >= 0 ? step : -step;
          set(el, v);
        };
        const up = () => {
          el.classList.remove('on'); body.classList.remove('scrubbing');
          el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
      });
      el.addEventListener('keydown', e => {
        const step = +el.dataset.step || 1, k = el.dataset.var;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(el, state[k] + step); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(el, state[k] - step); }
      });
    });
    update();
    return { state, update };
  }

  /* ================= 그림 =================
     const C = Book.fig(svg, {w: 640, h: 360});
     const F = C.panel({x: [-4, 4], y: [-5, 9]});   // box: [왼쪽, 위, 너비, 높이] 로 나눠 그릴 수도 있음
     F.axes({every: 2}); F.curve(x => x * x, 'c-ref'); F.point(0, 0); F.text(1, 1, 'y = x^2');
     C.done(); */
  let figSeq = 0;
  function fig(svg, o) {
    if (typeof svg === 'string') svg = document.getElementById(svg);
    if (!svg) svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');   // 그림 칸을 지웠어도 오류 없이
    const W = o.w, H = o.h, id = 'fg' + (++figSeq);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.classList.add('fig');
    let defs = `<marker id="${id}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9" fill="none" stroke="#1d1914" stroke-width="1.3"/></marker>
      <marker id="${id}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#b5361b"/></marker>`;
    let out = '', pn = 0;
    const C = {
      raw(s) { out += s; return C; },
      done() { svg.innerHTML = `<defs>${defs}</defs>${out}`; },
      panel(p) {
        const [bx, by, bw, bh] = p.box || [0, 0, W, H];
        const [xmin, xmax] = p.x, [ymin, ymax] = p.y, cid = `${id}-c${++pn}`;
        defs += `<clipPath id="${cid}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath>`;
        const X = x => bx + (x - xmin) / (xmax - xmin) * bw;
        const Y = y => by + bh - (y - ymin) / (ymax - ymin) * bh;
        const clipped = s => { out += `<g clip-path="url(#${cid})">${s}</g>`; };
        const F = {
          X, Y, xmin, xmax, ymin, ymax, box: [bx, by, bw, bh],
          axes(a = {}) {
            const every = a.every || 1, step = a.step || 1;
            let s = '';
            if (a.grid !== false) {
              for (let x = Math.ceil(xmin / step) * step; x <= xmax; x += step) if (Math.abs(x) > 1e-9) s += `<line class="grid" x1="${X(x)}" y1="${by}" x2="${X(x)}" y2="${by + bh}"/>`;
              for (let y = Math.ceil(ymin / step) * step; y <= ymax; y += step) if (Math.abs(y) > 1e-9) s += `<line class="grid" x1="${bx}" y1="${Y(y)}" x2="${bx + bw}" y2="${Y(y)}"/>`;
            }
            const y0 = Math.min(Math.max(0, ymin), ymax), x0 = Math.min(Math.max(0, xmin), xmax);
            s += `<line class="axis" x1="${bx}" y1="${Y(y0)}" x2="${bx + bw}" y2="${Y(y0)}" marker-end="url(#${id}-ah)"/>`;
            s += `<line class="axis" x1="${X(x0)}" y1="${by + bh}" x2="${X(x0)}" y2="${by}" marker-end="url(#${id}-ah)"/>`;
            const xs = a.xticks ? [...a.xticks] : [], ys = a.yticks ? [...a.yticks] : [];
            const showX = x => !!a.xticks || Math.round(x / step) % every === 0;
            const showY = y => !!a.yticks || Math.round(y / step) % every === 0;
            if (!a.xticks) for (let x = Math.ceil(xmin / step) * step; x <= xmax - step / 2; x += step) if (Math.abs(x) > 1e-9) xs.push(+x.toFixed(6));
            if (!a.yticks) for (let y = Math.ceil(ymin / step) * step; y <= ymax - step / 2; y += step) if (Math.abs(y) > 1e-9) ys.push(+y.toFixed(6));
            xs.forEach(x => {
              s += `<line class="tick" x1="${X(x)}" y1="${Y(y0) - 3}" x2="${X(x)}" y2="${Y(y0) + 3}"/>`;
              if (showX(x)) s += `<text x="${X(x)}" y="${Y(y0) + 18}" text-anchor="middle">${num(x)}</text>`;
            });
            ys.forEach(y => {
              s += `<line class="tick" x1="${X(x0) - 3}" y1="${Y(y)}" x2="${X(x0) + 3}" y2="${Y(y)}"/>`;
              if (showY(y)) s += `<text x="${X(x0) - 8}" y="${Y(y) + 4}" text-anchor="end">${num(y)}</text>`;
            });
            if (x0 === 0 && y0 === 0) s += `<text x="${X(0) - 8}" y="${Y(0) + 18}" text-anchor="end" class="it">O</text>`;
            s += `<text x="${bx + bw - 4}" y="${Y(y0) - 10}" text-anchor="end" class="t-lg">${svgMath(a.xlabel || 'x')}</text>`;
            s += `<text x="${X(x0) + 10}" y="${by + 14}" class="t-lg">${svgMath(a.ylabel || 'y')}</text>`;
            out += s; return F;
          },
          curve(fn, cls = 'c-main', a = xmin, b = xmax, n = 320) {
            let d = '';
            for (let i = 0; i <= n; i++) {
              const x = a + (b - a) * i / n;
              const y = Math.max(ymin - (ymax - ymin), Math.min(ymax + (ymax - ymin), fn(x)));
              d += (i ? 'L' : 'M') + X(x).toFixed(2) + ' ' + Y(y).toFixed(2);
            }
            clipped(`<path class="${cls}" d="${d}"/>`); return F;
          },
          line(x1, y1, x2, y2, cls = 'c-thin', arrow = false) {
            out += `<line class="${cls}" x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}"${arrow ? ` marker-end="url(#${id}-ar)"` : ''}/>`; return F;
          },
          vline(x, cls = 'guide') { clipped(`<line class="${cls}" x1="${X(x)}" y1="${by}" x2="${X(x)}" y2="${by + bh}"/>`); return F; },
          hline(y, cls = 'guide') { clipped(`<line class="${cls}" x1="${bx}" y1="${Y(y)}" x2="${bx + bw}" y2="${Y(y)}"/>`); return F; },
          point(x, y, cls = 'p-acc', r = 4.5) { out += `<circle class="${cls}" cx="${X(x)}" cy="${Y(y)}" r="${r}"/>`; return F; },
          rect(x1, y1, x2, y2, cls = 'sq') {
            out += `<rect class="${cls}" x="${Math.min(X(x1), X(x2))}" y="${Math.min(Y(y1), Y(y2))}" width="${Math.abs(X(x2) - X(x1))}" height="${Math.abs(Y(y2) - Y(y1))}"/>`; return F;
          },
          text(x, y, s, t = {}) {
            out += `<text x="${X(x) + (t.dx || 0)}" y="${Y(y) + (t.dy || 0)}" text-anchor="${t.anchor || 'start'}" class="${t.cls || ''}">${svgMath(s)}</text>`; return F;
          },
        };
        return F;
      },
    };
    return C;
  }

  /* ================= 목차 ================= */
  const secMark = h => (h.querySelector('.no') ? h.querySelector('.no').textContent : h.dataset.sec).trim();
  const flat = [];
  C.forEach(v => v.chapters.forEach((c, i) => flat.push({ vol: v, ch: c, i, roman: ROMAN[i] })));
  const totalCh = flat.length, readyCh = flat.filter(x => x.ch.file).length;

  function volumesHTML(cur) {
    return C.map(v => {
      const isCur = cur && cur.vol === v;
      const chs = v.chapters.map((c, i) => {
        const label = `${ROMAN[i]} ${esc(c.title)}`;
        const inner = isCur && cur.i === i ? `<span class="now">${label}</span>`
          : c.file ? `<a class="${seenCls(c.file).trim()}" href="${href(c.file)}">${label}</a>` : label;
        return `<span class="ci">${inner}</span>`;
      }).join(' ');
      let sub = '';
      if (isCur) {
        sub = '<ul class="subtoc">' + [...document.querySelectorAll('h2[data-sec]')].map(h =>
          `<li data-sec="${h.dataset.sec}"><b>${esc(secMark(h))}</b><a href="#${h.id}">${esc(h.dataset.title || h.textContent)}</a></li>`).join('') + '</ul>';
      }
      return `<div class="vol${isCur ? ' current' : ''}"><div class="vn">VOL. ${v.vol}</div><div class="vt">제${v.vol}권<small>${esc(v.title)}</small></div><div><div class="ch">${chs}</div>${sub}</div></div>`;
    }).join('');
  }

  /* ================= 장 페이지 ================= */
  // 지금 열린 파일이 목차의 어느 장인지 찾는다 (주소 끝이 file 과 같은 장)
  function findCurrent() {
    const here = decodeURIComponent(location.pathname).replace(/\.html$/, '');
    for (const v of C) for (let i = 0; i < v.chapters.length; i++) {
      const f = v.chapters[i].file;
      if (f && here.endsWith('/' + f.replace(/\.html$/, ''))) return { vol: v, i };
    }
    return null;
  }

  function chapterPage() {
    const found = findCurrent();
    if (!found) return;
    markSeen(found.vol.chapters[found.i].file);
    const vol = found.vol, vi = vol.vol, ci = found.i, ch = vol.chapters[ci];
    const cur = { vol, i: ci };
    document.title = `${ch.title} · 제${vi}권 ${ROMAN[ci]} · 수학의 길`;

    // 장 첫머리: 비어 있으면 목차에서 채운다
    const op = document.querySelector('.opener');
    if (op) {
      const fill = (sel, v) => { const el = op.querySelector(sel); if (el && !el.textContent.trim()) el.textContent = v; };
      fill('.numeral', ci + 1);
      fill('.label', `제 ${ci + 1} 장`);
      fill('h1', ch.title);
    }

    // 절 번호에 id 붙이기
    document.querySelectorAll('h2[data-sec]').forEach(h => {
      if (!h.id) h.id = 's' + h.dataset.sec.replace(/\W/g, '-');
      if (!h.dataset.title) {
        const t = h.cloneNode(true); t.querySelector('.no')?.remove();
        h.dataset.title = t.textContent.trim();
      }
    });

    // 책머리
    const head = document.createElement('header');
    head.className = 'runhead';
    head.innerHTML = `<div class="left"><a href="${href('index.html')}">수학의 길</a> &nbsp;·&nbsp; 제${vi}권 ${esc(vol.title)}</div>
      <div class="center">${ROMAN[ci]}. ${esc(ch.title)}</div>
      <div class="right"><span class="cursec" id="cursec"></span><button class="tocbtn" id="tocOpen">목차</button></div>`;
    body.prepend(head);
    const thread = document.createElement('div'); thread.className = 'thread'; body.prepend(thread);

    // 목차 겹침 화면
    const toc = document.createElement('div');
    toc.className = 'toc'; toc.id = 'toc';
    toc.innerHTML = `<div class="toc-inner"><div class="toc-head"><h3>목차</h3><div><small>중학교 1학년에서 로봇공학까지 · 전 ${C.length}권 · 완성 ${readyCh}/${totalCh}장 &nbsp;&nbsp;</small><button class="tocbtn" id="tocClose">닫기</button></div></div>${volumesHTML(cur)}</div>`;
    body.appendChild(toc);
    const open = () => { toc.classList.add('open'); body.style.overflow = 'hidden'; };
    const close = () => { toc.classList.remove('open'); body.style.overflow = ''; };
    document.getElementById('tocOpen').onclick = open;
    document.getElementById('tocClose').onclick = close;
    toc.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    // 쪽 넘김
    const k = flat.findIndex(x => x.vol === vol && x.i === ci);
    const link = (x, dir) => {
      if (!x) return `<span></span>`;
      const same = x.vol === vol;
      const label = `${same ? '' : `제${x.vol.vol}권 `}${x.roman}. ${esc(x.ch.title)}`;
      const txt = dir < 0 ? `← ${label}` : `${label} →`;
      return x.ch.file ? `<a class="${dir > 0 ? 'r' : ''}${seenCls(x.ch.file)}" href="${href(x.ch.file)}">${txt}</a>`
        : `<span class="soon ${dir > 0 ? 'r' : ''}">${txt}<small>준비 중</small></span>`;
    };
    const foot = document.createElement('footer');
    foot.className = 'pagefoot';
    foot.innerHTML = `${link(flat[k - 1], -1)}<span class="mid">— 제${vi}권 · ${ROMAN[ci]} —</span>${link(flat[k + 1], 1)}`;
    (document.querySelector('.wrap') || body).appendChild(foot);

    // 지금 읽는 절 · 진행선 · 읽던 곳 저장
    const secs = [...document.querySelectorAll('h2[data-sec]')];
    const cs = document.getElementById('cursec');
    let last = null;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      thread.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
      let s = null;
      for (const h of secs) if (h.getBoundingClientRect().top < 140) s = h;
      if (s !== last) {
        last = s;
        cs.innerHTML = s ? `<b>${esc(secMark(s))}</b>${esc(s.dataset.title)}` : '';
        toc.querySelectorAll('.subtoc li').forEach(li => li.classList.toggle('here', !!s && li.dataset.sec === s.dataset.sec));
        try {
          localStorage.setItem(KEY, JSON.stringify({
            file: ch.file + (s ? '#' + s.id : ''), vol: vi, roman: ROMAN[ci], title: ch.title,
            sec: s ? s.dataset.sec : '', secTitle: s ? s.dataset.title : '', t: Date.now(),
          }));
        } catch (e) { /* 저장 불가 환경 */ }
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ================= 첫 화면 ================= */
  function homePage() {
    const list = document.getElementById('volumes');
    if (list) list.innerHTML = volumesHTML(null);
    const stat = document.getElementById('stat');
    if (stat) stat.textContent = `완성 ${readyCh} / ${totalCh}장`;
    const vc = document.getElementById('volcount');
    if (vc) vc.textContent = `전 ${C.length}권`;
    const r = document.getElementById('resume');
    if (!r) return;
    let last = null;
    try { last = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (last && last.file) {
      r.href = href(last.file);
      r.innerHTML = `<small>이어 읽기</small><b>제${last.vol}권 ${last.roman}. ${esc(last.title)}</b><span>${last.sec ? `${last.sec} ${esc(last.secTitle)}` : '처음부터'}</span>`;
    } else {
      const first = flat.find(x => x.ch.file);
      if (first) {
        r.href = href(first.ch.file);
        r.innerHTML = `<small>여기서 시작</small><b>제${first.vol.vol}권 ${first.roman}. ${esc(first.ch.title)}</b><span>지금 읽을 수 있는 첫 장</span>`;
      }
    }
  }

  /* ================= 전체 커리큘럼 ================= */
  function curriculumPage() {
    const root = document.getElementById('curr');
    if (!root) return;
    const robotN = flat.filter(x => x.ch.robot).length;
    const stat = document.getElementById('cvstat');
    if (stat) stat.textContent = `전 ${C.length}권 ${totalCh}장 · 완성 ${readyCh}장 · 로봇공학과 바로 이어지는 장 ${robotN}개`;
    root.innerHTML = C.map(v => `
      <section class="cv-vol">
        <div class="cv-vh"><span class="vn">VOL. ${v.vol}</span><h3>제${v.vol}권 ${esc(v.title)}</h3><small>${v.chapters.length}장</small></div>
        ${v.chapters.map((c, i) => `
          <div class="cv-ch${c.file ? ' ready' : ''}${c.robot ? ' has-robot' : ''}">
            <div class="r">${ROMAN[i]}</div>
            <div>
              <div class="t">${c.file ? `<a class="${seenCls(c.file).trim()}" href="${href(c.file)}">${esc(c.title)}</a><span class="rd">${seen.has(c.file) ? '본 장' : '읽기'}</span>` : esc(c.title)}</div>
              ${c.secs ? `<div class="s">${c.secs.map(x => `<span>${esc(x)}</span>`).join(' ')}</div>` : ''}
              ${c.robot ? `<div class="rb">${esc(c.robot)}</div>` : ''}
            </div>
          </div>`).join('')}
      </section>`).join('');
    const f = document.getElementById('robotOnly');
    if (f) f.onchange = () => body.classList.toggle('robot-only', f.checked);
  }

  /* ================= 수식 · 시작 ================= */
  function renderMath() {
    if (window.renderMathInElement) {
      renderMathInElement(body, {
        delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
        ignoredClasses: ['scrub', 'no-math'],
        throwOnError: false,
      });
    }
  }

  renderMath();
  if (body.dataset.page === 'home') homePage();
  else if (body.dataset.page === 'curriculum') curriculumPage();
  else chapterPage();

  window.Book = { num, texNum, texCoef, texTerm, texStd, texGen, tex, svgMath, live, fig, ROMAN };
})();
