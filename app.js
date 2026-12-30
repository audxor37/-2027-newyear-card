/*
 * 2027 정미년 신년 부적 — 앱 로직
 *  - 인트로 → 5문항 → 로딩 → 결과(부적 카드 · 정산 영수증 · 저장/공유)
 *  - 순수 계산부(유형 판정·개인화·영수증·공유 문구)는 Node에서도 그대로 테스트할 수 있게 분리
 */
(function (root) {
  'use strict';

  var DATA = root.NY2027_DATA;
  var CONFIG = root.NY2027_CONFIG || {};
  var CardRender = root.NYCardRender;
  var IS_MINAPP = !!root.__NY2027_MINAPP__;

  var HISTORY_PREFIX = 'ny2027.card.';
  var THEME_KEY = 'ny2027.theme';
  var NICK_KEY = 'ny2027.nickname';
  var MAX_HISTORY = 12;

  /* ══════════════════════════════════════════════════════════
   * 1. 순수 로직 — 화면 없이도 계산되는 부분
   * ══════════════════════════════════════════════════════════ */

  function hashStr(s) {
    var h = 2166136261 >>> 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function sanitizeNick(v) {
    var s = String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim();
    var arr = Array.from(s);
    if (arr.length > 10) s = arr.slice(0, 10).join('');
    return s;
  }

  /* 한국 시간(KST, UTC+9) 기준 오늘 날짜와 시각 */
  function kstParts(now) {
    now = now || new Date();
    try {
      var df = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
      var dateKey = df.format(now);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        var tf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
        var hm = tf.format(now);
        if (!/^\d{2}:\d{2}$/.test(hm)) hm = '00:00';
        return { dateKey: dateKey, time: hm };
      }
    } catch (e) { /* fallthrough */ }
    var d = new Date(now.getTime() + 9 * 3600000);
    return {
      dateKey: d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()),
      time: pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes())
    };
  }

  /* 답변 5개(옵션 순번 1~5)를 5자리 숫자열로 — 공유 링크의 a= 파라미터 */
  function encodeAnswers(answers) {
    answers = answers || {};
    return DATA.QUESTIONS.map(function (q) {
      var idx = -1;
      for (var i = 0; i < q.options.length; i++) if (q.options[i].id === answers[q.id]) idx = i;
      return idx < 0 ? '0' : String(idx + 1);
    }).join('');
  }

  function decodeAnswers(code) {
    if (!/^[0-9]{5}$/.test(String(code || ''))) return null;
    var out = {};
    for (var i = 0; i < DATA.QUESTIONS.length; i++) {
      var q = DATA.QUESTIONS[i];
      var n = parseInt(code.charAt(i), 10);
      if (n >= 1 && n <= q.options.length) out[q.id] = q.options[n - 1].id;
      else out[q.id] = null;
    }
    return out;
  }

  function themeIdOrNull(id) {
    if (!id || !CardRender) return null;
    return CardRender.THEME_ORDER.indexOf(id) >= 0 ? id : null;
  }

  /*
   * 결과 계산 — 16종 유형 판정 + 닉네임·날짜 기반 개인화
   * opts: { typeId?, answers, nickname?, dateKey?, time? }
   */
  function buildOutcome(opts) {
    opts = opts || {};
    var answers = opts.answers || {};
    var type = opts.typeId ? DATA.typeById(opts.typeId) : null;
    if (!type) type = DATA.typeOf(answers.q2, answers.q4);
    if (!type) throw new Error('NY2027: unknown fortune type');

    var nickname = sanitizeNick(opts.nickname);
    var now = kstParts();
    var dateKey = /^\d{4}-\d{2}-\d{2}$/.test(opts.dateKey || '') ? opts.dateKey : now.dateKey;
    var time = /^\d{2}:\d{2}$/.test(opts.time || '') ? opts.time : now.time;

    var seed = hashStr([type.id, nickname || '-', dateKey].join('|'));
    var axis = DATA.AXES[type.axis];
    var style = DATA.STYLES[type.style];

    var color = DATA.PALETTE[seed % DATA.PALETTE.length];
    var number = 11 + ((seed >>> 4) % 89);
    var q5Tail = DATA.Q5_TAILS[answers.q5] || '';
    var message = (nickname || '행운아') + '님, ' + type.mantra + (q5Tail ? ' ' + q5Tail : '');
    var serial = '2027-' + String(1000 + (seed % 9000));
    var luckIndex = 82 + ((seed >>> 6) % 17);

    var q1 = DATA.Q1_SHORT[answers.q1] || '';
    var q3 = DATA.Q3_SHORT[answers.q3] || '';
    var q5 = DATA.Q5_SHORT[answers.q5] || '';
    var days = 8 + ((seed >>> 9) % 16);

    var rows2026 = [['2026 한 해 버팀', 10000]];
    rows2026.push([q1 || '한 해를 견딘 날들', 7700]);
    rows2026.push([(q3 || '나') + ' 에너지 소모', 6600]);
    rows2026.push(['참고 웃어넘긴 날 ' + days + '일', days * 100]);
    var total2026 = 0;
    rows2026.forEach(function (r) { total2026 += r[1]; });

    var rows2027 = [];
    rows2027.push([axis.label + ' 기운', 8800 + ((seed >>> 11) % 12) * 100]);
    rows2027.push(['행운 컬러 · ' + color.name, 2200 + ((seed >>> 13) % 9) * 100]);
    rows2027.push(['행운 숫자 · ' + number, number * 100]);
    rows2027.push([q5 ? q5 + ' 약속' : '2027 첫 약속', 5000]);
    rows2027.push(['붉은 양의 응원', 1000]);
    var total2027 = 0;
    rows2027.forEach(function (r) { total2027 += r[1]; });

    return {
      type: type, axis: axis, style: style,
      nickname: nickname,
      dateKey: dateKey, dateDot: dateKey.replace(/-/g, '.'), dateTime: dateKey + ' ' + time,
      seed: seed, color: color, number: number,
      message: message, serial: serial, luckIndex: luckIndex,
      answers: answers,
      q1Label: q1, q3Label: q3, q5Label: q5,
      revisit: DATA.Q1_REVISIT[answers.q1] || '',
      energyTip: DATA.Q3_TIPS[answers.q3] || '',
      rows2026: rows2026, total2026: total2026,
      rows2027: rows2027, total2027: total2027,
      barcodeText: '2027 ' + serial.slice(5) + ' ' + String(1000 + (seed % 9000))
    };
  }

  function buildCardData(o, theme) {
    return {
      theme: themeIdOrNull(theme) || o.style.theme,
      typeName: o.type.name,
      idiom: o.type.idiom,
      hanjaChar: o.axis.hanja,
      charge: o.type.charge,
      nickname: o.nickname,
      tagline: o.type.tagline,
      luckColor: o.color,
      luckNumber: o.number,
      dateDot: o.dateDot,
      serial: o.serial,
      seed: o.seed
    };
  }

  function buildReceiptData(o) {
    return {
      serial: o.serial,
      dateTime: o.dateTime,
      seed: o.seed,
      rows2026: o.rows2026,
      total2026: o.total2026,
      rows2027: o.rows2027,
      total2027: o.total2027,
      luckIndex: o.luckIndex,
      message: o.message,
      barcodeText: o.barcodeText
    };
  }

  function buildShareText(o) {
    var lines = [
      '🧧 2027 정미년, 내 신년 부적은 「' + o.type.name + '」',
      o.type.hanja + ' — ' + o.type.tagline,
      '행운 컬러 ' + o.color.name + ' · 행운 숫자 ' + o.number,
      o.message
    ];
    var tags = CONFIG.site && CONFIG.site.shareHashtags;
    if (tags && tags.length) lines.push(tags.join(' '));
    return lines.join('\n');
  }

  function buildShareUrl(o, theme, cfg) {
    if (IS_MINAPP) return '';
    cfg = cfg || CONFIG;
    var base = cfg && cfg.site && cfg.site.url ? String(cfg.site.url) : '';
    base = base.replace(/\/+$/, '');
    if (!base && typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
      base = location.origin + location.pathname.replace(/index\.html$/, '');
      base = base.replace(/\/+$/, '');
    }
    if (!base) return '';
    var q = ['t=' + encodeURIComponent(o.type.id), 'a=' + encodeAnswers(o.answers || {}), 'd=' + o.dateKey];
    if (o.nickname) q.push('n=' + encodeURIComponent(o.nickname));
    q.push('th=' + (themeIdOrNull(theme) || o.style.theme));
    return base + '/?' + q.join('&');
  }

  var API = {
    hashStr: hashStr, sanitizeNick: sanitizeNick, kstParts: kstParts,
    encodeAnswers: encodeAnswers, decodeAnswers: decodeAnswers,
    buildOutcome: buildOutcome, buildCardData: buildCardData, buildReceiptData: buildReceiptData,
    buildShareText: buildShareText, buildShareUrl: buildShareUrl
  };
  root.NY2027_APP = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  if (typeof document === 'undefined') return; // Node: 순수 로직만 내보내고 끝

  /* ══════════════════════════════════════════════════════════
   * 2. 브라우저 — 화면·저장·공유·광고
   * ══════════════════════════════════════════════════════════ */

  var els = {};
  var toastTimer = null;

  var state = {
    screen: 'intro', qIndex: 0, answers: {},
    nickname: '', outcome: null,
    mode: 'card', theme: 'hongmae',
    exportUrl: null, exportSeq: 0,
    advancing: false, fromLink: false
  };

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  var store = {
    get: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { root.localStorage.removeItem(k); } catch (e) { /* ignore */ } },
    keys: function () {
      var out = [];
      try { for (var i = 0; i < root.localStorage.length; i++) { var k = root.localStorage.key(i); if (k) out.push(k); } } catch (e) { /* ignore */ }
      return out;
    }
  };

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('is-show'); }, 2400);
  }

  /* ── 화면 전환 ── */
  function showScreen(name) {
    state.screen = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('is-active', s.id === 'screen-' + name); });
    try { root.scrollTo(0, 0); } catch (e) { /* ignore */ }
    Ads.activate(name);
    if (name === 'intro') renderRecent();
  }

  /* ── 카운트다운 ── */
  function updateCountdown() {
    if (!els.countdownText) return;
    var diff = Date.parse('2027-01-01T00:00:00+09:00') - Date.now();
    if (diff <= 0) {
      els.countdownText.textContent = '새해가 밝았어요!';
      if (els.countdownPrefix) els.countdownPrefix.textContent = '2027 정미년';
      if (els.countdown) els.countdown.classList.add('is-newyear');
      return;
    }
    if (els.countdownPrefix) els.countdownPrefix.textContent = '2027년 1월 1일까지';
    var d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
    els.countdownText.textContent = (d > 0 ? d + '일 ' : '') + pad2(h) + ':' + pad2(m) + ':' + pad2(s) + ' 남음';
  }

  /* ── 저장 기록 ── */
  function readHistory() {
    var out = [];
    store.keys().forEach(function (k) {
      if (k.indexOf(HISTORY_PREFIX) !== 0) return;
      try {
        var e = JSON.parse(store.get(k) || 'null');
        if (e && e.t && DATA.typeById(e.t)) { e._key = k; out.push(e); }
      } catch (err) { /* ignore */ }
    });
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return out;
  }

  function saveHistory(o) {
    try {
      var ts = Date.now();
      var entry = {
        t: o.type.id, a: encodeAnswers(o.answers || {}), n: o.nickname || '',
        d: o.dateKey, th: state.theme, ts: ts
      };
      store.set(HISTORY_PREFIX + ts, JSON.stringify(entry));
      var ks = store.keys().filter(function (k) { return k.indexOf(HISTORY_PREFIX) === 0; }).sort();
      while (ks.length > MAX_HISTORY) store.del(ks.shift());
    } catch (e) { /* ignore */ }
  }

  function renderRecent() {
    if (!els.recentWrap || !els.recentList) return;
    var list = readHistory().slice(0, 4);
    els.recentList.innerHTML = '';
    if (!list.length) { els.recentWrap.hidden = true; return; }
    els.recentWrap.hidden = false;
    list.forEach(function (e) {
      var t = DATA.typeById(e.t);
      var th = themeIdOrNull(e.th) || DATA.STYLES[t.style].theme;
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'recent-item'; btn.setAttribute('data-key', e._key);
      var dot = document.createElement('span'); dot.className = 'recent-dot';
      dot.style.background = (CardRender.THEMES[th] && CardRender.THEMES[th].chip) || '#9E1B1E';
      var tx = document.createElement('span'); tx.className = 'recent-text';
      var nm = document.createElement('span'); nm.className = 'recent-name'; nm.textContent = t.name;
      var mt = document.createElement('span'); mt.className = 'recent-meta';
      mt.textContent = (e.n ? e.n + ' · ' : '') + String(e.d || '').replace(/-/g, '.') + ' · ' + (CardRender.THEMES[th] ? CardRender.THEMES[th].label : '');
      tx.appendChild(nm); tx.appendChild(mt);
      btn.appendChild(dot); btn.appendChild(tx);
      li.appendChild(btn);
      els.recentList.appendChild(li);
    });
  }

  function openHistoryEntry(key) {
    var list = readHistory();
    var entry = null;
    for (var i = 0; i < list.length; i++) if (list[i]._key === key) entry = list[i];
    if (!entry) return;
    var answers = decodeAnswers(entry.a) || {};
    try {
      var o = buildOutcome({ typeId: entry.t, answers: answers, nickname: entry.n || '', dateKey: entry.d });
      state.theme = themeIdOrNull(entry.th) || o.style.theme;
      state.mode = 'card'; state.fromLink = false;
      renderResult(o);
      showScreen('result');
    } catch (e) { toast('기록을 불러오지 못했어요.'); }
  }

  /* ── 인트로 ── */
  function renderIntro() {
    var saved = store.get(NICK_KEY);
    if (saved && els.nickname && !els.nickname.value) els.nickname.value = sanitizeNick(saved);
    renderRecent();
  }

  /* ── 퀴즈 ── */
  function startQuiz() {
    state.answers = {}; state.qIndex = 0; state.outcome = null; state.fromLink = false; state.advancing = false;
    showScreen('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    var qs = DATA.QUESTIONS, idx = state.qIndex, q = qs[idx];
    if (!q) return;
    els.quizStep.textContent = (idx + 1) + ' / ' + qs.length;
    els.progressBar.style.width = Math.round(((idx + 1) / qs.length) * 100) + '%';
    els.quizKicker.textContent = q.step;
    els.quizTitle.textContent = q.title;
    els.quizHint.textContent = q.hint || '';
    els.backBtn.textContent = idx === 0 ? '← 처음으로' : '← 이전';
    els.quizOptions.innerHTML = '';
    q.options.forEach(function (opt, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.setAttribute('data-opt', opt.id);
      var on = state.answers[q.id] === opt.id;
      if (on) b.classList.add('is-selected');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var num = document.createElement('span'); num.className = 'opt-num'; num.textContent = String(i + 1);
      var tx = document.createElement('span'); tx.className = 'opt-text';
      var lb = document.createElement('span'); lb.className = 'opt-label'; lb.textContent = opt.label;
      var sb = document.createElement('span'); sb.className = 'opt-sub'; sb.textContent = opt.sub || '';
      tx.appendChild(lb); tx.appendChild(sb);
      b.appendChild(num); b.appendChild(tx);
      els.quizOptions.appendChild(b);
    });
  }

  function finishQuiz() {
    var answers = state.answers;
    var nick = sanitizeNick(els.nickname ? els.nickname.value : '');
    state.nickname = nick;
    if (nick) store.set(NICK_KEY, nick);
    showScreen('loading');

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.then(function () {}, function () {}) : Promise.resolve();
    var wait = new Promise(function (res) { setTimeout(res, 1150); });

    Promise.all([fontsReady, wait]).then(function () {
      var o = buildOutcome({ answers: answers, nickname: nick });
      var savedTheme = themeIdOrNull(store.get(THEME_KEY));
      state.theme = savedTheme || o.style.theme;
      state.mode = 'card'; state.fromLink = false;
      renderResult(o);
      saveHistory(o);
      showScreen('result');
    }).catch(function () {
      toast('부적을 만드는 중 문제가 생겼어요. 다시 시도해 주세요.');
      showScreen('intro');
    });
  }

  /* ── 결과 ── */
  function renderResult(o) {
    state.outcome = o;
    state.exportUrl = null;

    els.resultBadge.textContent = o.axis.label + ' × ' + o.style.short;
    els.resultTitle.textContent = o.type.name;
    els.resultHanja.textContent = '丁未年 · ' + o.type.hanja;
    els.resultTagline.textContent = o.type.tagline;

    els.luckSwatch.style.background = o.color.hex;
    els.luckColorName.textContent = o.color.name;
    els.luckColorTip.textContent = o.color.tip;
    els.luckNumber.textContent = String(o.number);
    els.luckMessage.textContent = o.message;

    els.resultDesc.textContent = o.type.desc;
    els.resultKeys.innerHTML = '';
    o.type.keys.forEach(function (k) {
      var s = document.createElement('span'); s.className = 'keyword'; s.textContent = k;
      els.resultKeys.appendChild(s);
    });

    els.doList.innerHTML = '';
    o.type.do.forEach(function (t) {
      var li = document.createElement('li');
      var s = document.createElement('span'); s.textContent = t;
      li.appendChild(s);
      els.doList.appendChild(li);
    });
    els.avoidText.textContent = o.type.avoid;

    if (o.revisit) { els.revisitText.textContent = o.revisit; els.revisitText.hidden = false; }
    else els.revisitText.hidden = true;
    if (o.energyTip) { els.energyTip.textContent = o.energyTip; els.energyTip.hidden = false; }
    else els.energyTip.hidden = true;

    renderAffiliate(o);
    renderStage();
  }

  function renderAffiliate(o) {
    var aff = CONFIG.affiliate || {};
    var item = aff.enabled === false ? null : (aff.items || {})[o.type.axis];
    if (!item) { els.affiliateCard.hidden = true; return; }
    var url = item.url ? String(item.url) : String(aff.searchBase || 'https://www.coupang.com/np/search?q=') + encodeURIComponent(item.query || '');
    els.affiliateCard.hidden = false;
    els.affiliateThumb.textContent = o.axis.hanja;
    els.affiliateName.textContent = item.name || '';
    els.affiliateHook.textContent = item.hook || '';
    els.affiliateCta.textContent = (item.cta || '쿠팡에서 찾아보기') + ' →';
    els.affiliateLink.href = url;
    els.affiliateLink.rel = item.affiliate ? 'noopener sponsored' : 'noopener';
    if (item.affiliate && aff.disclosure) {
      els.affiliateDisclosure.textContent = aff.disclosure;
      els.affiliateDisclosure.hidden = false;
    } else {
      els.affiliateDisclosure.hidden = true;
    }
  }

  function buildThemeChips() {
    if (!els.themeChips) return;
    els.themeChips.innerHTML = '';
    CardRender.THEME_ORDER.forEach(function (id) {
      var th = CardRender.THEMES[id];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-chip' + (state.theme === id ? ' is-active' : '');
      b.setAttribute('data-theme', id);
      b.setAttribute('aria-pressed', state.theme === id ? 'true' : 'false');
      var dot = document.createElement('i'); dot.style.background = th.chip;
      var sp = document.createElement('span'); sp.textContent = th.label;
      b.appendChild(dot); b.appendChild(sp);
      els.themeChips.appendChild(b);
    });
  }

  function renderStage() {
    var o = state.outcome;
    if (!o) return;
    var canvas = els.canvas;
    var ctx = canvas.getContext('2d');

    if (state.mode === 'card') {
      if (canvas.width !== 1080 || canvas.height !== 1920) { canvas.width = 1080; canvas.height = 1920; }
      CardRender.drawCard(ctx, 1080, 1920, buildCardData(o, state.theme));
      els.canvasCaption.textContent = '1080×1920 · 인스타 스토리 최적화 · ' + CardRender.THEMES[state.theme].label;
      els.saveLink.setAttribute('download', '2027-newyear-card-' + o.type.id + '-' + state.theme + '.png');
      canvas.setAttribute('aria-label', o.type.name + ' 신년 부적 카드 미리보기');
    } else {
      if (canvas.width !== 800 || canvas.height !== 1600) { canvas.width = 800; canvas.height = 1600; }
      CardRender.drawReceipt(ctx, 800, 1600, buildReceiptData(o));
      els.canvasCaption.textContent = '800×1600 · 캡처해서 저장해도 좋아요';
      els.saveLink.setAttribute('download', '2027-hunho-receipt-' + o.type.id + '.png');
      canvas.setAttribute('aria-label', o.type.name + ' 2026→2027 정산 영수증 미리보기');
    }

    els.themeChips.hidden = state.mode !== 'card';
    $$('.stage-tab', els.stageTabs).forEach(function (t) {
      var on = t.getAttribute('data-mode') === state.mode;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    buildThemeChips();

    /* 저장 링크(a[download])에 data URL을 미리 물려 둔다 — 탭 즉시 공유 시트/저장 */
    state.exportUrl = null;
    els.saveLink.setAttribute('href', '#');
    var seq = ++state.exportSeq;
    setTimeout(function () {
      if (seq !== state.exportSeq || state.screen !== 'result') return;
      try {
        state.exportUrl = canvas.toDataURL('image/png');
        els.saveLink.setAttribute('href', state.exportUrl);
      } catch (e) { /* ignore */ }
    }, 60);
  }

  function onSaveClick(e) {
    if (state.exportUrl) return; // href 가 준비됨 → 기본 다운로드/공유 시트 동작
    e.preventDefault();
    try {
      state.exportUrl = els.canvas.toDataURL('image/png');
      els.saveLink.setAttribute('href', state.exportUrl);
      els.saveLink.click(); // 사용자 탭 처리 중 클릭 → 다음 호출에서 기본 동작
    } catch (err) {
      toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
    }
  }

  /* ── 공유 · 복사 ── */
  function shareResult() {
    var o = state.outcome;
    if (!o) return;
    var text = buildShareText(o);
    var url = buildShareUrl(o, state.theme);
    var full = url ? text + '\n\n' + url : text;

    if (root.navigator && typeof root.navigator.share === 'function') {
      var payload = { title: (CONFIG.site && CONFIG.site.shareTitle) || '2027 신년 부적', text: text };
      if (url) payload.url = url;
      try {
        root.navigator.share(payload).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyResultText(full, true);
        });
        return;
      } catch (e) { /* fallthrough */ }
    }
    copyResultText(full, true);
  }

  function copyResult() {
    var o = state.outcome;
    if (!o) return;
    var text = buildShareText(o);
    var url = buildShareUrl(o, state.theme);
    copyResultText(url ? text + '\n\n' + url : text, false);
  }

  function copyResultText(text, fromShare) {
    copyText(text).then(function (ok) {
      if (ok) {
        toast(fromShare ? '공유 문구를 복사했어요. 친구에게 붙여넣어 주세요.' : '결과 문구를 복사했어요.');
      } else {
        showCopySheet(text);
      }
    });
  }

  /* 복사가 막힌 환경(앱 내 웹뷰 등): 직접 선택해 복사할 수 있는 시트를 연다 */
  function showCopySheet(text) {
    if (!els.copySheet || !els.copySheetText) return;
    els.copySheetText.value = text;
    els.copySheet.hidden = false;
    try {
      els.copySheetText.focus();
      els.copySheetText.select();
      els.copySheetText.setSelectionRange(0, text.length);
      els.copySheetText.scrollTop = 0;
    } catch (e) { /* 선택은 사용자가 길게 눌러 직접 해도 된다 */ }
  }
  function hideCopySheet() {
    if (els.copySheet) els.copySheet.hidden = true;
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      function legacy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.left = '0'; ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.focus(); ta.select();
          try { ta.setSelectionRange(0, text.length); } catch (e) { /* ignore */ }
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
          document.body.removeChild(ta);
          resolve(!!ok);
        } catch (e) { resolve(false); }
      }
      if (!IS_MINAPP && root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
        root.navigator.clipboard.writeText(text).then(function () { resolve(true); }, legacy);
      } else legacy();
    });
  }

  /* ── 광고 슬롯 (adMode: off | preview | live) ── */
  var Ads = (function () {
    var flags = { adsenseLoaded: false, adsenseLoading: null };

    function readMode() {
      var m = CONFIG && CONFIG.adMode;
      return (m === 'preview' || m === 'live') ? m : 'off';
    }

    function placeholderHtml(slot, note) {
      var names = { intro: '인트로 하단 배너', result: '결과 본문 중간 배너', bottom: '결과 하단 배너' };
      return '<div class="ad-ph"><b>AD · 광고 슬롯</b>' + (names[slot] || '광고 자리') + (note ? '<br>' + note : '') + '</div>';
    }

    function ensureAdsense(client) {
      if (flags.adsenseLoaded) return Promise.resolve();
      if (flags.adsenseLoading) return flags.adsenseLoading;
      flags.adsenseLoading = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
        s.onload = function () { flags.adsenseLoaded = true; resolve(); };
        s.onerror = function () { reject(new Error('adsense load failed')); };
        document.head.appendChild(s);
      });
      return flags.adsenseLoading;
    }

    function loadAdFit() {
      try {
        var old = document.getElementById('ny2027-adfit');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var s = document.createElement('script');
        s.id = 'ny2027-adfit';
        s.async = true;
        s.src = 'https://t1.daumcdn.net/kas/static/ba.min.js';
        document.body.appendChild(s);
      } catch (e) { /* ignore */ }
    }

    function mountSlot(el) {
      if (!el) return;
      var slot = el.getAttribute('data-slot') || 'bottom';
      var mode = readMode();
      if (mode === 'off') { el.hidden = true; el.innerHTML = ''; el.removeAttribute('data-mounted'); return; }
      el.hidden = false;
      if (el.getAttribute('data-mounted') === '1') return;
      el.innerHTML = '';

      if (mode === 'preview') {
        el.innerHTML = placeholderHtml(slot, '미리보기 (adMode: preview) — live로 바꾸면 실제 광고가 나와요');
        el.setAttribute('data-mounted', '1');
        return;
      }

      var ads = CONFIG.ads || {};
      var as = ads.adsense || {};
      var af = ads.adfit || {};
      var client = as.client || '';
      var asSlot = (as.slots || {})[slot] || '';
      var unit = (af.units || {})[slot] || '';
      var mounted = 0;

      if (client && asSlot) {
        mounted++;
        var ins = document.createElement('ins');
        ins.className = 'adsbygoogle ad-unit';
        ins.style.display = 'block';
        ins.setAttribute('data-ad-client', client);
        ins.setAttribute('data-ad-slot', asSlot);
        ins.setAttribute('data-ad-format', 'auto');
        ins.setAttribute('data-full-width-responsive', 'true');
        el.appendChild(ins);
        ensureAdsense(client).then(function () {
          try { (root.adsbygoogle = root.adsbygoogle || []).push({}); } catch (e) { /* ignore */ }
        }, function () { /* 광고 차단·실패 시 조용히 무시 */ });
      }

      if (unit) {
        mounted++;
        var wrap = document.createElement('div');
        wrap.style.marginTop = (client && asSlot) ? '10px' : '0';
        var k = document.createElement('ins');
        k.className = 'kakao_ad_area ad-unit';
        k.style.display = 'none';
        k.setAttribute('data-ad-unit', unit);
        k.setAttribute('data-ad-width', String(af.width || 320));
        k.setAttribute('data-ad-height', String(af.height || 100));
        wrap.appendChild(k);
        el.appendChild(wrap);
        loadAdFit();
      }

      if (!mounted) el.innerHTML = placeholderHtml(slot, 'config.js의 ads 값을 입력하면 실제 광고가 게재돼요');
      el.setAttribute('data-mounted', '1');
    }

    function activate(screenName) {
      if (readMode() === 'off') return;
      var screenEl = document.getElementById('screen-' + screenName);
      if (!screenEl) return;
      $$('.ad-slot', screenEl).forEach(mountSlot);
    }

    return { activate: activate, readMode: readMode };
  })();

  function renderAdNote() {
    var mode = Ads.readMode();
    var msg = mode === 'off'
      ? '광고 없이 운영 중이에요 · 수익화 슬롯은 config.js의 adMode로 켤 수 있어요.'
      : mode === 'preview'
        ? '광고 미리보기 모드예요 · adMode를 live로 바꾸면 실제 광고가 게재돼요.'
        : '이 페이지는 광고 수익으로 운영되는 무료 운세 콘텐츠예요.';
    [els.adModeNote, els.adModeNote2].forEach(function (n) { if (n) n.textContent = msg; });
    document.documentElement.setAttribute('data-ad-mode', mode);
  }

  /* ── 공유 링크로 바로 열기 ── */
  function readShareParams() {
    var p;
    try { p = new URLSearchParams(root.location.search); } catch (e) { return null; }
    var type = DATA.typeById(p.get('t'));
    if (!type) return null;
    var a = p.get('a');
    if (!a || !/^[0-9]{5}$/.test(a)) return null;
    var answers = decodeAnswers(a);
    if (!answers || !answers.q1 || !answers.q2 || !answers.q3 || !answers.q4 || !answers.q5) return null;
    // 유형(t)과 답변의 축·스타일(q2·q4)이 어긋난 조작 링크는 받지 않는다
    var byAnswers = DATA.typeOf(answers.q2, answers.q4);
    if (!byAnswers || byAnswers.id !== type.id) return null;
    var d = p.get('d');
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) d = kstParts().dateKey;
    return {
      typeId: type.id, answers: answers,
      nickname: sanitizeNick(p.get('n') || ''),
      dateKey: d, theme: themeIdOrNull(p.get('th'))
    };
  }

  /* ── 초기화 ── */
  function cacheEls() {
    els = {
      screens: $$('.screen'),
      countdown: $('#countdown'), countdownText: $('#countdownText'), countdownPrefix: $('#countdownPrefix'),
      introForm: $('#introForm'), nickname: $('#nickname'), startBtn: $('#startBtn'),
      recentWrap: $('#recentWrap'), recentList: $('#recentList'),
      quizStep: $('#quizStep'), progressBar: $('#progressBar'), backBtn: $('#backBtn'),
      quizKicker: $('#quizKicker'), quizTitle: $('#quizTitle'), quizHint: $('#quizHint'), quizOptions: $('#quizOptions'),
      resultBadge: $('#resultBadge'), resultTitle: $('#resultTitle'), resultHanja: $('#resultHanja'), resultTagline: $('#resultTagline'),
      luckSwatch: $('#luckSwatch'), luckColorName: $('#luckColorName'), luckColorTip: $('#luckColorTip'),
      luckNumber: $('#luckNumber'), luckMessage: $('#luckMessage'),
      resultDesc: $('#resultDesc'), resultKeys: $('#resultKeys'),
      doList: $('#doList'), avoidText: $('#avoidText'), revisitText: $('#revisitText'), energyTip: $('#energyTip'),
      affiliateCard: $('#affiliateCard'), affiliateLink: $('#affiliateLink'), affiliateThumb: $('#affiliateThumb'),
      affiliateName: $('#affiliateName'), affiliateHook: $('#affiliateHook'), affiliateCta: $('#affiliateCta'),
      affiliateDisclosure: $('#affiliateDisclosure'),
      friendBtn: $('#friendBtn'), againBtn: $('#againBtn'),
      stageTabs: $('.stage-tabs'), tabCard: $('#tabCard'), tabReceipt: $('#tabReceipt'),
      themeChips: $('#themeChips'), canvas: $('#cardCanvas'), canvasCaption: $('#canvasCaption'),
      saveLink: $('#saveLink'), shareBtn: $('#shareBtn'), copyBtn: $('#copyBtn'),
      adModeNote: $('#adModeNote'), adModeNote2: $('#adModeNote2'),
      toast: $('#toast'),
      copySheet: $('#copySheet'), copySheetText: $('#copySheetText'), copySheetClose: $('#copySheetClose')
    };
  }

  function bindEvents() {
    els.introForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = sanitizeNick(els.nickname.value);
      state.nickname = nick;
      if (nick) store.set(NICK_KEY, nick);
      try { els.nickname.blur(); } catch (er) { /* ignore */ }
      startQuiz();
    });

    els.quizOptions.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.opt') : null;
      if (!btn || state.advancing || state.screen !== 'quiz') return;
      var q = DATA.QUESTIONS[state.qIndex];
      var optId = btn.getAttribute('data-opt');
      state.answers[q.id] = optId;
      $$('.opt', els.quizOptions).forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      state.advancing = true;
      setTimeout(function () {
        state.advancing = false;
        if (state.screen !== 'quiz') return;
        if (state.qIndex < DATA.QUESTIONS.length - 1) { state.qIndex++; renderQuestion(); }
        else finishQuiz();
      }, 190);
    });

    els.backBtn.addEventListener('click', function () {
      if (state.advancing) return;
      if (state.qIndex > 0) { state.qIndex--; renderQuestion(); }
      else showScreen('intro');
    });

    els.stageTabs.addEventListener('click', function (e) {
      var tab = e.target && e.target.closest ? e.target.closest('.stage-tab') : null;
      if (!tab) return;
      var m = tab.getAttribute('data-mode');
      if (m && m !== state.mode) { state.mode = m; renderStage(); }
    });

    els.themeChips.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.theme-chip') : null;
      if (!chip) return;
      var id = themeIdOrNull(chip.getAttribute('data-theme'));
      if (!id || id === state.theme) return;
      state.theme = id;
      store.set(THEME_KEY, id);
      renderStage();
    });

    els.saveLink.addEventListener('click', onSaveClick);
    els.shareBtn.addEventListener('click', shareResult);
    els.friendBtn.addEventListener('click', shareResult);
    els.copyBtn.addEventListener('click', copyResult);
    els.againBtn.addEventListener('click', startQuiz);

    els.recentList.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.recent-item') : null;
      if (!b) return;
      openHistoryEntry(b.getAttribute('data-key'));
    });

    if (els.copySheetClose) els.copySheetClose.addEventListener('click', hideCopySheet);
    if (els.copySheet) els.copySheet.addEventListener('click', function (e) {
      if (e.target === els.copySheet) hideCopySheet();
    });
  }

  function init() {
    if (IS_MINAPP) document.documentElement.setAttribute('data-miniapp', '');
    cacheEls();
    bindEvents();
    renderAdNote();
    updateCountdown();
    setInterval(updateCountdown, 1000);
    renderIntro();

    var shared = readShareParams();
    if (shared) {
      try {
        var o = buildOutcome(shared);
        state.theme = shared.theme || o.style.theme;
        state.mode = 'card';
        state.fromLink = true;
        renderResult(o);
        showScreen('result');
        return;
      } catch (e) { /* 링크가 깨졌으면 인트로로 */ }
    }
    showScreen('intro');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})(typeof globalThis !== 'undefined' ? globalThis : this);
