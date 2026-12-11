/* Daily Asana routine engine. Pure functions, no DOM. Rules are PLACEHOLDERS: review with a certified yoga therapist. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CONDS = [
    { id: 'bp', label: 'Blood pressure' },
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'thyroid', label: 'Thyroid' },
    { id: 'back', label: 'Back pain' },
    { id: 'knee', label: 'Knee pain' },
    { id: 'pregnancy', label: 'Pregnancy' }
  ];
  var CARE_LABEL = { bp: 'blood pressure', diabetes: 'diabetes', thyroid: 'thyroid', back: 'back pain', knee: 'knee pain', pregnancy: 'pregnancy', age60: 'age 60+' };
  var GOALS = [
    { id: 'general', label: 'General wellness' },
    { id: 'weight_loss', label: 'Weight loss' },
    { id: 'stress', label: 'Stress relief' },
    { id: 'sleep', label: 'Better sleep' },
    { id: 'flex', label: 'Flexibility' },
    { id: 'energy', label: 'Energy' }
  ];
  var LEVELS = [
    { id: 1, label: 'Beginner' },
    { id: 2, label: 'Intermediate' },
    { id: 3, label: 'Advanced' }
  ];

  // P(id, name, sanskrit, cat, secs, level, care[], easyId, good[], steps[])
  var POSES = [];
  function P(id, name, sk, cat, secs, lv, care, easy, good, steps) {
    POSES.push({ id: id, name: name, sk: sk, cat: cat, secs: secs, lv: lv, care: care, easy: easy, good: good, steps: steps });
  }

  P('easyseat', 'Easy Seat Centering', 'Sukhasana', 'open', 60, 1, [], null, ['stress', 'sleep'],
    ['Sit cross-legged on a folded blanket, spine tall.', 'Rest hands on knees, close your eyes and breathe naturally.']);
  P('palmsrest', 'Palms Rest & Intention', 'Anjali Mudra', 'open', 45, 1, [], null, ['stress'],
    ['Sit comfortably, palms together at your chest.', 'Set a simple intention for today and breathe slowly.']);

  P('belly', 'Deep Belly Breathing', 'Diaphragmatic breath', 'breath', 90, 1, [], null, ['bp', 'stress', 'sleep', 'thyroid'],
    ['Place one hand on your belly.', 'Inhale through the nose so the belly rises, exhale slowly so it falls. No breath holding.']);
  P('nadi', 'Alternate Nostril Breathing', 'Nadi Shodhana', 'breath', 90, 2, [], 'belly', ['bp', 'stress', 'sleep', 'diabetes'],
    ['Close the right nostril, inhale left; close left, exhale right.', 'Keep the breath smooth and equal. Do not hold the breath.']);
  P('bhramari', 'Humming Bee Breath', 'Bhramari', 'breath', 60, 1, [], 'belly', ['stress', 'sleep', 'bp', 'thyroid'],
    ['Inhale deeply through the nose.', 'Exhale with a soft humming sound, lips closed. Repeat gently.']);
  P('kapal', 'Skull-Shining Breath', 'Kapalabhati', 'breath', 60, 2, ['bp', 'pregnancy', 'back', 'age60'], 'belly', ['weight_loss', 'energy', 'diabetes'],
    ['Sit tall. Exhale with short, sharp belly pumps; inhale passively.', 'Do gentle rounds and stop if dizzy.']);

  P('shoulder', 'Shoulder Rolls', 'Skandha Chakra', 'warm', 45, 1, [], null, ['stress', 'back'],
    ['Roll both shoulders up, back and down in slow circles.', 'Reverse the direction halfway.']);
  P('neck', 'Gentle Neck Stretch', 'Griva Sanchalana', 'warm', 45, 1, ['thyroid'], 'shoulder', ['stress'],
    ['Drop the right ear toward the right shoulder, breathe.', 'Switch sides. Do not roll the neck backward.']);
  P('seatedcat', 'Seated Cat-Cow', 'Chakravakasana (seated)', 'warm', 60, 1, [], null, ['back', 'flex'],
    ['Hands on knees. Inhale, lift the chest and arch gently.', 'Exhale, round the spine and drop the chin.']);
  P('catcow', 'Cat-Cow', 'Marjaryasana-Bitilasana', 'warm', 60, 1, ['knee', 'pregnancy'], 'seatedcat', ['back', 'flex'],
    ['On hands and knees, inhale, drop the belly and lift the gaze.', 'Exhale, round the back toward the ceiling.']);

  P('halfsun', 'Standing Arm Flow', 'Ardha Surya Namaskar', 'flow', 120, 1, [], null, ['weight_loss', 'energy', 'diabetes'],
    ['Inhale, sweep the arms overhead; exhale, bring palms to the chest.', 'Keep a slow steady rhythm with the breath.']);
  P('sun', 'Sun Salutation', 'Surya Namaskar', 'flow', 180, 2, ['bp', 'back', 'knee', 'pregnancy', 'age60'], 'halfsun', ['weight_loss', 'energy', 'diabetes', 'flex'],
    ['Flow through: mountain, arms up, forward fold, step back, lower, cobra, down-dog.', 'Move one movement per breath and step back to standing.']);

  P('mountain', 'Mountain Pose', 'Tadasana', 'stand', 45, 1, [], null, ['bp', 'back'],
    ['Stand tall, feet hip-width, weight even on both feet.', 'Arms by your sides, shoulders relaxed, breathe steadily.']);
  P('sidebend', 'Standing Side Stretch', 'Tiryaka Tadasana', 'stand', 45, 1, [], null, ['flex', 'back'],
    ['Raise the right arm and lean gently to the left.', 'Keep both feet grounded, then switch sides.']);
  P('chair', 'Chair Pose', 'Utkatasana', 'stand', 45, 2, ['knee', 'bp', 'pregnancy', 'age60'], 'mountain', ['weight_loss', 'energy'],
    ['Bend the knees as if sitting back, arms forward or up.', 'Weight in the heels, chest lifted.']);
  P('warrior1', 'Warrior I', 'Virabhadrasana I', 'stand', 60, 2, ['knee', 'bp', 'age60'], 'sidebend', ['energy', 'weight_loss'],
    ['Step one foot back, bend the front knee over the ankle.', 'Raise the arms overhead, hold, then switch sides.']);
  P('triangle', 'Triangle Pose', 'Trikonasana', 'stand', 60, 2, ['back', 'bp', 'pregnancy'], 'sidebend', ['diabetes', 'flex', 'weight_loss'],
    ['Feet wide apart, reach one hand toward the shin or a block.', 'Open the chest, extend the top arm up. Switch sides.']);
  P('warrior2', 'Warrior II', 'Virabhadrasana II', 'stand', 60, 2, ['knee', 'age60'], 'sidebend', ['energy', 'weight_loss'],
    ['Feet wide, bend the front knee, arms extended at shoulder height.', 'Gaze over the front hand. Switch sides.']);
  P('fold', 'Standing Forward Fold', 'Uttanasana', 'stand', 45, 2, ['bp', 'back', 'pregnancy'], 'sidebend', ['flex', 'stress'],
    ['Hinge at the hips with soft knees, let the head hang.', 'Rise up slowly to avoid dizziness.']);

  P('tree', 'Tree Pose', 'Vrksasana', 'balance', 60, 2, ['pregnancy', 'age60'], 'mountain', ['stress', 'energy'],
    ['Shift weight to one foot, place the other foot on the calf or thigh (not the knee).', 'Hands at the heart, focus on one point. Switch sides.']);
  P('eagle', 'Eagle Pose', 'Garudasana', 'balance', 60, 3, ['knee', 'pregnancy', 'age60'], 'mountain', ['stress'],
    ['Wrap one leg and the opposite arm around the other.', 'Sink slightly, breathe, then switch sides.']);

  P('staff', 'Staff Pose', 'Dandasana', 'seated', 45, 1, [], null, ['back'],
    ['Sit with legs stretched forward, spine tall, hands beside the hips.', 'Flex the feet, breathe evenly.']);
  P('vajra', 'Thunderbolt Pose', 'Vajrasana', 'seated', 90, 1, ['knee'], 'easyseat', ['diabetes', 'weight_loss', 'stress'],
    ['Kneel and sit back on the heels, spine upright.', 'Hands on thighs, breathe slowly. Good after meals.']);
  P('butterfly', 'Butterfly Pose', 'Baddha Konasana', 'seated', 60, 1, ['knee'], 'staff', ['flex', 'thyroid'],
    ['Soles of the feet together, knees falling out to the sides.', 'Sit tall and breathe; do not push the knees down.']);
  P('twist', 'Seated Twist', 'Ardha Matsyendrasana', 'seated', 60, 2, ['back', 'pregnancy'], 'staff', ['diabetes', 'flex'],
    ['Sit tall, turn gently to one side with a hand behind you.', 'Lengthen with each inhale, rotate with each exhale. Switch sides.']);
  P('seatfold', 'Seated Forward Fold', 'Paschimottanasana', 'seated', 60, 2, ['back', 'bp', 'pregnancy'], 'staff', ['diabetes', 'stress'],
    ['From staff pose, hinge forward from the hips.', 'Hold the shins or feet with a long spine. No forcing.']);

  P('sphinx', 'Sphinx Pose', 'Salamba Bhujangasana', 'prone', 45, 1, ['pregnancy'], null, ['back', 'thyroid'],
    ['Lie on the belly, forearms on the floor, lift the chest gently.', 'Keep the neck long and the shoulders relaxed.']);
  P('cobra', 'Cobra Pose', 'Bhujangasana', 'prone', 45, 2, ['back', 'pregnancy'], 'sphinx', ['diabetes', 'thyroid', 'back'],
    ['Palms under the shoulders, lift the chest with the back muscles.', 'Keep the elbows soft; lower down slowly.']);
  P('locust', 'Locust Pose', 'Shalabhasana', 'prone', 45, 3, ['back', 'pregnancy', 'bp', 'age60'], 'sphinx', ['back', 'weight_loss'],
    ['Lie on the belly, lift the chest and legs together.', 'Breathe, then release with control.']);

  P('pelvic', 'Pelvic Tilts', 'Setu preparation', 'supine', 60, 1, ['pregnancy'], null, ['back'],
    ['Lie on your back, knees bent, feet flat.', 'Gently flatten, then arch the lower back with the breath.']);
  P('windrelief', 'Wind-Relieving Pose', 'Pawanmuktasana', 'supine', 60, 1, ['pregnancy', 'back'], 'pelvic', ['weight_loss', 'diabetes'],
    ['Hug one knee to the chest, other leg long.', 'Switch sides, then both knees if comfortable.']);
  P('bridge', 'Bridge Pose', 'Setu Bandhasana', 'supine', 60, 2, ['pregnancy'], 'pelvic', ['thyroid', 'back', 'energy'],
    ['Feet hip-width, lift the hips and press into the feet.', 'Keep the neck relaxed, lower slowly.']);
  P('supinetwist', 'Supine Twist', 'Supta Matsyendrasana', 'supine', 60, 1, ['pregnancy'], null, ['back', 'stress', 'diabetes'],
    ['Drop both knees to one side, arms open.', 'Look the opposite way, breathe, then switch sides.']);

  P('wall', 'Legs Up the Wall', 'Viparita Karani', 'inversion', 120, 3, ['bp', 'pregnancy', 'age60'], null, ['stress', 'sleep', 'thyroid'],
    ['Lie on your back with legs resting up a wall.', 'Relax the arms and breathe softly.']);
  P('shoulderstand', 'Supported Shoulder Stand', 'Sarvangasana', 'inversion', 60, 3, ['bp', 'thyroid', 'back', 'pregnancy', 'age60'], 'wall', ['thyroid'],
    ['Support the lower back with hands, legs lifted overhead.', 'Keep the neck unloaded. Come down slowly.']);

  P('child', "Child's Pose", 'Balasana', 'rest', 60, 1, ['knee', 'pregnancy'], null, ['stress', 'back', 'sleep'],
    ['Sit back on the heels, fold forward, arms extended or by your sides.', 'Rest the forehead down and breathe into the back.']);
  P('sidelying', 'Side-Lying Rest', 'Parsva Shayana', 'rest', 60, 1, [], null, ['stress', 'sleep'],
    ['Lie on your side with a pillow under the head and between the knees.', 'Breathe slowly and soften the body.']);

  P('savasana', 'Corpse Pose', 'Savasana', 'final', 240, 1, ['pregnancy'], 'savasana_side', ['stress', 'sleep', 'bp', 'diabetes', 'thyroid'],
    ['Lie on your back, arms and legs relaxed, eyes closed.', 'Let the breath be natural and release every muscle.']);
  P('savasana_side', 'Side-Lying Relaxation', 'Savasana (modified)', 'final', 240, 1, [], null, ['stress', 'sleep', 'bp'],
    ['Lie on your left side with a pillow under the head and between the knees.', 'Let the breath be natural and release every muscle.']);

  var BY_ID = {};
  POSES.forEach(function (p) { BY_ID[p.id] = p; });

  var TEMPLATES = {
    1: ['open', 'warm', 'stand', 'stand', 'seated', 'supine', 'rest', 'final'],
    2: ['open', 'breath', 'warm', 'flow', 'stand', 'stand', 'balance', 'seated', 'prone', 'supine', 'rest', 'final'],
    3: ['open', 'breath', 'warm', 'flow', 'stand', 'stand', 'balance', 'seated', 'prone', 'supine', 'inversion', 'rest', 'final']
  };
  var SHORT = ['open', 'warm', 'stand', 'seated', 'final'];

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h;
  }

  function activeConds(profile) {
    var c = ((profile && profile.conds) || []).slice();
    if (profile && Number(profile.age) >= 60 && c.indexOf('age60') < 0) c.push('age60');
    return c;
  }
  function conflict(p, conds) {
    for (var i = 0; i < p.care.length; i++) if (conds.indexOf(p.care[i]) >= 0) return p.care[i];
    return null;
  }

  function buildRoutine(profile, level, dateKey, opts) {
    opts = opts || {};
    profile = profile || {};
    level = Math.max(1, Math.min(3, Number(level) || 1));
    var conds = activeConds(profile);
    var goal = opts.goal || profile.goal || 'general';
    var prefs = conds.concat([goal]);

    var slots;
    if (opts.short) slots = SHORT.slice();
    else {
      slots = TEMPLATES[level].slice();
      if (level === 1) {
        if (goal === 'stress' || goal === 'sleep') slots.splice(1, 0, 'breath');
        if (goal === 'weight_loss') slots.splice(2, 0, 'flow');
      }
    }

    var used = {}, poses = [], removed = [];
    slots.forEach(function (cat, idx) {
      var cands = POSES.filter(function (p) { return p.cat === cat && p.lv <= level && !used[p.id]; });
      if (!cands.length) return;
      var scored = cands.map(function (p) {
        var m = 0;
        p.good.forEach(function (g) { if (prefs.indexOf(g) >= 0) m++; });
        return { p: p, k: -m * 3 + (hash(dateKey + '|' + idx + '|' + p.id) % 5) };
      }).sort(function (a, b) { return a.k - b.k || (a.p.id < b.p.id ? -1 : 1); });
      var want = scored[0].p;
      var chosen = want, swappedFrom = null, reason = null;
      var bad = conflict(want, conds);
      if (bad) {
        reason = bad;
        chosen = null;
        var q = want.easy ? BY_ID[want.easy] : null;
        while (q) {
          if (!used[q.id] && q.lv <= level && !conflict(q, conds)) { chosen = q; break; }
          q = q.easy ? BY_ID[q.easy] : null;
        }
        if (!chosen) {
          for (var i = 1; i < scored.length; i++) {
            if (!conflict(scored[i].p, conds)) { chosen = scored[i].p; break; }
          }
        }
        if (chosen && chosen.id !== want.id) swappedFrom = want;
        removed.push({ name: want.name, reason: CARE_LABEL[bad] || bad, replacement: chosen ? chosen.name : null });
      }
      if (!chosen) return;
      used[chosen.id] = 1;
      poses.push({ pose: chosen, swappedFrom: swappedFrom });
    });

    var adj = Math.max(-2, Math.min(2, Number(opts.adj) || 0));
    var scale = (opts.short ? 0.7 : 1) * (1 + adj * 0.15);
    var out = poses.map(function (e) {
      var p = e.pose;
      var secs = Math.round((p.secs * scale) / 5) * 5;
      secs = Math.max(p.cat === 'final' ? 120 : 20, secs);
      return {
        id: p.id, name: p.name, sk: p.sk, cat: p.cat, secs: secs, steps: p.steps,
        care: p.care.filter(function (c) { return conds.indexOf(c) >= 0; }).map(function (c) { return CARE_LABEL[c]; }),
        easyPose: p.easy && BY_ID[p.easy] ? BY_ID[p.easy].name : null,
        swappedFrom: e.swappedFrom ? e.swappedFrom.name : null
      };
    });
    var total = out.reduce(function (s, p) { return s + p.secs; }, 0);

    var why = [];
    if (conds.length) why.push('Adjusted for ' + conds.map(function (c) { return CARE_LABEL[c]; }).join(', '));
    var gl = GOALS.filter(function (g) { return g.id === goal; })[0];
    if (gl && goal !== 'general') why.push('Goal: ' + gl.label.toLowerCase());
    why.push(LEVELS[level - 1].label + ' level');

    return { level: level, poses: out, removed: removed, minutes: Math.round(total / 60), seconds: total, why: why.join(' · ') };
  }

  var PACKAGES = [
    { id: 'weight', title: 'Weight Balance', weeks: 8, goal: 'weight_loss', tags: ['weight_loss'], inr: 499, desc: 'Steady flows, core work and breath practice for gradual weight loss. Pair with a dietitian plan.' },
    { id: 'bp', title: 'Calm Heart (BP care)', weeks: 6, goal: 'stress', tags: ['bp', 'stress'], inr: 399, desc: 'Gentle, no-inversion routines with slow breathing. Keep taking your prescribed medicine.' },
    { id: 'sugar', title: 'Sugar Steady', weeks: 8, goal: 'energy', tags: ['diabetes'], inr: 499, desc: 'Daily movement and twists to support healthy routines alongside your doctor’s plan.' },
    { id: 'thyroid', title: 'Thyroid Care Flow', weeks: 8, goal: 'general', tags: ['thyroid'], inr: 449, desc: 'Neck-safe poses, chest openers and calming breath work as a supportive routine.' },
    { id: 'back', title: 'Back & Knee Ease', weeks: 6, goal: 'flex', tags: ['back', 'knee', 'flex'], inr: 349, desc: 'Gentle mobility and strengthening for stiff backs and knees.' },
    { id: 'sleep', title: 'Sleep & Stress Reset', weeks: 4, goal: 'sleep', tags: ['sleep', 'stress'], inr: 299, desc: 'Evening wind-down sequences to relax the mind and body.' },
    { id: 'prenatal', title: 'Mother-to-be Gentle', weeks: 8, goal: 'stress', tags: ['pregnancy'], inr: 499, desc: 'Gentle, doctor-cleared practice only. No lying on the back, no deep twists.' }
  ];

  function recommend(profile) {
    profile = profile || {};
    var keys = activeConds(profile).concat([profile.goal || 'general']);
    return PACKAGES.map(function (p) {
      var s = 0; p.tags.forEach(function (t) { if (keys.indexOf(t) >= 0) s++; });
      return { pkg: p, score: s };
    }).sort(function (a, b) { return b.score - a.score; }).map(function (x) { return { pkg: x.pkg, match: x.score > 0 }; });
  }

  return { POSES: POSES, BY_ID: BY_ID, CONDS: CONDS, GOALS: GOALS, LEVELS: LEVELS, PACKAGES: PACKAGES, TEMPLATES: TEMPLATES, buildRoutine: buildRoutine, recommend: recommend, hash: hash };
});
