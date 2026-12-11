(function () {
  'use strict';
  var E = window.Engine, F = window.Figs;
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
  if (S.profile && !S.role) S.role = 'user';
  function save() {
    mem = S;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (CLOUD && Cloud.user) Cloud.push(S);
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
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3000);
  }
  function lab(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label; return ''; }
  function brand() { return '<div class="brand">' + F.lotus(26) + 'Daily Asana</div>'; }
  var LV = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };

  /* ---------- plans ---------- */
  var SYM = { india: '₹', low: '$', high: '$' };
  var TIERS = [
    { id: 'free', name: 'Starter', max: 1, p: { india: 0, low: 0, high: 0 }, f: ['Beginner routines', '1 session per day', 'Condition-safe adjustments'] },
    { id: 'basic', name: 'Plus', max: 1, p: { india: 10, low: 0.3, high: 1.99 }, f: ['Beginner level, unlimited sessions', '5-minute quick routine', 'Progress and streaks'] },
    { id: 'medium', name: 'Premium', max: 2, p: { india: 50, low: 1.49, high: 4.99 }, f: ['Everything in Plus', 'Intermediate routines', 'Breathing and balance practice'] },
    { id: 'advance', name: 'Elite', max: 3, p: { india: 100, low: 2.99, high: 9.99 }, f: ['Everything in Premium', 'Advanced routines', 'Care packages at member price'] }
  ];
  var UNLOCK = { 2: 'Premium', 3: 'Elite' };
  function tier() { var id = (S.plan && S.plan.tier) || 'free'; return TIERS.filter(function (t) { return t.id === id; })[0] || TIERS[0]; }
  function price(t) { var r = (S.profile && S.profile.region) || 'india'; var v = t.p[r]; return v === 0 ? 'Included' : SYM[r] + v + '/month'; }

  /* ---------- ui state ---------- */
  var ob = null, shortMode = false, pl = null, timer = null, ui = {}, drawn = null, ntimer = null;
  var ROUTES = ['today', 'progress', 'plans', 'trainers', 'help'];
  function route() { var h = (location.hash || '').slice(1); return ROUTES.indexOf(h) >= 0 ? h : 'today'; }
  var SPECS = [['weight_loss', 'Weight loss'], ['stress', 'Stress and sleep'], ['bp', 'Blood pressure'], ['diabetes', 'Diabetes'], ['thyroid', 'Thyroid'], ['back', 'Back and knee'], ['pregnancy', 'Prenatal'], ['flex', 'Flexibility'], ['energy', 'Energy']];
  function specLabel(id) { for (var i = 0; i < SPECS.length; i++) if (SPECS[i][0] === id) return SPECS[i][1]; return id; }

  /* ---------- welcome ---------- */
  function welcomeView() {
    var h = '<div class="welcome">' + F.lotus(110) + '</div><h1 style="text-align:center">Yoga for your body, every day</h1>' +
      '<p class="mut" style="text-align:center">A daily routine adjusted to your health, level and goal.</p>';
    if (ui.signed) h += '<p class="note" role="status">Signed in as ' + esc(ui.signed.email) + '. Choose how you will use Daily Asana.</p>';
    h += '<button class="pri block" data-act="role" data-id="user" style="margin-top:12px">I want to practise yoga</button>' +
      '<button class="block" data-act="role" data-id="trainer" style="margin-top:10px">I am a yoga trainer</button>';
    if (CLOUD && !ui.signed) h += '<p class="sm mut" style="text-align:center;margin-top:18px">Already have an account?</p><button class="block" data-act="gsign">Sign in with Google</button>';
    if (ui.gerr) h += '<div class="err" role="alert">' + esc(ui.gerr) + '</div>';
    h += '<p class="sm mut" style="text-align:center;margin-top:16px">Wellness only. Not medical advice.</p>';
    return h;
  }

  /* ---------- onboarding ---------- */
  function startOb(role) {
    role = role || S.role || 'user';
    var p = S.profile || {}, t = (S.trainer && S.trainer.profile) || {}, r = S.remind || { on: true, time: '07:00' };
    ob = { role: role, step: 0, email: S.email || (ui.signed && ui.signed.email) || '', name: p.name || t.name || (ui.signed && ui.signed.name) || '', gender: p.gender || 'female', age: p.age || '', weight: p.weight || '', height: p.height || '',
      conds: (p.conds || []).slice(), goal: p.goal || 'general', region: p.region || 'india', remindOn: r.on !== false, time: r.time || '07:00',
      years: t.years == null ? '' : t.years, price: t.price == null ? '' : t.price, cur: t.cur || 'INR', specs: (t.specs || []).slice(), bio: t.bio || '', cert: t.cert || '',
      c1: !!S.consent, c2: !!S.consent, c3: !!S.consent, err: '' };
  }
  function isTrainerOb() { return ob.role === 'trainer'; }
  function obView() {
    var tr = isTrainerOb(), last = tr ? 1 : 2;
    var h = '<div class="row between">' + brand() + '<button class="link" data-act="obcancel">' + (S.role ? 'Cancel' : 'Back') + '</button></div>';
    h += '<div class="bar" style="margin:14px 0"><i style="width:' + ((ob.step + 1) / (last + 1) * 100) + '%"></i></div>';
    if (ob.step === 0) {
      h += '<h1>' + (tr ? 'Share your yoga with students' : 'Yoga that fits your body') + '</h1><p class="mut">' + (tr ? 'Create a trainer account to share your videos.' : 'Create your account to save your progress.') + '</p>' +
        '<div class="card">' + (CLOUD ? '<button class="pri block" data-act="gsign">Continue with Google</button>' + (ob.email ? '<p class="sm" style="margin:8px 0 0">Signed in as ' + esc(ob.email) + '</p>' : '') + '<p class="sm mut" style="margin:6px 0 0">Your data is saved to your account.</p>' :
          '<label for="f-email" style="margin-top:0">Gmail (demo sign-in)</label><input id="f-email" data-f="email" type="email" inputmode="email" autocomplete="email" placeholder="you@gmail.com" value="' + esc(ob.email) + '"><p class="sm mut" style="margin-top:6px">Demo only: the address is stored on this device and is not verified.</p>') +
        '<label for="f-name">Your name</label><input id="f-name" data-f="name" type="text" autocomplete="name" value="' + esc(ob.name) + '"></div>' +
        '<div class="card"><label class="check"><input type="checkbox" data-f="c1"' + (ob.c1 ? ' checked' : '') + '><span>I agree to the Terms and Privacy Policy.</span></label>' +
        (tr ? '<label class="check"><input type="checkbox" data-f="c2"' + (ob.c2 ? ' checked' : '') + '><span>I confirm my qualifications and experience are true.</span></label>' +
          '<label class="check"><input type="checkbox" data-f="c3"' + (ob.c3 ? ' checked' : '') + '><span>I will only share videos I own or have permission to share, and I will not claim to cure any condition.</span></label>' :
          '<label class="check"><input type="checkbox" data-f="c2"' + (ob.c2 ? ' checked' : '') + '><span>I consent to this app using my health details (age, weight, conditions) only to personalise my routine.</span></label>' +
          '<label class="check"><input type="checkbox" data-f="c3"' + (ob.c3 ? ' checked' : '') + '><span>I understand this app is not medical advice and does not treat or cure any condition. I practise at my own risk, and the app is not responsible for any injury or harm.</span></label>') + '</div>';
    } else if (tr && ob.step === 1) {
      h += '<h2>Your trainer profile</h2><p class="sm mut">Students see this. A reviewer checks it before it is shown.</p><div class="card">' +
        '<div class="two"><div><label for="f-years" style="margin-top:0">Years teaching</label><input id="f-years" data-f="years" type="number" inputmode="numeric" min="0" max="60" value="' + esc(ob.years) + '"></div>' +
        '<div><label for="f-price" style="margin-top:0">Fee per session</label><input id="f-price" data-f="price" type="number" inputmode="decimal" min="0" value="' + esc(ob.price) + '"></div></div>' +
        '<label for="f-cur">Currency</label><select id="f-cur" data-f="cur"><option value="INR"' + (ob.cur === 'INR' ? ' selected' : '') + '>INR (₹)</option><option value="USD"' + (ob.cur === 'USD' ? ' selected' : '') + '>USD ($)</option></select>' +
        '<label for="f-cert">Certification (for example RYT 200, SVYASA)</label><input id="f-cert" data-f="cert" type="text" maxlength="80" value="' + esc(ob.cert) + '">' +
        '<label for="f-bio">About you (up to 300 characters)</label><textarea id="f-bio" data-f="bio" rows="3" maxlength="300">' + esc(ob.bio) + '</textarea></div>' +
        '<h3>What do you teach?</h3><div class="chips" style="margin-top:8px">' + SPECS.map(function (s) { return '<button class="chip" data-act="spec" data-id="' + s[0] + '" aria-pressed="' + (ob.specs.indexOf(s[0]) >= 0) + '">' + s[1] + '</button>'; }).join('') + '</div>';
    } else if (ob.step === 1) {
      h += '<h2>About you</h2><div class="card"><label for="f-gender" style="margin-top:0">Gender</label><select id="f-gender" data-f="gender" data-rerender="1">' +
        [['female', 'Female'], ['male', 'Male'], ['other', 'Other / prefer not to say']].map(function (o) { return '<option value="' + o[0] + '"' + (ob.gender === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
        '<div class="two"><div><label for="f-age">Age</label><input id="f-age" data-f="age" type="number" inputmode="numeric" min="18" max="100" value="' + esc(ob.age) + '"></div>' +
        '<div><label for="f-weight">Weight (kg)</label><input id="f-weight" data-f="weight" type="number" inputmode="decimal" min="20" max="250" value="' + esc(ob.weight) + '"></div></div>' +
        '<label for="f-height">Height (cm)</label><input id="f-height" data-f="height" type="number" inputmode="numeric" min="100" max="230" value="' + esc(ob.height) + '"></div>' +
        '<h3>Health conditions</h3><p class="sm mut">Pick all that apply. Risky poses are replaced automatically.</p><div class="chips">' +
        E.CONDS.filter(function (c) { return !(c.id === 'pregnancy' && ob.gender === 'male'); }).map(function (c) {
          return '<button class="chip" data-act="cond" data-id="' + c.id + '" aria-pressed="' + (ob.conds.indexOf(c.id) >= 0) + '">' + c.label + '</button>';
        }).join('') + '</div><p class="note">Please check with your doctor before starting, especially with a medical condition or pregnancy.</p>';
    } else {
      h += '<h2>Your goal and time</h2><div class="card"><label for="f-goal" style="margin-top:0">Main goal</label><select id="f-goal" data-f="goal">' +
        E.GOALS.map(function (g) { return '<option value="' + g.id + '"' + (ob.goal === g.id ? ' selected' : '') + '>' + g.label + '</option>'; }).join('') + '</select>' +
        '<label for="f-time">When do you want to do yoga each day?</label><input id="f-time" data-f="time" type="time" value="' + esc(ob.time) + '">' +
        '<label class="check"><input type="checkbox" data-f="remindOn"' + (ob.remindOn ? ' checked' : '') + '><span>Remind me at this time every day.</span></label>' +
        '<label for="f-region">Where are you?</label><select id="f-region" data-f="region">' +
        [['india', 'India (₹ prices)'], ['low', 'Other region: lower-income ($)'], ['high', 'Other region: higher-income ($)']].map(function (o) { return '<option value="' + o[0] + '"' + (ob.region === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
        '<p class="sm mut" style="margin-top:6px">Region sets sample prices. Prices are for demo only.</p></div>';
    }
    if (ob.err) h += '<div class="err" role="alert">' + esc(ob.err) + '</div>';
    h += '<div class="row" style="margin-top:16px">' + (ob.step > 0 ? '<button data-act="obback">Back</button>' : '') +
      '<button class="pri grow" data-act="obnext">' + (ob.step === last ? (tr ? 'Create trainer account' : 'Start my routine') : 'Continue') + '</button></div>';
    return h;
  }
  function obNext() {
    var o = ob, tr = isTrainerOb(), last = tr ? 1 : 2; o.err = '';
    if (o.step === 0) {
      if (!o.name.trim()) o.err = 'Please enter your name.';
      else if (CLOUD ? !o.email : false) o.err = 'Please sign in with Google first.';
      else if (o.email && !/^\S+@\S+\.\S+$/.test(o.email)) o.err = 'That email does not look right.';
      else if (!(o.c1 && o.c2 && o.c3)) o.err = 'Please accept all three items to continue.';
    } else if (tr && o.step === 1) {
      var y = Number(o.years), pr = Number(o.price);
      if (o.years === '' || !(y >= 0 && y <= 60)) o.err = 'Enter your years of teaching (0 to 60).';
      else if (o.price === '' || !(pr >= 0)) o.err = 'Enter your fee per session.';
      else if (!o.specs.length) o.err = 'Pick at least one area you teach.';
      else if (!o.cert.trim()) o.err = 'Enter your certification or training.';
    } else if (o.step === 1) {
      var a = Number(o.age), w = Number(o.weight), hh = Number(o.height);
      if (!(a >= 18 && a <= 100)) o.err = 'Enter an age between 18 and 100.';
      else if (!(w >= 20 && w <= 250)) o.err = 'Enter weight in kg (20 to 250).';
      else if (!(hh >= 100 && hh <= 230)) o.err = 'Enter height in cm (100 to 230).';
    }
    if (o.err) return draw();
    if (o.step < last) { o.step++; return draw(); }
    S.email = o.email.trim(); S.consent = todayKey(); S.role = o.role;
    if (tr) {
      var prof = { name: o.name.trim(), years: Number(o.years), price: Number(o.price), cur: o.cur, specs: o.specs.slice(), bio: o.bio.trim(), cert: o.cert.trim() };
      var existed = !!S.trainer;
      S.trainer = S.trainer || { videos: [], approved: !CLOUD };
      S.trainer.profile = prof;
      if (CLOUD) { var pub = { name: prof.name, years: prof.years, price: prof.price, cur: prof.cur, specs: prof.specs, bio: prof.bio, cert: prof.cert }; Cloud.tSave(pub, existed && !!ui.tdoc).catch(function () { toast('Could not save your profile online. Try again.'); }); ui.tdoc = undefined; }
    } else {
      S.profile = { name: o.name.trim(), gender: o.gender, age: Number(o.age), weight: Number(o.weight), height: Number(o.height), conds: o.conds.filter(function (c) { return !(c === 'pregnancy' && o.gender === 'male'); }), goal: o.goal, region: o.region };
      S.remind = { on: !!o.remindOn, time: o.time || '07:00' };
      S.plan = S.plan || { tier: 'free' }; S.log = S.log || {}; S.adj = S.adj || 0; S.level = S.level || 1;
    }
    save(); scheduleNotice(); ob = null; ui.signed = null; location.hash = tr ? '' : 'today'; draw();
  }

  /* ---------- reminders ---------- */
  function dueNow() {
    var r = S.remind; if (!r || !r.on || sessionsToday() > 0) return false;
    var n = new Date(), p = (r.time || '07:00').split(':');
    return n.getHours() * 60 + n.getMinutes() >= Number(p[0]) * 60 + Number(p[1]);
  }
  function scheduleNotice() {
    clearTimeout(ntimer);
    if (!(S.remind && S.remind.on) || !window.Notification || Notification.permission !== 'granted') return;
    var p = S.remind.time.split(':'), n = new Date(), t = new Date(); t.setHours(+p[0], +p[1], 0, 0);
    if (t <= n) t.setDate(t.getDate() + 1);
    ntimer = setTimeout(function () { try { new Notification('Time for yoga', { body: 'Your Daily Asana session is ready.' }); } catch (e) {} scheduleNotice(); }, Math.min(t - n, 2147483000));
  }
  function downloadIcs() {
    var t = ((S.remind && S.remind.time) || '07:00').replace(':', '') + '00', d = new Date();
    var ymd = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    var stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Asana//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:dailyasana-' + E.hash((S.email || 'x') + 'r') + '@dailyasana', 'DTSTAMP:' + stamp,
      'DTSTART:' + ymd + 'T' + t, 'DURATION:PT30M', 'RRULE:FREQ=DAILY', 'SUMMARY:Daily Asana yoga session', 'DESCRIPTION:Open Daily Asana for today\'s routine.',
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Time for yoga', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    try {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'daily-asana-reminder.ics';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      toast('Calendar file saved. Open it to add the daily alarm.');
    } catch (e) { toast('Could not create the file here. Try in the installed app.'); }
  }
  function remindCard() {
    var r = S.remind || { on: false, time: '07:00' };
    var h = '<div class="card"><div class="row between"><h3>Daily reminder</h3><button data-act="rtoggle" aria-pressed="' + !!r.on + '">' + (r.on ? 'On' : 'Off') + '</button></div>' +
      '<label for="r-time" style="margin-top:8px">Your yoga time</label><input id="r-time" type="time" value="' + esc(r.time) + '">' +
      '<div class="row" style="margin-top:10px"><button data-act="ics">Add alarm to phone calendar</button>' +
      (window.Notification && Notification.permission === 'default' ? '<button data-act="notif">Allow notifications</button>' : '') + '</div>' +
      '<p class="sm mut" style="margin:8px 0 0">The calendar alarm rings every day even when the app is closed. In-app notifications only work while the app is open.</p></div>';
    return h;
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
  function signOutBtn() { return '<button class="link" data-act="out">' + (ui.out ? 'Tap again to sign out' : 'Sign out') + '</button>'; }
  function todayView() {
    var p = S.profile, t = tier(), r = routineNow(), h = new Date().getHours();
    var hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    var art = r.poses[Math.min(3, r.poses.length - 1)];
    var out = '<div class="row between">' + brand() + '<div class="row">' + signOutBtn() + '</div></div>' +
      '<div class="hero"><span class="pill acc">' + t.name + '</span><h1 style="margin-top:8px">' + hi + ', ' + esc(p.name) + '</h1><p class="mut" style="margin:4px 0 0">' + new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + '</p><div class="art">' + F.svg(art.id, art.cat, 120) + '</div></div>';
    if (dueNow()) out += '<div class="card due"><b>It is your yoga time</b><p class="sm" style="margin:2px 0 0">Your session takes about ' + r.minutes + ' minutes.</p></div>';
    if (S.pkg) {
      var pk = E.PACKAGES.filter(function (x) { return x.id === S.pkg.id; })[0];
      var wk = Math.floor((new Date(todayKey() + 'T00:00:00') - new Date(S.pkg.start + 'T00:00:00')) / 6048e5) + 1;
      out += '<div class="card" style="margin-top:0"><span class="pill">Package</span> <b>' + esc(pk.title) + '</b> <span class="mut">Week ' + Math.min(wk, pk.weeks) + ' of ' + pk.weeks + '</span></div>';
    }
    out += '<div class="seg" role="group" aria-label="Level">' + E.LEVELS.map(function (l) {
      var lock = l.id > t.max;
      return '<button data-act="level" data-id="' + l.id + '" aria-pressed="' + (effLevel() === l.id) + '">' + l.label + (lock ? ' (' + UNLOCK[l.id] + ')' : '') + '</button>';
    }).join('') + '</div>';
    var canShort = t.id !== 'free';
    out += '<div class="card"><div class="row between"><h2 style="margin:0">Today’s routine</h2><span class="mut">' + r.poses.length + ' poses · ' + r.minutes + ' min</span></div>' +
      '<p class="sm mut" style="margin-top:4px">' + esc(r.why) + '</p>';
    if (r.removed.length) {
      out += '<div class="note"><b>Changed for your safety</b><br>' + r.removed.map(function (x) {
        return esc(x.name) + ' skipped (' + esc(x.reason) + ')' + (x.replacement ? ', replaced with ' + esc(x.replacement) : '');
      }).join('<br>') + '</div>';
    }
    out += r.poses.map(function (x) {
      return '<div class="pose"><div class="dot" aria-hidden="true">' + F.svg(x.id, x.cat, 56) + '</div><div class="grow"><b>' + esc(x.name) + '</b><span class="sm mut">' + esc(x.sk) + ' · ' + (x.secs >= 60 ? Math.round(x.secs / 6) / 10 + ' min' : x.secs + ' sec') + '</span></div></div>';
    }).join('');
    var done = sessionsToday(), blocked = t.id === 'free' && done >= 1;
    out += '<div class="row" style="margin-top:12px">' +
      (blocked ? '<button class="pri grow" data-act="go" data-id="plans">Daily session done. See plans</button>' : '<button class="pri grow" data-act="start">Start session</button>') +
      '<button data-act="short" aria-pressed="' + (shortMode && canShort) + '">' + (canShort ? (shortMode ? 'Full version' : '5-min version') : '5-min (Plus)') + '</button></div></div>';
    if (done) out += '<p class="sm mut">Sessions completed today: ' + done + '</p>';
    out += remindCard();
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
      h = '<div><div class="welcome">' + F.lotus(90) + '</div><h1 style="text-align:center">Well done, ' + esc(S.profile.name) + '</h1><p class="mut" style="text-align:center">' + pl.r.poses.length + ' poses finished. How did it feel?</p>' +
        '<div class="two" style="grid-template-columns:1fr;margin:12px 0">' +
        '<button data-act="fb" data-id="-1">Too easy</button><button data-act="fb" data-id="0">Just right</button><button data-act="fb" data-id="1">Too hard</button></div>' +
        '<p class="sm mut">Your answer adjusts how long future poses are held.</p><button class="pri block" data-act="close" style="margin-top:auto">Done</button></div>';
    } else {
      var p = pl.r.poses[pl.i], n = pl.r.poses.length;
      h = '<div><div class="row between"><span class="mut sm">Pose ' + (pl.i + 1) + ' of ' + n + '</span><button data-act="exit">' + (pl.exit ? 'Tap again to exit' : 'Exit') + '</button></div>' +
        '<div class="bar" style="margin-top:8px"><i id="pb" style="width:' + Math.min(100, pl.elapsed / pl.r.seconds * 100) + '%"></i></div>' +
        '<div class="pfig">' + F.svg(p.id, p.cat, 200) + '</div>' +
        '<h1 style="text-align:center">' + esc(p.name) + '</h1><p class="mut" style="margin:2px 0 0;text-align:center">' + esc(p.sk) + '</p>' +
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
    out += TIERS.map(function (t) {
      var isCur = t.id === cur.id;
      return '<div class="tier' + (isCur ? ' cur' : '') + '"><div class="row between"><h3>' + t.name + '</h3>' + (isCur ? '<span class="pill acc">Current</span>' : '') + '</div><div class="price">' + price(t) + '</div><ul style="padding-left:18px;margin:8px 0">' +
        t.f.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
        (t.id === 'free' ? '' : (isCur ? '<button class="block" data-act="cancel">Cancel (demo)</button>' : '<button class="pri block" data-act="sub" data-id="' + t.id + '">' + (cur.id === 'free' ? 'Subscribe' : 'Switch') + ' (demo)</button>')) + '</div>';
    }).join('');
    if (cur.id !== 'free') out += '<button class="link" data-act="restore">Restore purchases (demo)</button>';
    out += '<h2 style="margin-top:20px">Care packages</h2><p class="sm mut">Multi-week plans for a goal. Recommended ones match your profile.</p>';
    out += E.recommend(S.profile).map(function (x) {
      var p = x.pkg, active = S.pkg && S.pkg.id === p.id;
      var inr = S.profile.region === 'india' ? '₹' + p.inr : '$' + (S.profile.region === 'low' ? Math.round(p.inr / 40) : Math.round(p.inr / 20));
      var o = '<div class="card"><div class="row between"><h3>' + esc(p.title) + '</h3>' + (x.match ? '<span class="pill">Recommended</span>' : '') + '</div><p class="sm mut" style="margin:4px 0">' + esc(p.weeks) + ' weeks · ' + inr + ' one-time</p><p>' + esc(p.desc) + '</p>';
      if (active) o += '<span class="pill acc">Active</span> <button class="link" data-act="endpkg">End package</button>';
      else if (ui.pkg === p.id) o += '<label class="check"><input type="checkbox" id="clear"> <span>My doctor has cleared me to practise yoga for this goal.</span></label><div class="row"><button class="pri grow" data-act="confirmpkg" data-id="' + p.id + '">Start (demo)</button><button data-act="pkgx">Cancel</button></div>' + (ui.pkgerr ? '<div class="err" role="alert">Please confirm clearance first.</div>' : '');
      else o += '<button data-act="pkg" data-id="' + p.id + '">Choose package</button>';
      return o + '</div>';
    }).join('');
    out += '<div class="card"><h3>Refer and earn</h3><p class="sm mut">Share your code. In the full app, you and your friend get credit when they subscribe.</p><div class="row"><b style="font-size:20px;letter-spacing:1px">' + refCode() + '</b><button data-act="copy" data-id="' + refCode() + '">Copy</button></div></div>';
    return out;
  }

  /* ---------- Trainers (student side) ---------- */
  function trainersView() {
    var h = '<h1>Trainers</h1><p class="mut">Learn from yoga trainers. Videos open on YouTube, Vimeo or Google Drive.</p>';
    if (!CLOUD) return h + '<div class="card"><p style="margin:0">Trainer listings appear once the app is connected to the cloud. Approved trainers and their videos will show here.</p></div>';
    if (ui.tl === undefined) {
      ui.tl = null;
      Cloud.tListApproved().then(function (l) { ui.tl = l; ui.tlerr = false; draw(); }).catch(function () { ui.tl = []; ui.tlerr = true; draw(); });
    }
    if (ui.tl === null) return h + '<p class="mut" role="status">Loading trainers...</p>';
    if (ui.tlerr) return h + '<div class="note" role="alert">Could not load trainers. Check your connection and sign-in.</div><button data-act="treload">Try again</button>';
    if (!ui.tl.length) return h + '<div class="card"><p style="margin:0">No trainers yet. Check back soon.</p></div>';
    return h + ui.tl.map(function (t) {
      var open = ui.open === t.uid, cur = t.cur === 'USD' ? '$' : '₹';
      var o = '<div class="card"><div class="row between"><h3>' + esc(t.name) + '</h3><span class="pill">' + esc(cur + t.price) + ' / session</span></div>' +
        '<p class="sm mut" style="margin:2px 0 6px">' + esc(t.years) + ' years · ' + esc(t.cert) + '</p>' +
        '<div class="chips" style="gap:6px">' + (t.specs || []).map(function (s) { return '<span class="pill">' + esc(specLabel(s)) + '</span>'; }).join('') + '</div>' +
        (t.bio ? '<p style="margin:8px 0 0">' + esc(t.bio) + '</p>' : '') +
        '<div style="margin-top:10px"><button data-act="tv" data-id="' + esc(t.uid) + '">' + (open ? 'Hide videos' : 'See videos') + '</button></div>';
      if (open) o += '<div style="margin-top:8px">' + (ui.vids[t.uid] === undefined ? '<p class="mut sm">Loading...</p>' : (ui.vids[t.uid].length ? ui.vids[t.uid].map(videoRow).join('') : '<p class="mut sm">No videos yet.</p>')) + '</div>';
      return o + '</div>';
    }).join('');
  }
  function videoRow(v, del) {
    return '<div class="vrow"><div class="grow"><b>' + esc(v.title) + '</b><div class="sm mut">' + esc(LV[v.level] || '') + ' · ' + esc(lab(E.GOALS, v.focus) || 'General') + ' · ' + esc(v.mins) + ' min</div></div>' +
      (safeUrl(v.url) ? '<a class="btn" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">Watch</a>' : '') +
      (del ? '<button data-act="vdel" data-id="' + esc(v.id) + '">' + (ui.vdel === v.id ? 'Tap again' : 'Delete') + '</button>' : '') + '</div>';
  }
  var HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com', 'drive.google.com'];
  function safeUrl(u) {
    try { var x = new URL(u); return x.protocol === 'https:' && HOSTS.some(function (h) { return x.hostname === h || x.hostname.slice(-(h.length + 1)) === '.' + h; }); } catch (e) { return false; }
  }

  /* ---------- Trainer dashboard ---------- */
  function trainerView() {
    var t = S.trainer, p = t.profile, videos, status;
    if (CLOUD) {
      if (ui.tdoc === undefined) {
        ui.tdoc = null;
        Cloud.tGet().then(function (d) { ui.tdoc = d || false; return Cloud.vList(); }).then(function (v) { ui.myv = v; draw(); }).catch(function () { ui.tdoc = false; ui.myv = ui.myv || []; ui.terr = true; draw(); });
      }
      videos = ui.myv || [];
      status = ui.tdoc === null ? 'loading' : (ui.tdoc && ui.tdoc.approved ? 'approved' : 'pending');
    } else { videos = t.videos || []; status = 'demo'; }
    var pillTxt = { loading: 'Checking status...', approved: 'Approved: students can see you', pending: 'Pending review: shown to students once approved', demo: 'Demo mode: videos stay on this device' }[status];
    var out = '<div class="row between">' + brand() + signOutBtn() + '</div>' +
      '<div class="hero"><span class="pill acc">Trainer</span><h1 style="margin-top:8px">Welcome, ' + esc(p.name) + '</h1><p class="mut" style="margin:4px 0 0">Share your yoga with students.</p><div class="art">' + F.svg('tree', 'balance', 110) + '</div></div>' +
      '<div class="card"><span class="pill' + (status === 'approved' ? ' acc' : '') + '">' + pillTxt + '</span>' + (ui.terr ? '<p class="err" role="alert">Could not reach the cloud. Check your connection.</p>' : '') +
      '<h3 style="margin-top:10px">' + esc(p.name) + '</h3><p class="sm mut" style="margin:2px 0 6px">' + esc(p.years) + ' years · ' + esc(p.cert) + ' · ' + (p.cur === 'USD' ? '$' : '₹') + esc(p.price) + ' per session</p>' +
      '<div class="chips" style="gap:6px">' + p.specs.map(function (s) { return '<span class="pill">' + esc(specLabel(s)) + '</span>'; }).join('') + '</div>' +
      (p.bio ? '<p style="margin:8px 0 0">' + esc(p.bio) + '</p>' : '') + '<div style="margin-top:10px"><button data-act="tedit">Edit profile</button></div></div>';
    out += '<div class="card"><h3>Add a video</h3><p class="sm mut">Upload your video to YouTube (unlisted works), Vimeo or Google Drive, then paste the link.</p>' +
      '<label for="v-title">Title</label><input id="v-title" type="text" maxlength="80">' +
      '<label for="v-url">Video link (https)</label><input id="v-url" type="text" inputmode="url" placeholder="https://youtu.be/...">' +
      '<div class="two"><div><label for="v-level">Level</label><select id="v-level"><option value="1">Beginner</option><option value="2">Intermediate</option><option value="3">Advanced</option></select></div>' +
      '<div><label for="v-mins">Minutes</label><input id="v-mins" type="number" inputmode="numeric" min="1" max="180" value="20"></div></div>' +
      '<label for="v-focus">Best for</label><select id="v-focus">' + E.GOALS.map(function (g) { return '<option value="' + g.id + '">' + g.label + '</option>'; }).join('') + '</select>' +
      '<label class="check"><input type="checkbox" id="v-own"><span>I own this video or have permission to share it, and it does not claim to cure any condition.</span></label>' +
      (ui.verr ? '<div class="err" role="alert">' + esc(ui.verr) + '</div>' : '') +
      '<button class="pri block" data-act="vadd" style="margin-top:8px">Add video</button></div>';
    out += '<div class="card"><h3>Your videos (' + videos.length + ')</h3>' + (videos.length ? videos.map(function (v) { return videoRow(v, true); }).join('') : '<p class="mut sm" style="margin:6px 0 0">No videos yet.</p>') + '</div>';
    out += '<p class="sm"><a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · <a href="delete-account.html">Delete account</a></p>' +
      '<div class="row"><button data-act="wipe">' + (ui.wipe ? 'Tap again to delete everything' : 'Delete my account and data') + '</button></div>' +
      '<p class="sm mut">Daily Asana trainer portal · demo</p>';
    return out;
  }
  function addVideo() {
    var title = ($('#v-title').value || '').trim(), url = ($('#v-url').value || '').trim(), mins = Number($('#v-mins').value);
    ui.verr = '';
    if (!title) ui.verr = 'Enter a title.';
    else if (!safeUrl(url)) ui.verr = 'Use an https link from YouTube, Vimeo or Google Drive.';
    else if (!(mins >= 1 && mins <= 180)) ui.verr = 'Enter minutes between 1 and 180.';
    else if (!$('#v-own').checked) ui.verr = 'Please confirm you have the right to share this video.';
    if (ui.verr) return draw();
    var v = { title: title, url: url, level: Number($('#v-level').value), focus: $('#v-focus').value, mins: mins, at: todayKey() };
    if (CLOUD) {
      Cloud.vAdd(v).then(function () { return Cloud.vList(); }).then(function (l) { ui.myv = l; toast('Video added'); draw(); }).catch(function () { toast('Could not add the video. Try again.'); });
    } else { v.id = 'v' + Date.now().toString(36); S.trainer.videos = (S.trainer.videos || []); S.trainer.videos.unshift(v); save(); toast('Video added'); draw(); }
  }

  /* ---------- Help ---------- */
  function helpView() {
    var p = S.profile;
    var faq = [
      ['Is this medical advice?', 'No. Daily Asana is a wellness app. It does not diagnose, treat or cure any condition. Always follow your doctor’s advice and keep taking your medicines.'],
      ['Why were some poses skipped or replaced?', 'Poses that are usually avoided with your selected conditions are swapped for gentler ones. Update your details any time under Your profile.'],
      ['How do I cancel or change my plan?', 'Go to Plans and tap Cancel or choose another plan. (Demo: no money moves.)'],
      ['I was charged twice or my payment failed', 'Send us a message below with the topic Payment problem. In the full app we reply within 2 working days and refund genuine double charges.'],
      ['How do reminders work?', 'On Today, set your yoga time and add the alarm to your phone calendar. It rings daily even when the app is closed.'],
      ['Where is my data stored?', CLOUD ? 'On your device and in your account in the cloud. Use Delete all my data below to remove it.' : 'In this demo, only on this device. Use Delete all my data below to remove it.']
    ];
    var out = '<h1>Help</h1><div class="card">' + faq.map(function (f) { return '<details><summary>' + f[0] + '</summary><p class="mut" style="margin:6px 0 0">' + f[1] + '</p></details>'; }).join('') + '</div>';
    out += '<div class="card"><h3>Contact support</h3><label for="tk-topic">Topic</label><select id="tk-topic"><option>Payment problem</option><option>Routine question</option><option>Feedback</option><option>Other</option></select>' +
      '<label for="tk-msg">Message</label><textarea id="tk-msg" rows="3"></textarea><div class="row" style="margin-top:10px"><button class="pri" data-act="ticket">Send</button></div>' +
      '<p class="sm mut" style="margin-top:8px">Support email: ' + esc(CFG.supportEmail || 'support@example.com') + '</p>' +
      ((S.tickets || []).length ? '<p class="sm" role="status">Saved: ticket ' + esc(S.tickets[S.tickets.length - 1].id) + ' (stored on this device; the demo has no server).</p>' : '') + '</div>';
    out += '<div class="card"><h3>Rate the app</h3><div class="chips" style="margin-top:6px">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="chip" data-act="rate" data-id="' + n + '" aria-pressed="' + (S.rating === n) + '">' + n + '</button>'; }).join('') + '</div></div>';
    out += '<div class="card"><h3>Your profile</h3><p class="mut" style="margin:4px 0">' + esc(p.name) + ' · ' + esc(p.age) + ' yrs · ' + (p.conds.length ? p.conds.map(function (c) { return lab(E.CONDS, c); }).join(', ') : 'no conditions listed') + '</p>' +
      '<div class="row"><button data-act="edit">Edit profile</button><button data-act="export">Copy my data</button></div>' +
      '<div class="row" style="margin-top:10px"><button class="pri" data-act="out">' + (ui.out ? 'Tap again to sign out' : 'Sign out') + '</button><button data-act="wipe">' + (ui.wipe ? 'Tap again to delete everything' : 'Delete all my data') + '</button></div></div>';
    if (window.APP_CONFIG) out += '<p class="sm"><a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · <a href="delete-account.html">Delete account</a></p>';
    out += '<p class="sm mut">Daily Asana demo · v0.2 · poses and safety rules are placeholders pending review by a certified yoga therapist.</p>';
    return out;
  }

  /* ---------- draw ---------- */
  function draw() {
    var app = $('#app');
    if (ob) { drawn = 'ob'; app.innerHTML = obView(); window.scrollTo(0, 0); return; }
    if (!S.role || (S.role === 'user' && !S.profile) || (S.role === 'trainer' && !S.trainer)) { drawn = 'welcome'; app.innerHTML = welcomeView(); return; }
    if (S.role === 'trainer') { drawn = 'trainer'; app.innerHTML = trainerView(); return; }
    var r = route(); drawn = r;
    var v = { today: todayView, progress: progressView, plans: plansView, trainers: trainersView, help: helpView }[r]();
    var tabs = [['today', 'Today'], ['progress', 'Progress'], ['plans', 'Plans'], ['trainers', 'Trainers'], ['help', 'Help']];
    app.innerHTML = v + '<nav class="tabs" aria-label="Main"><div>' + tabs.map(function (t) { return '<button data-act="go" data-id="' + t[0] + '"' + (t[0] === r ? ' aria-current="page"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div></nav>';
  }
  function resetAll() {
    try { localStorage.removeItem(KEY); } catch (x) {}
    S = {}; mem = null; ui = {}; shortMode = false; ob = null; clearTimeout(ntimer); location.hash = ''; draw();
  }
  function afterSignIn(u) {
    return Cloud.pull().then(function (st) {
      if (st && (st.profile || st.trainer) && st.role) { S = st; S.uid = u.uid; S.email = S.email || u.email; save(); ob = null; ui.signed = null; location.hash = st.role === 'trainer' ? '' : 'today'; scheduleNotice(); }
      else { S.uid = u.uid; ui.signed = u; if (ob) { ob.email = u.email; ob.name = ob.name || u.name; } }
      draw();
    });
  }

  /* ---------- events ---------- */
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (!f || !ob) return;
    ob[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (e.target.getAttribute('data-rerender')) draw();
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'r-time' && e.target.value) {
      S.remind = S.remind || { on: true }; S.remind.time = e.target.value; save(); scheduleNotice(); toast('Reminder time saved');
    }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    switch (a) {
      case 'role': startOb(id); return draw();
      case 'obcancel': ob = null; return draw();
      case 'gsign': ui.gerr = ''; Cloud.signIn().then(afterSignIn).catch(function () { ui.gerr = 'Google sign-in failed. Allow pop-ups and try again.'; toast('Google sign-in failed. Try again.'); draw(); }); return;
      case 'obnext': return obNext();
      case 'obback': ob.step--; return draw();
      case 'cond': var i = ob.conds.indexOf(id); if (i >= 0) ob.conds.splice(i, 1); else ob.conds.push(id); return draw();
      case 'spec': var j = ob.specs.indexOf(id); if (j >= 0) ob.specs.splice(j, 1); else ob.specs.push(id); return draw();
      case 'go': location.hash = id; window.scrollTo(0, 0); return draw();
      case 'level': if (Number(id) > tier().max) { toast('Level locked. Upgrade to ' + UNLOCK[id] + ' in Plans.'); location.hash = 'plans'; return draw(); } S.level = Number(id); save(); return draw();
      case 'short': if (tier().id === 'free') { toast('The 5-minute version is in Plus.'); return; } shortMode = !shortMode; return draw();
      case 'start': return startPlayer();
      case 'pause': pl.paused = !pl.paused; return drawPlayer();
      case 'next': return nextPose();
      case 'prev': return prevPose();
      case 'exit': if (pl.exit) return closePlayer(); pl.exit = true; return drawPlayer();
      case 'fb': var n = Number(id); S.adj = Math.max(-2, Math.min(2, (S.adj || 0) + n)); save(); return closePlayer();
      case 'close': return closePlayer();
      case 'sub': S.plan = { tier: id, since: todayKey() }; save(); toast('Demo: ' + tier().name + ' plan active. No payment taken.'); return draw();
      case 'cancel': S.plan = { tier: 'free' }; shortMode = false; save(); toast('Back on the Starter plan.'); return draw();
      case 'restore': toast('Demo: plan restored from this device.'); return;
      case 'pkg': ui.pkg = id; ui.pkgerr = false; return draw();
      case 'pkgx': ui.pkg = null; return draw();
      case 'confirmpkg': var c = $('#clear'); if (!c || !c.checked) { ui.pkgerr = true; return draw(); } S.pkg = { id: id, start: todayKey() }; ui.pkg = null; ui.pkgerr = false; save(); toast('Package started. See Today.'); return draw();
      case 'endpkg': S.pkg = null; save(); return draw();
      case 'copy': try { navigator.clipboard.writeText(id).then(function () { toast('Copied'); }, function () { toast('Code: ' + id); }); } catch (x) { toast('Code: ' + id); } return;
      case 'ticket': var m = ($('#tk-msg').value || '').trim(); if (!m) { toast('Please type a message.'); return; } S.tickets = S.tickets || []; S.tickets.push({ id: 'T' + Date.now().toString(36).toUpperCase(), topic: $('#tk-topic').value, msg: m, at: todayKey() }); save(); toast('Message saved'); return draw();
      case 'rate': S.rating = Number(id); save(); return draw();
      case 'edit': startOb('user'); return draw();
      case 'tedit': startOb('trainer'); ob.step = 1; return draw();
      case 'export': try { navigator.clipboard.writeText(JSON.stringify(S, null, 2)).then(function () { toast('Data copied'); }, function () { toast('Copy not allowed here'); }); } catch (x) { toast('Copy not allowed here'); } return;
      case 'rtoggle': S.remind = S.remind || { on: false, time: '07:00' }; S.remind.on = !S.remind.on; save(); scheduleNotice(); return draw();
      case 'ics': return downloadIcs();
      case 'notif': try { Notification.requestPermission().then(function (p) { toast(p === 'granted' ? 'Notifications allowed' : 'Notifications not allowed'); scheduleNotice(); draw(); }); } catch (x) { toast('Not supported here'); } return;
      case 'treload': ui.tl = undefined; return draw();
      case 'tv': if (ui.open === id) { ui.open = null; return draw(); } ui.open = id; ui.vids = ui.vids || {}; if (ui.vids[id] === undefined) Cloud.vList(id).then(function (l) { ui.vids[id] = l; draw(); }).catch(function () { ui.vids[id] = []; draw(); }); return draw();
      case 'vadd': return addVideo();
      case 'vdel': if (ui.vdel !== id) { ui.vdel = id; return draw(); } ui.vdel = null;
        if (CLOUD) { Cloud.vDel(id).then(function () { ui.myv = (ui.myv || []).filter(function (v) { return v.id !== id; }); draw(); }).catch(function () { toast('Could not delete. Try again.'); }); }
        else { S.trainer.videos = S.trainer.videos.filter(function (v) { return v.id !== id; }); save(); draw(); } return;
      case 'out': if (!ui.out) { ui.out = true; return draw(); } ui.out = false;
        (CLOUD && Cloud.user ? Cloud.flush(S).then(function () { return Cloud.signOut(); }) : Promise.resolve()).then(function () { resetAll(); toast('Signed out'); }); return;
      case 'wipe': if (!ui.wipe) { ui.wipe = true; return draw(); } ui.wipe = false;
        (CLOUD && Cloud.user ? Cloud.remove() : Promise.resolve()).then(function () { resetAll(); }); return;
    }
  });
  window.addEventListener('hashchange', function () { if (!pl && route() !== drawn) draw(); });

  if (CLOUD && S.uid) Cloud.restore();
  scheduleNotice();
  draw();
})();
