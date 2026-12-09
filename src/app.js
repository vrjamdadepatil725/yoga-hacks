(function () {
  'use strict';
  var E = window.Engine;
  var CFG = window.APP_CONFIG || {};
  var CLOUD = !!(window.Cloud && Cloud.enabled);
  var KEY = 'dailyasana.v1';
  var SPEED = 1;
  try { SPEED = Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1); } catch (e) {}

  /* ---------- storage ---------- */
  var mem = null;
  function load() {
    try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) { if (mem) return mem; }
    return mem || {};
  }
  var S = load();
  function save() {
    mem = S;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (window.Cloud && Cloud.user) Cloud.push(S);
  }

  /* ---------- helpers ---------- */
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return key(new Date()); }
  function fmtTime(s) { return Math.floor(s / 60) + ':' + pad(s % 60); }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function lab(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label; return ''; }

  /* ---------- plans ---------- */
  var SYM = { india: '₹', low: '$', high: '$' };
  var TIERS = [
    { id: 'free', name: 'Free', max: 1, p: { india: 0, low: 0, high: 0 }, f: ['Basic level routine', '1 session per day', 'Condition-safe adjustments'] },
    { id: 'basic', name: 'Basic', max: 1, p: { india: 10, low: 0.3, high: 1.99 }, f: ['Basic level, unlimited sessions', 'Short 5-minute version', 'Progress and streaks'] },
    { id: 'medium', name: 'Medium', max: 2, p: { india: 50, low: 1.49, high: 4.99 }, f: ['Everything in Basic', 'Medium level routines', 'Breathing and balance practice'] },
    { id: 'advance', name: 'Advance', max: 3, p: { india: 100, low: 2.99, high: 9.99 }, f: ['Everything in Medium', 'Advance level routines', 'Packages at member price'] }
  ];
  function tier() { var id = (S.plan && S.plan.tier) || 'free'; return TIERS.filter(function (t) { return t.id === id; })[0] || TIERS[0]; }
  function price(t) { var r = (S.profile && S.profile.region) || 'india'; var v = t.p[r]; return v === 0 ? 'Free' : SYM[r] + v + '/month'; }

  /* ---------- state for UI ---------- */
  var ob = null, shortMode = false, pl = null, timer = null, ui = {};

  function route() { var h = (location.hash || '').slice(1); return ['today', 'progress', 'plans', 'help'].indexOf(h) >= 0 ? h : 'today'; }

  /* ---------- onboarding ---------- */
  function startOb() {
    var p = S.profile || {};
    ob = { step: 0, email: S.email || '', name: p.name || '', gender: p.gender || 'female', age: p.age || '', weight: p.weight || '', height: p.height || '',
      conds: (p.conds || []).slice(), goal: p.goal || 'general', region: p.region || 'india', c1: !!S.consent, c2: !!S.consent, c3: !!S.consent, err: '' };
  }
  function obView() {
    var h = '<div class="brand"><i></i>Daily Asana</div>';
    h += '<div class="bar" style="margin:14px 0"><i style="width:' + ((ob.step + 1) / 3 * 100) + '%"></i></div>';
    if (ob.step === 0) {
      h += '<h1>Yoga that fits your body</h1><p class="mut">A daily routine adjusted to your health conditions and level.</p>' +
        '<div class="card">' + (CLOUD ? '<button class="pri block" data-act="gsign">Continue with Google</button>' + (ob.email ? '<p class="sm" style="margin:8px 0 0">Signed in as ' + esc(ob.email) + '</p>' : '') + '<p class="sm mut" style="margin:6px 0 0">Your progress is saved to your account.</p>' : '<label for="f-email" style="margin-top:0">Gmail (demo sign-in)</label><input id="f-email" data-f="email" type="email" inputmode="email" autocomplete="email" placeholder="you@gmail.com" value="' + esc(ob.email) + '">' +
        '<p class="sm mut" style="margin-top:6px">Demo only: the address is stored on this device and is not verified.</p>') +
        '<label for="f-name">Your name</label><input id="f-name" data-f="name" type="text" autocomplete="given-name" value="' + esc(ob.name) + '"></div>' +
        '<div class="card"><label class="check"><input type="checkbox" data-f="c1"' + (ob.c1 ? ' checked' : '') + '><span>I agree to the Terms and Privacy Policy.</span></label>' +
        '<label class="check"><input type="checkbox" data-f="c2"' + (ob.c2 ? ' checked' : '') + '><span>I consent to this app using my health details (age, weight, conditions) only to personalise my routine.</span></label>' +
        '<label class="check"><input type="checkbox" data-f="c3"' + (ob.c3 ? ' checked' : '') + '><span>I understand this app is not medical advice and does not treat or cure any condition. I practise at my own risk, and the app is not responsible for any injury or harm.</span></label></div>';
    } else if (ob.step === 1) {
      h += '<h2>About you</h2><div class="card"><label for="f-gender" style="margin-top:0">Gender</label><select id="f-gender" data-f="gender" data-rerender="1">' +
        [['female', 'Female'], ['male', 'Male'], ['other', 'Other / prefer not to say']].map(function (o) { return '<option value="' + o[0] + '"' + (ob.gender === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
        '<div class="two"><div><label for="f-age">Age</label><input id="f-age" data-f="age" type="number" inputmode="numeric" min="10" max="100" value="' + esc(ob.age) + '"></div>' +
        '<div><label for="f-weight">Weight (kg)</label><input id="f-weight" data-f="weight" type="number" inputmode="decimal" min="20" max="250" value="' + esc(ob.weight) + '"></div></div>' +
        '<label for="f-height">Height (cm)</label><input id="f-height" data-f="height" type="number" inputmode="numeric" min="100" max="230" value="' + esc(ob.height) + '"></div>' +
        '<h3>Health conditions</h3><p class="sm mut">Pick all that apply. Risky poses are replaced automatically.</p><div class="chips">' +
        E.CONDS.filter(function (c) { return !(c.id === 'pregnancy' && ob.gender === 'male'); }).map(function (c) {
          return '<button class="chip" data-act="cond" data-id="' + c.id + '" aria-pressed="' + (ob.conds.indexOf(c.id) >= 0) + '">' + c.label + '</button>';
        }).join('') + '</div><p class="note">Please check with your doctor before starting, especially with a medical condition or pregnancy.</p>';
    } else {
      h += '<h2>Your goal</h2><div class="card"><label for="f-goal" style="margin-top:0">Main goal</label><select id="f-goal" data-f="goal">' +
        E.GOALS.map(function (g) { return '<option value="' + g.id + '"' + (ob.goal === g.id ? ' selected' : '') + '>' + g.label + '</option>'; }).join('') + '</select>' +
        '<label for="f-region">Where are you?</label><select id="f-region" data-f="region">' +
        [['india', 'India (₹ prices)'], ['low', 'Other region: lower-income ($)'], ['high', 'Other region: higher-income ($)']].map(function (o) { return '<option value="' + o[0] + '"' + (ob.region === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
        '<p class="sm mut" style="margin-top:6px">Region sets sample prices. Prices are for demo only.</p></div>';
    }
    if (ob.err) h += '<div class="err" role="alert">' + esc(ob.err) + '</div>';
    h += '<div class="row" style="margin-top:16px">' + (ob.step > 0 ? '<button data-act="obback">Back</button>' : '') +
      '<button class="pri grow" data-act="obnext">' + (ob.step === 2 ? 'Start my routine' : 'Continue') + '</button></div>';
    return h;
  }
  function obNext() {
    var o = ob; o.err = '';
    if (o.step === 0) {
      if (!o.name.trim()) o.err = 'Please enter your name.';
      else if (o.email && !/^\S+@\S+\.\S+$/.test(o.email)) o.err = 'That email does not look right.';
      else if (!(o.c1 && o.c2 && o.c3)) o.err = 'Please accept all three items to continue.';
    } else if (o.step === 1) {
      var a = Number(o.age), w = Number(o.weight), hh = Number(o.height);
      if (!(a >= 10 && a <= 100)) o.err = 'Enter an age between 10 and 100.';
      else if (!(w >= 20 && w <= 250)) o.err = 'Enter weight in kg (20 to 250).';
      else if (!(hh >= 100 && hh <= 230)) o.err = 'Enter height in cm (100 to 230).';
    }
    if (o.err) return draw();
    if (o.step < 2) { o.step++; return draw(); }
    S.email = o.email.trim(); S.consent = todayKey();
    S.profile = { name: o.name.trim(), gender: o.gender, age: Number(o.age), weight: Number(o.weight), height: Number(o.height), conds: o.conds.filter(function (c) { return !(c === 'pregnancy' && o.gender === 'male'); }), goal: o.goal, region: o.region };
    S.plan = S.plan || { tier: 'free' }; S.log = S.log || {}; S.adj = S.adj || 0; S.level = S.level || 1;
    save(); ob = null; location.hash = 'today'; draw();
  }

  /* ---------- Today ---------- */
  function effLevel() { return Math.min(S.level || 1, tier().max); }
  function activeGoal() {
    if (S.pkg) { var p = E.PACKAGES.filter(function (x) { return x.id === S.pkg.id; })[0]; if (p) return p.goal; }
    return S.profile.goal;
  }
  function routineNow() {
    return E.buildRoutine(S.profile, effLevel(), todayKey(), { adj: S.adj || 0, short: shortMode && tier().id !== 'free', goal: activeGoal() });
  }
  function sessionsToday() { var l = (S.log || {})[todayKey()]; return l ? l.n : 0; }
  function todayView() {
    var p = S.profile, t = tier(), r = routineNow(), h = new Date().getHours();
    var hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    var out = '<div class="row between"><div class="brand"><i></i>Daily Asana</div><span class="pill' + (t.id === 'free' ? '' : ' acc') + '">' + t.name + '</span></div>' +
      '<h1 style="margin-top:14px">' + hi + ', ' + esc(p.name) + '</h1><p class="mut">' + new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + '</p>';
    if (S.pkg) {
      var pk = E.PACKAGES.filter(function (x) { return x.id === S.pkg.id; })[0];
      var wk = Math.floor((new Date(todayKey() + 'T00:00:00') - new Date(S.pkg.start + 'T00:00:00')) / 6048e5) + 1;
      out += '<div class="card" style="margin-top:0"><span class="pill">Package</span> <b>' + esc(pk.title) + '</b> <span class="mut">Week ' + Math.min(wk, pk.weeks) + ' of ' + pk.weeks + '</span></div>';
    }
    out += '<div class="seg" role="group" aria-label="Level">' + E.LEVELS.map(function (l) {
      var lock = l.id > t.max;
      return '<button data-act="level" data-id="' + l.id + '" aria-pressed="' + (effLevel() === l.id) + '">' + l.label + (lock ? ' (locked)' : '') + '</button>';
    }).join('') + '</div>';
    var canShort = t.id !== 'free';
    out += '<div class="card"><div class="row between"><h2 style="margin:0">Today’s routine</h2><span class="mut">' + r.poses.length + ' poses · ' + r.minutes + ' min</span></div>' +
      '<p class="sm mut" style="margin-top:4px">' + esc(r.why) + '</p>';
    if (r.removed.length) {
      out += '<div class="note"><b>Changed for your safety</b><br>' + r.removed.map(function (x) {
        return esc(x.name) + ' skipped (' + esc(x.reason) + ')' + (x.replacement ? ', replaced with ' + esc(x.replacement) : '');
      }).join('<br>') + '</div>';
    }
    out += r.poses.map(function (x, i) {
      return '<div class="pose"><div class="dot" aria-hidden="true">' + (i + 1) + '</div><div class="grow"><b>' + esc(x.name) + '</b><span class="sm mut">' + esc(x.sk) + ' · ' + (x.secs >= 60 ? Math.round(x.secs / 6) / 10 + ' min' : x.secs + ' sec') + '</span></div></div>';
    }).join('');
    var done = sessionsToday(), blocked = t.id === 'free' && done >= 1;
    out += '<div class="row" style="margin-top:12px">' +
      (blocked ? '<button class="pri grow" data-act="go" data-id="plans">Free session done. See plans</button>' : '<button class="pri grow" data-act="start">Start session</button>') +
      '<button data-act="short" aria-pressed="' + (shortMode && canShort) + '"' + (canShort ? '' : ' title="Basic plan"') + '>' + (canShort ? (shortMode ? 'Full version' : '5-min version') : '5-min (Basic)') + '</button></div></div>';
    if (done) out += '<p class="sm mut">Sessions completed today: ' + done + '</p>';
    out += '<p class="note">Stop if you feel pain, dizziness or breathlessness. This app does not give medical advice.</p>';
    return out;
  }

  /* ---------- Player ---------- */
  function startPlayer() {
    var r = routineNow();
    pl = { r: r, i: 0, left: r.poses[0].secs, paused: false, elapsed: 0, done: false, exit: false };
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {}
    clearInterval(timer); timer = setInterval(tick, 1000 / SPEED);
    drawPlayer();
  }
  function tick() {
    if (!pl || pl.paused || pl.done) return;
    pl.left--; pl.elapsed++;
    if (pl.left <= 0) return nextPose();
    var t = $('#pt'); if (t) t.textContent = fmtTime(pl.left);
    var b = $('#pb'); if (b) b.style.width = Math.min(100, pl.elapsed / pl.r.seconds * 100) + '%';
  }
  function nextPose() {
    if (pl.i >= pl.r.poses.length - 1) return finish();
    pl.i++; pl.left = pl.r.poses[pl.i].secs; pl.exit = false;
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    drawPlayer();
  }
  function prevPose() { if (pl.i > 0) { pl.i--; pl.left = pl.r.poses[pl.i].secs; pl.exit = false; drawPlayer(); } }
  function finish() {
    clearInterval(timer); pl.done = true;
    var k = todayKey(); S.log = S.log || {};
    var l = S.log[k] || { n: 0, mins: 0 };
    l.n++; l.mins += Math.max(1, Math.round(Math.max(pl.elapsed, pl.r.seconds * 0.9) / 60)); S.log[k] = l;
    save(); drawPlayer();
  }
  function closePlayer() {
    clearInterval(timer); pl = null;
    var el = $('#player'); if (el) el.remove();
    draw();
  }
  function drawPlayer() {
    var el = $('#player');
    if (!el) { el = document.createElement('div'); el.id = 'player'; el.className = 'player'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Yoga session'); document.body.appendChild(el); }
    var h;
    if (pl.done) {
      h = '<div><div class="brand"><i></i>Session complete</div><h1 style="margin-top:16px">Well done, ' + esc(S.profile.name) + '</h1><p class="mut">' + pl.r.poses.length + ' poses finished. How did it feel?</p>' +
        '<div class="two" style="grid-template-columns:1fr;margin:12px 0">' +
        '<button data-act="fb" data-id="-1">Too easy</button><button data-act="fb" data-id="0">Just right</button><button data-act="fb" data-id="1">Too hard</button></div>' +
        '<p class="sm mut">Your answer adjusts how long future poses are held.</p><button class="pri block" data-act="close" style="margin-top:auto">Done</button></div>';
    } else {
      var p = pl.r.poses[pl.i], n = pl.r.poses.length;
      h = '<div><div class="row between"><span class="mut sm">Pose ' + (pl.i + 1) + ' of ' + n + '</span><button data-act="exit">' + (pl.exit ? 'Tap again to exit' : 'Exit') + '</button></div>' +
        '<div class="bar" style="margin-top:8px"><i id="pb" style="width:' + Math.min(100, pl.elapsed / pl.r.seconds * 100) + '%"></i></div>' +
        '<h1 style="margin-top:16px">' + esc(p.name) + '</h1><p class="mut" style="margin:2px 0 0">' + esc(p.sk) + '</p>' +
        '<div class="ring" id="pt" role="timer" aria-live="off">' + fmtTime(pl.left) + '</div>' +
        '<ol class="steps">' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
        (p.care.length ? '<div class="note">Care for ' + esc(p.care.join(', ')) + ': go gently and stop if uncomfortable.</div>' : '') +
        (p.swappedFrom ? '<p class="sm mut">Chosen instead of ' + esc(p.swappedFrom) + ' for your safety.</p>' : '') +
        (p.easyPose ? '<p class="sm mut">Too hard? Try ' + esc(p.easyPose) + ' instead.</p>' : '') +
        '<div class="row" style="margin-top:auto;padding-top:12px"><button data-act="prev"' + (pl.i === 0 ? ' disabled' : '') + '>Back</button>' +
        '<button class="pri grow" data-act="pause">' + (pl.paused ? 'Resume' : 'Pause') + '</button><button data-act="next">' + (pl.i === n - 1 ? 'Finish' : 'Skip') + '</button></div></div>';
    }
    el.innerHTML = h;
  }

  /* ---------- Progress ---------- */
  function progressView() {
    var log = S.log || {}, keys = Object.keys(log), sessions = 0, mins = 0;
    keys.forEach(function (k) { sessions += log[k].n; mins += log[k].mins; });
    var d = new Date(), streak = 0, c = new Date();
    if (!log[key(c)]) c.setDate(c.getDate() - 1);
    while (log[key(c)]) { streak++; c.setDate(c.getDate() - 1); }
    var cells = '';
    for (var i = 27; i >= 0; i--) {
      var x = new Date(d); x.setDate(d.getDate() - i);
      cells += '<span class="' + (log[key(x)] ? 'on' : '') + (i === 0 ? ' today' : '') + '" title="' + key(x) + '">' + x.getDate() + '</span>';
    }
    var p = S.profile, bmi = p.weight / Math.pow(p.height / 100, 2);
    return '<h1>Your progress</h1><div class="card two"><div><div class="stat">' + streak + '</div><span class="mut sm">day streak</span></div><div><div class="stat">' + sessions + '</div><span class="mut sm">sessions</span></div>' +
      '<div><div class="stat">' + mins + '</div><span class="mut sm">minutes</span></div><div><div class="stat">' + keys.length + '</div><span class="mut sm">active days</span></div></div>' +
      '<div class="card"><h3 style="margin-bottom:10px">Last 28 days</h3><div class="cal">' + cells + '</div></div>' +
      '<div class="card"><h3>Body details</h3><p class="mut" style="margin:4px 0 0">' + p.weight + ' kg · ' + p.height + ' cm · BMI ' + bmi.toFixed(1) + ' (information only)</p></div>';
  }

  /* ---------- Plans ---------- */
  function refCode() { return 'ASANA' + (E.hash((S.email || S.profile.name) + 'ref') % 100000).toString(36).toUpperCase(); }
  function plansView() {
    var cur = tier(), out = '<h1>Plans</h1><p class="mut">Prices are samples for ' + lab([{ id: 'india', label: 'India' }, { id: 'low', label: 'lower-income regions' }, { id: 'high', label: 'higher-income regions' }], S.profile.region) + '. No real payment is taken in this demo.</p>';
    out += TIERS.filter(function (t) { return t.id !== 'free'; }).map(function (t) {
      var isCur = t.id === cur.id;
      return '<div class="tier' + (isCur ? ' cur' : '') + '"><div class="row between"><h3>' + t.name + '</h3>' + (isCur ? '<span class="pill acc">Current</span>' : '') + '</div><div class="price">' + price(t) + '</div><ul style="padding-left:18px;margin:8px 0">' +
        t.f.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
        (isCur ? '<button class="block" data-act="cancel">Cancel (demo)</button>' : '<button class="pri block" data-act="sub" data-id="' + t.id + '">' + (cur.id === 'free' ? 'Subscribe' : 'Switch') + ' (demo)</button>') + '</div>';
    }).join('');
    if (cur.id !== 'free') out += '<button class="link" data-act="restore">Restore purchases (demo)</button>';
    out += '<h2 style="margin-top:20px">Care packages</h2><p class="sm mut">Multi-week plans for a goal. Recommended ones match your profile.</p>';
    out += E.recommend(S.profile).map(function (x) {
      var p = x.pkg, active = S.pkg && S.pkg.id === p.id;
      var inr = SYM[S.profile.region] === '₹' ? '₹' + p.inr : '$' + (S.profile.region === 'low' ? Math.round(p.inr / 40) : Math.round(p.inr / 20));
      var o = '<div class="card"><div class="row between"><h3>' + esc(p.title) + '</h3>' + (x.match ? '<span class="pill">Recommended</span>' : '') + '</div><p class="sm mut" style="margin:4px 0">' + esc(p.weeks) + ' weeks · ' + inr + ' one-time</p><p>' + esc(p.desc) + '</p>';
      if (active) o += '<span class="pill acc">Active</span> <button class="link" data-act="endpkg">End package</button>';
      else if (ui.pkg === p.id) o += '<label class="check"><input type="checkbox" id="clear"> <span>My doctor has cleared me to practise yoga for this goal.</span></label><div class="row"><button class="pri grow" data-act="confirmpkg" data-id="' + p.id + '">Start (demo)</button><button data-act="pkgx">Cancel</button></div>' + (ui.pkgerr ? '<div class="err" role="alert">Please confirm clearance first.</div>' : '');
      else o += '<button data-act="pkg" data-id="' + p.id + '">Choose package</button>';
      return o + '</div>';
    }).join('');
    out += '<div class="card"><h3>Refer and earn</h3><p class="sm mut">Share your code. In the full app, you and your friend get credit when they subscribe.</p><div class="row"><b style="font-size:20px;letter-spacing:1px">' + refCode() + '</b><button data-act="copy" data-id="' + refCode() + '">Copy</button></div></div>';
    out += '<p class="sm mut">Instructors and dietitians you can choose by price, experience and rating are coming in a later release.</p>';
    return out;
  }

  /* ---------- Help ---------- */
  function helpView() {
    var p = S.profile;
    var faq = [
      ['Is this medical advice?', 'No. Daily Asana is a wellness app. It does not diagnose, treat or cure any condition. Always follow your doctor’s advice and keep taking your medicines.'],
      ['Why were some poses skipped or replaced?', 'Poses that are usually avoided with your selected conditions are swapped for gentler ones. Update your details any time under Your profile.'],
      ['How do I cancel or change my plan?', 'Go to Plans and tap Cancel or choose another plan. (Demo: no money moves.)'],
      ['I was charged twice or my payment failed', 'Send us a message below with the topic Payment problem. In the full app we reply within 2 working days and refund genuine double charges.'],
      ['Where is my data stored?', 'In this demo, only on this device. Use Delete all my data below to remove it.'],
      ['Instructors and dietitians?', 'Coming soon: choose by price, experience and rating, with region-specific options.']
    ];
    var out = '<h1>Help</h1><div class="card">' + faq.map(function (f) { return '<details><summary>' + f[0] + '</summary><p class="mut" style="margin:6px 0 0">' + f[1] + '</p></details>'; }).join('') + '</div>';
    out += '<div class="card"><h3>Contact support</h3><label for="tk-topic">Topic</label><select id="tk-topic"><option>Payment problem</option><option>Routine question</option><option>Feedback</option><option>Other</option></select>' +
      '<label for="tk-msg">Message</label><textarea id="tk-msg" rows="3"></textarea><div class="row" style="margin-top:10px"><button class="pri" data-act="ticket">Send</button></div>' +
      '<p class="sm mut" style="margin-top:8px">Support email: ' + esc(CFG.supportEmail || 'support@example.com') + '</p>' +
      ((S.tickets || []).length ? '<p class="sm" role="status">Saved: ticket ' + esc(S.tickets[S.tickets.length - 1].id) + ' (stored on this device; the demo has no server).</p>' : '') + '</div>';
    out += '<div class="card"><h3>Rate the app</h3><div class="chips" style="margin-top:6px">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="chip" data-act="rate" data-id="' + n + '" aria-pressed="' + (S.rating === n) + '">' + n + '</button>'; }).join('') + '</div></div>';
    out += '<div class="card"><h3>Your profile</h3><p class="mut" style="margin:4px 0">' + esc(p.name) + ' · ' + esc(p.age) + ' yrs · ' + (p.conds.length ? p.conds.map(function (c) { return lab(E.CONDS, c); }).join(', ') : 'no conditions listed') + '</p>' +
      '<div class="row"><button data-act="edit">Edit profile</button><button data-act="export">Copy my data</button></div>' +
      '<div class="row" style="margin-top:10px"><button data-act="wipe">' + (ui.wipe ? 'Tap again to delete everything' : 'Delete all my data') + '</button></div></div>';
    if (window.APP_CONFIG) out += '<p class="sm"><a href="privacy.html">Privacy</a> \u00B7 <a href="terms.html">Terms</a> \u00B7 <a href="delete-account.html">Delete account</a></p>';
    out += '<p class="sm mut">Daily Asana demo · v0.1 · poses and safety rules are placeholders pending review by a certified yoga therapist.</p>';
    return out;
  }

  /* ---------- draw ---------- */
  var drawn = null;
  function draw() {
    var app = $('#app');
    if (!S.profile || ob) { if (!ob) startOb(); drawn = 'ob'; app.innerHTML = obView(); window.scrollTo(0, 0); return; }
    var r = route(); drawn = r; var v = { today: todayView, progress: progressView, plans: plansView, help: helpView }[r]();
    var tabs = [['today', 'Today'], ['progress', 'Progress'], ['plans', 'Plans'], ['help', 'Help']];
    app.innerHTML = v + '<nav class="tabs" aria-label="Main"><div>' + tabs.map(function (t) { return '<button data-act="go" data-id="' + t[0] + '"' + (t[0] === r ? ' aria-current="page"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div></nav>';
  }

  /* ---------- events ---------- */
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (!f || !ob) return;
    ob[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (e.target.getAttribute('data-rerender')) draw();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    switch (a) {
      case 'gsign': Cloud.signIn().then(function (u) {
          ob.email = u.email; ob.name = ob.name || u.name; S.uid = u.uid;
          return Cloud.pull().then(function (st) { if (st && st.profile) { S = st; S.uid = u.uid; save(); ob = null; location.hash = 'today'; } draw(); });
        }).catch(function () { toast('Google sign-in failed. Try again.'); }); return;
      case 'obnext': return obNext();
      case 'obback': ob.step--; return draw();
      case 'cond': var i = ob.conds.indexOf(id); if (i >= 0) ob.conds.splice(i, 1); else ob.conds.push(id); return draw();
      case 'go': location.hash = id; window.scrollTo(0, 0); return draw();
      case 'level': if (Number(id) > tier().max) { toast('Level locked. See Plans to unlock.'); location.hash = 'plans'; return draw(); } S.level = Number(id); save(); return draw();
      case 'short': if (tier().id === 'free') { toast('5-minute version is in Basic.'); return; } shortMode = !shortMode; return draw();
      case 'start': return startPlayer();
      case 'pause': pl.paused = !pl.paused; return drawPlayer();
      case 'next': return nextPose();
      case 'prev': return prevPose();
      case 'exit': if (pl.exit) return closePlayer(); pl.exit = true; return drawPlayer();
      case 'fb': var n = Number(id); S.adj = Math.max(-2, Math.min(2, (S.adj || 0) + n)); save(); return closePlayer();
      case 'close': return closePlayer();
      case 'sub': S.plan = { tier: id, since: todayKey() }; save(); toast('Demo: ' + tier().name + ' plan active. No payment taken.'); return draw();
      case 'cancel': S.plan = { tier: 'free' }; shortMode = false; save(); toast('Back on the Free plan.'); return draw();
      case 'restore': toast('Demo: plan restored from this device.'); return;
      case 'pkg': ui.pkg = id; ui.pkgerr = false; return draw();
      case 'pkgx': ui.pkg = null; return draw();
      case 'confirmpkg': var c = $('#clear'); if (!c || !c.checked) { ui.pkgerr = true; return draw(); } S.pkg = { id: id, start: todayKey() }; ui.pkg = null; ui.pkgerr = false; save(); toast('Package started. See Today.'); return draw();
      case 'endpkg': S.pkg = null; save(); return draw();
      case 'copy': try { navigator.clipboard.writeText(id).then(function () { toast('Copied'); }, function () { toast('Code: ' + id); }); } catch (x) { toast('Code: ' + id); } return;
      case 'ticket': var m = ($('#tk-msg').value || '').trim(); if (!m) { toast('Please type a message.'); return; } S.tickets = S.tickets || []; S.tickets.push({ id: 'T' + Date.now().toString(36).toUpperCase(), topic: $('#tk-topic').value, msg: m, at: todayKey() }); save(); toast('Message saved'); return draw();
      case 'rate': S.rating = Number(id); save(); return draw();
      case 'edit': startOb(); return draw();
      case 'export': try { navigator.clipboard.writeText(JSON.stringify(S, null, 2)).then(function () { toast('Data copied'); }, function () { toast('Copy not allowed here'); }); } catch (x) { toast('Copy not allowed here'); } return;
      case 'wipe': if (!ui.wipe) { ui.wipe = true; return draw(); } if (CLOUD && Cloud.user) Cloud.remove(); try { localStorage.removeItem(KEY); } catch (x) {} S = {}; mem = null; ui = {}; shortMode = false; ob = null; location.hash = ''; return draw();
    }
  });
  window.addEventListener('hashchange', function () { if (!pl && route() !== drawn) draw(); });

  draw();
})();
