/* بيت الليمون — search filter, copy-the-order-message buttons, optional live Google Sheet refresh. */
(function () {
  var root = document.documentElement;
  var q = document.getElementById('q');
  var menu = document.getElementById('sections');
  var empty = document.getElementById('nores');
  if (!q || !menu) return;

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function filter() {
    var t = norm(q.value);
    var shown = 0;
    var items = menu.querySelectorAll('.item');
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var ok = !t || norm(el.getAttribute('data-name') + ' ' + el.getAttribute('data-desc')).indexOf(t) !== -1;
      el.hidden = !ok;
      if (ok) shown++;
    }
    var secs = menu.querySelectorAll('.sec');
    for (var j = 0; j < secs.length; j++) {
      var any = false;
      var its = secs[j].querySelectorAll('.item');
      for (var k = 0; k < its.length; k++) { if (!its[k].hidden) { any = true; break; } }
      secs[j].hidden = !any;
    }
    if (empty) empty.hidden = shown > 0;
  }
  q.addEventListener('input', filter);
  q.addEventListener('search', filter);

  /* ---- copy the prepared order message (no placeholder number ever opens a chat) ---- */
  var LABEL = 'انسخ رسالة الطلب';
  var DONE = 'اتنسخت ✓';
  var FAIL = 'اضغط مطوّل على الرسالة وانسخها';

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function flash(btn, label, cls) {
    var span = btn.querySelector('.lbl');
    if (!span) return;
    var old = span.textContent;
    span.textContent = label;
    btn.classList.add(cls);
    clearTimeout(btn._t);
    btn._t = setTimeout(function () {
      span.textContent = old === label ? LABEL : old;
      btn.classList.remove(cls);
    }, 2000);
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('.copy') : null;
    if (!btn) return;
    ev.preventDefault();
    var text = btn.getAttribute('data-msg') || '';
    if (!text) return;

    var done = function () { flash(btn, DONE, 'done'); };
    var fail = function () { flash(btn, FAIL, 'fail'); };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        legacyCopy(text) ? done() : fail();
      });
    } else {
      legacyCopy(text) ? done() : fail();
    }
  });

  /* ---- optional: read the menu from a published Google Sheet ---- */
  var sheetUrl = root.getAttribute('data-sheet');
  if (!sheetUrl) return;

  var CUR = root.getAttribute('data-cur') || '';
  var WA = root.getAttribute('data-wa') || '';
  var WA_READY = root.getAttribute('data-wa-ready') === '1';

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rows(csv) {
    var out = [], row = [], cur = '', qq = false;
    for (var i = 0; i < csv.length; i++) {
      var c = csv[i];
      if (qq) {
        if (c === '"' && csv[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') { qq = false; }
        else { cur += c; }
      } else if (c === '"') { qq = true; }
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); out.push(row); row = []; cur = ''; }
      else if (c !== '\r') { cur += c; }
    }
    if (cur !== '' || row.length) { row.push(cur); out.push(row); }
    return out;
  }

  function msg(name, price) { return 'أهلاً، عايز أطلب: ' + name + ' — ' + price + ' ' + CUR; }

  var ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4 0-1 .1-3-.9-2.4-1.2-3.9-3.7-4-3.9-.2-.2-1-1.4-1-2.6 0-1.2.6-1.8.9-2 .2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1.9 1.6 1 1.9 1.1.2.1.4.1.5-.1l.7-.8c.2-.2.3-.2.5-.1l1.7.8c.3.1.4.2.5.3 0 .1 0 .7-.2 1.3Z"/></svg>';
  var COPY_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

  function orderBtn(name, price) {
    if (WA_READY) {
      return '<a class="wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(msg(name, price)) +
        '" target="_blank" rel="noopener">' + ICON + 'اطلب على واتساب</a>';
    }
    return '<button class="wa copy" type="button" data-msg="' + esc(msg(name, price)) + '">' +
      COPY_ICON + '<span class="lbl">' + LABEL + '</span></button>';
  }

  fetch(sheetUrl, { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('sheet ' + r.status); return r.text(); })
    .then(function (csv) {
      var data = rows(csv), secs = [], order = [], map = {};
      for (var i = 1; i < data.length; i++) {
        var r = data[i];
        if (!r || r.length < 2) continue;
        var sec = (r[0] || '').trim(), name = (r[1] || '').trim();
        if (!sec || !name) continue;
        var price = (r[2] || '').trim(), desc = (r[3] || '').trim();
        if (!map[sec]) { map[sec] = { name: sec, items: [] }; order.push(sec); }
        map[sec].items.push({ name: name, price: price, desc: desc });
      }
      if (!order.length) return; /* keep the built-in menu */
      for (var s = 0; s < order.length; s++) secs.push(map[order[s]]);

      var html = '';
      for (var a = 0; a < secs.length; a++) {
        var S = secs[a];
        html += '<section class="sec" id="s' + a + '"><h2>' + esc(S.name) + '</h2><ul class="items">';
        for (var b = 0; b < S.items.length; b++) {
          var it = S.items[b];
          html += '<li class="item" data-name="' + esc(it.name) + '" data-desc="' + esc(it.desc) + '">' +
            '<div class="row"><h3>' + esc(it.name) + '</h3><span class="dots" aria-hidden="true"></span>' +
            '<span class="price">' + esc(it.price) + ' <small>' + esc(CUR) + '</small></span></div>' +
            '<p class="desc">' + esc(it.desc) + '</p>' +
            orderBtn(it.name, it.price) + '</li>';
        }
        html += '</ul></section>';
      }
      menu.innerHTML = html;
      var chips = document.querySelector('.chips');
      if (chips) {
        chips.innerHTML = secs.map(function (S, n) {
          return '<a href="#s' + n + '">' + esc(S.name) + '</a>';
        }).join('');
      }
      root.setAttribute('data-sheet-state', 'loaded');
      filter();
    })
    .catch(function () {
      /* offline, private sheet or bad URL: the built-in menu stays */
      root.setAttribute('data-sheet-state', 'error');
    });
})();
