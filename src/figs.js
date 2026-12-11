/* Simple stick-figure yoga illustrations + lotus logo. viewBox 120x100. */
(function () {
  'use strict';
  var A = {
    stand: { h: [60, 14, 8], s: [[[60, 24], [60, 58]], [[60, 30], [47, 56]], [[60, 30], [73, 56]], [[60, 58], [53, 88]], [[60, 58], [67, 88]]] },
    armsup: { h: [60, 16, 8], s: [[[60, 26], [60, 58]], [[60, 30], [44, 8]], [[60, 30], [76, 8]], [[60, 58], [53, 88]], [[60, 58], [67, 88]]] },
    fold: { h: [36, 78, 7], s: [[[72, 52], [70, 88]], [[72, 52], [46, 70]], [[50, 68], [58, 88]]] },
    warrior2: { h: [60, 16, 8], s: [[[60, 26], [60, 56]], [[60, 32], [18, 32]], [[60, 32], [102, 32]], [[60, 56], [88, 58], [88, 88]], [[60, 56], [28, 88]]] },
    warrior1: { h: [62, 18, 8], s: [[[62, 28], [62, 56]], [[62, 34], [54, 6]], [[62, 34], [70, 6]], [[62, 56], [88, 60], [88, 88]], [[62, 56], [30, 88]]] },
    tree: { h: [60, 16, 8], s: [[[60, 26], [60, 58]], [[60, 30], [44, 12]], [[60, 30], [76, 12]], [[60, 58], [60, 88]], [[60, 58], [82, 66], [62, 74]]] },
    seated: { h: [60, 34, 8], s: [[[60, 44], [60, 76]], [[60, 50], [46, 68], [42, 78]], [[60, 50], [74, 68], [78, 78]], [[30, 84], [60, 78], [90, 84]]] },
    seatfold: { h: [94, 62, 7], s: [[[44, 78], [86, 64]], [[44, 78], [106, 78]], [[80, 66], [102, 76]]] },
    cobra: { h: [90, 44, 7], s: [[[10, 84], [60, 82], [80, 58]], [[74, 66], [74, 86]]] },
    child: { h: [86, 80, 7], s: [[[36, 70], [80, 76]], [[36, 70], [52, 86]], [[80, 76], [106, 84]]] },
    lying: { h: [104, 80, 7], s: [[[10, 84], [96, 84]], [[88, 84], [64, 88]]] },
    bridge: { h: [18, 84, 7], s: [[[26, 84], [66, 62], [86, 68], [86, 88]], [[28, 84], [50, 88]]] },
    bent: { h: [16, 84, 7], s: [[[24, 84], [64, 84]], [[64, 84], [78, 58], [92, 84]]] },
    sidelying: { h: [96, 72, 7], s: [[[20, 80], [88, 76]], [[26, 80], [44, 66], [30, 60]], [[84, 76], [96, 86]]] },
    inversion: { h: [14, 84, 7], s: [[[22, 84], [62, 84]], [[62, 84], [62, 24]], [[30, 84], [44, 88]]] },
    tabletop: { h: [22, 52, 7], s: [[[32, 58], [82, 58]], [[34, 58], [34, 88]], [[82, 58], [82, 88]]] },
    chair: { h: [56, 20, 8], s: [[[52, 30], [46, 60]], [[52, 34], [82, 30]], [[46, 60], [70, 66], [62, 88]]] },
    sidebend: { h: [80, 22, 7], s: [[[56, 58], [56, 40], [68, 28]], [[60, 36], [86, 12]], [[56, 58], [50, 88]], [[56, 58], [62, 88]]] },
    butterfly: { h: [60, 34, 8], s: [[[60, 44], [60, 74]], [[60, 50], [46, 68], [40, 74]], [[60, 50], [74, 68], [80, 74]], [[60, 76], [34, 70], [48, 88], [72, 88], [86, 70], [60, 76]]] },
    triangle: { h: [26, 38, 7], s: [[[60, 56], [34, 42]], [[60, 56], [26, 88]], [[60, 56], [96, 88]], [[36, 44], [30, 84]], [[36, 44], [44, 10]]] }
  };
  var BY_ID = {
    mountain: 'stand', neck: 'stand', shoulder: 'stand', sidebend: 'sidebend', chair: 'chair', warrior1: 'warrior1', warrior2: 'warrior2',
    triangle: 'triangle', fold: 'fold', tree: 'tree', eagle: 'tree', butterfly: 'butterfly', seatfold: 'seatfold', sphinx: 'cobra',
    cobra: 'cobra', locust: 'cobra', pelvic: 'bent', windrelief: 'bent', supinetwist: 'bent', bridge: 'bridge', wall: 'inversion',
    shoulderstand: 'inversion', child: 'child', sidelying: 'sidelying', savasana: 'lying', savasana_side: 'sidelying', catcow: 'tabletop',
    sun: 'armsup', halfsun: 'armsup'
  };
  var BY_CAT = { open: 'seated', breath: 'seated', warm: 'stand', flow: 'armsup', stand: 'stand', balance: 'tree', seated: 'seated', prone: 'cobra', supine: 'bent', inversion: 'inversion', rest: 'child', final: 'lying' };
  function path(pts) { return 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L'); }
  function svg(id, cat, w) {
    var a = A[BY_ID[id] || BY_CAT[cat] || 'stand'], h = Math.round(w * 100 / 120);
    return '<svg class="fig" viewBox="0 0 120 100" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false"><path d="M6 91H114" stroke="currentColor" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/><g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">' +
      a.s.map(function (s) { return '<path d="' + path(s) + '"/>'; }).join('') + '</g><circle cx="' + a.h[0] + '" cy="' + a.h[1] + '" r="' + a.h[2] + '" fill="var(--acc)"/></svg>';
  }
  function lotus(w) {
    var pet = [-62, -31, 31, 62].map(function (r) { return '<ellipse cx="60" cy="40" rx="12" ry="28" transform="rotate(' + r + ' 60 80)" fill="currentColor" fill-opacity=".55"/>'; }).join('');
    return '<svg viewBox="0 0 120 100" width="' + w + '" height="' + Math.round(w * 100 / 120) + '" aria-hidden="true" focusable="false">' + pet +
      '<ellipse cx="60" cy="38" rx="13" ry="32" fill="currentColor"/><path d="M14 84c14 8 28 10 46 10s32-2 46-10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-opacity=".7"/></svg>';
  }
  window.Figs = { svg: svg, lotus: lotus };
})();
