/*!
 * Veggie Office — page logic
 * Loads data/daily-office.json (sample data only) and drives the four views:
 * 홈(3D office) · 브리핑 · 부서 · 한눈에, plus the department modal.
 */
(function (global) {
  'use strict';

  var DATA_URL = 'data/daily-office.json';
  var TABS = ['home', 'brief', 'teams', 'look'];
  var state = { data: null, office: null, lastFocus: null };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- clock ---------------- */
  function startClock() {
    var node = $('#clock');
    if (!node) return;
    function tick() {
      var d = new Date();
      node.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      node.setAttribute('datetime', d.toISOString());
    }
    tick();
    setInterval(tick, 15000);
  }

  /* ---------------- data ---------------- */
  function loadData() {
    return fetch(DATA_URL, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function allMembers(data) {
    var out = [];
    data.departments.forEach(function (d) {
      d.members.forEach(function (m) { out.push({ name: m.name, look: m.look, dept: d.id }); });
    });
    return out;
  }

  /* ---------------- render ---------------- */
  function render() {
    var data = state.data;
    var members = allMembers(data);

    document.title = data.office.name + ' · 3D 오피스 데모';
    $('#officeName').textContent = data.office.name;
    $('#headerStatus').textContent = data.departments.length + '개 부서 가동 중';
    $('#hudCount').textContent = '재실 ' + members.length + '명';
    $('#hudDept').textContent = data.departments.length + '개 부서';
    $('#briefSub').textContent = data.dateLabel + ' · ' + members.length + '명이 ' + data.departments.length + '개 부서에서 일하고 있습니다.';

    renderStats(data, members);
    renderBriefing(data);
    renderTeams(data);
    renderSummary(data);
    renderPins(data);
    stamp(data);

    state.office = global.VegOffice.mount($('#office'), {
      onPick: function (id) { openModal(id); }
    });
    state.office.setData(data);
    global.vegOffice = state;
  }

  function stamp(data) {
    var raw = data.generatedAt || '';
    var m = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    var txt = m ? '최근 갱신 ' + m[1] + '.' + m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5] : '최근 갱신 —';
    ['#dataStamp2'].forEach(function (sel) { var n = $(sel); if (n) n.textContent = txt; });
  }

  function renderStats(data, members) {
    var grid = $('#statGrid');
    grid.textContent = '';
    var avg = Math.round(data.departments.reduce(function (a, d) { return a + d.progress; }, 0) / data.departments.length);
    [
      { k: '부서', v: data.departments.length, u: '개', t: '여덟 개 파티션' },
      { k: '사원', v: members.length, u: '명', t: '모두 재실' },
      { k: '오늘 진행', v: avg, u: '%', t: '부서 평균' },
      { k: '브리핑', v: data.briefing.items.length, u: '건', t: data.dateLabel }
    ].forEach(function (it) {
      var cell = el('div', 'stat');
      cell.appendChild(el('span', 'stat-key', it.k));
      var val = el('strong', 'stat-val', String(it.v));
      val.appendChild(el('em', null, it.u));
      cell.appendChild(val);
      cell.appendChild(el('span', 'stat-sub', it.t));
      grid.appendChild(cell);
    });
  }

  function renderBriefing(data) {
    var card = $('#briefCard');
    card.textContent = '';

    var head = el('div', 'brief-head');
    head.appendChild(el('span', 'brief-date', data.dateLabel));
    head.appendChild(el('span', 'brief-count', data.briefing.items.length + '건'));
    card.appendChild(head);
    card.appendChild(el('p', 'brief-summary', data.briefing.summary));

    var list = el('ul', 'brief-list');
    data.briefing.items.forEach(function (item) {
      var dept = data.departments.filter(function (d) { return d.id === item.deptId; })[0];
      var li = el('li', 'brief-item');
      li.appendChild(el('span', 'brief-time', item.time));
      var main = el('div', 'brief-main');
      main.appendChild(el('span', 'brief-tag', dept ? dept.name : '오피스'));
      main.appendChild(el('p', 'brief-text', item.text));
      li.appendChild(main);
      list.appendChild(li);
    });
    card.appendChild(list);
  }

  function renderTeams(data) {
    var grid = $('#deptGrid');
    grid.textContent = '';
    data.departments.forEach(function (d) {
      var card = el('article', 'dept-card');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-haspopup', 'dialog');
      card.setAttribute('aria-label', d.name + ' 상세 보기, ' + d.members.length + '명');
      card.dataset.dept = d.id;

      var media = el('div', 'dept-media');
      media.innerHTML =
        '<picture>' +
        '<source srcset="assets/dept-' + Number(d.no) + '.webp" type="image/webp">' +
        '<img src="assets/dept-' + Number(d.no) + '.jpg" alt="' + esc(d.name) + ' 파티션" loading="lazy" decoding="async">' +
        '</picture>' +
        '<span class="dept-no">' + esc(d.no) + '</span>' +
        '<span class="status-pill" data-code="' + esc(d.statusCode) + '"><i></i>' + esc(d.status) + '</span>';
      card.appendChild(media);

      var body = el('div', 'dept-body');
      var head = el('div', 'dept-head');
      head.appendChild(el('h2', 'dept-name', d.name));
      head.appendChild(el('span', 'dept-count', d.members.length + '명'));
      body.appendChild(head);
      body.appendChild(el('p', 'dept-tagline', d.tagline));

      var meta = el('div', 'dept-meta');
      meta.appendChild(el('span', null, '부서장 ' + d.lead));
      meta.appendChild(el('span', 'dept-progress-label', '진행 ' + d.progress + '%'));
      body.appendChild(meta);

      var bar = el('div', 'bar');
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', '100');
      bar.setAttribute('aria-valuenow', String(d.progress));
      var fill = el('span', 'bar-fill');
      fill.style.width = d.progress + '%';
      bar.appendChild(fill);
      body.appendChild(bar);

      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderPins(data) {
    var layer = $('#posterPins');
    if (!layer) return;
    layer.textContent = '';
    data.departments.forEach(function (d) {
      var n = (parseInt(d.no, 10) || 1) - 1;
      var col = n % 4, row = Math.floor(n / 4);
      var pin = el('span', 'poster-pin');
      pin.innerHTML = '<b>' + esc(d.no) + '</b><i>' + esc(d.name) + '</i>';
      pin.style.left = (col * 25 + 1.6) + '%';
      pin.style.top = (row * 50 + 2.4) + '%';
      layer.appendChild(pin);
    });
  }

  function renderSummary(data) {
    var list = $('#summaryList');
    list.textContent = '';
    data.departments.forEach(function (d) {
      var li = el('li', 'summary-item');
      li.innerHTML =
        '<span class="sum-no">' + esc(d.no) + '</span>' +
        '<div class="sum-main">' +
          '<div class="sum-top"><strong>' + esc(d.name) + '</strong>' +
          '<span class="sum-lead">부서장 ' + esc(d.lead) + ' · ' + d.members.length + '명</span></div>' +
          '<p class="sum-tag">' + esc(d.tagline) + '</p>' +
        '</div>' +
        '<span class="sum-progress">' + d.progress + '%</span>';
      list.appendChild(li);
    });
  }

  /* ---------------- modal ---------------- */
  function openModal(deptId) {
    var data = state.data;
    var d = data.departments.filter(function (x) { return x.id === deptId; })[0];
    if (!d) return;

    state.lastFocus = document.activeElement;
    var modal = $('#modal');
    var panel = $('#modalPanel');

    panel.innerHTML =
      '<div class="modal-hero">' +
        '<picture>' +
          '<source srcset="assets/dept-' + Number(d.no) + '.webp" type="image/webp">' +
          '<img src="assets/dept-' + Number(d.no) + '.jpg" alt="' + esc(d.name) + ' 파티션">' +
        '</picture>' +
        '<button class="modal-close" type="button" data-close aria-label="닫기">✕</button>' +
        '<span class="modal-no">' + esc(d.no) + '</span>' +
      '</div>' +
      '<div class="modal-head">' +
        '<p class="eyebrow">' + esc(d.nameEn) + '</p>' +
        '<div class="modal-title-row">' +
          '<h2 id="modalTitle">' + esc(d.name) + '</h2>' +
          '<span class="status-pill" data-code="' + esc(d.statusCode) + '"><i></i>' + esc(d.status) + '</span>' +
        '</div>' +
        '<p class="modal-tagline">' + esc(d.tagline) + '</p>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="modal-meta">' +
          '<span class="meta-item">부서장 <b>' + esc(d.lead) + '</b></span>' +
          '<span class="meta-item">인원 <b>' + d.members.length + '명</b></span>' +
          '<span class="meta-item">진행 <b>' + d.progress + '%</b></span>' +
        '</div>' +
        '<div class="modal-bar"><span style="width:' + d.progress + '%"></span></div>' +
        '<p class="modal-focus"><span>오늘의 초점</span>' + esc(d.focus) + '</p>' +
        '<div class="modal-cols">' +
          '<section class="modal-col">' +
            '<h3 class="col-title">소속 사원 <em>' + d.members.length + '</em></h3>' +
            '<ul class="member-list" id="memberList"></ul>' +
          '</section>' +
          '<section class="modal-col">' +
            '<h3 class="col-title">오늘의 업무</h3>' +
            '<ul class="task-list" id="taskList"></ul>' +
          '</section>' +
        '</div>' +
      '</div>';

    var list = $('#memberList', panel);
    d.members.forEach(function (m) {
      var li = el('li', 'member');
      var av = el('span', 'avatar');
      av.innerHTML = global.VegChibi.svg(m.look);
      li.appendChild(av);
      var info = el('div', 'member-info');
      var top = el('div', 'member-top');
      top.appendChild(el('strong', 'member-name', m.name));
      top.appendChild(el('span', 'member-role', m.role));
      info.appendChild(top);
      info.appendChild(el('p', 'member-task', m.task));
      if (m.note) info.appendChild(el('p', 'member-note', m.note));
      li.appendChild(info);
      list.appendChild(li);
    });

    var tl = $('#taskList', panel);
    d.tasks.forEach(function (t) {
      var li = el('li', 'task' + (t.done ? ' is-done' : ''));
      li.appendChild(el('span', 'task-check', t.done ? '✓' : ''));
      li.appendChild(el('span', 'task-title', t.title));
      tl.appendChild(li);
    });

    modal.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    var closeBtn = $('.modal-close', panel);
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    var modal = $('#modal');
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    setTimeout(function () {
      modal.hidden = true;
      document.body.classList.remove('modal-open');
      if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
    }, 170);
  }

  /* ---------------- router ---------------- */
  function currentTab() {
    var h = (location.hash || '').replace('#', '');
    return TABS.indexOf(h) >= 0 ? h : 'home';
  }

  function go(tab, opts) {
    if (TABS.indexOf(tab) < 0) tab = 'home';
    document.body.dataset.tab = tab;
    TABS.forEach(function (t) {
      var view = $('#view-' + t);
      var on = t === tab;
      if (view) {
        view.hidden = !on;
        view.classList.toggle('is-active', on);
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (a) {
      var on = a.dataset.tab === tab;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var main = $('.app-main');
    if (main) main.scrollTop = 0;
    if (tab === 'home' && state.office) {
      requestAnimationFrame(function () { state.office.mountScene(); });
    }
    if (opts && opts.focus !== false) {
      var h = document.querySelector('.view.is-active h1, .view.is-active h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }

  /* ---------------- events ---------------- */
  function bind() {
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) { closeModal(); return; }
      var card = ev.target.closest('.dept-card');
      if (card) { openModal(card.dataset.dept); return; }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('#modal').hidden) closeModal();
      if ((ev.key === 'Enter' || ev.key === ' ') && document.activeElement && document.activeElement.classList.contains('dept-card')) {
        ev.preventDefault();
        openModal(document.activeElement.dataset.dept);
      }
      if (ev.key === 'Tab' && !$('#modal').hidden) {
        var panel = $('#modalPanel');
        var f = panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });

    global.addEventListener('hashchange', function () { go(currentTab(), { focus: false }); });

    var retry = $('#retryBtn');
    if (retry) retry.addEventListener('click', function () { global.location.reload(); });

    /* hide the tap hint after the first interaction */
    var hint = $('#officeHint');
    if (hint) setTimeout(function () { hint.classList.add('is-dim'); }, 9000);
  }

  function showError(err) {
    var box = $('#errorBox');
    if (!box) return;
    box.hidden = false;
    var msg = $('#errorMsg');
    if (msg) msg.textContent = '데이터 파일을 불러오지 못했습니다 (' + (err && err.message ? err.message : 'error') + '). 간단한 웹 서버로 열어 주세요.';
  }

  function init() {
    startClock();
    bind();
    go(currentTab(), { focus: false });
    loadData().then(function (data) {
      state.data = data;
      render();
      go(currentTab(), { focus: false });
    }).catch(showError);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
