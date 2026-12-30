/*
 * 2027 정미년 신년 부적 — Canvas 고해상도 이미지 렌더러 (순수 2D, 외부 의존 없음)
 *   - drawCard(ctx, 1080, 1920, data)  : 9:16 신년 부적 카드 (4가지 테마)
 *   - drawReceipt(ctx, 800, 1600, data): 2026→2027 정산 영수증
 * 브라우저(window.NYCardRender) · Node(module.exports) 겸용
 */
(function (root) {
  'use strict';

  var FONTS = {
    serif: '"Hahmlet","Nanum Myeongjo","Noto Serif CJK KR","Noto Serif KR","Apple SD Gothic Neo",serif',
    sans: '"Pretendard","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif',
    brush: '"Nanum Brush Script","Hahmlet","Nanum Myeongjo","Noto Serif CJK KR","Apple SD Gothic Neo",serif',
    mono: '"JetBrains Mono","Pretendard","Menlo","Courier New","Noto Sans CJK KR",monospace'
  };

  var THEME_ORDER = ['hongmae', 'moon', 'ink', 'cotton'];

  var THEMES = {
    hongmae: {
      id: 'hongmae', label: '정미 홍매화', short: '홍매', chip: '#9E1B1E',
      bgTop: '#7A0F18', bgBottom: '#A3201F', vignette: 'rgba(36,3,7,0.46)',
      ink: '#FBEFDA', sub: '#F2D5AE', gold: '#EAC07A', line: '#E4B56D',
      panel: '#F8EAD3', panelInk: '#3B1A13', panelSub: '#7C5C45', panelAccent: '#9B1C1F',
      sealBg: '#B01B1F', sealText: '#FAEBD2',
      blossom: ['#F7C6B9', '#F3A9A0', '#FBE2D4'], blossomCenter: '#E9B85C',
      branch: '#3A090F', branch2: '#5D1218', dust: '#FFFFFF'
    },
    moon: {
      id: 'moon', label: '금빛 달빛', short: '금월', chip: '#26365E',
      bgTop: '#101930', bgBottom: '#27375F', vignette: 'rgba(3,7,18,0.52)',
      ink: '#F8F1E2', sub: '#D6D0BE', gold: '#F1CF8B', line: '#E6C481',
      panel: '#F6EDDA', panelInk: '#262038', panelSub: '#6A6050', panelAccent: '#8E2A2E',
      sealBg: '#B02A2A', sealText: '#F7E9CF',
      moon: '#F3D28C', moonGlow: 'rgba(243,210,140,0.22)', star: '#F7E9C6', cloud: '#3D4F7D', dust: '#FFFFFF'
    },
    ink: {
      id: 'ink', label: '먹색 미니멀', short: '묵향', chip: '#2B241D',
      bgTop: '#F2EADB', bgBottom: '#E7DCC8', vignette: 'rgba(120,90,50,0.16)',
      ink: '#211C17', sub: '#6A5F52', gold: '#9C7A38', line: '#2B241D',
      panel: '#FCF8EF', panelInk: '#211C17', panelSub: '#6A5F52', panelAccent: '#A61E22',
      sealBg: '#A61E22', sealText: '#F8F1E2',
      wash: 'rgba(33,28,23,0.10)', sun: '#A61E22', dust: '#3A3026'
    },
    cotton: {
      id: 'cotton', label: '크림 코튼', short: '솜결', chip: '#C2594B',
      bgTop: '#F8EFE4', bgBottom: '#F0DFCD', vignette: 'rgba(150,110,70,0.15)',
      ink: '#4B372B', sub: '#8A6F5D', gold: '#B5854C', line: '#C99A72',
      panel: '#FFFBF5', panelInk: '#4B372B', panelSub: '#8A6F5D', panelAccent: '#C2594B',
      sealBg: '#C2594B', sealText: '#FFF6EA',
      puff: '#FFFDF9', puffEdge: '#D9BBA4', leaf: '#A3B596', stem: '#B08968', speck: '#E8C9B4', dust: '#B08968'
    }
  };

  /* ================= 기본 유틸 ================= */

  function hashStr(s) {
    var h = 2166136261 >>> 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function font(ctx, weight, size, family) { ctx.font = weight + ' ' + size + 'px ' + family; }
  function setAlpha(ctx, a) { ctx.globalAlpha = a; }

  function rrPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function measureSpaced(ctx, text, spacing) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + spacing;
    return text.length ? w - spacing : 0;
  }
  function drawSpaced(ctx, text, cx, y, spacing, align) {
    var w = measureSpaced(ctx, text, spacing);
    var x = align === 'left' ? cx : cx - w / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (var i = 0; i < text.length; i++) {
      ctx.fillText(text[i], x, y);
      x += ctx.measureText(text[i]).width + spacing;
    }
    return w;
  }

  /* 한글 줄바꿈 (단어 단위 → 단어가 넘치면 글자 단위) */
  function wrapLines(ctx, text, maxWidth) {
    var paras = String(text).split('\n');
    var lines = [];
    for (var p = 0; p < paras.length; p++) {
      var para = paras[p];
      if (!para) { lines.push(''); continue; }
      var words = para.split(/\s+/);
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width <= maxWidth) { line = test; continue; }
        if (line) { lines.push(line); line = ''; }
        if (ctx.measureText(word).width <= maxWidth) { line = word; continue; }
        var chunk = '';
        for (var c = 0; c < word.length; c++) {
          if (ctx.measureText(chunk + word[c]).width <= maxWidth) chunk += word[c];
          else { if (chunk) lines.push(chunk); chunk = word[c]; }
        }
        line = chunk;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function drawParagraph(ctx, text, x, y, maxWidth, lineHeight, align) {
    var lines = wrapLines(ctx, text, maxWidth);
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    ctx.textBaseline = 'alphabetic';
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, y + i * lineHeight);
    return y + (lines.length - 1) * lineHeight;
  }

  function fitFont(ctx, text, weight, family, maxSize, minSize, maxWidth) {
    var size = maxSize;
    while (size > minSize) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function diamond(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath();
  }

  function drawOrnament(ctx, cx, y, half, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx - 18, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 18, y); ctx.lineTo(cx + half, y); ctx.stroke();
    diamond(ctx, cx, y, 7); ctx.fill();
    diamond(ctx, cx - half - 10, y, 3); ctx.fill();
    diamond(ctx, cx + half + 10, y, 3); ctx.fill();
    ctx.restore();
  }

  function drawSeal(ctx, cx, cy, size, lines, bg, fg, rot) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.fillStyle = bg;
    rrPath(ctx, -size / 2, -size / 2, size, size, size * 0.14); ctx.fill();
    ctx.strokeStyle = fg; ctx.lineWidth = Math.max(2, size * 0.032);
    rrPath(ctx, -size / 2 + size * 0.075, -size / 2 + size * 0.075, size - size * 0.15, size - size * 0.15, size * 0.08);
    ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (lines.length === 1) {
      font(ctx, 700, Math.round(size * 0.5), FONTS.serif);
      ctx.fillText(lines[0], 0, size * 0.01);
    } else {
      font(ctx, 700, Math.round(size * 0.34), FONTS.serif);
      ctx.fillText(lines[0], 0, -size * 0.185);
      ctx.fillText(lines[1], 0, size * 0.205);
    }
    ctx.restore();
  }

  function drawGrain(ctx, W, H, seed, color, count, alphaMax) {
    var rnd = mulberry32(seed);
    ctx.save();
    ctx.fillStyle = color;
    for (var i = 0; i < count; i++) {
      ctx.globalAlpha = rnd() * alphaMax;
      var s = 1 + rnd() * 2.4;
      ctx.fillRect(rnd() * W, rnd() * H, s, s);
    }
    ctx.restore();
  }

  function drawPaperFibers(ctx, W, H, seed, color, count) {
    var rnd = mulberry32(seed ^ 0x9e3779b9);
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.2;
    for (var i = 0; i < count; i++) {
      var x = rnd() * W, y = rnd() * H, len = 30 + rnd() * 110;
      ctx.globalAlpha = 0.03 + rnd() * 0.05;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 14, x + len, y + (rnd() - 0.5) * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ================= 모티프 ================= */

  function drawBlossom(ctx, cx, cy, r, rot, petals, center) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    for (var i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 2 / 5);
      ctx.fillStyle = petals[i % petals.length];
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.42, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = center;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = center; ctx.lineWidth = Math.max(1.4, r * 0.055);
    for (var s = 0; s < 7; s++) {
      var a = s * Math.PI * 2 / 7 + 0.35;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44); ctx.stroke();
    }
    ctx.restore();
  }

  function bezierStroke(ctx, x0, y0, c1x, c1y, c2x, c2y, x1, y1, color, width) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
    ctx.stroke(); ctx.restore();
  }

  function motifHongmae(ctx, W, H, th, seed) {
    var rnd = mulberry32(seed + 11);
    // 왼쪽 위로 뻗은 가지
    bezierStroke(ctx, -30, 250, 90, 170, 220, 190, 392, 84, th.branch, 20);
    bezierStroke(ctx, -30, 240, 90, 162, 210, 178, 370, 82, th.branch2, 7);
    bezierStroke(ctx, 120, 190, 150, 140, 170, 100, 200, 56, th.branch, 11);
    bezierStroke(ctx, 255, 152, 300, 150, 342, 132, 380, 108, th.branch, 9);
    bezierStroke(ctx, 60, 210, 40, 260, 34, 300, 40, 340, th.branch, 8);
    // 오른쪽 위 가지
    bezierStroke(ctx, W + 30, 300, 1010, 230, 940, 190, 858, 76, th.branch, 17);
    bezierStroke(ctx, 990, 220, 980, 170, 960, 120, 928, 80, th.branch2, 8);
    // 오른쪽 아래 가지
    bezierStroke(ctx, W + 20, 1170, 1010, 1230, 940, 1300, 872, 1400, th.branch, 16);
    bezierStroke(ctx, 1000, 1246, 1040, 1300, 1052, 1360, 1042, 1420, th.branch2, 8);
    // 왼쪽 아래 가지
    bezierStroke(ctx, -20, 1330, 70, 1360, 130, 1410, 168, 1480, th.branch, 14);

    var blossoms = [
      [92, 168, 30, 0.4], [196, 100, 22, 1.2], [338, 118, 26, 0.2], [412, 66, 18, 0.9],
      [250, 168, 16, 0.7], [44, 330, 20, 0.5], [980, 196, 26, 0.3], [886, 110, 20, 1.1],
      [846, 54, 16, 0.6], [1000, 1236, 24, 0.8], [926, 1318, 20, 0.2], [868, 1392, 18, 0.5],
      [1040, 1410, 18, 0.9], [70, 1372, 22, 0.4], [150, 1442, 17, 1.0]
    ];
    for (var i = 0; i < blossoms.length; i++) {
      var b = blossoms[i];
      drawBlossom(ctx, b[0], b[1], b[2], b[3], th.blossom, th.blossomCenter);
    }
    // 흩날리는 꽃잎
    for (var p = 0; p < 26; p++) {
      var x = rnd() * W, y = rnd() * H;
      // 가운데 부적 지면과 하단 글자 자리는 가리지 않는다
      if (x > 225 && x < 855 && y > 310 && y < 1375) continue;
      if (y >= 1375 && x > 90 && x < 990) continue;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rnd() * Math.PI);
      ctx.globalAlpha = 0.35 + rnd() * 0.45;
      ctx.fillStyle = th.blossom[Math.floor(rnd() * th.blossom.length)];
      ctx.beginPath(); ctx.ellipse(0, 0, 4 + rnd() * 5, 2.5 + rnd() * 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function softCloud(ctx, cx, cy, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    // 구름처럼 작은 원들을 겹쳐 부드러운 덩어리로
    var puffs = [[-0.32, 0.1, 0.34], [-0.12, -0.1, 0.42], [0.12, 0.02, 0.38], [0.32, 0.14, 0.3], [0.0, 0.16, 0.44]];
    var layers = [[1.16, 0.05], [1.0, 0.07], [0.86, 0.1]];
    for (var l = 0; l < layers.length; l++) {
      ctx.globalAlpha = layers[l][1];
      for (var i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        ctx.beginPath();
        ctx.ellipse(cx + p[0] * w, cy + p[1] * h * 1.6, w * 0.5 * p[2] * layers[l][0], h * 0.82 * layers[l][0], 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function motifMoon(ctx, W, H, th, seed) {
    var rnd = mulberry32(seed + 23);
    var mx = 540, my = 650, mr = 400;
    // 달빛 번짐
    var glow = ctx.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 1.75);
    glow.addColorStop(0, th.moonGlow); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // 달
    ctx.fillStyle = th.moon;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    // 달의 무늬 (은은한 그림자)
    ctx.save();
    ctx.fillStyle = 'rgba(190,150,80,0.16)';
    ctx.beginPath(); ctx.arc(mx - 130, my - 210, 78, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 170, my - 260, 46, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 60, my - 150, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 별
    for (var i = 0; i < 54; i++) {
      var x = rnd() * W, y = 70 + rnd() * 420;
      if (x > 225 && x < 855 && y > 300) continue;
      var r = 1.4 + rnd() * 3;
      ctx.save();
      ctx.globalAlpha = 0.35 + rnd() * 0.6;
      ctx.fillStyle = th.star;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (rnd() > 0.8) {
        ctx.strokeStyle = th.star; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x - r * 3, y); ctx.lineTo(x + r * 3, y);
        ctx.moveTo(x, y - r * 3); ctx.lineTo(x, y + r * 3); ctx.stroke();
      }
      ctx.restore();
    }
    // 아래쪽 별
    for (var j = 0; j < 20; j++) {
      var x2 = rnd() * W, y2 = 1380 + rnd() * 440;
      if (x2 > 70 && x2 < 1010) continue;
      ctx.save(); ctx.globalAlpha = 0.3 + rnd() * 0.5; ctx.fillStyle = th.star;
      ctx.beginPath(); ctx.arc(x2, y2, 1.2 + rnd() * 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // 구름
    softCloud(ctx, 150, 318, 330, 74, th.cloud);
    softCloud(ctx, 930, 246, 300, 66, th.cloud);
    softCloud(ctx, 130, 1250, 320, 70, th.cloud);
    softCloud(ctx, 930, 1270, 280, 62, th.cloud);
  }

  function motifInk(ctx, W, H, th, seed) {
    // 붉은 해
    ctx.save();
    ctx.fillStyle = th.sun;
    ctx.beginPath(); ctx.arc(902, 196, 54, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.14;
    ctx.beginPath(); ctx.arc(902, 196, 78, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 오른쪽 여백의 세로 글씨
    ctx.save();
    ctx.fillStyle = th.sub; ctx.globalAlpha = 0.72;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    font(ctx, 600, 46, FONTS.serif);
    var chars = '丁未新年';
    for (var i = 0; i < chars.length; i++) ctx.fillText(chars[i], 972, 336 + i * 66);
    ctx.restore();
    // 아래쪽 먹 산 (은은한 물결)
    ctx.save();
    ctx.fillStyle = th.wash;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 1620);
    ctx.bezierCurveTo(150, 1470, 280, 1520, 420, 1590);
    ctx.bezierCurveTo(560, 1500, 720, 1460, 860, 1560);
    ctx.bezierCurveTo(950, 1610, 1030, 1560, W, 1500);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.06;
    ctx.beginPath();
    ctx.moveTo(0, 1700);
    ctx.bezierCurveTo(220, 1620, 380, 1680, 560, 1720);
    ctx.bezierCurveTo(760, 1650, 900, 1660, W, 1720);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 먹 점
    var rnd = mulberry32(seed + 37);
    ctx.save(); ctx.fillStyle = th.ink;
    for (var k = 0; k < 9; k++) {
      ctx.globalAlpha = 0.1 + rnd() * 0.2;
      ctx.beginPath(); ctx.arc(820 + rnd() * 130, 120 + rnd() * 150, 1.5 + rnd() * 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawCottonBoll(ctx, cx, cy, r, th) {
    ctx.save();
    ctx.fillStyle = th.puff;
    ctx.strokeStyle = th.puffEdge; ctx.lineWidth = Math.max(2, r * 0.07);
    var offs = [[-0.42, -0.1], [-0.12, -0.44], [0.3, -0.3], [0.36, 0.16], [-0.05, 0.36], [-0.44, 0.28]];
    for (var i = 0; i < offs.length; i++) {
      ctx.beginPath();
      ctx.arc(cx + offs[i][0] * r, cy + offs[i][1] * r, r * 0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    // 꽃받침
    ctx.fillStyle = th.stem;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + r * 0.48);
    ctx.quadraticCurveTo(cx, cy + r * 0.86, cx + r * 0.5, cy + r * 0.48);
    ctx.quadraticCurveTo(cx, cy + r * 0.66, cx - r * 0.5, cy + r * 0.48);
    ctx.fill();
    ctx.restore();
  }

  function drawLeaf(ctx, cx, cy, len, rot, color) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  function motifCotton(ctx, W, H, th, seed) {
    var rnd = mulberry32(seed + 47);
    // 왼쪽 위 솜 가지
    bezierStroke(ctx, 10, 360, 70, 300, 130, 240, 208, 168, th.stem, 9);
    drawLeaf(ctx, 78, 296, 72, -0.5, th.leaf);
    drawLeaf(ctx, 132, 236, 60, 0.7, th.leaf);
    drawCottonBoll(ctx, 104, 238, 44, th);
    drawCottonBoll(ctx, 210, 150, 38, th);
    drawCottonBoll(ctx, 42, 190, 26, th);
    // 오른쪽 위
    bezierStroke(ctx, 1080, 190, 1030, 180, 990, 160, 952, 130, th.stem, 7);
    drawLeaf(ctx, 1010, 168, 56, 2.4, th.leaf);
    drawCottonBoll(ctx, 944, 120, 30, th);
    // 오른쪽 아래
    bezierStroke(ctx, 1080, 1520, 1010, 1470, 960, 1420, 920, 1360, th.stem, 9);
    drawLeaf(ctx, 1000, 1460, 70, 2.8, th.leaf);
    drawCottonBoll(ctx, 986, 1440, 42, th);
    drawCottonBoll(ctx, 908, 1360, 34, th);
    // 왼쪽 아래
    bezierStroke(ctx, -10, 1480, 40, 1450, 80, 1420, 104, 1380, th.stem, 7);
    drawCottonBoll(ctx, 66, 1430, 30, th);
    drawLeaf(ctx, 20, 1478, 56, -0.9, th.leaf);
    // 포근한 점
    for (var i = 0; i < 40; i++) {
      var x = rnd() * W, y = rnd() * H;
      if (x > 225 && x < 855 && y > 310 && y < 1375) continue;
      if (y >= 1375 && x > 90 && x < 990) continue;
      ctx.save(); ctx.globalAlpha = 0.45 + rnd() * 0.4; ctx.fillStyle = th.speck;
      ctx.beginPath(); ctx.arc(x, y, 2 + rnd() * 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  function drawMotif(ctx, W, H, themeId, th, seed) {
    if (themeId === 'hongmae') motifHongmae(ctx, W, H, th, seed);
    else if (themeId === 'moon') motifMoon(ctx, W, H, th, seed);
    else if (themeId === 'ink') motifInk(ctx, W, H, th, seed);
    else motifCotton(ctx, W, H, th, seed);
  }

  /* ================= 신년 부적 카드 (1080 × 1920) ================= */

  function drawFrame(ctx, W, H, th) {
    ctx.save();
    ctx.strokeStyle = th.line;
    ctx.globalAlpha = 0.9; ctx.lineWidth = 3;
    rrPath(ctx, 42, 42, W - 84, H - 84, 28); ctx.stroke();
    ctx.globalAlpha = 0.48; ctx.lineWidth = 1.4;
    rrPath(ctx, 58, 58, W - 116, H - 116, 20); ctx.stroke();
    ctx.globalAlpha = 0.95; ctx.fillStyle = th.gold;
    var pts = [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]];
    for (var i = 0; i < pts.length; i++) { diamond(ctx, pts[i][0], pts[i][1], 8); ctx.fill(); }
    ctx.restore();
  }

  function drawCard(ctx, W, H, d) {
    var th = THEMES[d.theme] || THEMES.hongmae;
    var seed = d.seed || hashStr((d.typeName || '') + '|' + (d.nickname || ''));

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    /* 1. 배경 */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.bgTop); g.addColorStop(1, th.bgBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var vg = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.18, W / 2, H * 0.5, H * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, th.vignette);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (d.theme === 'ink' || d.theme === 'cotton') {
      drawPaperFibers(ctx, W, H, seed, d.theme === 'ink' ? '#3A3026' : '#9A6B45', 150);
      drawGrain(ctx, W, H, seed, th.dust, 260, 0.07);
    } else {
      drawGrain(ctx, W, H, seed, th.dust, 420, 0.075);
    }

    /* 2. 모티프 */
    drawMotif(ctx, W, H, d.theme, th, seed);

    /* 3. 테두리 */
    drawFrame(ctx, W, H, th);

    /* 4. 상단 헤더 */
    ctx.save();
    ctx.fillStyle = th.gold;
    font(ctx, 600, 34, FONTS.serif);
    drawSpaced(ctx, '丁未年 · 2027', W / 2, 138, 12);
    ctx.fillStyle = th.sub;
    font(ctx, 500, 22, FONTS.sans);
    ctx.globalAlpha = 0.95;
    drawSpaced(ctx, '붉은 양의 해 · 신년 부적', W / 2, 188, 8);
    ctx.restore();
    drawOrnament(ctx, W / 2, 240, 150, th.gold);

    /* 5. 부적 지면 (한지 띠) */
    var SX = 240, SY = 326, SW = 600, SH = 1034, SCX = SX + SW / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 18;
    ctx.fillStyle = th.panel;
    rrPath(ctx, SX, SY, SW, SH, 14); ctx.fill();
    ctx.restore();

    ctx.save();
    // 한지 결
    if (d.theme === 'ink' || d.theme === 'hongmae') {
      ctx.save();
      rrPath(ctx, SX, SY, SW, SH, 14); ctx.clip();
      ctx.strokeStyle = th.panelSub; ctx.lineWidth = 1;
      var prnd = mulberry32(seed + 5);
      for (var f = 0; f < 60; f++) {
        ctx.globalAlpha = 0.04 + prnd() * 0.05;
        var fx = SX + prnd() * SW, fy = SY + prnd() * SH, fl = 20 + prnd() * 70;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + fl, fy + (prnd() - 0.5) * 6); ctx.stroke();
      }
      ctx.restore();
    }
    // 지면 테두리
    ctx.strokeStyle = th.panelAccent; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.75;
    rrPath(ctx, SX + 14, SY + 14, SW - 28, SH - 28, 8); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.globalAlpha = 0.34;
    rrPath(ctx, SX + 24, SY + 24, SW - 48, SH - 48, 5); ctx.stroke();
    ctx.restore();

    // 상단 문구 "丁未新年符"
    ctx.save();
    ctx.fillStyle = th.panelAccent;
    font(ctx, 600, 30, FONTS.serif);
    drawSpaced(ctx, '丁未新年符', SCX, SY + 76, 10);
    ctx.restore();
    drawOrnament(ctx, SCX, SY + 100, 90, th.panelAccent);

    // 큰 한자 (축: 財·緣·昇·安)
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var hy = SY + 330;
    // 은은한 원형 붓 자국
    ctx.strokeStyle = th.panelAccent; ctx.globalAlpha = 0.1; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(SCX, hy, 176, 0.35, 2.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(SCX, hy, 176, 3.15, 5.45); ctx.stroke();
    ctx.globalAlpha = 0.07; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(SCX, hy, 200, 0, Math.PI * 2); ctx.stroke();
    // 글자
    ctx.fillStyle = th.panelAccent;
    ctx.globalAlpha = 0.18;
    font(ctx, 700, 286, FONTS.serif);
    ctx.fillText(d.hanjaChar, SCX + 4, hy + 5);
    ctx.globalAlpha = 1;
    ctx.fillText(d.hanjaChar, SCX, hy);
    ctx.restore();

    // 부적 이름
    ctx.save();
    ctx.fillStyle = th.panelInk;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var nameSize = fitFont(ctx, d.typeName, 700, FONTS.serif, 60, 40, SW - 92);
    font(ctx, 700, nameSize, FONTS.serif);
    ctx.fillText(d.typeName, SCX, SY + 540);
    // 한자 부제
    ctx.fillStyle = th.panelSub;
    font(ctx, 600, 28, FONTS.serif);
    drawSpaced(ctx, d.idiom, SCX, SY + 592, 8);
    ctx.restore();
    drawOrnament(ctx, SCX, SY + 624, 70, th.panelAccent);

    // 부적 문구 (2~3줄)
    ctx.save();
    ctx.fillStyle = th.panelInk;
    font(ctx, 500, 31, FONTS.serif);
    drawParagraph(ctx, d.charge, SCX, SY + 696, SW - 120, 48, 'center');
    ctx.restore();

    // 발급 번호
    ctx.save();
    ctx.fillStyle = th.panelSub; ctx.globalAlpha = 0.85;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    font(ctx, 500, 22, FONTS.mono);
    ctx.fillText('NO. ' + (d.serial || '2027-000') + ' · ' + (d.dateDot || ''), SCX, SY + 846);
    ctx.restore();

    // 쪽지 하단 작은 표기
    ctx.save();
    ctx.fillStyle = th.panelSub; ctx.globalAlpha = 0.7;
    font(ctx, 500, 19, FONTS.sans);
    drawSpaced(ctx, '2027 NEW YEAR TALISMAN', SCX - 30, SY + SH - 40, 3, 'center');
    ctx.restore();

    // 인장
    drawSeal(ctx, SX + SW - 112, SY + SH - 116, 116, ['丁', '未'], th.sealBg, th.sealText, -0.07);

    /* 6. 지면 아래 — 닉네임 · 한 줄 · 행운 3열 */
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.ink;
    var nickLine = d.nickname ? (d.nickname + ' 님의 2027') : '2027, 당신의 부적';
    fitFont(ctx, nickLine, 700, FONTS.serif, 46, 32, W - 220);
    font(ctx, 700, parseInt(ctx.font.match(/(\d+)px/)[1], 10), FONTS.serif);
    ctx.fillText(nickLine, W / 2, 1452);

    ctx.fillStyle = th.sub;
    font(ctx, 500, 28, FONTS.sans);
    drawParagraph(ctx, d.tagline || '', W / 2, 1512, W - 260, 40, 'center');
    ctx.restore();

    // 구분선
    ctx.save();
    ctx.strokeStyle = th.line; ctx.globalAlpha = 0.3; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(110, 1584); ctx.lineTo(W - 110, 1584); ctx.stroke();
    ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.moveTo(410, 1608); ctx.lineTo(410, 1690); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(676, 1608); ctx.lineTo(676, 1690); ctx.stroke();
    ctx.restore();

    // 3열: 행운 컬러 / 행운 숫자 / 발급일
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    // 공통 라벨
    ctx.fillStyle = th.sub; ctx.globalAlpha = 0.9;
    font(ctx, 500, 21, FONTS.sans);
    drawSpaced(ctx, '행운 컬러', 252, 1626, 4);
    drawSpaced(ctx, '행운 숫자', 543, 1626, 4);
    drawSpaced(ctx, '발급일', 838, 1626, 4);

    // 컬러 칩 + 이름
    var lc = d.luckColor || { name: '홍주', hex: '#B3261E' };
    ctx.globalAlpha = 1;
    font(ctx, 600, 32, FONTS.serif);
    var cw = ctx.measureText(lc.name).width;
    var total = 38 + 12 + cw;
    var startX = 252 - total / 2;
    ctx.fillStyle = lc.hex;
    ctx.beginPath(); ctx.arc(startX + 19, 1676, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = th.gold; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(startX + 19, 1676, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = th.ink;
    ctx.textAlign = 'left';
    ctx.fillText(lc.name, startX + 50, 1688);

    // 숫자
    ctx.textAlign = 'center'; ctx.fillStyle = th.ink;
    font(ctx, 700, 46, FONTS.mono);
    ctx.fillText(String(d.luckNumber || 0), 543, 1692);

    // 날짜
    font(ctx, 600, 32, FONTS.mono);
    ctx.fillText(d.dateDot || '', 838, 1690);
    ctx.restore();

    // 하단 푸터
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.gold; ctx.globalAlpha = 0.9;
    font(ctx, 600, 22, FONTS.serif);
    drawSpaced(ctx, '丁未年 · 紅羊 · 2027', W / 2, 1790, 6);
    ctx.fillStyle = th.sub; ctx.globalAlpha = 0.72;
    font(ctx, 500, 19, FONTS.sans);
    drawSpaced(ctx, '재미로 보는 신년 운세 · 2027 NEW YEAR FORTUNE', W / 2, 1832, 2);
    ctx.restore();

    ctx.restore();
  }

  /* ================= 2026→2027 정산 영수증 (800 × 1600) ================= */

  function zigzagPath(ctx, x0, x1, yTop, yBottom, tooth, depth, invert) {
    // 모서리가 톱니인 영수증 종이 패스
    ctx.beginPath();
    ctx.moveTo(x0, yTop + (invert ? depth : 0));
    if (!invert) {
      var n = Math.round((x1 - x0) / tooth);
      for (var i = 0; i < n; i++) {
        var xa = x0 + (x1 - x0) * (i / n), xb = x0 + (x1 - x0) * ((i + 0.5) / n), xc = x0 + (x1 - x0) * ((i + 1) / n);
        ctx.lineTo(xb, yTop + depth - 2); ctx.lineTo(xc, yTop);
      }
    } else {
      ctx.lineTo(x0, yTop); ctx.lineTo(x1, yTop);
    }
    if (invert) {
      var m = Math.round((x1 - x0) / tooth);
      for (var j = 0; j < m; j++) {
        var xd = x1 - (x1 - x0) * (j / m), xe = x1 - (x1 - x0) * ((j + 0.5) / m), xf = x1 - (x1 - x0) * ((j + 1) / m);
        ctx.lineTo(xe, yBottom - depth + 2); ctx.lineTo(xf, yBottom);
      }
    } else {
      ctx.lineTo(x1, yBottom);
    }
    ctx.lineTo(x0, yBottom);
    ctx.closePath();
  }

  function dashedRule(ctx, x0, x1, y, color, alpha, dash) {
    ctx.save();
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 2;
    ctx.setLineDash(dash || [7, 6]);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.restore();
  }

  function drawReceiptRow(ctx, label, value, y, x0, x1, ink, muted, valueBold) {
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    // 값
    font(ctx, valueBold ? 700 : 600, 25, FONTS.mono);
    ctx.fillStyle = ink; ctx.textAlign = 'right';
    ctx.fillText(value, x1, y);
    var vw = ctx.measureText(value).width;
    // 라벨
    font(ctx, 500, 24, FONTS.sans);
    ctx.fillStyle = ink; ctx.textAlign = 'left';
    ctx.fillText(label, x0, y);
    var lw = ctx.measureText(label).width;
    // 점선 리더
    ctx.textAlign = 'left'; ctx.fillStyle = muted; ctx.globalAlpha = 0.55;
    font(ctx, 400, 20, FONTS.mono);
    var sx = x0 + lw + 12, ex = x1 - vw - 12;
    var dot = '·';
    for (var x = sx; x < ex; x += 11) ctx.fillText(dot, x, y - 1);
    ctx.restore();
  }

  function drawReceipt(ctx, W, H, d) {
    var seed = d.seed || hashStr(d.serial || 'ny2027');
    var ink = '#27221D', muted = '#756C62', accent = '#B3261E', paper = '#FCFAF4';
    var PX0 = 98, PX1 = 702, PCX = 400, PW = PX1 - PX0;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    /* 책상 배경 */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#26201B'); g.addColorStop(1, '#191512');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    drawGrain(ctx, W, H, seed + 3, '#FFFFFF', 240, 0.05);

    /* 영수증 종이 */
    var PX = 44, PXEND = W - 44, PY = 26, PYEND = H - 26;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 12;
    ctx.fillStyle = paper;
    zigzagPath(ctx, PX, PXEND, PY, PYEND, 22, 12, false);
    ctx.fill();
    ctx.restore();
    // 아래 톱니 덮기
    ctx.save();
    ctx.fillStyle = '#1B1714';
    var tb = 10, n = Math.round((PXEND - PX) / 22);
    ctx.beginPath();
    ctx.moveTo(PX, PYEND + 2);
    for (var i = 0; i <= n; i++) {
      var xa = PX + (PXEND - PX) * (i / n), xm = PX + (PXEND - PX) * ((i + 0.5) / n);
      ctx.lineTo(xa, PYEND + 2); ctx.lineTo(xm, PYEND - tb);
    }
    ctx.lineTo(PXEND, PYEND + 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 종이 결
    drawPaperFibers(ctx, W, H, seed + 9, '#5A5048', 70);

    /* 머리말 */
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
    font(ctx, 800, 46, FONTS.sans);
    ctx.fillText('정미년 행운상회', PCX, 116);
    ctx.fillStyle = muted;
    font(ctx, 600, 22, FONTS.serif);
    drawSpaced(ctx, '丁未年 幸運商會', PCX, 150, 7);
    ctx.fillStyle = ink;
    font(ctx, 700, 25, FONTS.sans);
    drawSpaced(ctx, '2026 → 2027 행운 정산 영수증', PCX, 188, 1);
    ctx.fillStyle = muted;
    font(ctx, 500, 18, FONTS.mono);
    ctx.fillText('NO. ' + (d.serial || '') + '   ' + (d.dateTime || ''), PCX, 220);
    ctx.restore();
    dashedRule(ctx, PX0, PX1, 244, ink, 0.5);

    /* ── 2026년 수고 정산 ── */
    ctx.save();
    ctx.fillStyle = ink; ctx.fillRect(PX0, 268, 12, 12);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    font(ctx, 800, 25, FONTS.sans);
    ctx.fillText('2026년 수고 정산', PX0 + 22, 282);
    ctx.fillStyle = muted; font(ctx, 600, 20, FONTS.sans); ctx.textAlign = 'right';
    ctx.fillText('결제', PX1, 281);
    ctx.restore();

    var y = 326;
    var rows26 = d.rows2026 || [];
    for (var a = 0; a < rows26.length; a++) {
      drawReceiptRow(ctx, rows26[a][0], fmt(rows26[a][1]), y, PX0, PX1, ink, muted, false);
      y += 42;
    }
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink; ctx.textAlign = 'left';
    font(ctx, 800, 26, FONTS.sans); ctx.fillText('수고 합계', PX0, y + 14);
    font(ctx, 800, 32, FONTS.mono); ctx.textAlign = 'right'; ctx.fillStyle = accent;
    ctx.fillText(fmt(d.total2026 || 0) + ' 수고', PX1, y + 16);
    ctx.restore();
    dashedRule(ctx, PX0, PX1, y + 44, ink, 0.5);

    /* ── 2027년 행운 적립 ── */
    var y2 = y + 88;
    ctx.save();
    ctx.fillStyle = ink; ctx.fillRect(PX0, y2 - 14, 12, 12);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    font(ctx, 800, 25, FONTS.sans);
    ctx.fillText('2027년 행운 적립', PX0 + 22, y2);
    ctx.fillStyle = muted; font(ctx, 600, 20, FONTS.sans); ctx.textAlign = 'right';
    ctx.fillText('적립', PX1, y2 - 1);
    ctx.restore();

    var ry = y2 + 44;
    var rows27 = d.rows2027 || [];
    for (var b = 0; b < rows27.length; b++) {
      drawReceiptRow(ctx, rows27[b][0], '+' + fmt(rows27[b][1]), ry, PX0, PX1, ink, muted, false);
      ry += 42;
    }
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink; ctx.textAlign = 'left';
    font(ctx, 800, 26, FONTS.sans); ctx.fillText('행운 적립 합계', PX0, ry + 14);
    font(ctx, 800, 32, FONTS.mono); ctx.textAlign = 'right'; ctx.fillStyle = accent;
    ctx.fillText('+' + fmt(d.total2027 || 0) + ' 운', PX1, ry + 16);
    ctx.restore();

    /* 이중 구분선 */
    var dy = ry + 44;
    ctx.save();
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.7; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(PX0, dy); ctx.lineTo(PX1, dy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PX0, dy + 7); ctx.lineTo(PX1, dy + 7); ctx.stroke();
    ctx.restore();

    /* 행운 지수 */
    var ly = dy + 58;
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink; ctx.textAlign = 'left';
    font(ctx, 800, 27, FONTS.sans); ctx.fillText('2027 행운 지수', PX0, ly);
    ctx.textAlign = 'right'; ctx.fillStyle = accent;
    font(ctx, 800, 44, FONTS.mono);
    ctx.fillText(String(d.luckIndex || 0) + ' / 100', PX1, ly + 4);
    ctx.restore();
    // 게이지 블록
    ctx.save();
    var blocks = 10, filled = Math.round((d.luckIndex || 0) / 10);
    var bw = 40, gap = 6, bx0 = PX0, by0 = ly + 22;
    for (var k = 0; k < blocks; k++) {
      ctx.fillStyle = k < filled ? accent : 'rgba(39,34,29,0.14)';
      rrPath(ctx, bx0 + k * (bw + gap), by0, bw, 14, 3); ctx.fill();
    }
    ctx.restore();

    /* 오늘의 한마디 */
    var my = by0 + 58;
    ctx.save();
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    font(ctx, 700, 20, FONTS.sans);
    drawSpaced(ctx, '오늘의 한마디', PX0, my, 2, 'left');
    ctx.fillStyle = ink;
    font(ctx, 500, 25, FONTS.sans);
    var msgEnd = drawParagraph(ctx, d.message || '', PX0, my + 38, PW - 70, 37, 'left');
    ctx.restore();
    // 작은 인장
    drawSeal(ctx, PX1 - 32, my + 58, 62, ['丁', '未'], accent, '#FCFAF4', 0.06);

    /* 교환 안내 */
    dashedRule(ctx, PX0, PX1, 1206, ink, 0.4, [3, 7]);
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
    font(ctx, 600, 23, FONTS.sans);
    ctx.fillText('교환처 · 2027년의 모든 순간', PCX, 1246);
    ctx.fillStyle = muted;
    font(ctx, 500, 20, FONTS.mono);
    ctx.fillText('유효기간 2027.01.01 ~ 2027.12.31', PCX, 1280);
    ctx.restore();

    /* 바코드 */
    ctx.save();
    var bcodeSeed = hashStr('barcode|' + (d.serial || '') + '|' + seed);
    var brnd = mulberry32(bcodeSeed);
    var bx = 170, bwAll = 460, byy = 1310, bh = 84;
    ctx.fillStyle = ink;
    var cx = bx;
    while (cx < bx + bwAll - 4) {
      var wbar = 2 + Math.floor(brnd() * 4) * 1.6;
      var wgap = 2 + Math.floor(brnd() * 3) * 1.7;
      if (cx + wbar > bx + bwAll) break;
      ctx.fillRect(cx, byy, wbar, bh);
      cx += wbar + wgap;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
    font(ctx, 600, 22, FONTS.mono);
    ctx.fillText(d.barcodeText || '2027 0101 0000', PCX, byy + bh + 32);
    ctx.restore();

    /* 맺음말 */
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
    font(ctx, 600, 23, FONTS.sans);
    ctx.fillText('위 금액은 행운으로 전액 교환 가능합니다', PCX, 1486);
    ctx.fillStyle = muted;
    font(ctx, 500, 20, FONTS.sans);
    ctx.fillText('2027년에도 따뜻한 한 해 보내세요 · 감사합니다', PCX, 1518);
    ctx.restore();

    ctx.restore();
  }

  var API = {
    FONTS: FONTS, THEMES: THEMES, THEME_ORDER: THEME_ORDER,
    drawCard: drawCard, drawReceipt: drawReceipt,
    _util: { hashStr: hashStr, mulberry32: mulberry32, wrapLines: wrapLines, fmt: fmt }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.NYCardRender = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
