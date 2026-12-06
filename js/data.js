// Kalboishakhi BD — data + pure logic. Offline, no network.
// Facts verified 2026-12-06 (see README Sources). Every dated or
// numbered claim below was web-verified on that date; nothing else
// is asserted as fact. Ranges and estimates are labelled as such.
(function () {
  'use strict';

  var FACTS = {
    // Name and season
    seasonStartMonth: 3, seasonStartDay: 15,   // 15 March
    seasonEndMonth: 5, seasonEndDay: 31,       // 31 May
    peakStartMonth: 4, peakEndMonth: 5,        // April-May peak
    // Wind speeds (km/h)
    bmdWarnMin: 60, bmdWarnMax: 80,            // BMD typically warns of 60-80 km/h
    severeTopKmh: 160,                         // severe nor'westers have topped 160 km/h
    usualSevereMin: 113, usualSevereMax: 130,  // reported usual range for severe storms
    oftenOverKmh: 162,                         // often over 162 km/h
    // Daulatpur-Saturia tornado, 26 April 1989, ~6:30 pm (WMO estimate)
    tornadoYear: 1989, tornadoMonth: 4, tornadoDay: 26,
    tornadoDeaths: 1300, tornadoInjured: 12000, tornadoHomeless: 80000,
    tornadoPathKm: 80, tornadoWidthKm: 1.5, tornadoRating: 'F3',
    // Lightning (declared a natural disaster 17 May 2016)
    lightningDeclaredYear: 2016, lightningDeclaredMonth: 5, lightningDeclaredDay: 17,
    lightningTwoDayDeaths: 80,                  // more than 80 killed in two days that May
    lightningSince2015: 3600,                   // more than 3,600 killed since 2015
    lightningPerYear: 300,                      // roughly 300 a year on average
    tornadoesPerYear: 6,                        // about 6 tornadoes a year on average
    lightningStrikeKm: 15,                      // strikes can hit 15 km from the rain
    waitMinutes: 30,                            // wait 30 minutes after the last thunder
    emergencyNumber: '999',
  };

  // ---------- risk check: weighted observations ----------
  // score bands: 0-4 Low, 5-9 Moderate, 10-15 High, 16+ Very high (max 28).
  var RISK_GROUPS = [
    { id: 'sky', labelEn: 'Sky', labelBn: 'আকাশ', options: [
      { value: 'clear', weight: 0, textEn: 'Clear', textBn: 'পরিষ্কার' },
      { value: 'cloudy', weight: 2, textEn: 'Cloudy', textBn: 'মেঘলা' },
      { value: 'towering', weight: 6, textEn: 'Dark, towering clouds in the northwest', textBn: 'উত্তর-পশ্চিমে কালো, উঁচু মেঘ' },
    ] },
    { id: 'wind', labelEn: 'Wind', labelBn: 'বাতাস', options: [
      { value: 'calm', weight: 0, textEn: 'Calm', textBn: 'শান্ত' },
      { value: 'breezy', weight: 1, textEn: 'Breezy', textBn: 'মৃদু হাওয়া' },
      { value: 'gusting', weight: 5, textEn: 'Suddenly gusting', textBn: 'হঠাৎ দমকা হাওয়া' },
    ] },
    { id: 'temp', labelEn: 'Temperature', labelBn: 'তাপমাত্রা', options: [
      { value: 'normal', weight: 0, textEn: 'Normal for the day', textBn: 'দিনের জন্য স্বাভাবিক' },
      { value: 'hot-humid', weight: 1, textEn: 'Hot and humid', textBn: 'গরম ও ভ্যাপসা' },
      { value: 'drop', weight: 4, textEn: 'Sudden drop', textBn: 'হঠাৎ কমে গেছে' },
    ] },
    { id: 'thunder', labelEn: 'Thunder', labelBn: 'বজ্রধ্বনি', options: [
      { value: 'none', weight: 0, textEn: 'None', textBn: 'শোনা যাচ্ছে না' },
      { value: 'distant', weight: 3, textEn: 'Distant thunder', textBn: 'দূরের বজ্রধ্বনি' },
      { value: 'close', weight: 6, textEn: 'Close thunder / lightning nearby', textBn: 'কাছে বজ্রধ্বনি / বিদ্যুৎ চমকাচ্ছে' },
    ] },
    { id: 'hail', labelEn: 'Hail', labelBn: 'শিলা', options: [
      { value: 'no', weight: 0, textEn: 'No hail', textBn: 'শিলা পড়ছে না' },
      { value: 'yes', weight: 5, textEn: 'Yes, hail is falling', textBn: 'হ্যাঁ, শিলা পড়ছে' },
    ] },
    { id: 'time', labelEn: 'Time of day', labelBn: 'দিনের সময়', options: [
      { value: 'morning', weight: 0, textEn: 'Morning', textBn: 'সকাল' },
      { value: 'afternoon', weight: 2, textEn: 'Afternoon–evening (storms most often strike then)', textBn: 'বিকেল–সন্ধ্যা (এ সময়েই ঝড় বেশি হয়)' },
    ] },
  ];

  // ---------- safety checklist: 15 items, 3 phases ----------
  var CHECKLIST = [
    { id: 'charge-phone', phase: 'before',
      textEn: 'Charge your phone and power bank', textBn: 'ফোন ও পাওয়ার ব্যাংক চার্জ দিয়ে রাখুন' },
    { id: 'secure-tin', phase: 'before',
      textEn: 'Tie down loose tin sheets and roof items', textBn: 'ঢিলে টিন ও ছাদের জিনিসপত্র বেঁধে রাখুন' },
    { id: 'trim-branches', phase: 'before',
      textEn: 'Trim dead branches near the house', textBn: 'বাড়ির পাশের মরা ডাল কেটে ফেলুন' },
    { id: 'torch-food', phase: 'before',
      textEn: 'Keep a torch, dry food and drinking water ready', textBn: 'টর্চ, শুকনো খাবার ও খাবার পানি তৈরি রাখুন' },
    { id: 'know-shelter', phase: 'before',
      textEn: 'Know the nearest concrete shelter', textBn: 'নিকটতম পাকা আশ্রয়স্থলটি জেনে রাখুন' },
    { id: 'indoors', phase: 'during',
      textEn: 'Go indoors at once and stay away from windows', textBn: 'তৎক্ষণাৎ ঘরে ঢুকে জানালা থেকে দূরে থাকুন' },
    { id: 'avoid-trees', phase: 'during',
      textEn: 'Avoid trees, open fields and water', textBn: 'গাছ, খোলা মাঠ ও পানির ধার এড়িয়ে চলুন' },
    { id: 'driving', phase: 'during',
      textEn: 'If driving, pull over away from trees and power lines', textBn: 'গাড়ি চালালে গাছ ও বিদ্যুতের খুঁটি থেকে দূরে থামুন' },
    { id: 'unplug', phase: 'during',
      textEn: 'Unplug electronics during lightning', textBn: 'বজ্রপাতের সময় ইলেকট্রনিক যন্ত্রপাতির প্লাগ খুলে রাখুন' },
    { id: 'crouch', phase: 'during',
      textEn: 'If caught outside, crouch low — never lie flat, and avoid metal', textBn: 'বাইরে আটকে গেলে নিচু হয়ে বসুন — কখনো শুয়ে পড়বেন না, ধাতব জিনিস এড়িয়ে চলুন' },
    { id: 'wait-30', phase: 'during',
      textEn: 'Wait 30 minutes after the last thunder before going out', textBn: 'শেষ বজ্রপাতের পর ৩০ মিনিট অপেক্ষা করে বাইরে যান' },
    { id: 'power-lines', phase: 'after',
      textEn: 'Stay away from fallen power lines and call 999', textBn: 'ছেঁড়া বিদ্যুতের তার থেকে দূরে থাকুন, ৯৯৯-এ ফোন করুন' },
    { id: 'check-roof', phase: 'after',
      textEn: 'Check the roof and walls for damage before re-entering', textBn: 'ঘরে ঢোকার আগে ছাদ ও দেয়ালের ক্ষতি দেখে নিন' },
    { id: 'help-neighbours', phase: 'after',
      textEn: 'Help neighbours, especially the elderly and children', textBn: 'প্রতিবেশীদের সাহায্য করুন, বিশেষ করে বয়স্ক ও শিশুদের' },
    { id: 'report-damage', phase: 'after',
      textEn: 'Report damage to local authorities', textBn: 'ক্ষয়ক্ষতির কথা স্থানীয় কর্তৃপক্ষকে জানান' },
  ];

  // ---------- learn: how it forms (5 steps) ----------
  var FORMATION = [
    { textEn: 'The land heats up: in March–May the sun heats the land of Bangladesh and West Bengal until it is hottest.',
      textBn: 'মাটি গরম হয়: মার্চ–মে মাসে সূর্যের তাপে বাংলাদেশ ও পশ্চিমবঙ্গের ভূমি সবচেয়ে বেশি গরম হয়।' },
    { textEn: 'Dry westerly winds blow in from the northwest, over the Chhotanagpur plateau.',
      textBn: 'উত্তর-পশ্চিম দিক থেকে শুষ্ক পশ্চিমা বাতাস আসে, ছোটনাগপুর মালভূমির ওপর দিয়ে।' },
    { textEn: 'Warm, moist air flows in from the Bay of Bengal in the south.',
      textBn: 'দক্ষিণে বঙ্গোপসাগর থেকে গরম, আর্দ্র বাতাস ঢোকে।' },
    { textEn: 'The two air masses collide and the moist air is forced up, building towering thunderclouds.',
      textBn: 'দুই বায়ুরাশি মুখোমুখি হয়, আর্দ্র বাতাস ওপরে উঠে বিশাল বজ্রমেঘ তৈরি করে।' },
    { textEn: 'The storm travels south-east across Bangladesh, bringing sudden gusts, lightning, hail and heavy rain.',
      textBn: 'ঝড়টি দক্ষিণ-পূর্ব দিকে বাংলাদেশের ওপর দিয়ে বয়ে যায়, সঙ্গে আনে হঠাৎ দমকা হাওয়া, বজ্রপাত, শিলাবৃষ্টি ও ভারী বৃষ্টি।' },
  ];

  // ---------- learn: 6 warning signs ----------
  var SIGNS = [
    { textEn: 'Dark, towering clouds building in the northwest',
      textBn: 'উত্তর-পশ্চিমে কালো, উঁচু মেঘ জমে ওঠা' },
    { textEn: 'A sudden drop in temperature after a hot, humid day',
      textBn: 'গরম ও ভ্যাপসা দিনের পর হঠাৎ তাপমাত্রা কমে যাওয়া' },
    { textEn: 'Wind that suddenly turns gusty or changes direction',
      textBn: 'হাওয়া হঠাৎ দমকা হওয়া বা দিক বদলে যাওয়া' },
    { textEn: 'Distant thunder, or lightning with no rain yet',
      textBn: 'দূরের বজ্রধ্বনি, বা বৃষ্টি ছাড়াই বিদ্যুৎ চমকানো' },
    { textEn: 'A dark, dust-filled sky in the afternoon or evening',
      textBn: 'বিকেল বা সন্ধ্যায় ধুলো-ভরা কালো আকাশ' },
    { textEn: 'Small hail, or a sudden chill in the air',
      textBn: 'ছোট শিলা পড়া, বা বাতাসে হঠাৎ ঠান্ডা ভাব' },
  ];

  // ---------- learn: wind-speed guide (a guide, not an official BMD scale) ----------
  var WIND_BANDS = [
    { id: 'light', min: 0, max: 39,
      labelEn: 'Light gust', labelBn: 'হালকা দমকা',
      descEn: 'Trees sway; loose paper flies.', descBn: 'গাছ দোলে; হালকা কাগজ উড়ে যায়।' },
    { id: 'moderate', min: 40, max: 59,
      labelEn: 'Moderate', labelBn: 'মাঝারি',
      descEn: 'Branches sway; loose items may move.', descBn: 'ডালপালা দোলে; ঢিলে জিনিস নড়তে পারে।' },
    { id: 'strong', min: 60, max: 79,
      labelEn: 'Strong — the usual BMD warning range', labelBn: 'প্রবল — BMD সাধারণত এই গতির সতর্কতা দেয়',
      descEn: 'Tin sheets and weak trees can come down.', descBn: 'টিনের চাল ও দুর্বল গাছ পড়ে যেতে পারে।' },
    { id: 'very-strong', min: 80, max: 99,
      labelEn: 'Very strong', labelBn: 'খুব প্রবল',
      descEn: 'Roofs and trees can be damaged.', descBn: 'ছাদ ও গাছের ক্ষতি হতে পারে।' },
    { id: 'severe', min: 100, max: 250,
      labelEn: 'Severe', labelBn: 'মারাত্মক',
      descEn: 'Severe damage possible; take cover at once.', descBn: 'মারাত্মক ক্ষতি হতে পারে; এখনই আশ্রয় নিন।' },
  ];

  // ---------- learn: 5 myths vs facts ----------
  var MYTHS = [
    { mythEn: 'Lightning never strikes the same place twice.', mythBn: 'একই জায়গায় দুবার বজ্রপাত হয় না।',
      factEn: 'False — tall buildings and trees are struck again and again.', factBn: 'ভুল — উঁচু ভবন ও গাছে বারবার বজ্রপাত হয়।' },
    { mythEn: 'Rubber tyres protect you from lightning in a car.', mythBn: 'গাড়িতে রাবারের টায়ার বজ্রপাত থেকে বাঁচায়।',
      factEn: 'False — it is the metal body of the car that keeps you safe, not the tyres. Stay inside.', factBn: 'ভুল — টায়ার নয়, গাড়ির ধাতব বডিই আপনাকে নিরাপদ রাখে। ভেতরেই থাকুন।' },
    { mythEn: 'No rain means no lightning danger.', mythBn: 'বৃষ্টি না হলে বজ্রপাতের ভয় নেই।',
      factEn: 'False — lightning can strike up to 15 km away from the rain.', factBn: 'ভুল — বৃষ্টি থেকে ১৫ কিলোমিটার দূরেও বজ্রপাত হতে পারে।' },
    { mythEn: 'Kalboishakhi only hits villages.', mythBn: 'কালবৈশাখী শুধু গ্রামে হয়।',
      factEn: 'False — Dhaka and other cities are hit regularly.', factBn: 'ভুল — ঢাকাসহ শহরগুলোতেও নিয়মিত আঘাত হানে।' },
    { mythEn: 'Open the windows to equalise pressure in a tornado.', mythBn: 'টর্নেডোতে চাপ সমান করতে জানালা খুলে দিন।',
      factEn: 'False — opening windows does nothing. Take cover in the strongest part of the building, away from windows.', factBn: 'ভুল — জানালা খুলে কোনো লাভ নেই। জানালা থেকে দূরে, ভবনের সবচেয়ে মজবুত অংশে আশ্রয় নিন।' },
  ];

  // ---------- learn: 4 FAQs ----------
  var FAQS = [
    { qEn: 'In which months does Kalboishakhi strike?', qBn: 'কালবৈশাখী কোন মাসে হয়?',
      aEn: 'Mainly in the pre-monsoon months — March, April and May — when the land is hottest. April and May are the peak.',
      aBn: 'মূলত প্রাক-বর্ষা মাসে — মার্চ, এপ্রিল ও মে — যখন ভূমি সবচেয়ে গরম থাকে। এপ্রিল ও মে শীর্ষ মৌসুম।' },
    { qEn: 'How much warning do we get?', qBn: 'কত আগাম সতর্কতা পাওয়া যায়?',
      aEn: 'Often only minutes. Watch the northwest sky in the afternoon and evening, and follow BMD warnings — wind speeds of 60–80 km/h are typically warned.',
      aBn: 'অনেক সময় মাত্র কয়েক মিনিট। বিকেল ও সন্ধ্যায় উত্তর-পশ্চিমের আকাশের দিকে নজর রাখুন, BMD-র সতর্কবার্তা অনুসরণ করুন — সাধারণত ৬০–৮০ কিমি/ঘণ্টা গতির সতর্কতা দেওয়া হয়।' },
    { qEn: 'What should I do if I am on a boat?', qBn: 'নৌকায় থাকলে কী করব?',
      aEn: 'Head to shore at once and get to solid shelter. Never stay on open water during a storm.',
      aBn: 'তৎক্ষণাৎ তীরে যান ও শক্ত আশ্রয়ে উঠুন। ঝড়ের সময় খোলা পানিতে থাকবেন না।' },
    { qEn: 'How is a Kalboishakhi different from a cyclone?', qBn: 'কালবৈশাখী আর ঘূর্ণিঝড়ের পার্থক্য কী?',
      aEn: 'A Kalboishakhi is a local pre-monsoon thunderstorm system that lasts hours. A cyclone forms over the Bay of Bengal, lasts days, and brings storm surge — a wall of sea water pushed ashore.',
      aBn: 'কালবৈশাখী একটি স্থানীয় প্রাক-বর্ষা বজ্রঝড়, যা কয়েক ঘণ্টা স্থায়ী হয়। ঘূর্ণিঝড় বঙ্গোপসাগরে তৈরি হয়, কয়েক দিন স্থায়ী হয় এবং জলোচ্ছ্বাস আনে — সমুদ্রের পানির ঢেউ তীরে আছড়ে পড়ে।' },
  ];

  // ---------- quiz: 8 questions, drawn only from the verified facts ----------
  var QUIZ = [
    { qEn: 'What does "Kalboishakhi" mean?', qBn: '“কালবৈশাখী” শব্দের অর্থ কী?',
      optionsEn: ['Calamity of Baishakh', 'Rain of Asharh', 'Wind of winter', 'Storm of the sea'],
      optionsBn: ['বৈশাখের বিপদ', 'আষাঢ়ের বৃষ্টি', 'শীতের হাওয়া', 'সমুদ্রের ঝড়'],
      answer: 0,
      whyEn: 'Kalboishakhi means "calamity of Baishakh" — Baishakh is the Bengali month from mid-April to mid-May.',
      whyBn: 'কালবৈশাখী মানে “বৈশাখের বিপদ” — বৈশাখ বাংলা মাস, এপ্রিলের মাঝামাঝি থেকে মে মাসের মাঝামাঝি পর্যন্ত।' },
    { qEn: 'In which months do Kalboishakhi storms mainly strike?', qBn: 'কালবৈশাখী মূলত কোন মাসগুলোতে হয়?',
      optionsEn: ['June, July, August', 'November, December, January', 'March, April, May', 'All year equally'],
      optionsBn: ['জুন, জুলাই, আগস্ট', 'নভেম্বর, ডিসেম্বর, জানুয়ারি', 'মার্চ, এপ্রিল, মে', 'সারা বছর সমান'],
      answer: 2,
      whyEn: 'Kalboishakhi storms strike in the pre-monsoon months — March, April and May — when the land is hottest.',
      whyBn: 'কালবৈশাখী হয় প্রাক-বর্ষা মাসে — মার্চ, এপ্রিল ও মে — যখন ভূমি সবচেয়ে গরম থাকে।' },
    { qEn: 'Which two air masses meet to form a Kalboishakhi?', qBn: 'কোন দুটি বায়ুরাশি মিলে কালবৈশাখী তৈরি হয়?',
      optionsEn: ['Cold Himalayan air and hot desert air', 'Dry westerly winds and warm, moist air from the Bay of Bengal', 'Sea breeze and land breeze', 'Monsoon winds and trade winds'],
      optionsBn: ['হিমালয়ের ঠান্ডা বাতাস ও মরুভূমির গরম বাতাস', 'শুষ্ক পশ্চিমা বাতাস ও বঙ্গোপসাগরের গরম, আর্দ্র বাতাস', 'সমুদ্রের হাওয়া ও স্থলের হাওয়া', 'মৌসুমি বাতাস ও বাণিজ্য বাতাস'],
      answer: 1,
      whyEn: 'Kalboishakhi forms when dry westerly winds meet warm, moist air from the Bay of Bengal, throwing up towering thunderclouds.',
      whyBn: 'শুষ্ক পশ্চিমা বাতাস বঙ্গোপসাগরের গরম, আর্দ্র বাতাসের সঙ্গে মিলে বিশাল বজ্রমেঘ তৈরি করলে কালবৈশাখী হয়।' },
    { qEn: 'What wind speed does BMD typically warn of for a nor’wester?', qBn: 'নরওয়েস্টারের জন্য BMD সাধারণত কত গতির বাতাসের সতর্কতা দেয়?',
      optionsEn: ['20–30 km/h', '100–120 km/h', '200 km/h', '60–80 km/h'],
      optionsBn: ['২০–৩০ কিমি/ঘণ্টা', '১০০–১২০ কিমি/ঘণ্টা', '২০০ কিমি/ঘণ্টা', '৬০–৮০ কিমি/ঘণ্টা'],
      answer: 3,
      whyEn: 'BMD typically warns of 60–80 km/h winds for a nor’wester; severe storms have topped 160 km/h.',
      whyBn: 'BMD সাধারণত নরওয়েস্টারের জন্য ৬০–৮০ কিমি/ঘণ্টা গতির সতর্কতা দেয়; মারাত্মক ঝড়ে গতি ১৬০ কিমি/ঘণ্টা ছাড়িয়েছে।' },
    { qEn: 'About how many people died in the Daulatpur–Saturia tornado of 26 April 1989?', qBn: '১৯৮৯ সালের ২৬ এপ্রিল দৌলতপুর–সাটুরিয়া টর্নেডোতে প্রায় কতজন মারা যান?',
      optionsEn: ['About 130', 'About 1,300', 'About 13,000', 'About 30'],
      optionsBn: ['প্রায় ১৩০ জন', 'প্রায় ১,৩০০ জন', 'প্রায় ১৩,০০০ জন', 'প্রায় ৩০ জন'],
      answer: 1,
      whyEn: 'About 1,300 people were killed (WMO estimate), 12,000 injured and 80,000 left homeless — the deadliest tornado in recorded history.',
      whyBn: 'প্রায় ১,৩০০ জন নিহত (WMO-র হিসাব), ১২,০০০ জন আহত ও ৮০,০০০ জন গৃহহীন হন — নথিভুক্ত ইতিহাসের সবচেয়ে প্রাণঘাতী টর্নেডো।' },
    { qEn: 'In which year was lightning declared a natural disaster in Bangladesh?', qBn: 'কোন সালে বজ্রপাতকে বাংলাদেশে প্রাকৃতিক দুর্যোগ ঘোষণা করা হয়?',
      optionsEn: ['2016', '2006', '2020', '1996'],
      optionsBn: ['২০১৬', '২০০৬', '২০২০', '১৯৯৬'],
      answer: 0,
      whyEn: 'Lightning was declared a natural disaster in Bangladesh on 17 May 2016, after more than 80 people were killed by lightning in two days that May.',
      whyBn: '২০১৬ সালের ১৭ মে বজ্রপাতকে বাংলাদেশে প্রাকৃতিক দুর্যোগ ঘোষণা করা হয় — ওই মে মাসে মাত্র দুই দিনে ৮০ জনের বেশি মানুষ বজ্রপাতে মারা গিয়েছিলেন।' },
    { qEn: 'How long should you wait after the last thunder before going out?', qBn: 'শেষ বজ্রপাতের পর বাইরে যেতে কতক্ষণ অপেক্ষা করবেন?',
      optionsEn: ['5 minutes', '2 hours', '30 minutes', 'Until the rain stops'],
      optionsBn: ['৫ মিনিট', '২ ঘণ্টা', '৩০ মিনিট', 'বৃষ্টি না থামা পর্যন্ত'],
      answer: 2,
      whyEn: 'Wait 30 minutes after the last thunder before going out — lightning can still strike after the rain stops.',
      whyBn: 'শেষ বজ্রপাতের পর ৩০ মিনিট অপেক্ষা করুন — বৃষ্টি থামার পরও বজ্রপাত হতে পারে।' },
    { qEn: 'What is the safest place during a Kalboishakhi?', qBn: 'কালবৈশাখীর সময় সবচেয়ে নিরাপদ জায়গা কোনটি?',
      optionsEn: ['Under a large tree', 'In an open field', 'In a boat on the river', 'Inside a strong concrete building, away from windows'],
      optionsBn: ['একটি বড় গাছের নিচে', 'খোলা মাঠে', 'নদীতে নৌকায়', 'জানালা থেকে দূরে, মজবুত পাকা ভবনের ভেতরে'],
      answer: 3,
      whyEn: 'The safest place is inside a strong concrete building, away from windows. Never shelter under a tree or stay in an open field or on water.',
      whyBn: 'সবচেয়ে নিরাপদ জায়গা হলো জানালা থেকে দূরে, মজবুত পাকা ভবনের ভেতরে। কখনো গাছের নিচে, খোলা মাঠে বা পানিতে থাকবেন না।' },
  ];

  var I18N = {
    en: {
      langBtn: 'বাংলা',
      tagline: 'Kalboishakhi (nor’wester) safety for Bangladesh — what it is, how to spot one coming, and how to stay safe before, during and after the storm.',
      tabGuide: 'Guide', tabRisk: 'Risk Check', tabSafety: 'Safety', tabLearn: 'Learn', tabQuiz: 'Quiz', tabMine: 'My Storms',
      whatTitle: 'What is a Kalboishakhi?',
      seasonTitle: 'Kalboishakhi season in Bangladesh',
      seasonIn: 'In season — storms can strike now',
      seasonPeak: 'Peak season — April–May, storms most likely',
      seasonOff: 'Off-season — next season coming',
      seasonCountdown: 'days until the next season starts (15 March)',
      nextSeasonLabel: 'Next season:',
      seasonRange: 'Season: 15 March – 31 May. Peak: April–May.',
      guideFacts: 'Six verified facts',
      riskTitle: 'Check the risk right now',
      riskIntro: 'Tick what you see and hear around you. This is a guide based on warning signs, not a forecast — always check the BMD forecast too.',
      riskResult: 'Risk level',
      riskNone: 'Choose what you observe — the risk level will appear here.',
      levelLow: 'Low risk', levelModerate: 'Moderate risk', levelHigh: 'High risk', levelVeryHigh: 'Very high risk',
      riskScoreLabel: 'Score',
      lowAction: 'No strong signs right now. Stay alert to the sky in the afternoon and evening, and check the BMD forecast.',
      moderateAction: 'Some warning signs are present. Charge your phone, secure loose items, and be ready to move indoors quickly.',
      highAction: 'Strong signs of a storm. Go indoors now if you can. Stay away from windows and trees, and keep listening for thunder.',
      veryHighAction: 'A storm is very likely or already near. Get inside a strong concrete building at once. Stay away from windows, trees, water and power lines. Call 999 in an emergency.',
      riskBmd: 'Check the Bangladesh Meteorological Department (BMD) forecast — this check cannot replace it.',
      riskDisclaimer: 'A guide, not a forecast. Conditions can change in minutes.',
      riskClear: 'Clear all',
      safetyTitle: 'Safety checklist',
      safetyIntro: 'Tick each step as you do it. Your checklist is saved in this browser.',
      safetyProgress: 'done',
      phaseBefore: 'Before the storm', phaseDuring: 'During the storm', phaseAfter: 'After the storm',
      learnTitle: 'Learn about Kalboishakhi',
      formationTitle: 'How a Kalboishakhi forms',
      signsTitle: 'Six warning signs',
      windTitle: 'Wind-speed guide',
      windNote: 'A guide, not an official BMD scale. BMD typically warns of 60–80 km/h winds.',
      tornadoTitle: 'The 1989 Daulatpur–Saturia tornado',
      lightningTitle: 'Lightning in Bangladesh',
      mythsTitle: 'Myths vs facts',
      mythLabel: 'Myth', factLabel: 'Fact',
      faqTitle: 'Questions people ask',
      quizTitle: 'Test what you learned',
      quizScore: 'Score', bestScore: 'Best score',
      quizStart: 'Start quiz', quizNext: 'Next question',
      quizDone: 'Quiz done! Your score:', quizAgain: 'Play again',
      mineTitle: 'My storms',
      mineIntro: 'Log the storms you experience. Everything stays in this browser.',
      stormDate: 'Date', stormPlace: 'Place', stormWind: 'Wind estimate (km/h, optional)', stormHail: 'Hail fell', stormDamage: 'Damage', stormNotes: 'Notes (optional)',
      damageNone: 'None', damageMinor: 'Minor', damageMajor: 'Major',
      stormAdd: 'Add storm',
      stormEmpty: 'No storms logged yet — add one above.',
      statsStorms: 'Storms logged', statsHail: 'Hail storms', statsWorst: 'Worst wind',
      stormDel: 'Delete',
      exportBtn: 'Export JSON', importBtn: 'Import JSON', eraseBtn: 'Erase all',
      savedNote: 'Saved in this browser only.',
      erased: 'All data erased.',
      importOk: 'Imported.',
      importBad: 'That file is not a valid Kalboishakhi BD backup.',
      footer: 'General safety information, not an official forecast. For official warnings follow the Bangladesh Meteorological Department (BMD). In an emergency call 999. Facts verified Dec 2026.',
      stormDateError: 'Enter a real date (YYYY-MM-DD) that is not in the future.',
      stormPlaceError: 'Enter a place (1–60 characters).',
      stormWindError: 'Wind must be 0–250 km/h, or left blank.',
      stormNotesError: 'Notes must be 200 characters or fewer.',
    },
    bn: {
      langBtn: 'English',
      tagline: 'বাংলাদেশের জন্য কালবৈশাখী (নরওয়েস্টার) নিরাপত্তা নির্দেশিকা — এটি কী, কীভাবে আসছে বুঝবেন, আর ঝড়ের আগে, ঝড়ের সময় ও পরে কীভাবে নিরাপদ থাকবেন।',
      tabGuide: 'নির্দেশিকা', tabRisk: 'ঝুঁকি যাচাই', tabSafety: 'নিরাপত্তা', tabLearn: 'জানুন', tabQuiz: 'কুইজ', tabMine: 'আমার ঝড়',
      whatTitle: 'কালবৈশাখী কী?',
      seasonTitle: 'বাংলাদেশে কালবৈশাখীর মৌসুম',
      seasonIn: 'মৌসুম চলছে — এখন ঝড় হতে পারে',
      seasonPeak: 'শীর্ষ মৌসুম — এপ্রিল–মে, ঝড়ের সম্ভাবনা সবচেয়ে বেশি',
      seasonOff: 'মৌসুমের বাইরে — পরের মৌসুম আসছে',
      seasonCountdown: 'দিন বাকি পরের মৌসুম শুরু হতে (১৫ মার্চ)',
      nextSeasonLabel: 'পরের মৌসুম:',
      seasonRange: 'মৌসুম: ১৫ মার্চ – ৩১ মে। শীর্ষ: এপ্রিল–মে।',
      guideFacts: 'ছয়টি যাচাইকৃত তথ্য',
      riskTitle: 'এখনকার ঝুঁকি যাচাই করুন',
      riskIntro: 'আপনার চারপাশে যা দেখছেন ও শুনছেন, টিক দিন। এটি সতর্ক সংকেতের ভিত্তিতে একটি নির্দেশিকা, পূর্বাভাস নয় — BMD-র পূর্বাভাসও দেখে নিন।',
      riskResult: 'ঝুঁকির মাত্রা',
      riskNone: 'যা দেখছেন তা বেছে নিন — ঝুঁকির মাত্রা এখানে দেখাবে।',
      levelLow: 'কম ঝুঁকি', levelModerate: 'মাঝারি ঝুঁকি', levelHigh: 'বেশি ঝুঁকি', levelVeryHigh: 'খুব বেশি ঝুঁকি',
      riskScoreLabel: 'স্কোর',
      lowAction: 'এখন শক্ত কোনো লক্ষণ নেই। বিকেল ও সন্ধ্যায় আকাশের দিকে নজর রাখুন, আর BMD-র পূর্বাভাস দেখুন।',
      moderateAction: 'কিছু সতর্ক সংকেত আছে। ফোন চার্জ দিন, ঢিলে জিনিসপত্র বেঁধে রাখুন, আর দ্রুত ঘরে যাওয়ার প্রস্তুতি রাখুন।',
      highAction: 'ঝড়ের শক্ত লক্ষণ আছে। সম্ভব হলে এখনই ঘরে যান। জানালা ও গাছ থেকে দূরে থাকুন, বজ্রধ্বনি শুনতে থাকুন।',
      veryHighAction: 'ঝড় খুব সম্ভবত আসছে বা কাছেই আছে। এখনই মজবুত পাকা ভবনের ভেতরে যান। জানালা, গাছ, পানি ও বিদ্যুতের লাইন থেকে দূরে থাকুন। জরুরি অবস্থায় ৯৯৯-এ ফোন করুন।',
      riskBmd: 'বাংলাদেশ আবহাওয়া অধিদপ্তরের (BMD) পূর্বাভাস দেখুন — এই যাচাই তার বিকল্প নয়।',
      riskDisclaimer: 'এটি একটি নির্দেশিকা, পূর্বাভাস নয়। পরিস্থিতি কয়েক মিনিটে বদলে যেতে পারে।',
      riskClear: 'সব মুছুন',
      safetyTitle: 'নিরাপত্তার তালিকা',
      safetyIntro: 'যা করবেন, তাতে টিক দিন। আপনার তালিকা এই ব্রাউজারে সংরক্ষিত থাকে।',
      safetyProgress: 'টি করা হয়েছে',
      phaseBefore: 'ঝড়ের আগে', phaseDuring: 'ঝড়ের সময়', phaseAfter: 'ঝড়ের পর',
      learnTitle: 'কালবৈশাখী সম্পর্কে জানুন',
      formationTitle: 'কালবৈশাখী কীভাবে তৈরি হয়',
      signsTitle: 'ছয়টি সতর্ক সংকেত',
      windTitle: 'বাতাসের গতির নির্দেশিকা',
      windNote: 'এটি একটি নির্দেশিকা, BMD-র অফিসিয়াল স্কেল নয়। BMD সাধারণত ৬০–৮০ কিমি/ঘণ্টা গতির সতর্কতা দেয়।',
      tornadoTitle: '১৯৮৯ সালের দৌলতপুর–সাটুরিয়া টর্নেডো',
      lightningTitle: 'বাংলাদেশে বজ্রপাত',
      mythsTitle: 'ভুল ধারণা বনাম সত্য',
      mythLabel: 'ভুল ধারণা', factLabel: 'সত্য',
      faqTitle: 'মানুষ যা জিজ্ঞেস করে',
      quizTitle: 'যা শিখলেন, যাচাই করুন',
      quizScore: 'স্কোর', bestScore: 'সেরা স্কোর',
      quizStart: 'কুইজ শুরু করুন', quizNext: 'পরের প্রশ্ন',
      quizDone: 'কুইজ শেষ! আপনার স্কোর:', quizAgain: 'আবার খেলুন',
      mineTitle: 'আমার ঝড়',
      mineIntro: 'আপনি যে ঝড়গুলো দেখেছেন, তা লিখে রাখুন। সব তথ্য এই ব্রাউজারেই থাকে।',
      stormDate: 'তারিখ', stormPlace: 'স্থান', stormWind: 'বাতাসের আনুমানিক গতি (কিমি/ঘণ্টা, ঐচ্ছিক)', stormHail: 'শিলা পড়েছে', stormDamage: 'ক্ষতি', stormNotes: 'নোট (ঐচ্ছিক)',
      damageNone: 'কোনো ক্ষতি নেই', damageMinor: 'সামান্য', damageMajor: 'ব্যাপক',
      stormAdd: 'ঝড় যোগ করুন',
      stormEmpty: 'এখনো কোনো ঝড় লেখা হয়নি — ওপরে যোগ করুন।',
      statsStorms: 'মোট ঝড়', statsHail: 'শিলাবৃষ্টির ঝড়', statsWorst: 'সবচেয়ে বেশি বাতাস',
      stormDel: 'মুছুন',
      exportBtn: 'JSON এক্সপোর্ট', importBtn: 'JSON ইমপোর্ট', eraseBtn: 'সব মুছুন',
      savedNote: 'শুধু এই ব্রাউজারে সংরক্ষিত।',
      erased: 'সব তথ্য মুছে ফেলা হয়েছে।',
      importOk: 'ইমপোর্ট হয়েছে।',
      importBad: 'এই ফাইলটি Kalboishakhi BD-র বৈধ ব্যাকআপ নয়।',
      footer: 'সাধারণ নিরাপত্তা তথ্য — এটি অফিসিয়াল পূর্বাভাস নয়। অফিসিয়াল সতর্কবার্তার জন্য বাংলাদেশ আবহাওয়া অধিদপ্তর (BMD) অনুসরণ করুন। জরুরি অবস্থায় ৯৯৯-এ ফোন করুন। তথ্য যাচাই করা ডিসেম্বর ২০২৬।',
      stormDateError: 'একটি সত্যিকারের তারিখ দিন (YYYY-MM-DD), যা ভবিষ্যতের নয়।',
      stormPlaceError: 'একটি স্থান লিখুন (১–৬০ অক্ষর)।',
      stormWindError: 'বাতাসের গতি ০–২৫০ কিমি/ঘণ্টা হতে হবে, বা ফাঁকা রাখুন।',
      stormNotesError: 'নোট ২০০ অক্ষরের বেশি হওয়া যাবে না।',
    },
  };

  // ---------- pure helpers ----------
  var BN_DIGITS = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  function bnDigits(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN_DIGITS[d]; });
  }
  function fmtNum(n, lang) {
    var s = Number(n).toLocaleString('en-US');
    return lang === 'bn' ? bnDigits(s) : s;
  }
  function clampNum(n, min, max) {
    n = Number(n);
    if (!isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  // Season status for a date.
  // status: 'peak' (1 Apr-31 May), 'in' (15-31 Mar), 'off' (otherwise).
  // Off-season: daysUntil = whole days to the next 15 March.
  function seasonStatus(date) {
    var d = date instanceof Date ? date : new Date(date);
    var m = d.getMonth() + 1, day = d.getDate(), y = d.getFullYear();
    var today = new Date(y, m - 1, day);
    var inSeason = (m === 3 && day >= 15) || m === 4 || m === 5;
    if (inSeason) {
      var peak = m === 4 || m === 5;
      return { status: peak ? 'peak' : 'in', inSeason: true, peak: peak };
    }
    var next = new Date(y, 2, 15);
    if (next <= today) next = new Date(y + 1, 2, 15);
    var days = Math.round((next - today) / 86400000);
    return { status: 'off', inSeason: false, peak: false, daysUntil: days, nextStart: next };
  }

  // Risk score from a selections object { sky, wind, temp, thunder, hail, time }.
  // Unknown or missing values count 0. Levels: 0-4 low, 5-9 moderate, 10-15 high, 16+ very high.
  function assessRisk(sel) {
    var s = sel && typeof sel === 'object' ? sel : {};
    var score = 0, max = 0;
    RISK_GROUPS.forEach(function (g) {
      var w = 0;
      g.options.forEach(function (o) {
        if (o.value === s[g.id]) w = o.weight;
      });
      score += w;
    });
    RISK_GROUPS.forEach(function (g) {
      var m = 0;
      g.options.forEach(function (o) { if (o.weight > m) m = o.weight; });
      max += m;
    });
    var level = score <= 4 ? 'low' : score <= 9 ? 'moderate' : score <= 15 ? 'high' : 'veryhigh';
    return { score: score, max: max, level: level };
  }

  // Wind-speed band for a km/h value; null for invalid input.
  function windBand(kmh) {
    var v = Number(kmh);
    if (!isFinite(v) || v < 0) return null;
    for (var i = 0; i < WIND_BANDS.length; i++) {
      if (v >= WIND_BANDS[i].min && v <= WIND_BANDS[i].max) return WIND_BANDS[i].id;
    }
    return 'severe';
  }

  // Strict YYYY-MM-DD date validation; must be a real calendar date and not in the future.
  // `today` is a Date (defaults to now) so tests can pin it.
  function validateStormDate(str, today) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return { ok: false, reason: 'format' };
    var y = Number(str.slice(0, 4)), m = Number(str.slice(5, 7)), day = Number(str.slice(8, 10));
    if (m < 1 || m > 12 || day < 1 || day > 31) return { ok: false, reason: 'range' };
    var d = new Date(y, m - 1, day);
    if (d.getFullYear() !== y || d.getMonth() !== m - 1 || d.getDate() !== day) {
      return { ok: false, reason: 'invalid' };
    }
    var now = today instanceof Date ? today : new Date();
    var todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (d > todayMid) return { ok: false, reason: 'future' };
    return { ok: true };
  }

  // One storm log entry. wind may be null (unknown). hail is boolean.
  function validStorm(s, today) {
    if (!s || typeof s !== 'object') return false;
    if (typeof s.id !== 'string' || !s.id) return false;
    if (validateStormDate(s.date, today).ok !== true) return false;
    if (typeof s.place !== 'string' || s.place.trim().length < 1 || s.place.trim().length > 60) return false;
    if (s.wind !== null && s.wind !== undefined) {
      if (typeof s.wind !== 'number' || !isFinite(s.wind) || s.wind < 0 || s.wind > 250) return false;
    }
    if (typeof s.hail !== 'boolean') return false;
    if (['none', 'minor', 'major'].indexOf(s.damage) === -1) return false;
    if (s.notes !== undefined && s.notes !== null) {
      if (typeof s.notes !== 'string' || s.notes.length > 200) return false;
    }
    return true;
  }

  function stormStats(storms) {
    var list = Array.isArray(storms) ? storms : [];
    var hail = 0, worst = null;
    list.forEach(function (s) {
      if (s.hail) hail++;
      if (typeof s.wind === 'number' && (worst === null || s.wind > worst)) worst = s.wind;
    });
    return { count: list.length, hail: hail, worstWind: worst };
  }

  function scoreQuiz(answers) {
    var score = 0;
    QUIZ.forEach(function (q, i) {
      if (answers[i] === q.answer) score++;
    });
    return score;
  }

  function buildBackup(state, exportedAt) {
    return {
      app: 'kalboishakhi-bd', version: 1,
      exportedAt: exportedAt || new Date().toISOString(),
      lang: state.lang === 'bn' ? 'bn' : 'en',
      risk: state.risk || {},
      checklist: Array.isArray(state.checklist) ? state.checklist : [],
      storms: Array.isArray(state.storms) ? state.storms : [],
      quizBest: typeof state.quizBest === 'number' ? state.quizBest : 0,
    };
  }

  function validateBackup(obj, today) {
    if (!obj || typeof obj !== 'object' || obj.app !== 'kalboishakhi-bd') return false;
    if (obj.lang !== undefined && obj.lang !== 'en' && obj.lang !== 'bn') return false;
    if (obj.risk !== undefined && (typeof obj.risk !== 'object' || obj.risk === null)) return false;
    if (obj.checklist !== undefined) {
      if (!Array.isArray(obj.checklist)) return false;
      var ids = {};
      CHECKLIST.forEach(function (c) { ids[c.id] = true; });
      for (var i = 0; i < obj.checklist.length; i++) {
        if (typeof obj.checklist[i] !== 'string' || !ids[obj.checklist[i]]) return false;
      }
    }
    if (obj.storms !== undefined) {
      if (!Array.isArray(obj.storms)) return false;
      for (var j = 0; j < obj.storms.length; j++) {
        if (!validStorm(obj.storms[j], today)) return false;
      }
    }
    if (obj.quizBest !== undefined) {
      if (typeof obj.quizBest !== 'number' || obj.quizBest < 0 || obj.quizBest > QUIZ.length) return false;
    }
    return true;
  }

  window.KalboishakhiData = {
    FACTS: FACTS, RISK_GROUPS: RISK_GROUPS, CHECKLIST: CHECKLIST,
    FORMATION: FORMATION, SIGNS: SIGNS, WIND_BANDS: WIND_BANDS,
    MYTHS: MYTHS, FAQS: FAQS, QUIZ: QUIZ, I18N: I18N,
    bnDigits: bnDigits, fmtNum: fmtNum, clampNum: clampNum,
    seasonStatus: seasonStatus, assessRisk: assessRisk, windBand: windBand,
    validateStormDate: validateStormDate, validStorm: validStorm,
    stormStats: stormStats, scoreQuiz: scoreQuiz,
    buildBackup: buildBackup, validateBackup: validateBackup,
  };
})();
