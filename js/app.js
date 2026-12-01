/*!
 * Veggie Office — page logic
 */
(function (global) {
  'use strict';

  var DATA_URL = 'data/daily-office.json';
  var state = { data: null, plaza: null, lastFocus: null, gatherTimer: null };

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
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var STATUS_LABEL = { active: '가동 중', focus: '집중 근무', check: '점검 중', idle: '대기 중' };

  /* ---------------- clock ---------------- */
  function startClock() {
    var node = $('#clock');
    if (!node) return;
    function tick() {
      var d = new Date();
      var hh = String(d.getHours()).padStart(2, '0');
      var mm = String(d.getMinutes()).padStart(2, '0');
      node.textContent = hh + ':' + mm;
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
      d.members.forEach(function (m) {
        out.push({ name: m.name, look: m.look, dept: d.id, deptName: d.name, deptNo: d.no });
      });
    });
    return out;
  }

  /* ---------------- render ---------------- */
  function render() {
    var data = state.data;
    var members = allMembers(data);

    /* header / hero counts */
    document.title = data.office.name + ' · 8개 부서 웹 데모';
    $('#officeName').textContent = data.office.name;
    $('#officeTagline').textContent = data.office.tagline;
    $('#briefDate').textContent = data.dateLabel;
    $('#hudCount').textContent = '재실 ' + members.length + '명';

    renderStats(data, members);
    renderBriefing(data);
    renderDepartments(data);
    stampData(data);

    buildPlaza(members);
  }

  function stampData(data) {
    var node = $('#dataStamp');
    if (!node) return;
    var raw = data.generatedAt || '';
    var m = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    node.textContent = m
      ? '최근 갱신 ' + m[1] + '.' + m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5]
      : '최근 갱신 ' + (data.dateLabel || data.date || '—');
  }

  function renderStats(data, members) {
    var wrap = $('#statStrip');
    wrap.textContent = '';
    var avg = Math.round(data.departments.reduce(function (a, d) { return a + d.progress; }, 0) / data.departments.length);
    var items = [
      { k: '부서', v: String(data.departments.length), u: '개' },
      { k: '사원', v: String(members.length), u: '명' },
      { k: '오늘 진행', v: String(avg), u: '%' },
      { k: '브리핑', v: String(data.briefing.items.length), u: '건' }
    ];
    items.forEach(function (it) {
      var cell = el('div', 'stat');
      cell.appendChild(el('span', 'stat-key', it.k));
      var val = el('strong', 'stat-val', it.v);
      val.appendChild(el('em', null, it.u));
      cell.appendChild(val);
      wrap.appendChild(cell);
    });
  }

  function renderBriefing(data) {
    var body = $('#briefingBody');
    body.textContent = '';
    var sum = el('p', 'brief-summary');
    sum.textContent = data.briefing.summary;
    body.appendChild(sum);

    var list = el('ul', 'brief-list');
    data.briefing.items.forEach(function (item) {
      var li = el('li', 'brief-item');
      var dept = data.departments.filter(function (d) { return d.id === item.deptId; })[0];
      li.appendChild(el('span', 'brief-time', item.time));
      var main = el('div', 'brief-main');
      main.appendChild(el('span', 'brief-tag', dept ? dept.name : '오피스'));
      main.appendChild(el('p', 'brief-text', item.text));
      li.appendChild(main);
      list.appendChild(li);
    });
    body.appendChild(list);
  }

  function renderDepartments(data) {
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
        '<source srcset="assets/' + esc(d.image) + '.webp" type="image/webp">' +
        '<img src="assets/' + esc(d.image) + '.jpg" alt="' + esc(d.name) + ' 오피스" width="800" height="533" loading="lazy" decoding="async">' +
        '</picture>' +
        '<span class="dept-no">' + esc(d.no) + '</span>' +
        '<span class="status-pill" data-code="' + esc(d.statusCode) + '"><i></i>' + esc(d.status || STATUS_LABEL[d.statusCode]) + '</span>';
      card.appendChild(media);

      var body = el('div', 'dept-body');
      var head = el('div', 'dept-head');
      head.appendChild(el('h3', 'dept-name', d.name));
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

      var arrow = el('span', 'dept-open', '자세히 보기 →');
      body.appendChild(arrow);

      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* ---------------- plaza ---------------- */
  function buildPlaza(members) {
    var canvas = $('#plaza');
    var layer = $('#bubbleLayer');
    if (!canvas || state.plaza) return;

    state.plaza = new global.VegPlaza(canvas, layer, {
      onGather: function (info) {
        showGatherChip('이동 중 0/' + info.total, false);
      },
      onArrive: function (info) {
        if (info.arrived >= info.total) {
          showGatherChip('집합 완료 ' + info.total + '/' + info.total, true);
        } else {
          showGatherChip('이동 중 ' + info.arrived + '/' + info.total, false);
        }
      },
      onReturn: function () {
        showGatherChip('자리로 복귀 중', true);
      }
    });
    state.plaza.setMembers(members);
    /* handy hook for local visual checks */
    global.vegOffice = state;
    var hint = $('#plazaHint');
    if (hint) {
      setTimeout(function () { hint.classList.add('is-ready'); }, 600);
    }
  }

  function showGatherChip(text, done) {
    var hint = $('#plazaHint');
    if (hint) hint.classList.add('is-used');
    var chip = $('#gatherChip');
    if (!chip) return;
    chip.textContent = text;
    chip.hidden = false;
    chip.classList.toggle('is-done', !!done);
    clearTimeout(state.gatherTimer);
    state.gatherTimer = setTimeout(function () { chip.hidden = true; }, done ? 2600 : 6000);
  }

  function plazaFromEvent(ev) {
    var plaza = state.plaza;
    if (!plaza) return null;
    var canvas = $('#plaza');
    var rect = canvas.getBoundingClientRect();
    var inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
    if (!inside) return null;
    return {
      x: (ev.clientX - rect.left) * (plaza.w / rect.width),
      y: (ev.clientY - rect.top) * (plaza.h / rect.height)
    };
  }

  function plazaDefaultPoint(plaza) {
    var mid = plaza.zones.filter(function (z) { return z.id === 'main'; })[0];
    return {
      x: plaza.w / 2,
      y: mid ? mid.y + mid.h * 0.55 : plaza.h * 0.5
    };
  }

  function gatherFromEvent(ev) {
    var plaza = state.plaza;
    if (!plaza) return;
    var pt = plazaFromEvent(ev);
    if (!pt) {
      pt = plazaDefaultPoint(plaza);
    } else {
      var hit = plaza.pick(pt.x, pt.y);
      if (hit.type === 'dept') { openModal(hit.zone.id); return; }
    }
    plaza.gatherAt(pt.x, pt.y);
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
          '<source srcset="assets/' + esc(d.image) + '.webp" type="image/webp">' +
          '<img src="assets/' + esc(d.image) + '.jpg" alt="' + esc(d.name) + ' 오피스" width="800" height="533">' +
        '</picture>' +
        '<button class="modal-close" type="button" data-close aria-label="닫기">✕</button>' +
      '</div>' +
      '<div class="modal-head">' +
        '<p class="eyebrow">' + esc(d.nameEn) + ' · ' + esc(d.no) + '</p>' +
        '<div class="modal-title-row">' +
          '<h2 id="modalTitle">' + esc(d.name) + '</h2>' +
          '<span class="modal-count">' + d.members.length + '명</span>' +
        '</div>' +
        '<p class="modal-tagline">' + esc(d.tagline) + '</p>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div class="modal-meta">' +
          '<span class="status-pill" data-code="' + esc(d.statusCode) + '"><i></i>' + esc(d.status) + '</span>' +
          '<span class="meta-item">부서장 <b>' + esc(d.lead) + '</b></span>' +
          '<span class="meta-item">인원 <b>' + d.members.length + '명</b></span>' +
          '<span class="meta-item">진행 <b>' + d.progress + '%</b></span>' +
        '</div>' +
        '<p class="modal-focus"><span>오늘의 초점</span>' + esc(d.focus) + '</p>' +
        '<div class="modal-bar"><span style="width:' + d.progress + '%"></span></div>' +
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
      var cv = document.createElement('canvas');
      cv.width = 48;
      cv.height = 72;
      cv.setAttribute('aria-hidden', 'true');
      av.appendChild(cv);
      global.VegSprites.paint(cv, m.look, 'idle', 4);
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
    modal.classList.remove('is-open');
    setTimeout(function () {
      modal.hidden = true;
      document.body.classList.remove('modal-open');
      if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
    }, 180);
  }

  /* ---------------- events ---------------- */
  function bind() {
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) { closeModal(); return; }
      var card = ev.target.closest('.dept-card');
      if (card) { openModal(card.dataset.dept); return; }
      if (ev.target.closest('a, button, input, select, textarea, summary, .modal-panel')) return;
      if (document.body.classList.contains('modal-open')) return;
      if (global.getSelection && String(global.getSelection()).length > 0) return;
      gatherFromEvent(ev);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('#modal').hidden) closeModal();
      if ((ev.key === 'Enter' || ev.key === ' ') && document.activeElement && document.activeElement.classList.contains('dept-card')) {
        ev.preventDefault();
        openModal(document.activeElement.dataset.dept);
      }
    });

    var gatherBtn = $('#gatherBtn');
    if (gatherBtn) {
      gatherBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var plaza = state.plaza;
        if (!plaza) return;
        var pt = plazaDefaultPoint(plaza);
        plaza.gatherAt(pt.x, pt.y);
      });
    }

    var obs = 'IntersectionObserver' in global && new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          obs.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    if (obs) {
      document.querySelectorAll('.reveal').forEach(function (n) { obs.observe(n); });
      /* safety net: never leave content hidden if the observer misses */
      setTimeout(function () {
        document.querySelectorAll('.reveal:not(.is-in)').forEach(function (n) { n.classList.add('is-in'); });
      }, 2600);
    } else {
      document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('is-in'); });
    }

    var retry = $('#retryBtn');
    if (retry) retry.addEventListener('click', function () { global.location.reload(); });
  }

  function showError(err) {
    var box = $('#errorBox');
    if (!box) return;
    box.hidden = false;
    var msg = $('#errorMsg');
    if (msg) msg.textContent = '데이터 파일을 불러오지 못했습니다 (' + (err && err.message ? err.message : 'error') + ').';
  }

  function init() {
    startClock();
    bind();
    loadData().then(function (data) {
      state.data = data;
      render();
    }).catch(showError);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
