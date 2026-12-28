/* 体制内处境单 · 交互逻辑（无依赖） */
(function () {
  'use strict';

  var LS_SETTINGS = 'tizhi.settings.v1';
  var LS_HISTORY = 'tizhi.history.v1';
  var MAX_HISTORY = 20;

  var $ = function (id) { return document.getElementById(id); };

  var form = $('caseForm');
  var storyEl = $('story');
  var positionEl = $('position');
  var storyError = $('storyError');
  var btnGenerate = $('btnGenerate');
  var btnClear = $('btnClear');
  var btnCopy = $('btnCopy');
  var btnSettings = $('btnSettings');
  var btnHistory = $('btnHistory');
  var histCount = $('histCount');
  var statusText = $('statusText');
  var emptyState = $('emptyState');
  var sheet = $('sheet');
  var sheetBasic = $('sheetBasic');
  var sheetStory = $('sheetStory');
  var sheetTags = $('sheetTags');
  var answerSection = $('answerSection');
  var answerStatus = $('answerStatus');
  var answerCallout = $('answerCallout');
  var answerBody = $('answerBody');
  var footInfo = $('footInfo');
  var toastEl = $('toast');

  var settingsDialog = $('settingsDialog');
  var settingsForm = $('settingsForm');
  var setBase = $('setBase');
  var setModel = $('setModel');
  var setKey = $('setKey');
  var settingsError = $('settingsError');

  var historyDialog = $('historyDialog');
  var histList = $('histList');
  var histEmpty = $('histEmpty');

  var state = {
    settings: { base: '', model: '', key: '' },
    history: [],
    currentCase: null,
    promptText: '',
    recordId: null,
    answer: '',
    controller: null
  };

  /* ---------- 存储 ---------- */
  function readStore(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 隐私模式等，忽略 */ }
  }

  /* ---------- 小工具 ---------- */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(ms) {
    var d = new Date(ms);
    return (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function radioValue(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function setRadio(name, value) {
    var list = form.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < list.length; i++) {
      list[i].checked = (list[i].value === value);
    }
  }

  function currentTimeGreeting() { return ''; }

  /* ---------- 处境单文本 ---------- */
  function basicText(c) {
    var s = c.org + ' · 入职' + c.tenure;
    if (c.position) s += ' · ' + c.position;
    return s;
  }

  function buildPrompt(c) {
    var lines = [];
    lines.push('请用体制内处境应对的方法帮我分析下面这件事。');
    lines.push('');
    lines.push('【基本情况】' + basicText(c));
    lines.push('【归类】' + c.category + ' · 想要：' + c.goal + ' · 紧急：' + c.urgency);
    lines.push('【事情经过】');
    lines.push(c.story);
    lines.push('');
    lines.push('请按四段回答：一句判断 → 潜台词/风险点破 → 具体怎么说怎么做（成句话术 + 动作清单）→ 一条避坑提醒。不用复述我的情况。');
    return lines.join('\n');
  }

  function buildUserMessage(c) {
    return [
      '【基本情况】' + basicText(c),
      '【归类】' + c.category + ' · 想要：' + c.goal + ' · 紧急：' + c.urgency,
      '【事情经过】',
      c.story
    ].join('\n');
  }

  function stripFrontmatter(md) {
    return md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  }

  var cachedSystem = '';
  function buildSystemPrompt() {
    if (cachedSystem) return cachedSystem;
    var k = window.TIZHI_KNOWLEDGE;
    if (!k) return '';
    cachedSystem = [
      '你是「体制内新人行动指南」的回答者，严格按下面的行动指南和参考资料回答用户填写的「处境单」。',
      '',
      '===== 行动指南 =====',
      stripFrontmatter(k.skill || ''),
      '',
      '===== 参考资料：playbook =====',
      k.playbook || '',
      '',
      '===== 输出要求 =====',
      '1. 用户给的是一张处境单，表单里已有的信息不要复述，也不要再问「你是谁、在什么单位」。',
      '2. 直接给建议，默认按四段输出：一句判断 → 潜台词/风险点破 → 具体怎么说怎么做（成句话术 + 动作）→ 一条避坑提醒。用自然的小标题或加粗引导，不要用代码块。',
      '3. 像比新人早几年进体制的人私下交底：接地气、给动作、点坑，少讲正确的废话，不灌鸡汤。',
      '4. 信息不足且明显影响判断时，先给出当下能用的建议，最后只补问最关键的一个问题。',
      '5. 守住指南里的红线：不教违纪违法、弄虚作假、打压他人、算计同事。'
    ].join('\n');
    return cachedSystem;
  }

  /* ---------- 极简 Markdown 渲染 ---------- */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function inlineMd(s) {
    var out = escapeHtml(s);
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    return out;
  }
  function mdToHtml(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var html = [];
    var list = null; // 'ul' | 'ol'
    var para = [];
    var quote = [];
    var inCode = false;
    var code = [];

    function flushPara() {
      if (para.length) {
        html.push('<p>' + para.map(inlineMd).join('<br>') + '</p>');
        para = [];
      }
    }
    function flushQuote() {
      if (quote.length) {
        html.push('<blockquote>' + quote.map(inlineMd).join('<br>') + '</blockquote>');
        quote = [];
      }
    }
    function closeList() {
      if (list) { html.push('</' + list + '>'); list = null; }
    }
    function flushAll() { flushPara(); flushQuote(); closeList(); }

    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = raw.replace(/\s+$/, '');
      if (/^\s*```/.test(line)) {
        if (!inCode) { flushAll(); inCode = true; code = []; }
        else { inCode = false; html.push('<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>'); }
        continue;
      }
      if (inCode) { code.push(raw); continue; }

      if (!line.trim()) { flushAll(); continue; }

      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { flushAll(); html.push('<hr>'); continue; }

      var h = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (h) {
        flushAll();
        var tag = h[1].length <= 2 ? 'h3' : 'h4';
        html.push('<' + tag + '>' + inlineMd(h[2].replace(/#+\s*$/, '')) + '</' + tag + '>');
        continue;
      }

      var q = line.match(/^\s*>\s?(.*)$/);
      if (q) { flushPara(); closeList(); quote.push(q[1]); continue; }

      var ul = line.match(/^\s*[-*•]\s+(.*)$/);
      if (ul) {
        flushPara(); flushQuote();
        if (list !== 'ul') { closeList(); html.push('<ul>'); list = 'ul'; }
        html.push('<li>' + inlineMd(ul[1]) + '</li>');
        continue;
      }
      var ol = line.match(/^\s*(\d+)[.、)）]\s*(.*)$/);
      if (ol) {
        flushPara(); flushQuote();
        if (list !== 'ol') { closeList(); html.push('<ol>'); list = 'ol'; }
        html.push('<li>' + inlineMd(ol[2]) + '</li>');
        continue;
      }

      closeList();
      flushQuote();
      para.push(line.trim());
    }
    flushAll();
    if (inCode) html.push('<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>');
    return html.join('');
  }

  /* ---------- 右栏渲染 ---------- */
  function renderSheet(c) {
    emptyState.hidden = true;
    sheet.hidden = false;
    sheetBasic.textContent = basicText(c);
    sheetStory.textContent = c.story;
    sheetTags.innerHTML = '';
    var tags = [
      { text: c.category, cls: 'tag red' },
      { text: c.goal, cls: 'tag' },
      { text: c.urgency, cls: 'tag' }
    ];
    tags.forEach(function (t) {
      var span = document.createElement('span');
      span.className = t.cls;
      span.textContent = t.text;
      sheetTags.appendChild(span);
    });
    statusText.textContent = '已生成';
    statusText.className = 'status done';
    btnCopy.disabled = false;
  }

  function hideResult() {
    emptyState.hidden = false;
    sheet.hidden = true;
    answerSection.hidden = true;
    answerBody.innerHTML = '';
    answerCallout.hidden = true;
    answerCallout.innerHTML = '';
    statusText.textContent = '未生成';
    statusText.className = 'status';
    answerStatus.textContent = '';
    answerStatus.className = 'status';
    btnCopy.disabled = true;
    footInfo.textContent = '记录只存在本机浏览器';
  }

  function showCallout(html) {
    answerCallout.innerHTML = html;
    answerCallout.hidden = false;
  }

  function showNotConfigured() {
    answerSection.hidden = false;
    answerStatus.textContent = '';
    answerStatus.className = 'status';
    answerBody.innerHTML = '';
    answerBody.classList.remove('streaming');
    showCallout(
      '<p class="callout-title">还没配置模型接口</p>' +
      '<p>打开右上角「设置」填一个 OpenAI 兼容接口，页面内就能直接出回答；或者点「复制给 AI」，把处境单贴到装了 tizhi-skill 的对话里问。</p>' +
      '<div class="callout-actions"><button type="button" class="btn-outline" data-act="open-settings">打开设置</button></div>'
    );
  }

  /* ---------- 历史 ---------- */
  function persistHistory() {
    writeStore(LS_HISTORY, state.history);
    histCount.textContent = String(state.history.length);
  }

  function upsertHistory(c, id) {
    var rec = null;
    if (id) {
      for (var i = 0; i < state.history.length; i++) {
        if (state.history[i].id === id) { rec = state.history[i]; break; }
      }
    }
    if (!rec) {
      rec = { id: 'r' + Date.now() + Math.floor(Math.random() * 1000), time: Date.now(), case: c, answer: '' };
      state.history.unshift(rec);
    } else {
      rec.time = Date.now();
      rec.case = c;
      state.history.splice(state.history.indexOf(rec), 1);
      state.history.unshift(rec);
    }
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
    state.recordId = rec.id;
    persistHistory();
    return rec;
  }

  function updateHistoryAnswer(id, answer) {
    for (var i = 0; i < state.history.length; i++) {
      if (state.history[i].id === id) {
        state.history[i].answer = answer;
        persistHistory();
        return;
      }
    }
  }

  function renderHistoryList() {
    histList.innerHTML = '';
    histEmpty.hidden = state.history.length > 0;
    state.history.forEach(function (rec) {
      var li = document.createElement('li');
      li.className = 'hist-item';

      var main = document.createElement('button');
      main.type = 'button';
      main.className = 'hist-main';
      var meta = document.createElement('span');
      meta.className = 'hist-meta';
      meta.textContent = fmtTime(rec.time) + ' · ' + rec.case.category + ' · ' + rec.case.goal;
      var title = document.createElement('span');
      title.className = 'hist-title';
      title.textContent = rec.case.story;
      main.appendChild(meta);
      main.appendChild(title);
      main.addEventListener('click', function () { loadRecord(rec); });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'hist-del';
      del.textContent = '删除';
      del.addEventListener('click', function (ev) {
        ev.stopPropagation();
        state.history = state.history.filter(function (r) { return r.id !== rec.id; });
        if (state.recordId === rec.id) state.recordId = null;
        persistHistory();
        renderHistoryList();
      });

      li.appendChild(main);
      li.appendChild(del);
      histList.appendChild(li);
    });
  }

  function loadRecord(rec) {
    abortStream();
    var c = rec.case;
    setRadio('org', c.org);
    setRadio('tenure', c.tenure);
    setRadio('category', c.category);
    setRadio('goal', c.goal);
    setRadio('urgency', c.urgency);
    storyEl.value = c.story || '';
    positionEl.value = c.position || '';
    clearStoryError();

    state.currentCase = c;
    state.recordId = rec.id;
    state.promptText = buildPrompt(c);
    state.answer = rec.answer || '';
    renderSheet(c);
    answerSection.hidden = false;
    answerCallout.hidden = true;
    answerBody.classList.remove('streaming');
    if (rec.answer) {
      answerStatus.textContent = '上次回答';
      answerStatus.className = 'status done';
      answerBody.innerHTML = mdToHtml(rec.answer);
    } else if (hasApiConfig()) {
      answerStatus.textContent = '';
      answerBody.innerHTML = '';
      showCallout('<p>这条记录还没有回答，点左边「生成处境单」重新生成。</p>');
    } else {
      showNotConfigured();
    }
    footInfo.textContent = '已存本机 · ' + fmtTime(rec.time);
    historyDialog.close();
  }

  /* ---------- 表单 ---------- */
  function readForm() {
    return {
      org: radioValue('org'),
      tenure: radioValue('tenure'),
      category: radioValue('category'),
      story: storyEl.value.trim(),
      position: positionEl.value.trim(),
      goal: radioValue('goal'),
      urgency: radioValue('urgency')
    };
  }

  function clearStoryError() {
    storyError.hidden = true;
    storyEl.classList.remove('invalid');
    storyEl.removeAttribute('aria-invalid');
  }

  function validate() {
    if (!storyEl.value.trim()) {
      storyError.hidden = false;
      storyEl.classList.add('invalid');
      storyEl.setAttribute('aria-invalid', 'true');
      storyEl.focus();
      return false;
    }
    clearStoryError();
    return true;
  }

  function resetForm() {
    form.reset();
    positionEl.value = '';
    clearStoryError();
  }

  /* ---------- 模型接口 ---------- */
  function hasApiConfig() {
    return !!(state.settings.base && state.settings.model);
  }

  function updateSettingsLabel() {
    btnSettings.textContent = hasApiConfig() ? '设置 · 已配' : '设置';
  }

  function openSettings() {
    setBase.value = state.settings.base || '';
    setModel.value = state.settings.model || '';
    setKey.value = state.settings.key || '';
    settingsError.hidden = true;
    settingsDialog.showModal();
  }

  function saveSettings(ev) {
    ev.preventDefault();
    var base = setBase.value.trim().replace(/\/+$/, '');
    var model = setModel.value.trim();
    var key = setKey.value.trim();
    if (!base || !model) {
      settingsError.textContent = '接口地址和模型都要填。';
      settingsError.hidden = false;
      return;
    }
    if (!/^https?:\/\//i.test(base)) {
      settingsError.textContent = '接口地址要以 http:// 或 https:// 开头。';
      settingsError.hidden = false;
      return;
    }
    state.settings = { base: base, model: model, key: key };
    writeStore(LS_SETTINGS, state.settings);
    updateSettingsLabel();
    settingsDialog.close();
    toast('设置已保存');
    if (state.currentCase) {
      // 已生成过处境单：立刻用新配置补一次回答
      answerCallout.hidden = true;
      askAI(state.currentCase, state.recordId);
    }
  }

  function clearSettings() {
    state.settings = { base: '', model: '', key: '' };
    writeStore(LS_SETTINGS, state.settings);
    setBase.value = ''; setModel.value = ''; setKey.value = '';
    updateSettingsLabel();
    toast('已清空设置');
  }

  function abortStream() {
    if (state.controller) {
      try { state.controller.abort(); } catch (e) { /* ignore */ }
      state.controller = null;
    }
  }

  function setBusy(busy) {
    btnGenerate.disabled = busy;
    btnGenerate.textContent = busy ? '生成中…' : '生成处境单';
  }

  function askAI(c, recordId) {
    abortStream();
    if (!hasApiConfig()) { showNotConfigured(); return; }

    var controller = new AbortController();
    state.controller = controller;
    state.answer = '';
    answerSection.hidden = false;
    answerCallout.hidden = true;
    answerCallout.innerHTML = '';
    answerBody.innerHTML = '';
    answerBody.classList.add('streaming');
    answerStatus.textContent = '正在想…';
    answerStatus.className = 'status busy';
    setBusy(true);

    var headers = { 'Content-Type': 'application/json' };
    if (state.settings.key) headers.Authorization = 'Bearer ' + state.settings.key;

    var payload = {
      model: state.settings.model,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: buildUserMessage(c) }
      ],
      stream: true,
      temperature: 0.7
    };

    var raf = 0;
    function paint() {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        answerBody.innerHTML = mdToHtml(state.answer);
        answerBody.scrollIntoView({ block: 'nearest' });
      });
    }

    fetch(state.settings.base + '/chat/completions', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (txt) {
          var msg = '';
          try {
            var j = JSON.parse(txt);
            msg = (j.error && (j.error.message || j.error.code)) || j.message || '';
          } catch (e) { msg = txt.slice(0, 180); }
          var hint = res.status === 401 || res.status === 403 ? '（API Key 可能不对或没有权限）' : '';
          throw new Error('HTTP ' + res.status + hint + (msg ? '：' + msg : ''));
        });
      }
      var ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.indexOf('json') !== -1 || !res.body) {
        return res.text().then(function (txt) {
          var j = JSON.parse(txt);
          var content = j.choices && j.choices[0] && ((j.choices[0].message && j.choices[0].message.content) || (j.choices[0].delta && j.choices[0].delta.content)) || '';
          if (!content) throw new Error('接口返回里没有回答内容');
          state.answer = content;
          paint();
        });
      }
      return readSSE(res, function (delta) {
        state.answer += delta;
        paint();
      });
    }).then(function () {
      if (controller.signal.aborted) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      answerBody.innerHTML = mdToHtml(state.answer);
      answerBody.classList.remove('streaming');
      answerStatus.textContent = '已完成';
      answerStatus.className = 'status done';
      setBusy(false);
      state.controller = null;
      if (recordId) updateHistoryAnswer(recordId, state.answer);
      footInfo.textContent = '已存本机 · ' + fmtTime(Date.now());
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      if (controller.signal.aborted) return;
      answerBody.classList.remove('streaming');
      setBusy(false);
      state.controller = null;
      answerStatus.textContent = '出错';
      answerStatus.className = 'status error';
      var isTypeErr = err instanceof TypeError;
      var reason = isTypeErr
        ? '请求没发出去：可能是接口地址不对、网络不通，或对方不允许浏览器直接调用（CORS）。检查设置，或点「复制给 AI」去对话里问。'
        : (err && err.message ? err.message : '未知错误');
      showCallout(
        '<p class="callout-title">回答没生成出来</p>' +
        '<p>' + escapeHtml(reason) + '</p>' +
        '<div class="callout-actions"><button type="button" class="btn-outline" data-act="retry">重试</button><button type="button" class="link-btn" data-act="open-settings">改设置</button></div>'
      );
    });
  }

  function readSSE(res, onDelta) {
    var reader = res.body.getReader();
    var dec = new TextDecoder('utf-8');
    var buf = '';
    var gotAny = false;
    function handleChunk(chunk) {
      chunk.split('\n').forEach(function (line) {
        var t = line.trim();
        if (t.indexOf('data:') !== 0) return;
        var data = t.slice(5).trim();
        if (!data || data === '[DONE]') return;
        try {
          var j = JSON.parse(data);
          var ch = j.choices && j.choices[0];
          var d = ch && ((ch.delta && ch.delta.content) || (ch.message && ch.message.content) || '');
          if (d) { gotAny = true; onDelta(d); }
        } catch (e) { /* 忽略坏行 */ }
      });
    }
    function pump() {
      return reader.read().then(function (r) {
        if (r.done) {
          buf += dec.decode();
          if (buf.trim()) {
            // 极少数接口整段返回 JSON 却标了流式
            if (!gotAny && buf.trim().charAt(0) === '{') {
              try {
                var j = JSON.parse(buf);
                var content = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
                if (content) onDelta(content);
              } catch (e) { /* ignore */ }
            } else {
              handleChunk(buf.replace(/\r\n/g, '\n'));
            }
          }
          return;
        }
        buf += dec.decode(r.value, { stream: true }).replace(/\r\n/g, '\n');
        var idx;
        while ((idx = buf.indexOf('\n\n')) !== -1) {
          handleChunk(buf.slice(0, idx));
          buf = buf.slice(idx + 2);
        }
        return pump();
      });
    }
    return pump();
  }

  /* ---------- 复制 ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function copyPrompt() {
    if (!state.promptText) return;
    copyText(state.promptText).then(function () {
      toast('已复制处境单，贴给对话里的 AI 就行');
      var old = btnCopy.textContent;
      btnCopy.textContent = '已复制';
      setTimeout(function () { btnCopy.textContent = old; }, 1500);
    }).catch(function () {
      toast('复制失败，请手动复制');
    });
  }

  /* ---------- 事件绑定 ---------- */
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!validate()) return;
    var c = readForm();
    state.currentCase = c;
    state.promptText = buildPrompt(c);
    var rec = upsertHistory(c, state.recordId);
    renderSheet(c);
    if (hasApiConfig()) {
      askAI(c, rec.id);
    } else {
      showNotConfigured();
    }
    footInfo.textContent = '已存本机 · ' + fmtTime(rec.time);
  });

  storyEl.addEventListener('input', function () {
    if (storyEl.value.trim()) clearStoryError();
  });
  storyEl.addEventListener('keydown', function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
      ev.preventDefault();
      if (btnGenerate.disabled) return;
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });

  btnClear.addEventListener('click', function () {
    abortStream();
    setBusy(false);
    resetForm();
    state.currentCase = null;
    state.promptText = '';
    state.recordId = null;
    state.answer = '';
    hideResult();
    storyEl.focus();
  });

  btnCopy.addEventListener('click', copyPrompt);

  answerCallout.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var act = t.getAttribute('data-act');
    if (act === 'open-settings') openSettings();
    if (act === 'retry' && state.currentCase) askAI(state.currentCase, state.recordId);
  });

  btnSettings.addEventListener('click', openSettings);
  settingsForm.addEventListener('submit', saveSettings);
  $('btnSettingsClear').addEventListener('click', clearSettings);

  btnHistory.addEventListener('click', function () {
    renderHistoryList();
    historyDialog.showModal();
  });
  $('btnHistoryClear').addEventListener('click', function () {
    if (!state.history.length) return;
    if (!window.confirm('清空全部历史记录？')) return;
    state.history = [];
    state.recordId = null;
    persistHistory();
    renderHistoryList();
  });

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var closeId = t.getAttribute('data-close');
    if (closeId && $(closeId)) $(closeId).close();
  });

  /* ---------- 启动 ---------- */
  state.settings = Object.assign({ base: '', model: '', key: '' }, readStore(LS_SETTINGS, {}));
  state.history = readStore(LS_HISTORY, []);
  if (!Array.isArray(state.history)) state.history = [];
  histCount.textContent = String(state.history.length);
  updateSettingsLabel();
})();
