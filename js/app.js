// Kalboishakhi BD — app logic. Offline, localStorage only, no network.
(function () {
  'use strict';
  var D = window.KalboishakhiData;
  var KEY = 'kalboishakhi-bd-v1';

  var state = load();
  var lang = state.lang || 'en';
  var quizIdx = 0, quizScore = 0, quizRunning = false, quizAnswered = false, quizOrder = [];

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return freshState();
      var s = JSON.parse(raw);
      return {
        lang: s.lang === 'bn' ? 'bn' : 'en',
        risk: validRisk(s.risk),
        checklist: Array.isArray(s.checklist) ? s.checklist.filter(validCheck) : [],
        storms: Array.isArray(s.storms) ? s.storms.filter(function (x) { return D.validStorm(x); }) : [],
        quizBest: typeof s.quizBest === 'number' ? s.quizBest : 0,
      };
    } catch (e) { return freshState(); }
  }
  function freshState() {
    return { lang: 'en', risk: {}, checklist: [], storms: [], quizBest: 0 };
  }
  function validRisk(r) {
    if (!r || typeof r !== 'object') return {};
    var out = {};
    D.RISK_GROUPS.forEach(function (g) {
      if (typeof r[g.id] === 'string'
        && g.options.some(function (o) { return o.value === r[g.id]; })) out[g.id] = r[g.id];
    });
    return out;
  }
  function validCheck(id) {
    return typeof id === 'string' && D.CHECKLIST.some(function (c) { return c.id === id; });
  }
  function save() {
    state.lang = lang;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  }
  function t(key) { return D.I18N[lang][key] || D.I18N.en[key] || key; }
  function fmt(n) { return D.fmtNum(n, lang); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function L(en, bn) { return lang === 'bn' ? bn : en; }

  // ---------- i18n ----------
  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    $('langBtn').textContent = t('langBtn');
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  }
  function renderAll() {
    applyI18n();
    renderStats();
    renderGuide();
    renderRisk();
    renderRiskResult();
    renderSafety();
    renderLearn();
    renderQuizScore();
    renderStorms();
  }

  // ---------- tabs ----------
  document.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
      $('tab-' + btn.getAttribute('data-tab')).classList.add('active');
    });
  });
  $('langBtn').addEventListener('click', function () {
    lang = lang === 'en' ? 'bn' : 'en';
    save();
    renderAll();
  });

  // ---------- stats ----------
  function renderStats() {
    var F = D.FACTS;
    var stats = [
      { v: L('~' + fmt(F.tornadoDeaths), '~' + fmt(F.tornadoDeaths)), l: L('deaths in the 1989 Daulatpur–Saturia tornado', '১৯৮৯ দৌলতপুর–সাটুরিয়া টর্নেডোতে মৃত্যু') },
      { v: L(fmt(F.bmdWarnMin) + '–' + fmt(F.bmdWarnMax) + ' km/h', fmt(F.bmdWarnMin) + '–' + fmt(F.bmdWarnMax) + ' কিমি/ঘণ্টা'), l: L('typical BMD warning wind speed', 'BMD-র সাধারণ সতর্কতা গতিসীমা') },
      { v: L('~' + fmt(F.tornadoesPerYear), '~' + fmt(F.tornadoesPerYear)), l: L('tornadoes a year in Bangladesh (average)', 'বাংলাদেশে বছরে টর্নেডো (গড়ে)') },
      { v: fmt(F.emergencyNumber), l: L('national emergency number', 'জাতীয় জরুরি নম্বর') },
    ];
    $('factGrid').innerHTML = stats.map(function (s) {
      return '<div class="stat"><b>' + esc(s.v) + '</b><span>' + esc(s.l) + '</span></div>';
    }).join('');
  }

  // ---------- guide ----------
  function renderGuide() {
    $('whatText').textContent = L(
      'Kalboishakhi — also called a nor’wester — is a violent pre-monsoon thunderstorm that blows in from the northwest in March, April and May, when the land is hottest. The name means "calamity of Baishakh", the Bengali month from mid-April to mid-May. A storm can arrive with almost no warning: sudden gusts, lightning, hail and heavy rain, and it is usually over within a few hours.',
      'কালবৈশাখী — নরওয়েস্টার নামেও পরিচিত — মার্চ, এপ্রিল ও মে মাসে, ভূমি সবচেয়ে গরম থাকার সময়, উত্তর-পশ্চিম দিক থেকে আসা একটি ভয়াবহ প্রাক-বর্ষা বজ্রঝড়। নামের অর্থ “বৈশাখের বিপদ” — বৈশাখ বাংলা মাস, এপ্রিলের মাঝামাঝি থেকে মে মাসের মাঝামাঝি পর্যন্ত। ঝড় প্রায় কোনো আগাম সতর্কতা ছাড়াই আসতে পারে: হঠাৎ দমকা হাওয়া, বজ্রপাত, শিলাবৃষ্টি ও ভারী বৃষ্টি, আর সাধারণত কয়েক ঘণ্টায় শেষ হয়ে যায়।');
    var st = D.seasonStatus(new Date());
    var badge = $('seasonBadge');
    if (st.status === 'peak') {
      badge.textContent = t('seasonPeak');
      badge.className = 'badge alert';
      $('seasonText').textContent = t('seasonRange');
      $('seasonCountdown').textContent = '';
    } else if (st.status === 'in') {
      badge.textContent = t('seasonIn');
      badge.className = 'badge soon';
      $('seasonText').textContent = t('seasonRange');
      $('seasonCountdown').textContent = '';
    } else {
      badge.textContent = t('seasonOff');
      badge.className = 'badge';
      $('seasonText').textContent = t('nextSeasonLabel') + ' ' + L('15 March', '১৫ মার্চ') + '.';
      $('seasonCountdown').textContent = fmt(st.daysUntil) + ' ' + t('seasonCountdown');
    }
    var facts = [
      L('Kalboishakhi means "calamity of Baishakh" — Baishakh is the Bengali month from mid-April to mid-May. The storms are also called nor’westers, because they blow in from the northwest.',
        'কালবৈশাখী মানে “বৈশাখের বিপদ” — বৈশাখ বাংলা মাস, এপ্রিলের মাঝামাঝি থেকে মে মাসের মাঝামাঝি পর্যন্ত। উত্তর-পশ্চিম দিক থেকে আসে বলে এগুলোকে নরওয়েস্টারও বলা হয়।'),
      L('They strike in the pre-monsoon months — March, April and May — when the land is hottest.',
        'এগুলো হয় প্রাক-বর্ষা মাসে — মার্চ, এপ্রিল ও মে — যখন ভূমি সবচেয়ে গরম থাকে।'),
      L('They form when dry westerly winds meet warm, moist air from the Bay of Bengal, throwing up towering thunderclouds — often over West Bengal and the Chhotanagpur plateau — that travel south-east across Bangladesh.',
        'শুষ্ক পশ্চিমা বাতাস বঙ্গোপসাগরের গরম, আর্দ্র বাতাসের সঙ্গে মিলে বিশাল বজ্রমেঘ তৈরি করলে এগুলো হয় — প্রায়ই পশ্চিমবঙ্গ ও ছোটনাগপুর মালভূমির ওপরে — আর দক্ষিণ-পূর্ব দিকে বাংলাদেশের ওপর দিয়ে বয়ে যায়।'),
      L('BMD typically warns of 60–80 km/h winds; severe nor’westers have topped 160 km/h.',
        'BMD সাধারণত ৬০–৮০ কিমি/ঘণ্টা গতির সতর্কতা দেয়; মারাত্মক নরওয়েস্টারে গতি ১৬০ কিমি/ঘণ্টা ছাড়িয়েছে।'),
      L('The Daulatpur–Saturia tornado of 26 April 1989 killed about 1,300 people — the deadliest tornado in recorded history.',
        '১৯৮৯ সালের ২৬ এপ্রিল দৌলতপুর–সাটুরিয়া টর্নেডোতে প্রায় ১,৩০০ জন মারা যান — নথিভুক্ত ইতিহাসের সবচেয়ে প্রাণঘাতী টর্নেডো।'),
      L('Lightning was declared a natural disaster in Bangladesh on 17 May 2016; more than 3,600 people have been killed by lightning since 2015.',
        '২০১৬ সালের ১৭ মে বজ্রপাতকে বাংলাদেশে প্রাকৃতিক দুর্যোগ ঘোষণা করা হয়; ২০১৫ সাল থেকে বজ্রপাতে ৩,৬০০ জনের বেশি মানুষ মারা গেছেন।'),
    ];
    $('factsList').innerHTML = facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
  }

  // ---------- risk check ----------
  function renderRisk() {
    $('riskGroups').innerHTML = D.RISK_GROUPS.map(function (g) {
      var opts = g.options.map(function (o, i) {
        var checked = (state.risk[g.id] || g.options[0].value) === o.value;
        return '<label><input type="radio" name="risk-' + g.id + '" value="' + o.value + '"'
          + (checked ? ' checked' : '') + '> ' + esc(L(o.textEn, o.textBn)) + '</label>';
      }).join('');
      return '<fieldset><legend>' + esc(L(g.labelEn, g.labelBn)) + '</legend>' + opts + '</fieldset>';
    }).join('');
    document.querySelectorAll('#riskGroups input[type=radio]').forEach(function (r) {
      r.addEventListener('change', function () {
        var gid = r.name.replace('risk-', '');
        state.risk[gid] = r.value;
        save();
        renderRiskResult();
      });
    });
  }
  function renderRiskResult() {
    var box = $('riskResult');
    var title = $('riskResultTitle');
    var text = $('riskResultText');
    var hasAny = D.RISK_GROUPS.some(function (g) { return state.risk[g.id] !== undefined; });
    if (!hasAny) {
      box.className = 'result';
      title.textContent = t('riskResult');
      text.textContent = t('riskNone');
      $('riskScore').textContent = '';
      return;
    }
    var r = D.assessRisk(state.risk);
    var action = r.level === 'veryhigh' ? t('veryHighAction')
      : r.level === 'high' ? t('highAction')
      : r.level === 'moderate' ? t('moderateAction') : t('lowAction');
    var heading = r.level === 'veryhigh' ? t('levelVeryHigh')
      : r.level === 'high' ? t('levelHigh')
      : r.level === 'moderate' ? t('levelModerate') : t('levelLow');
    box.className = 'result ' + r.level;
    title.textContent = heading;
    text.textContent = action;
    $('riskScore').textContent = t('riskScoreLabel') + ': ' + fmt(r.score) + ' / ' + fmt(r.max);
  }
  $('riskClearBtn').addEventListener('click', function () {
    state.risk = {};
    save();
    renderRisk();
    renderRiskResult();
  });

  // ---------- safety checklist ----------
  function renderSafety() {
    var phases = ['before', 'during', 'after'];
    $('safetyList').innerHTML = phases.map(function (ph) {
      var items = D.CHECKLIST.filter(function (c) { return c.phase === ph; });
      var lis = items.map(function (c) {
        var on = state.checklist.indexOf(c.id) !== -1;
        return '<li><label><input type="checkbox" data-safety="' + c.id + '"' + (on ? ' checked' : '') + '> '
          + esc(L(c.textEn, c.textBn)) + '</label></li>';
      }).join('');
      return '<h4>' + esc(t('phase' + ph.charAt(0).toUpperCase() + ph.slice(1))) + '</h4>'
        + '<ul class="checklist">' + lis + '</ul>';
    }).join('');
    document.querySelectorAll('[data-safety]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-safety');
        if (cb.checked && state.checklist.indexOf(id) === -1) state.checklist.push(id);
        if (!cb.checked) state.checklist = state.checklist.filter(function (x) { return x !== id; });
        save();
        renderSafety();
      });
    });
    var done = state.checklist.length, total = D.CHECKLIST.length;
    $('safetyCount').textContent = fmt(done) + '/' + fmt(total);
    $('safetyBar').style.width = Math.round(done / total * 100) + '%';
    $('safetyBar').setAttribute('aria-valuenow', String(done));
  }

  // ---------- learn ----------
  function renderLearn() {
    $('formationList').innerHTML = D.FORMATION.map(function (s) {
      return '<li>' + esc(L(s.textEn, s.textBn)) + '</li>';
    }).join('');
    $('signsList').innerHTML = D.SIGNS.map(function (s) {
      return '<li>' + esc(L(s.textEn, s.textBn)) + '</li>';
    }).join('');
    $('windTable').innerHTML = '<thead><tr><th>' + esc(L('Wind speed', 'বাতাসের গতি'))
      + '</th><th>' + esc(L('Level', 'মাত্রা')) + '</th><th>' + esc(L('What it means', 'এর অর্থ')) + '</th></tr></thead><tbody>'
      + D.WIND_BANDS.map(function (b) {
        var range = b.min === 0 ? L('Under ' + fmt(40), fmt(40) + ' এর নিচে') : fmt(b.min) + '–' + fmt(b.max);
        return '<tr><td>' + esc(range) + ' ' + esc(L('km/h', 'কিমি/ঘণ্টা')) + '</td><td>'
          + esc(L(b.labelEn, b.labelBn)) + '</td><td>' + esc(L(b.descEn, b.descBn)) + '</td></tr>';
      }).join('') + '</tbody>';
    $('tornadoText').textContent = L(
      'On 26 April 1989, at about 6:30 in the evening, a tornado struck Daulatpur and Saturia in Manikganj district. About 1,300 people were killed (World Meteorological Organization estimate), 12,000 were injured and 80,000 were left homeless — the deadliest tornado in recorded history. Its path was about 80 km long and about 1.5 km wide, and it was rated F3.',
      '১৯৮৯ সালের ২৬ এপ্রিল সন্ধ্যা প্রায় ৬:৩০ মিনিটে মানিকগঞ্জের দৌলতপুর ও সাটুরিয়ায় একটি টর্নেডো আঘাত হানে। বিশ্ব আবহাওয়া সংস্থার (WMO) হিসাবে প্রায় ১,৩০০ জন নিহত, ১২,০০০ জন আহত ও ৮০,০০০ জন গৃহহীন হন — নথিভুক্ত ইতিহাসের সবচেয়ে প্রাণঘাতী টর্নেডো। এর পথ ছিল প্রায় ৮০ কিমি লম্বা ও প্রায় ১.৫ কিমি চওড়া, এবং এর মাত্রা ছিল F3।');
    $('lightningText').textContent = L(
      'Lightning was declared a natural disaster in Bangladesh on 17 May 2016. More than 80 people were killed by lightning in just two days that May. More than 3,600 people have been killed by lightning since 2015 — roughly 300 a year on average. Bangladesh sees about 6 tornadoes a year on average, with the peak in April. Tornadoes mainly occur in the pre-monsoon (March–May) and post-monsoon (October–November) seasons.',
      '২০১৬ সালের ১৭ মে বজ্রপাতকে বাংলাদেশে প্রাকৃতিক দুর্যোগ ঘোষণা করা হয়। ওই মে মাসে মাত্র দুই দিনে ৮০ জনের বেশি মানুষ বজ্রপাতে মারা যান। ২০১৫ সাল থেকে বজ্রপাতে ৩,৬০০ জনের বেশি মানুষ মারা গেছেন — গড়ে বছরে প্রায় ৩০০ জন। বাংলাদেশে বছরে গড়ে প্রায় ৬টি টর্নেডো হয়, এপ্রিলে সবচেয়ে বেশি। টর্নেডো মূলত প্রাক-বর্ষা (মার্চ–মে) ও বর্ষা-পরবর্তী (অক্টোবর–নভেম্বর) মৌসুমে হয়।');
    $('mythsList').innerHTML = D.MYTHS.map(function (m) {
      return '<li><b>' + esc(t('mythLabel')) + ': ' + esc(L(m.mythEn, m.mythBn)) + '</b><br>'
        + esc(t('factLabel')) + ': ' + esc(L(m.factEn, m.factBn)) + '</li>';
    }).join('');
    $('faqList').innerHTML = D.FAQS.map(function (f) {
      return '<div class="faq"><b>' + esc(L(f.qEn, f.qBn)) + '</b><p>' + esc(L(f.aEn, f.aBn)) + '</p></div>';
    }).join('');
  }

  // ---------- quiz ----------
  function renderQuizScore() {
    $('quizScore').textContent = fmt(quizScore) + ' / ' + fmt(D.QUIZ.length);
    $('bestScore').textContent = fmt(state.quizBest) + ' / ' + fmt(D.QUIZ.length);
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function showQuestion() {
    var q = D.QUIZ[quizIdx];
    var order = quizOrder[quizIdx];
    quizAnswered = false;
    $('quizQ').innerHTML = '<p><strong>' + fmt(quizIdx + 1) + '. ' + esc(L(q.qEn, q.qBn)) + '</strong></p>';
    $('quizOpts').innerHTML = order.map(function (optIdx) {
      return '<button class="opt" type="button" data-opt="' + optIdx + '">'
        + esc(L(q.optionsEn[optIdx], q.optionsBn[optIdx])) + '</button>';
    }).join('');
    $('quizFeedback').textContent = '';
    $('quizNextBtn').hidden = true;
    document.querySelectorAll('#quizOpts .opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (quizAnswered) return;
        quizAnswered = true;
        var picked = Number(btn.getAttribute('data-opt'));
        var correct = picked === q.answer;
        if (correct) quizScore++;
        document.querySelectorAll('#quizOpts .opt').forEach(function (b) {
          b.disabled = true;
          if (Number(b.getAttribute('data-opt')) === q.answer) b.classList.add('right');
          else if (b === btn) b.classList.add('wrong');
        });
        $('quizFeedback').textContent = (correct ? L('Correct! ', 'সঠিক! ') : L('Not quite. ', 'হয়নি। '))
          + L(q.whyEn, q.whyBn);
        $('quizNextBtn').hidden = false;
        renderQuizScore();
      });
    });
  }
  $('quizStartBtn').addEventListener('click', function () {
    quizIdx = 0; quizScore = 0; quizRunning = true;
    quizOrder = D.QUIZ.map(function (q) { return shuffle([0, 1, 2, 3]); });
    $('quizStartBtn').hidden = true;
    renderQuizScore();
    showQuestion();
  });
  $('quizNextBtn').addEventListener('click', function () {
    quizIdx++;
    if (quizIdx >= D.QUIZ.length) {
      quizRunning = false;
      if (quizScore > state.quizBest) { state.quizBest = quizScore; save(); }
      $('quizQ').innerHTML = '<p><strong>' + esc(t('quizDone')) + ' ' + fmt(quizScore) + ' / ' + fmt(D.QUIZ.length) + '</strong></p>';
      $('quizOpts').innerHTML = '';
      $('quizFeedback').textContent = '';
      $('quizNextBtn').hidden = true;
      $('quizStartBtn').hidden = false;
      $('quizStartBtn').textContent = t('quizAgain');
      renderQuizScore();
      return;
    }
    showQuestion();
  });

  // ---------- my storms ----------
  function renderStorms() {
    var st = D.stormStats(state.storms);
    $('stormsCount').textContent = fmt(st.count);
    $('hailCount').textContent = fmt(st.hail);
    $('worstWind').textContent = st.worstWind === null ? '—'
      : fmt(st.worstWind) + ' ' + L('km/h', 'কিমি/ঘণ্টা');
    $('stormsEmpty').hidden = state.storms.length > 0;
    $('stormsList').innerHTML = state.storms.map(function (s) {
      var bits = [esc(s.date), esc(s.place)];
      if (typeof s.wind === 'number') bits.push(fmt(s.wind) + ' ' + L('km/h', 'কিমি/ঘণ্টা'));
      if (s.hail) bits.push(L('hail', 'শিলা'));
      bits.push(esc(L(s.damage === 'none' ? 'No damage' : s.damage === 'minor' ? 'Minor damage' : 'Major damage',
        s.damage === 'none' ? 'ক্ষতি নেই' : s.damage === 'minor' ? 'সামান্য ক্ষতি' : 'ব্যাপক ক্ষতি')));
      if (s.notes) bits.push(esc(s.notes));
      return '<div class="member-row"><div><b>' + bits.join(' · ') + '</b></div>'
        + '<button class="del" type="button" data-del-storm="' + esc(s.id) + '">' + esc(t('stormDel')) + '</button></div>';
    }).join('');
    document.querySelectorAll('[data-del-storm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del-storm');
        state.storms = state.storms.filter(function (s) { return s.id !== id; });
        save();
        renderStorms();
      });
    });
  }
  $('stormAddBtn').addEventListener('click', function () {
    var date = $('stormDate').value.trim();
    var place = $('stormPlace').value.trim();
    var windRaw = $('stormWind').value.trim();
    var hail = $('stormHail').checked;
    var damage = $('stormDamage').value;
    var notes = $('stormNotes').value.trim();
    var err = $('stormError');
    if (D.validateStormDate(date).ok !== true) { err.textContent = t('stormDateError'); return; }
    if (!place || place.length > 60) { err.textContent = t('stormPlaceError'); return; }
    var wind = null;
    if (windRaw !== '') {
      wind = Number(windRaw);
      if (!isFinite(wind) || wind < 0 || wind > 250) { err.textContent = t('stormWindError'); return; }
    }
    if (notes.length > 200) { err.textContent = t('stormNotesError'); return; }
    err.textContent = '';
    state.storms.push({
      id: 's' + Date.now() + Math.floor(Math.random() * 1000),
      date: date, place: place, wind: wind, hail: hail, damage: damage, notes: notes,
    });
    state.storms.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    $('stormDate').value = '';
    $('stormPlace').value = '';
    $('stormWind').value = '';
    $('stormHail').checked = false;
    $('stormDamage').value = 'none';
    $('stormNotes').value = '';
    save();
    renderStorms();
  });

  // ---------- export / import / erase ----------
  $('exportBtn').addEventListener('click', function () {
    var data = D.buildBackup(state);
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kalboishakhi-bd-backup.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    $('savedNote').textContent = t('savedNote');
  });
  $('importBtn').addEventListener('click', function () { $('importFile').click(); });
  $('importFile').addEventListener('change', function () {
    var file = $('importFile').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(reader.result);
        if (!D.validateBackup(obj)) throw new Error('bad backup');
        state.risk = validRisk(obj.risk || {});
        state.checklist = (obj.checklist || []).filter(validCheck);
        state.storms = (obj.storms || []).filter(function (x) { return D.validStorm(x); });
        state.quizBest = typeof obj.quizBest === 'number' ? obj.quizBest : 0;
        if (obj.lang === 'bn' || obj.lang === 'en') lang = obj.lang;
        save();
        renderAll();
        $('savedNote').textContent = t('importOk');
      } catch (e) {
        $('savedNote').textContent = t('importBad');
      }
      $('importFile').value = '';
    };
    reader.readAsText(file);
  });
  $('eraseBtn').addEventListener('click', function () {
    var ans = window.prompt(L('Type DELETE to erase all Kalboishakhi BD data in this browser.', 'এই ব্রাউজারে Kalboishakhi BD-র সব তথ্য মুছতে DELETE লিখুন।'));
    if (ans !== 'DELETE') return;
    state = freshState();
    state.lang = lang;
    save();
    renderAll();
    $('savedNote').textContent = t('erased');
  });

  renderAll();
})();
