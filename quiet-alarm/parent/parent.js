// Parent page. Reads the family's backup row and explains one day. It never writes anything.
{
const API = 'https://script.google.com/macros/s/AKfycbzYNWHqvkTvAgiKm_v8eZE6M9cSEDuzJpc9mBzAxOXsggHUKk4YaZAQYRXJafQsjexBgw/exec', KEY = 'quiet-alarm-parent';
const el = document.querySelector('#p'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const add = (s, n) => { const [y, m, d] = s.split('-'); return ymd(new Date(y, m - 1, +d + n)) };
const nice = s => { const [, m, d] = s.split('-'); return +d + '.' + +m };
const wday = s => { const [y, m, d] = s.split('-'); return 'יום ' + ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][new Date(y, m - 1, d).getDay()] };
const avg = a => a.reduce((m, v) => m + v, 0) / a.length;
const LOUD = { 1: 'בכלל לא', 3: 'קצת', 5: 'בינוני', 7: 'הרבה', 9: 'ממש הרבה' }, MOOD = ['ממש לא טוב', 'לא משהו', 'ככה ככה', 'טוב', 'מעולה'], HARD = { 1: 'קל', 3: 'די קל', 5: 'בינוני', 7: 'קשה', 9: 'ממש קשה' };

/* One day -> what happened, what it may mean, and at most one thing to do. Plain rules, no AI and no diagnosis. */
const read = (s, D, t) => {
  const days = s.days || {}, d = days[D] || {}, name = s.al?.n || 'הפעמון', fix = t => String(t).replaceAll('{A}', name).replace('צפצף', 'צלצל').replace('עובדה או אזעקה', 'עובדה או פעמון');
  const on = (k, x = D) => (s[k] || []).filter(e => e.d === x), log = on('log'), climbs = on('climbs'), sos = on('sos'), week = on('weeks').at(-1);
  const step = id => fix((s.ladder || []).find(l => l.id === id)?.x || STEPS.find(q => q[0] === id)?.[1] || 'אתגר שהוסר');
  const last = (n, k) => [...Array(n)].map((_, i) => days[add(D, -i - 1)]?.[k]).filter(v => v != null);
  const R = { red: [], did: log.map(l => fix(l.x)), mean: [], act: null, gifts: (s.prizes || []).filter(p => p.got === D).map(p => p.x) };
  const when = x => x === D ? '' : `ב-${nice(x)} `;

  // Things that must not wait. Looks a week back, so that a missed day is not missed.
  for (let i = 0; i < 7; i++) {
    const x = add(D, -i), w = on('weeks', x).at(-1);
    if (w?.safe === 1 && !R.red.some(r => r[0] === 1)) R.red.push([1, `${when(x)}הוא סימן שהיו לו השבוע מחשבות לפגוע בעצמו`, ['מדברים איתו עוד היום, לבד ובשקט. מותר לשאול ישר: "לפעמים ילדים שקשה להם חושבים לפגוע בעצמם. זה קורה גם לך?" השאלה לא מכניסה לו רעיון לראש.', 'מקשיבים, לא כועסים ולא מבטיחים לשמור בסוד. פונים עוד היום לרופא או לאיש מקצוע בבריאות הנפש.', 'אם הוא חושב על זה עכשיו, או שיש לו תוכנית: לא משאירים אותו לבד, מרחיקים דברים מסוכנים, ומתקשרים ל-101 או נוסעים למיון. ער"ן, גם להורים: 1201. הבטיחות שלו חשובה יותר מלשמור את הדף הזה בסוד.']]);
    if (w?.safe === 2 && !R.red.length) R.red.push([2, `${when(x)}הוא העדיף לא לענות אם היו לו מחשבות לפגוע בעצמו`, ['זה לא אומר שהיו. כדאי לשאול אותו בשקט ובלי לחץ, עוד היום: "יש משהו שמכביד עליך לאחרונה? אפשר לספר לי הכול, ואני לא אכעס."', 'אם הוא אומר שכן, פונים עוד היום לאיש מקצוע. בסכנה מיידית: 101.']]);
    if (days[x]?.eat === 2 && !R.red.some(r => r[0] === 3)) R.red.push([3, `${when(x)}הוא סימן שהיה ממש קשה או כואב לאכול או לשתות`, ['שואלים אותו איך היה לאכול ולשתות לאחרונה ואם משהו כאב, ומתקשרים לרופא הילדים.', 'אם הוא לא מצליח לשתות או לבלוע, או שקשה לו לנשום: 101 או מיון.']]);
  }

  const has = Object.keys(d).length || log.length;
  if (!has) {
    let gap = 0; while (gap < 30 && !days[add(D, -gap)]) gap++; if (!Object.keys(days).some(x => x < D)) gap = -1; // nothing before this day
    R.head = R.red.length ? 'יש משהו שצריך תשומת לב' : D === t ? 'הוא עוד לא נכנס היום' : 'לא היה אימון ביום הזה'; R.mean.push(gap < 0 ? 'עוד אין מה לסכם. הסיכום יתחיל אחרי האימון הראשון שלו.' : gap >= 3 ? 'עברו כמה ימים בלי אימון. זה קורה, ולא מוחק את מה שכבר הצליח.' : 'יום בלי אימון הוא חלק רגיל מהדרך.');
    R.act = gap >= 3 ? { t: 'הזמנה אחת קצרה, בלי לחץ', say: 'בא לך שנעשה יחד תרגיל אחד קצר?', no: 'לא להזכיר שוב ושוב, ולא לקחת משהו בגלל שלא התאמן.' } : { none: 1 };
    return R;
  }

  /* what it may mean */
  const L = last(14, 'loud').slice(0, 7);
  let noisy = 0;
  if (d.loud != null) {
    if (L.length < 3) R.mean.push('עוד מוקדם להשוות לימים אחרים. צריך לפחות שלושה ימים קודמים עם סימון.');
    else { const g = d.loud - avg(L); noisy = g >= 1.5; R.mean.push(g <= -1.5 ? 'הפעמון הפריע לו פחות מהרגיל בתקופה האחרונה.' : noisy ? 'הפעמון הפריע לו יותר מהרגיל. יום אחד כזה לא אומר שיש נסיגה. מסתכלים על כמה ימים ביחד.' : 'הפעמון הפריע לו בערך כמו בימים האחרונים.') }
  }
  const all = last(6, 'loud').concat(d.loud ?? []), low = [d.mood, ...last(6, 'mood')].filter(v => v != null);
  const brave = climbs.filter(c => c.kept < 2), tried = climbs.filter(c => c.kept === 2);
  const names = a => [...new Set(a.map(c => step(c.id)))].map(x => `"${x}"`).join(', ');
  if (brave.length) R.mean.push(`הוא התאמן על ${names(brave)}${brave.some(c => c.kept === 0) ? ' בלי להחזיק רוק, לנגב או לבדוק' : ', וחלק מהזמן בלי להחזיק רוק, לנגב או לבדוק'}. זה החלק החשוב ביותר באימון.`);
  if (tried.length) R.mean.push(`הוא ניסה את ${names(tried)}, והפעם לא הצליח בלי להחזיק, לנגב או לבדוק. עצם הניסיון הוא אימון, ואולי צריך שלב קל יותר.`);
  const wrong = climbs.find(c => c.real === 0 && c.fear !== 5 && FEARS[c.fear]); if (wrong) R.mean.push(`לפני האתגר הוא חשש: "${FEARS[wrong.fear]}". אחריו הוא סימן שזה לא קרה. מחוויות כאלה לומדים שלא חייבים להקשיב לפעמון.`);
  if (climbs.length && climbs.every(c => c.r1 >= c.r0)) R.mean.push('הקושי לא ירד במהלך האתגר, וזה תקין. המטרה היא להמשיך גם כשלא נעים, לא להירגע מיד.');
  if (d.talk) R.mean.push('הוא תרגל דיבור בקול, וזה בדיוק מה שקשה לו כשיש רוק בפה.');
  if (sos.length > 3) R.mean.push(`הוא לחץ ${sos.length} פעמים על "קשה לי עכשיו". אולי היה יום עמוס, ואולי הכלי הופך לדרך להירגע כל פעם. אם זה חוזר, כדאי לעודד אותו לנסות קודם לבד.`);
  else if (sos.length) R.mean.push('כשהיה לו קשה הוא ביקש כלי והמשיך הלאה.');
  if (d.mood != null && d.mood < 2 && (d.loud ?? 9) <= 3) R.mean.push('היום היה לו פחות טוב, אבל הפעמון כמעט לא הפריע. ייתכן שמשהו אחר מעסיק אותו.');
  if (d.eat === 1) R.mean.push('היה לו קצת קשה לאכול או לשתות.' + (last(9, 'eat').some(v => v > 0) ? ' זו לא הפעם הראשונה לאחרונה, ולכן כדאי לספר לרופא הילדים.' : ''));
  const prev = (s.weeks || []).filter(w => w.d < D).at(-1);
  if (week) R.mean.push(`סיכום שבועי: ${week.s} מתוך 20 (נמוך יותר = מפריע פחות)` + (prev ? `. בפעם הקודמת: ${prev.s}.` : '. זו הפעם הראשונה, ומכאן אפשר להשוות.'));
  if (!R.mean.length) R.mean.push('אין מספיק סימונים מהיום כדי להסיק משהו.');

  /* a professional: from the pattern, not from one day */
  const W = week || prev, pro = [];
  if (W && add(W.d, 14) >= D && W.s >= 10) pro.push(`בסיכום השבועי מ-${nice(W.d)} יצא ${W.s} מתוך 20, כלומר זה תופס אצלו הרבה מקום`);
  if (W && add(W.d, 14) >= D && W.a?.[4] >= 3) pro.push('הוא סימן שהוא נמנע מדברים כל יום או כמעט מהכול');
  if (all.length >= 4 && avg(all) >= 7) pro.push('הפעמון הפריע לו הרבה ברוב הימים האחרונים');
  if (low.length >= 4 && low.filter(v => v < 2).length >= low.length * .75) pro.push('ברוב הימים האחרונים הוא סימן שהיום לא היה טוב');
  R.pro = pro;

  /* one thing to do */
  const good = brave.length || log.some(l => /^(עניתי בקול$|דיברתי עם מישהו|בלעתי והמשכתי|לא ניגבתי|חיכיתי)/.test(l.x));
  const NO = 'לא להבטיח שוב ושוב "זה נקי" או "לא נכנס לך כלום". זה מרגיע לרגע, ואז השאלה חוזרת.';
  if (d.mood === 0 || d.loud >= 7) R.head = good ? 'יום לא קל, והוא התאמן בכל זאת' : 'היה לו יום לא קל', R.act = { t: 'שיחה קצרה, ברגע רגוע', say: 'נשמע שהיה היום יום לא קל. רוצה לספר, או שנעשה משהו כיף ביחד?', no: 'לא לחקור ולא למהר לפתור. אם הוא לא רוצה לדבר, זה בסדר.' };
  else if (brave.length) R.head = 'היה היום אימון אמיץ', R.act = { t: 'לתת לו הזדמנות לספר, ולהעריך אם הוא מספר', say: 'היה היום משהו שאתה גאה בו?', no: NO };
  else if (tried.length) R.head = 'הוא ניסה משהו קשה', R.act = { t: 'להציע ביחד, בלי לחץ', say: 'אם יש משהו שקשה לך לעשות לבד, בא לך שננסה אותו ביחד?', no: 'לא לשאול אם הוא הצליח באתגר.' };
  else if (d.mood != null && d.mood < 2) R.head = 'היום היה לו פחות טוב', R.act = { t: 'להתעניין ביום שלו, לא בפעמון', say: 'איך היה היום? מה היה הכי מעצבן, ומה היה הכי נחמד?', no: 'לא להפוך את השיחה לתחקיר על הפה והרוק.' };
  else if (d.eat === 1) R.head = 'יום רגיל, ועם קצת קושי באוכל', R.act = { t: 'לשאול פעם אחת על האוכל', say: 'איך היה לך לאכול היום?', no: 'לא ללחוץ עליו לסיים מהצלחת, ולא לבדוק איתו את האוכל.' };
  else if (good) R.head = 'היו לו הצלחות מחוץ לתרגילים', R.act = { t: 'לתת לו הזדמנות לספר, ולהעריך אם הוא מספר', say: 'מה היה הכי טוב היום?', no: NO };
  else R.head = d.talk || d.les || d.cough || log.length > 1 ? 'יום רגיל של אימון' : 'הוא נכנס וסיפר איך היה', R.act = { none: 1 };
  if (R.red.length) R.head = 'יש משהו שצריך תשומת לב';
  return R;
};
globalThis.readDay = read; // for tests

/* ---------- screen ---------- */
let S = null, D = ymd(new Date()), id = '', busy = 0;
const door = m => { el.innerHTML = `<h1>דף להורים</h1><section><p>כאן רואים סיכום של כל יום: מה הילד עשה, מה זה אולי אומר, ואם כדאי לדבר איתו.</p><p>מדביקים כאן את הקישור האישי שלו.</p><input id="k" dir="ltr" autocomplete="off" aria-label="הקישור האישי"><button class="main" data-a="open">לפתוח</button>${m ? `<p role="alert"><b>${m}</b></p>` : ''}</section>` };
const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const draw = () => {
  const t = ymd(new Date()), r = read(S, D, t), d = S.days?.[D] || {}, C = (S.climbs || []).filter(c => c.d === D), wk = [...Array(14)].map((_, i) => add(t, i - 13)), u = new Date(S.t || 0);
  const mark = [d.mood != null && `איך היה היום: ${MOOD[d.mood]}`, d.loud != null && `כמה הפעמון הפריע: ${LOUD[d.loud]}`, d.eat != null && `אוכל ושתייה: ${['רגיל', 'קצת קשה', 'ממש קשה או כואב'][d.eat]}`].filter(Boolean);
  el.innerHTML = `<div class="nav"><button data-a="day:${add(D, -1)}" aria-label="יום קודם">הקודם</button><b>${D === t ? 'היום' : wday(D)}, ${nice(D)}</b><button data-a="day:${add(D, 1)}" aria-label="יום הבא" ${D >= t ? 'disabled' : ''}>הבא</button></div>
  <h1>${r.head}</h1>
  ${r.red.map(x => `<section class="red"><h2>${esc(x[1])}</h2>${x[2].map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('')}
  ${r.red.length ? '' : r.act.none ? '<section class="do"><h2>מה כדאי לעשות?</h2><p>כלום. אין צורך לשוחח על זה היום.</p></section>' : `<section class="do"><h2>מה כדאי לעשות?</h2><p>${r.act.t}. למשל:</p><p class="say">"${r.act.say}"</p><p>${r.act.no}</p></section>`}
  ${r.gifts.length ? `<section class="do"><h2>הוא קנה הפתעה מהבית</h2>${list(r.gifts)}<p>כדאי לקיים בקרוב, כמו שסיכמתם.</p></section>` : ''}
  <section><h2>מה הוא עשה</h2>${mark.length || r.did.length ? list([...mark, ...r.did]) : '<p class="soft">אין סימונים ביום הזה.</p>'}${C.length ? `<p class="soft">${C.map(c => `אתגר: ${HARD[c.r0]} בהתחלה, ${HARD[c.r1]} בסוף${WHO[c.who] ? ', ' + WHO[c.who] : ''}`).join('<br>')}</p>` : ''}</section>
  <section><h2>מה זה אולי אומר</h2>${list(r.mean)}</section>
  ${r.pro?.length ? `<section class="do"><h2>כדאי להתייעץ עם איש מקצוע</h2>${list(r.pro)}<p>אם הוא עוד לא בטיפול: רופא ילדים, ומשם מטפל CBT שעובד עם ילדים בשיטת ERP. אם הוא כבר בטיפול, כדאי לספר למטפל.</p></section>` : ''}
  <section><h2>כמה הפעמון הפריע, שבועיים</h2><div class="cols">${wk.map(x => { const v = S.days?.[x]?.loud; return `<button data-a="day:${x}" aria-pressed="${x === D}" aria-label="${nice(x)}: ${v == null ? 'אין סימון' : LOUD[v]}"><i>${v == null ? '' : `<u style="height:${v * 10}%"></u>`}</i>${x.slice(8).replace(/^0/, '')}</button>` }).join('')}</div><p class="soft">עמודה גבוהה: הפריע יותר. בלי עמודה: לא סימן באותו יום.</p></section>
  ${(() => { const n = Math.min(FRIENDS.length, Object.keys(S.won || {}).length); return `<section${n === FRIENDS.length ? ' class="do"' : ''}><h2>אלבום החברים</h2><p>${n} מתוך ${FRIENDS.length}. כל אתגר אומץ שהצליח 3 פעמים בלי להחזיק רוק, לנגב או לבדוק פותח חבר.</p>${n === FRIENDS.length ? '<p>האלבום מלא! האפליקציה אמרה לו שמגיע לו פרס גדול מכם.</p>' : ''}</section>` })()}
  ${S.help?.length ? `<section><h2>מה הוא ביקש מכם</h2>${list(S.help.map(i => HELPERS[i]))}</section>` : ''}
  <p class="soft">הילד לא יודע על הדף, ולכן המשפטים מנוסחים בלי "ראיתי באפליקציה".</p><p class="soft">הסיכום נבנה לפי כללים קבועים מהסימונים שלו. הוא לא אבחון ולא מחליף איש מקצוע. הדף לא שולח התראות, ולכן צריך להיכנס כדי לראות.</p>
  <p class="soft">התקבל מהטלפון שלו: ${nice(ymd(u))} בשעה ${String(u.getHours()).padStart(2, '0')}:${String(u.getMinutes()).padStart(2, '0')}</p>
  <button data-a="load">לרענן</button><button data-a="change">קישור אחר</button>`;
};
const get = async () => {
  if (busy) return; busy = 1; if (!S) el.innerHTML = '<p>טוען את הסיכום...</p>';
  try {
    const r = await (await fetch(API + '?id=' + id)).json(); if (!r.ok) throw 0;
    try { localStorage.setItem(KEY, id) } catch { } history.replaceState(null, '', '#' + id);
    if (r.state?.on) { S = r.state; draw() }
    else { S = null; el.innerHTML = '<h1>הוא עוד לא התחיל לשחק</h1><section><p>אחרי שהוא ייכנס לאפליקציה ויתחיל, הסיכום יופיע כאן.</p></section><button data-a="load">לבדוק שוב</button><button data-a="change">קישור אחר</button>' }
  } catch { if (S) alert('אין חיבור. מוצג הסיכום האחרון שנטען.'); else { el.innerHTML = '<section><p>לא הצלחתי להביא את הסיכום. אולי אין אינטרנט.</p><p><button class="main" data-a="load">לנסות שוב</button></p></section>' } }
  busy = 0;
};
const ACT = {
  open() { const m = document.querySelector('#k').value.trim().match(/([0-9a-f]{32}|\b[a-z0-9]{4})$/); if (!m) return door('זה לא נראה כמו הקישור האישי. הוא נגמר בקוד קצר אחרי הסימן #.'); id = m[0]; get() },
  day(x) { D = x; draw(); scrollTo(0, 0) }, load: get,
  change() { S = null; id = ''; try { localStorage.removeItem(KEY) } catch { } history.replaceState(null, '', location.pathname); door() }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [k, v] = b.dataset.a.split(':'); ACT[k](v) });
let seen = ymd(new Date()); document.addEventListener('visibilitychange', () => { if (document.hidden || !id) return; const t = ymd(new Date()); if (t !== seen) { seen = t; D = t } get() });
try { id = location.hash.slice(1) || localStorage.getItem(KEY) || '' } catch { }
if (/^([0-9a-f]{32}|[a-z0-9]{4})$/.test(id)) get(); else { id = ''; door() }
}
