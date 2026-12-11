/* Optional Firebase layer: Google sign-in, Firestore sync, trainer data. Active only when APP_CONFIG.firebase is set. */
(function () {
  'use strict';
  var cfg = (window.APP_CONFIG || {}).firebase;
  var V = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
  var Cloud = { enabled: !!cfg, user: null, restoring: null };
  var ready = null, db = null, timer = null;
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  function init() {
    if (ready) return ready;
    ready = script(base + 'firebase-app-compat.js').then(function () { return script(base + 'firebase-auth-compat.js'); })
      .then(function () { return script(base + 'firebase-firestore-compat.js'); })
      .then(function () { firebase.initializeApp(cfg); db = firebase.firestore(); });
    return ready;
  }
  function ident(u) { return { uid: u.uid, email: u.email || '', name: u.displayName || '' }; }
  /* restore an existing sign-in after page reload */
  Cloud.restore = function () {
    Cloud.restoring = init().then(function () {
      return new Promise(function (res) {
        var off = firebase.auth().onAuthStateChanged(function (u) { off(); if (u) Cloud.user = ident(u); res(Cloud.user); });
      });
    }).catch(function () { return null; });
    return Cloud.restoring;
  };
  Cloud.signIn = function () {
    return init().then(function () { return firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()); })
      .then(function (r) { Cloud.user = ident(r.user); return Cloud.user; });
  };
  function need() {
    return (Cloud.restoring || init()).then(function () { return init(); }).then(function () {
      if (!Cloud.user) throw new Error('not signed in');
      return db;
    });
  }
  function clean(o) { return JSON.parse(JSON.stringify(o)); }
  Cloud.pull = function () { return need().then(function (d) { return d.collection('users').doc(Cloud.user.uid).get(); }).then(function (d) { return d.exists ? d.data().state : null; }); };
  Cloud.push = function (state) {
    if (!Cloud.user || !db) return;
    clearTimeout(timer);
    timer = setTimeout(function () { db.collection('users').doc(Cloud.user.uid).set({ state: clean(state), updated: Date.now() }).catch(function () {}); }, 1500);
  };
  Cloud.flush = function (state) {
    clearTimeout(timer);
    if (!Cloud.user || !db) return Promise.resolve();
    return db.collection('users').doc(Cloud.user.uid).set({ state: clean(state), updated: Date.now() }).catch(function () {});
  };
  Cloud.signOut = function () {
    Cloud.user = null;
    if (!ready) return Promise.resolve();
    return ready.then(function () { return firebase.auth().signOut(); }).catch(function () {});
  };
  Cloud.remove = function () {
    if (!Cloud.user) return Promise.resolve();
    var uid = Cloud.user.uid, u = firebase.auth().currentUser;
    var inst = db.collection('instructors').doc(uid);
    return inst.collection('videos').get().then(function (s) { return Promise.all(s.docs.map(function (d) { return d.ref.delete(); })); })
      .then(function () { return inst.delete(); })
      .then(function () { return db.collection('users').doc(uid).delete(); })
      .then(function () { return u && u.delete(); })
      .catch(function () { return firebase.auth().signOut(); });
  };
  /* ---- trainers ---- */
  Cloud.tGet = function () { return need().then(function (d) { return d.collection('instructors').doc(Cloud.user.uid).get(); }).then(function (d) { return d.exists ? d.data() : null; }); };
  Cloud.tSave = function (profile, exists) {
    return need().then(function (d) {
      var data = clean(profile); data.updated = Date.now();
      if (!exists) data.approved = false;
      return d.collection('instructors').doc(Cloud.user.uid).set(data, { merge: true });
    });
  };
  Cloud.vList = function (uid) {
    return need().then(function (d) { return d.collection('instructors').doc(uid || Cloud.user.uid).collection('videos').get(); })
      .then(function (s) { return s.docs.map(function (x) { var o = x.data(); o.id = x.id; return o; }).sort(function (a, b) { return (b.created || 0) - (a.created || 0); }); });
  };
  Cloud.vAdd = function (v) { return need().then(function (d) { var o = clean(v); o.created = Date.now(); return d.collection('instructors').doc(Cloud.user.uid).collection('videos').add(o); }); };
  Cloud.vDel = function (id) { return need().then(function (d) { return d.collection('instructors').doc(Cloud.user.uid).collection('videos').doc(id).delete(); }); };
  Cloud.tListApproved = function () {
    return need().then(function (d) { return d.collection('instructors').where('approved', '==', true).limit(40).get(); })
      .then(function (s) { return s.docs.map(function (x) { var o = x.data(); o.uid = x.id; return o; }); });
  };
  window.Cloud = Cloud;
})();
