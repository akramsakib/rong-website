/* RONG live stock — reads the Apps Script stock API, which reads the Google Sheet.
   No cache, no copy: every load (and every 60s) is the current sheet. */
(function () {
  'use strict';

  var API = 'https://script.google.com/macros/s/AKfycbwl6IkV3j8orC6MmIp8c_Lx1kcWJTjrelRvnD79aNuZdL1iEgZeSjnz89FIGRB5PDdl/exec?resource=stock';
  var REFRESH_MS = 60000;

  var family = {
    'RONG Signature Polo': 'POLO / SIGNATURE POLO',
    'RONG Midnight Overshirt': 'OVS / MIDNIGHT OVERSHIRT',
    'RONG Ivory Kurta': 'KRT / IVORY KURTA',
    'RONG White Heavyweight Tee': 'TEE / WHITE HEAVYWEIGHT TEE'
  };
  var order = ['POLO', 'OVS', 'KRT', 'TEE'];

  function money(n) {
    return '৳' + Number(n || 0).toLocaleString('en-IN');
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function state(item) {
    if (item.stock <= 0) return 'out';
    if (item.stock <= item.low) return 'low';
    return 'ok';
  }

  function render(state_) {
    var items = (state_ && state_.items) || [];
    var t = (state_ && state_.totals) || {};
    var kpis = document.getElementById('kpis');
    var groups = document.getElementById('groups');

    kpis.textContent = '';
    [
      ['SKUS', t.skus, ''],
      ['UNITS IN HAND', t.units, ''],
      ['STOCK VALUE', money(t.value), ''],
      ['LOW', t.low, t.low ? 'low' : ''],
      ['OUT', t.out, t.out ? 'out' : '']
    ].forEach(function (row) {
      var card = el('div', 'kpi');
      card.appendChild(el('span', null, row[0]));
      var b = el('b', row[2] || null, String(row[1] === undefined ? '—' : row[1]));
      card.appendChild(b);
      kpis.appendChild(card);
    });

    groups.textContent = '';
    var byCode = {};
    items.forEach(function (item) {
      var code = (item.sku || '').split('-')[0];
      (byCode[code] = byCode[code] || []).push(item);
    });

    order.concat(Object.keys(byCode).filter(function (k) { return order.indexOf(k) < 0; }))
      .forEach(function (code) {
        var list = byCode[code];
        if (!list || !list.length) return;

        var group = el('div', 'group');
        var head = el('div', 'group-head');
        var title = family[list[0].product] || (code + ' / ' + list[0].product);
        head.appendChild(el('h2', null, title));
        var units = list.reduce(function (n, i) { return n + (i.stock || 0); }, 0);
        head.appendChild(el('span', null, units + ' in hand · ' + list.length + ' size' + (list.length > 1 ? 's' : '')));
        group.appendChild(head);

        var sizes = el('div', 'sizes');
        list.forEach(function (item) {
          var st = state(item);
          var box = el('div', 'size ' + st);

          if (st !== 'ok') {
            var flag = el('span', 'size-flag', st === 'out' ? 'OUT' : 'LOW');
            flag.style.background = st === 'out' ? '#f04937' : '#e6b877';
            flag.style.color = st === 'out' ? '#fff' : '#241f18';
            box.appendChild(flag);
          }

          var sh = el('div', 'size-head');
          sh.appendChild(el('span', 'size-code', item.sku));
          var n = el('span', 'size-n', String(item.stock));
          n.appendChild(el('small', null, 'pcs'));
          sh.appendChild(n);
          box.appendChild(sh);

          var meta = el('div', 'size-meta');
          var left = el('span');
          left.appendChild(el('i', 'dot ' + st));
          left.appendChild(document.createTextNode(item.size));
          meta.appendChild(left);
          meta.appendChild(el('span', null, money(item.price)));
          box.appendChild(meta);

          sizes.appendChild(box);
        });
        group.appendChild(sizes);
        groups.appendChild(group);
      });

    var stamp = document.getElementById('stamp');
    var when = new Date();
    stamp.textContent = 'read from the sheet at ' +
      when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' · refreshes every minute';
    document.getElementById('fail').hidden = true;
  }

  function load() {
    fetch(API, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('stock api said no');
        render(data.state);
      })
      .catch(function (err) {
        var fail = document.getElementById('fail');
        fail.hidden = false;
        fail.textContent = 'Could not read live stock (' + (err && err.message ? err.message : err) +
          '). The sheet itself is unaffected — try Refresh, or open the stock dashboard.';
      });
  }

  document.getElementById('refresh').addEventListener('click', load);
  load();
  setInterval(load, REFRESH_MS);
})();
