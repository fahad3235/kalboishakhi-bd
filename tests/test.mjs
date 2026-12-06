// Unit tests for Kalboishakhi BD. Run: node tests/test.mjs
// Exits 0 only if all pass.
// data.js is a classic browser script (file:// cannot load ES modules),
// so load it in a vm context with a fake window.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'data.js'), 'utf8'),
  ctx);
const { FACTS, RISK_GROUPS, CHECKLIST, FORMATION, SIGNS, WIND_BANDS,
  MYTHS, FAQS, QUIZ, I18N,
  bnDigits, fmtNum, clampNum, seasonStatus, assessRisk, windBand,
  validateStormDate, validStorm, stormStats, scoreQuiz,
  buildBackup, validateBackup } = ctx.window.KalboishakhiData;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

// FACTS (verified 2026-12-06, see README Sources)
check('FACTS: season 15 Mar-31 May, peak Apr-May',
  FACTS.seasonStartMonth === 3 && FACTS.seasonStartDay === 15
  && FACTS.seasonEndMonth === 5 && FACTS.seasonEndDay === 31
  && FACTS.peakStartMonth === 4 && FACTS.peakEndMonth === 5);
check('FACTS: BMD warns 60-80 km/h; severe topped 160; usual severe 113-130, often over 162',
  FACTS.bmdWarnMin === 60 && FACTS.bmdWarnMax === 80 && FACTS.severeTopKmh === 160
  && FACTS.usualSevereMin === 113 && FACTS.usualSevereMax === 130 && FACTS.oftenOverKmh === 162);
check('FACTS: 1989 tornado 26 Apr, ~1,300 dead, 12,000 injured, 80,000 homeless, 80 km path, 1.5 km wide, F3',
  FACTS.tornadoYear === 1989 && FACTS.tornadoMonth === 4 && FACTS.tornadoDay === 26
  && FACTS.tornadoDeaths === 1300 && FACTS.tornadoInjured === 12000
  && FACTS.tornadoHomeless === 80000 && FACTS.tornadoPathKm === 80
  && FACTS.tornadoWidthKm === 1.5 && FACTS.tornadoRating === 'F3');
check('FACTS: lightning declared 17 May 2016; 80+ killed in two days; 3,600+ since 2015; ~300/yr; ~6 tornadoes/yr; 15 km strike; 30 min wait; 999',
  FACTS.lightningDeclaredYear === 2016 && FACTS.lightningDeclaredMonth === 5
  && FACTS.lightningDeclaredDay === 17 && FACTS.lightningTwoDayDeaths === 80
  && FACTS.lightningSince2015 === 3600 && FACTS.lightningPerYear === 300
  && FACTS.tornadoesPerYear === 6 && FACTS.lightningStrikeKm === 15
  && FACTS.waitMinutes === 30 && FACTS.emergencyNumber === '999');

// seasonStatus with fixed dates
check('season: 20 Apr 2026 peak',
  JSON.stringify(seasonStatus(new Date(2026, 3, 20))) === JSON.stringify({ status: 'peak', inSeason: true, peak: true }));
check('season: 20 Mar 2026 in season, not peak',
  JSON.stringify(seasonStatus(new Date(2026, 2, 20))) === JSON.stringify({ status: 'in', inSeason: true, peak: false }));
check('season: 15 Mar 2026 first in-season day',
  seasonStatus(new Date(2026, 2, 15)).status === 'in');
check('season: 31 May 2026 still peak; 1 Apr 2026 peak',
  seasonStatus(new Date(2026, 4, 31)).status === 'peak'
  && seasonStatus(new Date(2026, 3, 1)).status === 'peak');
check('season: 6 Dec 2026 off-season, 99 days to 15 Mar 2027',
  seasonStatus(new Date(2026, 11, 6)).status === 'off'
  && seasonStatus(new Date(2026, 11, 6)).daysUntil === 99);
check('season: 1 Jun 2026 off-season, 287 days to next season',
  seasonStatus(new Date(2026, 5, 1)).status === 'off'
  && seasonStatus(new Date(2026, 5, 1)).daysUntil === 287);
check('season: 14 Mar 2026 off-season, 1 day to season start',
  seasonStatus(new Date(2026, 2, 14)).status === 'off'
  && seasonStatus(new Date(2026, 2, 14)).daysUntil === 1);
check('season: 1 Jan 2027 off-season, 73 days to 15 Mar 2027',
  seasonStatus(new Date(2027, 0, 1)).status === 'off'
  && seasonStatus(new Date(2027, 0, 1)).daysUntil === 73);

// RISK_GROUPS structure
check('RISK_GROUPS: 6 groups, option counts 3/3/3/3/2/2, weights sum max 28',
  RISK_GROUPS.length === 6
  && RISK_GROUPS.map((g) => g.options.length).join(',') === '3,3,3,3,2,2'
  && RISK_GROUPS.every((g) => g.labelEn && g.labelBn
    && g.options.every((o) => typeof o.weight === 'number' && o.textEn && o.textBn))
  && assessRisk({ sky: 'towering', wind: 'gusting', temp: 'drop', thunder: 'close', hail: 'yes', time: 'afternoon' }).max === 28);

// assessRisk levels + boundaries
check('assess: empty -> low, score 0',
  assessRisk({}).level === 'low' && assessRisk({}).score === 0);
check('assess: all calm defaults -> low, score 0',
  assessRisk({ sky: 'clear', wind: 'calm', temp: 'normal', thunder: 'none', hail: 'no', time: 'morning' }).score === 0);
check('assess: boundary 4 -> low (cloudy 2 + breezy 1 + hot-humid 1)',
  assessRisk({ sky: 'cloudy', wind: 'breezy', temp: 'hot-humid' }).score === 4
  && assessRisk({ sky: 'cloudy', wind: 'breezy', temp: 'hot-humid' }).level === 'low');
check('assess: boundary 5 -> moderate (cloudy 2 + distant thunder 3)',
  assessRisk({ sky: 'cloudy', thunder: 'distant' }).score === 5
  && assessRisk({ sky: 'cloudy', thunder: 'distant' }).level === 'moderate');
check('assess: boundary 9 -> moderate (towering 6 + distant 3)',
  assessRisk({ sky: 'towering', thunder: 'distant' }).score === 9
  && assessRisk({ sky: 'towering', thunder: 'distant' }).level === 'moderate');
check('assess: boundary 10 -> high (towering 6 + sudden temp drop 4)',
  assessRisk({ sky: 'towering', temp: 'drop' }).score === 10
  && assessRisk({ sky: 'towering', temp: 'drop' }).level === 'high');
check('assess: boundary 15 -> high (towering 6 + gusting 5 + drop 4)',
  assessRisk({ sky: 'towering', wind: 'gusting', temp: 'drop' }).score === 15
  && assessRisk({ sky: 'towering', wind: 'gusting', temp: 'drop' }).level === 'high');
check('assess: boundary 16 -> very high (towering 6 + breezy 1 + drop 4 + distant 3 + afternoon 2)',
  assessRisk({ sky: 'towering', wind: 'breezy', temp: 'drop', thunder: 'distant', time: 'afternoon' }).score === 16
  && assessRisk({ sky: 'towering', wind: 'breezy', temp: 'drop', thunder: 'distant', time: 'afternoon' }).level === 'veryhigh');
check('assess: all worst -> very high, score 28',
  assessRisk({ sky: 'towering', wind: 'gusting', temp: 'drop', thunder: 'close', hail: 'yes', time: 'afternoon' }).score === 28
  && assessRisk({ sky: 'towering', wind: 'gusting', temp: 'drop', thunder: 'close', hail: 'yes', time: 'afternoon' }).level === 'veryhigh');
check('assess: unknown values ignored, null input -> low 0',
  assessRisk({ sky: 'purple', wind: 'gusting' }).score === 5
  && assessRisk(null).score === 0 && assessRisk(null).level === 'low');

// windBand boundaries
check('windBand: 0/39 -> light; 40/59 -> moderate; 60/79 -> strong; 80/99 -> very-strong; 100/160/250 -> severe',
  windBand(0) === 'light' && windBand(39) === 'light'
  && windBand(40) === 'moderate' && windBand(59) === 'moderate'
  && windBand(60) === 'strong' && windBand(79) === 'strong'
  && windBand(80) === 'very-strong' && windBand(99) === 'very-strong'
  && windBand(100) === 'severe' && windBand(160) === 'severe' && windBand(250) === 'severe');
check('windBand: invalid -> null (NaN, -5, "abc")',
  windBand(NaN) === null && windBand(-5) === null && windBand('abc') === null);
check('WIND_BANDS: 5 bands, contiguous 0-250, strong band is 60-79 (BMD warning range)',
  WIND_BANDS.length === 5
  && WIND_BANDS[0].min === 0 && WIND_BANDS[4].max === 250
  && WIND_BANDS.every((b, i) => i === 0 || b.min === WIND_BANDS[i - 1].max + 1)
  && WIND_BANDS.find((b) => b.id === 'strong').min === 60
  && WIND_BANDS.find((b) => b.id === 'strong').max === 79);

// validateStormDate (today pinned to 6 Dec 2026)
const TODAY = new Date(2026, 11, 6);
check('date: 2026-04-26 ok; today 2026-12-06 ok',
  validateStormDate('2026-04-26', TODAY).ok === true
  && validateStormDate('2026-12-06', TODAY).ok === true);
check('date: future 2027-01-01 rejected as future',
  validateStormDate('2027-01-01', TODAY).ok === false
  && validateStormDate('2027-01-01', TODAY).reason === 'future');
check('date: 2026-13-01 rejected (month range); 2026-02-30 rejected (not a real date)',
  validateStormDate('2026-13-01', TODAY).ok === false
  && validateStormDate('2026-02-30', TODAY).ok === false);
check('date: wrong formats rejected (26/04/2026, 2026-4-6, empty, null)',
  validateStormDate('26/04/2026', TODAY).ok === false
  && validateStormDate('2026-4-6', TODAY).ok === false
  && validateStormDate('', TODAY).ok === false
  && validateStormDate(null, TODAY).ok === false);

// validStorm
const GOOD = { id: 's1', date: '2026-04-26', place: 'Saturia', wind: 120, hail: true, damage: 'major', notes: 'Roof tin flew off.' };
check('validStorm: good entry passes (incl. wind null, notes omitted)',
  validStorm(GOOD, TODAY) === true
  && validStorm({ id: 's2', date: '2026-05-01', place: 'Dhaka', wind: null, hail: false, damage: 'none' }, TODAY) === true);
check('validStorm: bad date / future date fail',
  validStorm({ ...GOOD, date: '2026-02-30' }, TODAY) === false
  && validStorm({ ...GOOD, date: '2027-01-01' }, TODAY) === false);
check('validStorm: place empty / 61 chars fail; wind 251 / -1 fail; damage "huge" fail; notes 201 chars fail; hail "yes" (string) fail',
  validStorm({ ...GOOD, place: '' }, TODAY) === false
  && validStorm({ ...GOOD, place: 'x'.repeat(61) }, TODAY) === false
  && validStorm({ ...GOOD, wind: 251 }, TODAY) === false
  && validStorm({ ...GOOD, wind: -1 }, TODAY) === false
  && validStorm({ ...GOOD, damage: 'huge' }, TODAY) === false
  && validStorm({ ...GOOD, notes: 'x'.repeat(201) }, TODAY) === false
  && validStorm({ ...GOOD, hail: 'yes' }, TODAY) === false);

// stormStats
check('stormStats: count 3, hail 2, worst wind 120; empty -> count 0, worst null',
  JSON.stringify(stormStats([GOOD, { ...GOOD, id: 's2', wind: 70, hail: false }, { ...GOOD, id: 's3', wind: null, hail: true }]))
    === JSON.stringify({ count: 3, hail: 2, worstWind: 120 })
  && JSON.stringify(stormStats([])) === JSON.stringify({ count: 0, hail: 0, worstWind: null }));

// CHECKLIST / FORMATION / SIGNS / MYTHS / FAQS
check('CHECKLIST: 15 items, phases 5 before / 6 during / 4 after, unique ids, bilingual, includes wait-30 + call 999',
  CHECKLIST.length === 15
  && CHECKLIST.filter((c) => c.phase === 'before').length === 5
  && CHECKLIST.filter((c) => c.phase === 'during').length === 6
  && CHECKLIST.filter((c) => c.phase === 'after').length === 4
  && new Set(CHECKLIST.map((c) => c.id)).size === 15
  && CHECKLIST.every((c) => c.textEn && c.textBn)
  && CHECKLIST.some((c) => c.id === 'wait-30')
  && CHECKLIST.some((c) => c.id === 'power-lines' && c.textEn.includes('999')));
check('FORMATION: 5 steps, bilingual, mentions Bay of Bengal + Chhotanagpur + south-east',
  FORMATION.length === 5 && FORMATION.every((s) => s.textEn && s.textBn)
  && FORMATION.some((s) => s.textEn.includes('Bay of Bengal'))
  && FORMATION.some((s) => s.textEn.includes('Chhotanagpur'))
  && FORMATION.some((s) => s.textEn.includes('south-east')));
check('SIGNS: 6 warning signs, bilingual, includes NW clouds + temp drop + hail',
  SIGNS.length === 6 && SIGNS.every((s) => s.textEn && s.textBn)
  && SIGNS.some((s) => s.textEn.includes('northwest'))
  && SIGNS.some((s) => s.textEn.includes('temperature'))
  && SIGNS.some((s) => s.textEn.includes('hail')));
check('MYTHS: 5 myths, bilingual myth + fact, covers twice / tyres / no rain / villages / windows',
  MYTHS.length === 5 && MYTHS.every((m) => m.mythEn && m.mythBn && m.factEn && m.factBn)
  && MYTHS.some((m) => m.mythEn.includes('twice'))
  && MYTHS.some((m) => m.mythEn.includes('tyres'))
  && MYTHS.some((m) => m.mythEn.includes('No rain'))
  && MYTHS.some((m) => m.mythEn.includes('villages'))
  && MYTHS.some((m) => m.mythEn.includes('windows')));
check('FAQS: 4 FAQs, bilingual, covers months / warning / boat / cyclone',
  FAQS.length === 4 && FAQS.every((f) => f.qEn && f.qBn && f.aEn && f.aBn)
  && FAQS.some((f) => f.qEn.includes('months'))
  && FAQS.some((f) => f.qEn.includes('warning'))
  && FAQS.some((f) => f.qEn.includes('boat'))
  && FAQS.some((f) => f.qEn.includes('cyclone')));

// QUIZ
check('QUIZ: 8 questions, 4 options each, valid answer index, bilingual Q + options + why',
  QUIZ.length === 8
  && QUIZ.every((q) => q.optionsEn.length === 4 && q.optionsBn.length === 4
    && q.answer >= 0 && q.answer < 4 && q.qEn && q.qBn && q.whyEn && q.whyBn));
check('QUIZ: answers are the verified facts (calamity of Baishakh; Mar-Apr-May; dry westerly + Bay of Bengal; 60-80; 1,300; 2016; 30 min; concrete building)',
  QUIZ[0].optionsEn[QUIZ[0].answer].includes('Calamity of Baishakh')
  && QUIZ[1].optionsEn[QUIZ[1].answer].includes('March, April, May')
  && QUIZ[2].optionsEn[QUIZ[2].answer].includes('Bay of Bengal')
  && QUIZ[3].optionsEn[QUIZ[3].answer].includes('60–80 km/h')
  && QUIZ[4].optionsEn[QUIZ[4].answer].includes('1,300')
  && QUIZ[5].optionsEn[QUIZ[5].answer] === '2016'
  && QUIZ[6].optionsEn[QUIZ[6].answer].includes('30 minutes')
  && QUIZ[7].optionsEn[QUIZ[7].answer].includes('concrete building'));
check('QUIZ: answer indices are varied, not all the same position',
  new Set(QUIZ.map((q) => q.answer)).size >= 3);
check('scoreQuiz: all correct -> 8; all wrong -> 0; half -> 4',
  scoreQuiz(QUIZ.map((q) => q.answer)) === 8
  && scoreQuiz(QUIZ.map(() => 99)) === 0
  && scoreQuiz(QUIZ.map((q, i) => (i < 4 ? q.answer : 99))) === 4);

// helpers
check('clampNum: NaN -> min, below -> min, above -> max',
  clampNum(NaN, 1, 150) === 1 && clampNum(0, 1, 150) === 1 && clampNum(200, 1, 150) === 150);
check('bnDigits: 2026 -> ২০২৬, 160 -> ১৬০, 60–80 -> ৬০–৮০',
  bnDigits('2026') === '২০২৬' && bnDigits('160') === '১৬০' && bnDigits('60–80') === '৬০–৮০');
check('fmtNum: 1300 en -> "1,300"; bn -> "১,৩০০"',
  fmtNum(1300, 'en') === '1,300' && fmtNum(1300, 'bn') === '১,৩০০');

// backup validation + build
check('buildBackup + validateBackup: round-trip passes, app field correct',
  (() => {
    const b = buildBackup({ lang: 'bn', risk: { sky: 'towering' }, checklist: ['charge-phone'], storms: [GOOD], quizBest: 5 }, '2026-12-06T00:00:00.000Z');
    return b.app === 'kalboishakhi-bd' && b.lang === 'bn' && validateBackup(b, TODAY) === true;
  })());
check('validateBackup: wrong app / bad lang / bad checklist id / invalid storm / quizBest 9 fail',
  validateBackup({ app: 'cholera-bd' }, TODAY) === false
  && validateBackup({ app: 'kalboishakhi-bd', lang: 'fr' }, TODAY) === false
  && validateBackup({ app: 'kalboishakhi-bd', checklist: ['nope'] }, TODAY) === false
  && validateBackup({ app: 'kalboishakhi-bd', storms: [{ ...GOOD, date: '2027-01-01' }] }, TODAY) === false
  && validateBackup({ app: 'kalboishakhi-bd', quizBest: 9 }, TODAY) === false
  && validateBackup(null, TODAY) === false
  && validateBackup({}, TODAY) === false);

// i18n completeness
check('I18N: en and bn both present, same keys, no empty strings',
  Object.keys(I18N.en).length > 60
  && Object.keys(I18N.en).length === Object.keys(I18N.bn).length
  && Object.keys(I18N.en).every((k) => typeof I18N.bn[k] === 'string' && I18N.bn[k].length > 0
    && typeof I18N.en[k] === 'string' && I18N.en[k].length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
