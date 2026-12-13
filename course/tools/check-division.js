// Урок 12: власна смужка, запис дробів і п’ять домашніх.
module.exports = async function checkDivision({ evaluate, expect, go, call, sleep }) {
  const key = "chyslomahiya.v1";
  const saved = await evaluate("localStorage.getItem(" + JSON.stringify(key) + ")");
  await go("#/l/l12");
  const intro = await evaluate(`(() => {
    const story = document.querySelector('.block.story');
    const quiz = document.querySelector('.block.quiz');
    const play = document.querySelector('[data-exercise="strip-play"]');
    return {
      pieces: story.querySelectorAll('.l12-pizza-pieces span').length,
      remaining: story.querySelectorAll('.l12-pizza-pieces span:not(.eaten)').length,
      equation: [...story.querySelectorAll('math')].some(math => math.textContent.replace(/\s/g, '') === '34:14=3'),
      quiz: quiz.textContent.includes('цілої') && quiz.querySelectorAll('.option').length === 3,
      strip: play.querySelector('.product-readout math')?.textContent.replace(/\s/g, '') === '34:14',
    };
  })()`);
  expect("l12: вступ показує три чверті як три порції та продовжується тією самою смужкою",
    intro.pieces === 4 && intro.remaining === 3 && intro.equation && intro.quiz && intro.strip, JSON.stringify(intro));
  const typography = await evaluate("(() => {" +
    "const problems = [...document.querySelectorAll('.block.problem')];" +
    "const nested = document.querySelector('[data-problem=\"9(2)\"] mfrac');" +
    "const cancelled = [...document.querySelectorAll('.l12-crossed')];" +
    "const oneBar = [...document.querySelectorAll('mfrac')].find(f => f.children[0].textContent === '3+2' && f.children[1].textContent === '8');" +
    "return { problems: problems.length, unique: new Set(problems.map(p => p.dataset.problem)).size," +
    "  review: problems.filter(p => /^1[3-8]$/.test(p.dataset.problem)).length," +
    "  nested: nested.querySelectorAll('mfrac').length + 1," +
    "  nestedDigitHeight: Math.min(...[...nested.querySelectorAll('mn')].map(n => n.getBoundingClientRect().height))," +
    "  stacked: oneBar.children[0].getBoundingClientRect().bottom <= oneBar.children[1].getBoundingClientRect().top," +
    "  crossed: cancelled.every(n => getComputedStyle(n).textDecorationLine === 'line-through')," +
    "  above: cancelled.filter(n => n.parentElement.tagName === 'mover').length," +
    "  below: cancelled.filter(n => n.parentElement.tagName === 'munder').length }; })()");
  expect("l12: 44 вправи §13, чотири задачі повторення й унікальна нумерація",
    typography.problems === 48 && typography.unique === 48 && typography.review === 4, JSON.stringify(typography));
  expect("l12: одна риска, чотири рівні вкладення й перекреслені множники з підписами",
    typography.stacked && typography.nested === 4 && typography.nestedDigitHeight >= 10 && typography.crossed &&
    typography.above === 2 && typography.below === 2, JSON.stringify(typography));

  const strip = await evaluate("(() => {" +
    "const store = () => JSON.parse(localStorage.getItem('chyslomahiya.v1') || '{}').done || {};" +
    "const play = document.querySelector('[data-exercise=\"strip-play\"] .sim');" +
    "const remainder = document.querySelector('[data-exercise=\"strip-remainder\"] .sim');" +
    "const enter = (sim, value) => { sim.querySelector('input').value = value; sim.querySelector('[data-act=\"division-check\"]').click(); };" +
    "enter(remainder, '5'); const wrong = remainder.dataset.stage === '0' && !!remainder.querySelector('.verdict.no');" +
    "['6', '5', '3'].forEach(value => enter(remainder, value));" +
    "const groups = [remainder.querySelectorAll('.division-group-0').length, remainder.querySelectorAll('.division-remainder').length];" +
    "enter(remainder, '13/3'); const badMixed = remainder.dataset.stage === '3';" +
    "enter(remainder, '1 2/3');" +
    "const marked = store()['l12:strip-remainder'] && remainder.querySelector('input').disabled;" +
    "const playStart = play.querySelector('.product-question').textContent === 'Скільки порцій?' &&" +
    " play.querySelectorAll('.division-group-start').length === 3 &&" +
    " [...play.querySelectorAll('.division-group-start')].map(cell => cell.textContent).join() === '1,2,3';" +
    "enter(play, '2'); const playWrong = play.dataset.stage === '0' && !!play.querySelector('.verdict.no');" +
    "enter(play, '3'); const playWhole = play.dataset.stage === '4' && !store()['l12:strip-play'];" +
    "const portionDen = play.querySelector('[data-field=\"measure-den\"]');" +
    "portionDen.value = '2'; portionDen.dispatchEvent(new Event('change', {bubbles:true}));" +
    "const playReset = play.dataset.stage === '0' && !play.querySelector('input').disabled;" +
    "const playRemainder = play.querySelectorAll('.division-group-0').length === 2 &&" +
    " play.querySelectorAll('.division-remainder').length === 1;" +
    "enter(play, '1 1/2'); const playMixed = play.dataset.stage === '4';" +
    "const dial = play.querySelector('[data-field=\"available-num\"]');" +
    "dial.value = '0'; dial.dispatchEvent(new Event('change', {bubbles:true}));" +
    "enter(play, '0');" +
    "const practice = play.dataset.stage === '4' && !store()['l12:strip-play'];" +
    "const whole = document.querySelector('[data-exercise=\"strip-whole\"] .sim');" +
    "['8', '6', '1', '6'].forEach(value => enter(whole, value));" +
    "return { wrong, groups, badMixed, marked, playStart, playWrong, playWhole, playReset, playRemainder," +
    " playMixed, practice, whole: Boolean(store()['l12:strip-whole']) }; })()");
  expect("l12: смужки приймають цілу, дробову й нульову частку, зараховують тільки вправи",
    strip.wrong && strip.badMixed && strip.marked && strip.playStart && strip.playWrong && strip.playWhole &&
    strip.playReset && strip.playRemainder && strip.playMixed && strip.practice && strip.whole &&
    strip.groups.join() === "3,2", JSON.stringify(strip));

  const steps = await evaluate("(() => {" +
    "const bar = document.querySelector('[data-exercise=\"one-bar\"] .sim');" +
    "const nested = document.querySelector('[data-exercise=\"inner-first\"] .sim');" +
    "const answer = (sim, value) => { sim.querySelector('input').value = value; sim.querySelector('[data-act=\"check\"]').click(); };" +
    "const next = sim => sim.querySelector('[data-act=\"next\"]').click();" +
    "answer(bar, '8'); next(bar); answer(bar, '3');" +
    "const precompute = bar.dataset.step === '1' && !!bar.querySelector('.sim-verdict.no');" +
    "answer(bar, '1+2'); const shown = bar.querySelector('.sim-verdict mfrac')?.children[0].textContent === '1+2';" +
    "next(bar); answer(bar, '3/8'); next(bar);" +
    "bar.querySelector('[data-case=\"1\"]').click();" +
    "['12', '10−3', '7/12'].forEach(value => { answer(bar, value); next(bar); });" +
    "answer(nested, '11/3'); const mixedRejected = !!nested.querySelector('.sim-verdict.no');" +
    "answer(nested, '1 1/3'); const mixedAccepted = !!nested.querySelector('.sim-verdict.ok');" +
    "const done = JSON.parse(localStorage.getItem('chyslomahiya.v1')).done;" +
    "return { precompute, shown, done: !!done['l12:one-bar'], mixedRejected, mixedAccepted }; })()");
  expect("l12: спершу спільна риска, потім чисельник; мішане число відрізняється від неправильного дробу",
    steps.precompute && steps.shown && steps.done && steps.mixedRejected && steps.mixedAccepted, JSON.stringify(steps));

  const homework = await evaluate("(() => {" +
    "const marks = [...document.querySelectorAll('.block.homework .hw-item')];" +
    "marks[0].click();" +
    "const answers = [['4(6)','5/6'],['4(8)','4/21'],['4(11)','1 1/2'],['8(2)','0,189'],['9(2)','13/8']];" +
    "for (const [num, answer] of answers) {" +
    " const item = document.querySelector('[data-problem=\"' + num + '\"]');" +
    " item.querySelector('input').value = answer; item.querySelector('.answer-box .btn').click();" +
    "}" +
    "return { links: marks.length, done: document.querySelectorAll('.block.homework .hw-done').length }; })()");
  expect("l12: п’ять переходів та всі п’ять домашніх зараховуються", homework.links === 5 && homework.done === 5, JSON.stringify(homework));
  await call("Page.reload");
  await sleep(600);
  const restored = await evaluate("document.querySelector('.homework-overview').textContent");
  expect("l12: після перезавантаження збережено ДЗ 5/5", restored.includes("5 з 5"), restored);
  await evaluate(saved === null ? "localStorage.removeItem(" + JSON.stringify(key) + ")"
    : "localStorage.setItem(" + JSON.stringify(key) + "," + JSON.stringify(saved) + ")");
  await call("Page.reload");
  await sleep(600);
};
