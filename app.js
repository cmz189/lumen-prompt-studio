(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var T = H3C.TAXONOMY;
  var storagePrefix = 'lumen-prompt-studio.';
  var state = {
    type: 'product', platform: ['h3', 'kling', 'doubao'], duration: 5, ratio: '9:16', dialogue: false,
    image: '无图', lang: [], cast: '', scene: [], style: '', cam: '', look: [],
    music: '', neg: T.negHard.slice(), transition: '', perform: '', emotion: [], partner: '', h3Zh: true,
    model: null, imgs: [], auds: [], outTabs: [], outIdx: 0, lastCompile: null,
    analysis: null
  };

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2000);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.0', '') + 's'; }
  function copy(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('已复制'); }, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); toast('已复制'); } catch (e) { toast('复制失败'); } ta.remove();
    }
  }

  /* ══════════ 模块一：提示词工坊 ══════════ */
  function chips(boxId, opts, key, multi) {
    var box = $(boxId); box.innerHTML = '';
    opts.forEach(function (o) {
      var v = typeof o === 'object' ? o.v : o;
      var label = typeof o === 'object' ? o.l : o;
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'chip' + (multi ? ' multi' : '');
      b.textContent = label;
      b.dataset.v = String(v);
      if (multi ? (state[key] || []).indexOf(v) > -1 : state[key] === v) b.classList.add('on');
      b.addEventListener('click', function () {
        if (key === 'neg' && T.negHard.indexOf(v) !== -1) return;
        if (multi) {
          var cur = state[key], i = cur.indexOf(v);
          if (i > -1) cur.splice(i, 1); else cur.push(v);
        } else {
          if (state[key] === v) return;
          state[key] = v;
          Array.prototype.forEach.call(box.children, function (c) { c.classList.remove('on'); });
        }
        b.classList.toggle('on');
        if (key === 'dialogue') $('linesWrap').style.display = state.dialogue ? 'block' : 'none';
      });
      box.appendChild(b);
    });
  }

  function initPromptForm() {
    chips('c-type', T.types.map(function (t) { return { v: t.k, l: t.cn }; }), 'type', false);
    chips('c-platform', [{ v: 'h3', l: 'MiniMax H3' }, { v: 'kling', l: '可灵' }, { v: 'doubao', l: '豆包' }], 'platform', true);
    chips('c-h3zh', [{ v: true, l: '纯中文（默认）' }, { v: false, l: '标准三字段（英文标签）' }], 'h3Zh', false);
    chips('c-duration', T.durations.map(function (d) { return { v: d, l: d + 's' }; }), 'duration', false);
    chips('c-ratio', T.ratios, 'ratio', false);
    chips('c-dialogue', [{ v: false, l: '无对话' }, { v: true, l: '有对话 / 口型' }], 'dialogue', false);
    chips('c-lang', T.langs, 'lang', true);
    chips('c-cast', [{ v: '', l: '不指定' }].concat(T.cast.map(function (c) { return { v: c, l: c }; })), 'cast', false);
    chips('c-scene', T.scenes, 'scene', true);
    chips('c-style', [{ v: '', l: '不指定' }].concat(T.styles.map(function (c) { return { v: c, l: c }; })), 'style', false);
    chips('c-cam', [{ v: '', l: '不指定' }].concat(T.cams.map(function (c) { return { v: c, l: c }; })), 'cam', false);
    chips('c-look', T.look, 'look', true);
    chips('c-music', [{ v: '', l: '不指定' }].concat(T.music), 'music', false);
    chips('c-transition', [{ v: '', l: '由你定' }].concat(T.transition.map(function (c) { return { v: c, l: c }; })), 'transition', false);
    chips('c-perform', [{ v: '', l: '由你定' }].concat(T.perf.map(function (c) { return { v: c, l: c }; })), 'perform', false);
    chips('c-emotion', [{ v: '', l: '由你定' }].concat(T.emotion.map(function (c) { return { v: c, l: c }; })), 'emotion', true);
    chips('c-partner', [{ v: '', l: '由你定' }].concat(T.partner.map(function (c) { return { v: c, l: c }; })), 'partner', false);
    chips('c-neg', T.negHard.map(function (n) { return { v: n, l: '🔒 ' + n }; })
      .concat(T.negOpt.map(function (n) { return { v: n, l: n }; })), 'neg', true);
    // 硬底线锁死
    Array.prototype.forEach.call($('c-neg').children, function (c) {
      if (T.negHard.indexOf(c.dataset.v) > -1) { c.classList.add('on', 'lock'); c.style.opacity = '.6'; }
    });
    $('c-neg').addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      if (T.negHard.indexOf(c.dataset.v) > -1) {
        if (state.neg.indexOf(c.dataset.v) < 0) state.neg.push(c.dataset.v);
        c.classList.add('on'); c.style.opacity = '.6';
      }
    }, true);
  }

  function collect() {
    return {
      idea: $('idea').value.trim(),
      type: state.type, platforms: state.platform.slice(), duration: state.duration, ratio: state.ratio,
      dialogue: state.dialogue, languages: state.lang.slice(), cast: state.cast, scenes: state.scene.slice(),
      imageMode: state.image, charDetail: $('charDetail').value.trim(),
      style: state.style, cam: state.cam, look: state.look.slice(), music: state.music,
      transition: state.transition, perform: state.perform, emotion: state.emotion.slice(), partner: state.partner,
      negatives: state.neg.slice(), h3Zh: state.h3Zh,
      lines: $('lines').value.split(/\n/).filter(Boolean)
    };
  }

  function compile() {
    var intake = collect();
    if (!intake.idea) { toast('先写一句想法'); return; }
    if (!intake.platforms.length) { toast('至少选一个平台'); return; }
    var r = H3C.compile(intake);
    state.lastCompile = r;
    state.outTabs = [];
    if (intake.platforms.indexOf('h3') > -1) state.outTabs.push({ name: 'MiniMax H3', body: r.h3.body });
    if (intake.platforms.indexOf('kling') > -1) state.outTabs.push({ name: '可灵 Kling', body: r.kling.body });
    if (intake.platforms.indexOf('doubao') > -1) state.outTabs.push({ name: '豆包 Seedance', body: r.doubao.body });
    state.outIdx = 0;

    var tabs = $('outTabs'); tabs.innerHTML = '';
    state.outTabs.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'subtab' + (i === 0 ? ' on' : '');
      b.textContent = t.name;
      b.addEventListener('click', function () {
        state.outIdx = i;
        Array.prototype.forEach.call(tabs.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on'); paintOut();
      });
      tabs.appendChild(b);
    });
    // 技能命中：把你选的每一项，显式对应到技能库里的那条描写（先算，再画输出）
    var hits = H3C.skillHits(intake);
    state.hits = hits;
    $('skillHits').innerHTML = hits.length
      ? '<span class="hitsLbl">本次命中 ' + hits.length + ' 条技能' + (r.intake && r.intake._auto && r.intake._auto.length ? '（' + r.intake._auto.join('/') + ' 按片种自动补齐）' : '') + '</span>'
        + hits.map(function (h) {
          return '<span class="hit" title="' + esc(h.d) + '"><i>' + h.g + '</i>' + esc(h.n) + '</span>';
        }).join('')
      : '<span class="hitsLbl">还没选风格 / 运镜 / 光影，用默认描写</span>';
    paintOut();
    renderShotPreview(intake);
    try { renderSide(); v33Size(); } catch (e) { }
    pushPromptHist(intake, state.outTabs[0]);
    $('diag').innerHTML = '';
    if (!r.diagnostics.length) {
      $('diag').innerHTML = '<div class="d info"><span class="tag">PASS</span><div>结构检查通过：运镜、时长、负向都没有冲突。</div></div>';
    } else {
      r.diagnostics.forEach(function (d) {
        var n = document.createElement('div');
        n.className = 'd ' + (d.level === 'error' ? 'err' : d.level === 'warn' ? 'warn' : 'info');
        n.innerHTML = '<span class="tag">' + d.code + '</span><div><b>' + esc(d.msg) + '</b><br><span class="fix">' + esc(d.fix) + '</span></div>';
        $('diag').appendChild(n);
      });
    }
    // 竖排布局下结果在下方，编译完滚过去
    try { if (!/[?&]noscroll=1/.test(location.search)) $('outTabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }
  function renderShotPreview(intake) {
    var box = $('shotPreview'); if (!box) return;
    var shots = H3C.planShots({ duration: intake.duration, ratio: intake.ratio });
    var cam = intake.cam || '未指定运镜';
    var size = { '缓慢推近特写': '中景 → 特写', '环绕运镜': '中景环绕', '手持跟拍': '中近景跟拍', '宏大航拍感': '大全景俯拍', '多镜头快切': '全 → 中 → 特', '静止固定机位': '固定中景' }[intake.cam] || '中景';
    box.innerHTML = shots.map(function (s, i) {
      var d = (s.end - s.start).toFixed(1);
      return '<div class="spItem"><b>第 ' + (i + 1) + ' 镜</b><span class="spT">' + s.start.toFixed(1) + '–' + s.end.toFixed(1) + 's</span>'
        + '<em>' + esc(size) + ' · ' + esc(cam) + '</em><i>' + d + ' 秒</i></div>';
    }).join('') + '<div class="spFoot">共 ' + shots.length + ' 镜 · 总长 ' + (intake.duration || 5) + ' 秒 · ' + (intake.ratio || '9:16') + '</div>';
  }

  function paintOut() {
    var t = state.outTabs[state.outIdx]; if (!t) return;
    $('out').value = t.body;
    var camTxt = state.cam ? '1 段（' + state.cam + '）' : '未指定';
    $('outMeta').textContent = t.body.length + ' 字 · 运镜 ' + camTxt + ' · 技能 ' + (state.hits ? state.hits.length : 0) + ' 条 · 负向 ' + T.negHard.length + ' 条起';
  }
  $('compile').addEventListener('click', compileFlow);
  if ($('genLinesBtn')) $('genLinesBtn').addEventListener('click', async function () {
    var btn = this; btn.disabled = true;
    if ($('linesMsg')) $('linesMsg').textContent = '正在写…';
    try {
      var ls = await genLines();
      toast(ls.length ? '已起草 ' + ls.length + ' 句，可继续编辑' : '先写一句想法');
    } catch (e) {
      if ($('linesMsg')) $('linesMsg').textContent = e.message;
      toast('台词生成失败');
    } finally { btn.disabled = false; }
  });
  $('copyOut').addEventListener('click', function () { if (!$('out').value) return toast('先编译提示词'); copy($('out').value); });
  $('out').addEventListener('input', function () { if (state.outTabs[state.outIdx]) state.outTabs[state.outIdx].body = $('out').value; });
  $('demoPrompt').addEventListener('click', function () {
    $('idea').value = '透亮琉璃瓶的洗发水静置纯白洗漱台，膏体透过瓶身泛柔光，暖金自然光斜洒';
    $('charDetail').value = '500ml 透明琉璃瓶，白色泵头，竖排留白标签，冷水蓝配色';
    state.type = 'product'; state.platform = ['h3', 'kling', 'doubao']; state.duration = 5; state.ratio = '9:16';
    state.image = (prodFile || $('refThumb').firstElementChild) ? '有图' : '无图'; state.style = '极简高级'; state.cam = '缓慢推近特写';
    state.scene = ['浴室 / 洗漱台']; state.look = ['微景深虚化', '干净明亮', '柔和暖光']; state.music = '温暖钢琴';
    state.transition = '自然长镜头'; state.perform = '高级质感'; state.emotion = ['自然微笑']; state.partner = '独处';
    state.lang = ['中文']; state.cast = '东南亚';
    state.neg = T.negHard.concat(['过度磨皮 / 塑料感']);
    Array.prototype.forEach.call($('c-neg').children, function (c) {
      c.classList.toggle('on', T.negHard.indexOf(c.dataset.v) > -1 || c.dataset.v === '过度磨皮 / 塑料感');
    });
    syncForm(); toast('示例已填入，点编译');
  });

  function syncForm() {
    var map = { 'c-type': 'type', 'c-platform': 'platform', 'c-duration': 'duration', 'c-ratio': 'ratio',
      'c-dialogue': 'dialogue', 'c-lang': 'lang', 'c-cast': 'cast',
      'c-scene': 'scene', 'c-style': 'style', 'c-cam': 'cam', 'c-look': 'look', 'c-music': 'music', 'c-h3zh': 'h3Zh',
      'c-transition': 'transition', 'c-perform': 'perform', 'c-emotion': 'emotion', 'c-partner': 'partner' };
    Object.keys(map).forEach(function (id) {
      var k = map[id], box = $(id); if (!box) return;
      Array.prototype.forEach.call(box.children, function (c) {
        var v = c.dataset.v;
        var on = Array.isArray(state[k]) ? state[k].indexOf(v) > -1
          : (k === 'duration' ? Number(v) === Number(state[k])
            : String(state[k] == null ? '' : state[k]) === v);
        c.classList.toggle('on', on);
      });
    });
    $('linesWrap').style.display = state.dialogue ? 'block' : 'none';
    renderSide(); v33Size();
  }
  /* ══════════ 历史记录收起 / 展开 ══════════ */
  function bindCollapse(btnId, listId) {
    var btn = $(btnId), list = $(listId);
    if (!btn || !list) return;
    btn.addEventListener('click', function () {
      var hidden = list.classList.toggle('collapsed');
      btn.textContent = hidden ? '展开' : '收起';
      btn.setAttribute('aria-expanded', String(!hidden));
    });
  }
  // 一键清空
  if ($('clearOut')) $('clearOut').addEventListener('click', function () {
    $('out').value = '';
    if (state.outTabs[state.outIdx]) state.outTabs[state.outIdx].body = '';
    $('outMeta').textContent = '已清空';
    toast('成品提示词已清空');
  });
  bindCollapse('skillToggle', 'skillGrid');
  // skillHeadClick：点技能市场标题同样可以折叠
  (function () {
    var grid = $('skillGrid'); if (!grid) return;
    var card = grid.closest ? grid.closest('.card') : null;
    var h2 = card ? card.querySelector('h2') : null;
    if (h2) {
      h2.style.cursor = 'pointer';
      h2.addEventListener('click', function () { if ($('skillToggle')) $('skillToggle').click(); });
    }
  })();
  /* ══════════ 首页数据卡 + 两侧轨道 + 步骤卡 ══════════ */
  function renderStats() {
    var SK = H3C.SKILLS || {}, n = 0;
    ['cam', 'look', 'style', 'scene', 'music', 'transition', 'perform', 'emotion', 'partner', 'type'].forEach(function (k) {
      n += Object.keys(SK[k] || {}).length;
    });
    var rows = [[n, '技能条'], [28, '字段'], [H3C.TAXONOMY.scenes.length, '场景'], [3, '平台']];
    if ($('heroStats')) {
      $('heroStats').innerHTML = rows.map(function (r) {
        return '<div class="st"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
      }).join('');
    }
    if ($('statSkillBadge')) $('statSkillBadge').textContent = (typeof SKILL_PACKS !== 'undefined' ? SKILL_PACKS.length : 0) + ' 个技能包 · ' + n + ' 条技能 · 逐项命中';
  }
  if ($('heroGo')) $('heroGo').addEventListener('click', function () {
    try { $('idea').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    $('idea').focus();
  });
  if ($('heroStatus')) $('heroStatus').addEventListener('click', function () {
    try { $('skillGrid').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    toast('技能库已加载 ' + (function () {
      var SK = H3C.SKILLS || {}, n = 0;
      Object.keys(SK).forEach(function (k) { n += Object.keys(SK[k] || {}).length; });
      return n;
    })() + ' 条，编译后会在成品上方逐条列出');
  });
  /* ══════════ 鼠标金色光 ══════════ */
  (function spotlight() {
    var sp = $('spotlight');
    if (!sp) return;
    document.addEventListener('mousemove', function (e) {
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
      sp.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      sp.style.opacity = '0.85';
    });
    document.addEventListener('mouseleave', function () { sp.style.opacity = '0'; });
    var lastCard = null;
    document.addEventListener('mousemove', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (c !== lastCard) lastCard = c;
      if (c) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }
    });
  })();

  /* ══════════ 技能市场 ══════════ */
  function skillPacks() { return (typeof SKILL_PACKS !== 'undefined') ? SKILL_PACKS : []; }
  function saveSkills() {
    var st = {};
    skillPacks().forEach(function (x) { if (x.on === false) st[x.id] = false; });
    try { localStorage.setItem(storagePrefix + 'skills', JSON.stringify(st)); } catch (e) {}
  }
  function updateSkillCount() {
    var on = skillPacks().filter(function (p) { return p.on !== false; }).length;
    if ($('skillCount')) $('skillCount').textContent = on;
    if ($('skillTotal')) $('skillTotal').textContent = skillPacks().length;
  }
  function renderSkills() {
    var box = $('skillGrid'); if (!box) return;
    box.innerHTML = skillPacks().map(function (p) {
      var on = p.on !== false;
      return '<div class="skill' + (on ? ' on' : '') + '" data-id="' + p.id + '">'
        + '<div class="skTop"><span class="skIcon">' + p.icon + '</span><b>' + esc(p.name) + '</b><s>' + esc(p.tag) + '</s></div>'
        + '<p>' + esc(p.desc) + '</p>'
        + '<button class="btn ' + (on ? 'ghost' : '') + ' sm skBtn">' + (on ? '已安装 · 点此卸载' : '安装') + '</button>'
        + '</div>';
    }).join('');
    updateSkillCount();
    box.onclick = function (e) {
      var card = e.target.closest('.skill'); if (!card) return;
      var p = skillPacks().filter(function (x) { return x.id === card.dataset.id; })[0]; if (!p) return;
      p.on = (p.on === false);
      saveSkills(); renderSkills();
      toast(p.name + (p.on === false ? ' 已卸载' : ' 已安装'));
    };
  }
  function initSkills() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(storagePrefix + 'skills') || '{}') || {}; } catch (e) {}
    skillPacks().forEach(function (p) { if (saved[p.id] === false) p.on = false; });
    renderSkills();
    if ($('skillAll')) $('skillAll').addEventListener('click', function () {
      skillPacks().forEach(function (p) { p.on = true; }); saveSkills(); renderSkills(); toast('全部技能已安装');
    });
    if ($('skillNone')) $('skillNone').addEventListener('click', function () {
      skillPacks().forEach(function (p) { p.on = false; }); saveSkills(); renderSkills(); toast('全部技能已卸载');
    });
  }
  /* ══════════ 产品图：读色 + 构图，实时写进提示词 ══════════ */
  function hex(c) {
    return '#' + [c.r, c.g, c.b].map(function (v) {
      var s = Math.max(0, Math.min(255, v | 0)).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }
  function readImage(file) {
    return new Promise(function (res) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = 48; c.height = 48;
        var x = c.getContext('2d');
        x.drawImage(img, 0, 0, 48, 48);
        var d = x.getImageData(0, 0, 48, 48).data, bk = {}, tot = 0, lum = 0;
        for (var k = 0; k < d.length; k += 4) {
          var r = d[k], g = d[k + 1], b = d[k + 2];
          var key = Math.round(r / 32) + ',' + Math.round(g / 32) + ',' + Math.round(b / 32);
          var o = bk[key] || (bk[key] = { n: 0, r: 0, g: 0, b: 0 });
          o.n++; o.r += r; o.g += g; o.b += b; tot++;
          lum += (r * 0.299 + g * 0.587 + b * 0.114);
        }
        var arr = Object.keys(bk).map(function (key) {
          var o = bk[key];
          return { n: o.n, r: o.r / o.n, g: o.g / o.n, b: o.b / o.n, p: o.n / tot };
        }).sort(function (a, b) { return b.n - a.n; });
        res({ top: arr.slice(0, 3), lum: lum / tot, w: img.width, h: img.height });
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }
  function describeImage(info) {
    if (!info) return '';
    var cs = info.top.map(function (c) { return hex(c) + '（' + Math.round(c.p * 100) + '%）'; });
    var bright = info.lum > 165 ? '整体高调偏亮' : info.lum > 95 ? '中间调、明暗均衡' : '整体低调偏暗';
    var shape = Math.abs(info.w / info.h - 1) < 0.1 ? '接近方形' : (info.w > info.h ? '横向构图' : '竖向构图');
    return '【图片配色与构图】主色 ' + cs[0] + (cs[1] ? '，辅色 ' + cs[1] : '') + (cs[2] ? '，点缀 ' + cs[2] : '')
      + '；原图 ' + info.w + '×' + info.h + '，' + shape + '，' + bright + '；生成时主体按主色补光，背景压暗半档，保持原有配色不变。';
  }
  function stripTag(text, tag) {
    return String(text || '').replace(new RegExp('\\n?' + tag + '[^\\n]*', 'g'), '');
  }
  var prodFile = null;
  /* ══════════ 提示词生成历史 ══════════ */
  function histKey() { return storagePrefix + 'prompts'; }
  function loadPromptHist() {
    try { var items = JSON.parse(localStorage.getItem(histKey()) || '[]'); return Array.isArray(items) ? items.filter(function (it) { return it && typeof it.body === 'string' && typeof it.plat === 'string'; }) : []; } catch (e) { return []; }
  }
  function pushPromptHist(intake, tab) {
    if (!tab || !tab.body) return;
    var list = loadPromptHist();
    list.unshift({
      t: Date.now(), idea: (intake.idea || '').slice(0, 40), len: tab.body.length,
       plat: tab.name, body: tab.body, tabs: state.outTabs.map(function(t) { return { name: t.name, body: t.body }; })
    });
    list = list.slice(0, 12);
    try { localStorage.setItem(histKey(), JSON.stringify(list)); } catch (e) {}
    renderPromptHist();
  }
  function renderPromptHist() {
    var box = $('promptHist'); if (!box) return;
    var list = loadPromptHist();
    box.innerHTML = list.length ? list.map(function (it, i) {
      var d = new Date(it.t);
      var hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      return '<div class="histitem" data-i="' + i + '">'
        + '<span class="mono">' + hm + '</span>'
        + '<span>' + esc(it.idea) + '</span>'
          + '<span class="h" style="margin-left:auto">' + esc(it.plat) + ' · ' + Number(it.len) + ' 字</span>'
        + '<button class="mini del" data-del="' + i + '" title="删除这条记录">删除</button></div>';
    }).join('') : '<div class="hint">还没有生成记录，编译一次就会出现。</div>';
    box.onclick = function (e) {
      var del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        var list2 = loadPromptHist();
        list2.splice(+del.dataset.del, 1);
        try { localStorage.setItem(histKey(), JSON.stringify(list2)); } catch (er) { }
        renderPromptHist();
        toast('已删除这条历史');
        return;
      }
      var it = e.target.closest('.histitem'); if (!it) return;
      var item = loadPromptHist()[+it.dataset.i]; if (!item) return;
      state.outTabs = Array.isArray(item.tabs) && item.tabs.length ? item.tabs : [{ name: item.plat, body: item.body }];
      state.outIdx = 0;
      $('outTabs').replaceChildren();
      state.outTabs.forEach(function (tab, idx) { var b = document.createElement('button'); b.type='button'; b.className='subtab' + (idx ? '' : ' on'); b.textContent=tab.name; b.onclick=function() { state.outIdx=idx; $('outTabs').querySelectorAll('button').forEach(function(el) { el.classList.toggle('on',el===b); }); $('out').value=tab.body; $('outMeta').textContent=tab.body.length+' 字 · 来自历史'; }; $('outTabs').appendChild(b); });
      $('diag').replaceChildren(); $('skillHits').replaceChildren(); $('shotPreview').textContent='重新编译后显示'; renderSide();
      $('out').value = item.body;
      $('outMeta').textContent = item.body.length + ' 字 · 来自历史';
      toast('已载入 ' + item.plat + ' 历史版本');
      try { $('outTabs').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (er) {}
    };
  }
  if ($('phToggle')) bindCollapse('phToggle', 'promptHist');
  if ($('phClear')) $('phClear').addEventListener('click', function () {
    if (!confirm('清空全部生成历史？')) return;
    try { localStorage.removeItem(histKey()); } catch (e) { }
    renderPromptHist();
    toast('历史已清空');
  });
  /* v31 右栏：配置 / 命中 / 产品图 实时更新 */
  function renderSide() {
    function A(x) { return Array.isArray(x) ? x : (x == null || x === "" ? [] : [x]); }
    var box = $('sideCfg'); if (!box) return;
    var st = state;
    var typeLbl = { product: '产品 / 广告', ad: '产品 / 广告', brand: '品牌宣传片', ugc: 'UGC 口播', vlog: '真人随拍', drama: '剧情短片', travel: '旅行 / 城市', anime: '3D / 动画' }[st.type] || st.type || '';
    var platLbl = A(st.platform).map(function (x) { return { h3: 'H3', kling: '可灵', doubao: '豆包' }[x] || x; }).join(' / ');
    var rows = [
      ['类型', typeLbl],
      ['平台', platLbl],
      ['时长', st.duration ? st.duration + ' 秒' : ''],
      ['画幅', st.ratio],
      ['对话', st.dialogue ? '有口播' : '无对白'],
      ['语言', A(st.lang).join(' / ')],
      ['人群', st.cast],
      ['场景', A(st.scene).slice(0, 2).join('、')],
      ['风格', st.style],
      ['运镜', st.cam],
      ['光影', A(st.look).join('、')],
      ['配乐', st.music],
      ['转场', st.transition],
      ['表演', st.perform],
      ['表情', A(st.emotion).join('、')],
      ['互动', st.partner]
    ];
    box.innerHTML = rows.map(function (r) {
      var v = r[1] && r[1] !== '不指定' && r[1] !== '由你定' ? esc(r[1]) : '自动';
      var cls = v === '自动' ? ' class="auto"' : '';
      return '<div class="r"><i>' + r[0] + '</i><b' + cls + '>' + v + '</b></div>';
    }).join('');

    var hits = $('sideHits');
    if (hits) {
      var src = $('skillHits');
      var labels = src ? Array.prototype.slice.call(src.querySelectorAll('.hit')).map(function (x) {
        var i = x.querySelector('i'); var t = x.textContent.trim();
        return t;
      }) : [];
      hits.innerHTML = labels.length ? labels.map(function (t) { return '<span class="hit">' + esc(t) + '</span>'; }).join('') : '<span class="hint">编译后显示</span>';
    }

    var prod = $('sideProd');
    if (prod) {
      var img = $('prodThumb') && $('prodThumb').querySelector('img');
      prod.innerHTML = img ? '<img src="' + img.src + '" alt="">' : '<span class="hint">还没选图</span>';
    }
  }


  /* v33 右栏交互：补场景 / 体量预估 */
  (function () {
    var box = $('sideScenes');
    if (box) box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]'); if (!b) return;
      var idea = $('idea');
      idea.value = (idea.value ? idea.value.replace(/[，,]\s*$/, '') + '，' : '') + b.dataset.add;
      b.classList.toggle('on');
      compileFlow();
      toast('已把场景补进想法');
    });
  })();

  function v33Size() {
    var n = (H3C.planShots({ duration: state.duration || 5 }) || []).length;
    var lo = n * 380, hi = n * 450;
    if ($('sideShotN')) $('sideShotN').textContent = n + ' 个';
    if ($('sideCharN')) $('sideCharN').textContent = lo + '–' + hi + ' 字';
  }


  /* v34 右栏实时：点一下左边，右边立刻跟着变 */
  (function () {
    var fw = document.querySelector('.formMain');
    if (!fw) return;
    var timer = null;
    function bump() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        try { renderSide(); v33Size(); } catch (e) { }
      }, 40);
    }
    fw.addEventListener('click', bump, true);
    fw.addEventListener('input', bump, true);
    fw.addEventListener('change', bump, true);
  })();

  function genLines() {
    var idea = $('idea').value.trim();
    if (!idea) { $('linesMsg').textContent = '先填写想法，再起草台词。'; return []; }
    var drafts = {
      '中文': [idea.split(/[，。！？\n]/)[0].slice(0,18)+'。', '再靠近一点，看清这个细节。', '记住这一刻。'],
      '英语': ['Take a closer look.', 'Notice this detail.', 'Remember this moment.'],
      '马来语': ['Mari lihat lebih dekat.', 'Perhatikan butiran ini.', 'Ingat saat ini.'],
      '印尼语': ['Mari lihat lebih dekat.', 'Perhatikan detail ini.', 'Ingat momen ini.'],
      '泰语': ['ลองมองใกล้ ๆ', 'สังเกตรายละเอียดนี้', 'จดจำช่วงเวลานี้ไว้'],
      '西班牙语': ['Mira de cerca.', 'Fíjate en este detalle.', 'Recuerda este momento.'],
      '阿拉伯语': ['ألقِ نظرة من قرب.', 'لاحظ هذه التفاصيل.', 'تذكّر هذه اللحظة.']
    };
    var draft = drafts[state.lang[0]] || drafts['中文'];
    var shots = H3C.planShots({duration:state.duration});
    var lines = shots.map(function(_,i) { return draft[Math.min(2, Math.floor(i*3/shots.length))]; });
    $('lines').value = lines.join('\n'); $('linesMsg').textContent = '本地模板草稿 · '+lines.length+' 句，请按素材改写。'; return lines;
  }
  function compileFlow() {
    if (state.dialogue && !$('lines').value.trim() && $('idea').value.trim()) genLines();
    compile();
  }

  var productInfo = null, previewURLs = {};
  function selectImage(kind, file) {
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp','image/gif','image/avif','image/bmp'].includes(file.type)) return toast('请选择 JPG、PNG 或 WebP 等图片');
    if (file.size > 20 * 1024 * 1024) return toast('请选择小于 20 MB 的图片');
    if (kind==='prod') { prodFile=file; productInfo=null; $('prodPalette').replaceChildren(); $('prodReadMsg').textContent='正在本地读取配色…'; }
    var thumb=$(kind+'Thumb'), img=new Image(), url=URL.createObjectURL(file); img.alt=kind==='prod'?'产品图预览':'首帧参考图预览';
    if(previewURLs[kind]) URL.revokeObjectURL(previewURLs[kind]); previewURLs[kind]=url;
    img.onload=function() { if(previewURLs[kind]!==url) return; var fig=document.createElement('figure'); fig.appendChild(img); thumb.replaceChildren(fig); state.image='有图'; syncForm(); };
    img.onerror=function(){ if(previewURLs[kind]!==url) return; URL.revokeObjectURL(url); delete previewURLs[kind]; thumb.replaceChildren(); state.image=(previewURLs.ref || previewURLs.prod)?'有图':'无图'; syncForm(); toast('无法读取这张图片'); }; img.src=url;
    if(kind==='prod') readImage(file).then(function(info){ if(file!==prodFile) return; productInfo=info; if(!info){ $('prodReadMsg').textContent='图片无法解码，请换一张。'; return; }
      $('prodPalette').innerHTML=info.top.map(function(c){return '<span class="sw"><i style="background:'+hex(c)+'"></i>'+hex(c)+' · '+Math.round(c.p*100)+'%</span>';}).join('');
      $('prodReadMsg').textContent='已在本地读色，点按钮写入「产品 / 角色细节」。';
    });
  }
  ['prod','ref'].forEach(function(kind){ var drop=$(kind+'Drop'), input=$(kind+'File'); drop.tabIndex=0; drop.setAttribute('role','button'); drop.onclick=function(){ input.click(); }; drop.onkeydown=function(e){ if(e.key==='Enter'||e.key===' '){e.preventDefault(); input.click();}};
    input.onchange=function(){selectImage(kind,input.files[0]);input.value='';}; drop.ondragover=function(e){e.preventDefault();drop.classList.add('over');}; drop.ondragleave=function(){drop.classList.remove('over');}; drop.ondrop=function(e){e.preventDefault();drop.classList.remove('over');selectImage(kind,e.dataTransfer.files[0]);};
  });
  $('prodRead').onclick=function(){ if(!productInfo) return toast(prodFile?'图片尚未读好':'先选一张产品图'); var prev=stripTag($('charDetail').value,'【图片配色与构图】').trim(); $('charDetail').value=(prev?prev+'\n':'')+describeImage(productInfo); $('prodReadMsg').textContent='已写入颜色、亮度与构图，可以编译了。'; toast('已写入产品细节'); };

  function openModule(name) { if (['gen','an','lab'].includes(name)) window.open('https://cmz189.github.io/h3-studio/#'+name,'_blank','noopener,noreferrer'); else window.scrollTo({top:0,behavior:'smooth'}); }
  document.querySelectorAll('[data-view]').forEach(function(b){ b.onclick=function(){openModule(b.dataset.view);}; });
  $('toGen').onclick=function(){ var text=$('out').value.trim(); if(!text) return toast('先编译提示词'); copy(text); openModule('gen'); };
  $('railTop').onclick=function(){ window.scrollTo({top:0,behavior:'smooth'}); };
  $('railMain').onclick=compileFlow; $('railCopy').onclick=function(){ $('copyOut').click(); };
  initPromptForm(); initSkills(); renderPromptHist(); renderStats(); renderSide(); v33Size();
})();
