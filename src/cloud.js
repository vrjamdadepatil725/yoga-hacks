/* Optional Firebase layer: Google sign-in + Firestore sync. Active only when APP_CONFIG.firebase is set. */
(function () {
  'use strict';
  var cfg = (window.APP_CONFIG || {}).firebase;
  var V = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
  var Cloud = { enabled: !!cfg, user: null };
  var ready = null, db = null, timer = null;
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  function init() {
    if (ready) return ready;
    ready = script(base + 'firebase-app-compat.js').then(function () { return script(base + 'firebase-auth-compat.js'); })
      .then(function () { return script(base + 'firebase-firestore-compat.js'); })
      .then(function () { firebase.initializeApp(cfg); db = firebase.firestore(); });
    return ready;
  }
  Cloud.signIn = function () {
    return init().then(function () { return firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()); })
      .then(function (r) { Cloud.user = { uid: r.user.uid, email: r.user.email || '', name: r.user.displayName || '' }; return Cloud.user; });
  };
  Cloud.pull = function () { return db.collection('users').doc(Cloud.user.uid).get().then(function (d) { return d.exists ? d.data().state : null; }); };
  Cloud.push = function (state) {
    if (!Cloud.user || !db) return;
    clearTimeout(timer);
    timer = setTimeout(function () { db.collection('users').doc(Cloud.user.uid).set({ state: JSON.parse(JSON.stringify(state)), updated: Date.now() }).catch(function () {}); }, 1500);
  };
  Cloud.remove = function () {
    if (!Cloud.user) return Promise.resolve();
    var u = firebase.auth().currentUser;
    return db.collection('users').doc(Cloud.user.uid).delete().then(function () { return u && u.delete(); }).catch(function () { return firebase.auth().signOut(); });
  };
  window.Cloud = Cloud;
})();
