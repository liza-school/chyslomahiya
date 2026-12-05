// Урок 11: перетин на сітці, змішані відповіді, фінальна вправа й ДЗ.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");

module.exports = async function checkProductGrid({ evaluate, expect, go, call }) {
  let lesson;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/lessons/l11.js"), "utf8"), {
    location: { protocol: "https:" }, URLSearchParams, COURSE: { addLesson: value => { lesson = value; } },
  });
  const problems = lesson.blocks.filter(block => block.type === "problem");
  const numbers = ["6(3)", "6(4)", "6(5)", "6(8)", "6(11)", "6(12)"];
  expect("l11: 67 унікальних підпунктів, рівно шість заданих домашніх",
    problems.length === 67 && new Set(problems.map(problem => problem.num)).size === 67 &&
    JSON.stringify(problems.filter(problem => problem.homework).map(problem => problem.num)) === JSON.stringify(numbers));

  await go("#/l/l11");
  const saved = await evaluate("localStorage.getItem('chyslomahiya.v1')");
  const grids = await evaluate(`(() => {
    const play = document.querySelector('[data-exercise="pie-play"]');
    const goal = document.querySelector('[data-exercise="pie-goal"]');
    const postcard = document.querySelector('[data-exercise="postcard"]');
    const count = element => [element.querySelectorAll('.product-cell').length, element.querySelectorAll('.overlap').length];
    const set = (name, value) => {
      const select = play.querySelector('[data-field="' + name + '"]');
      select.value = value;
      select.dispatchEvent(new Event('change'));
    };
    const submit = (block, value) => {
      block.querySelector('.answer-input').value = value;
      block.querySelector('.btn').click();
    };
    const initial = count(play);
    set('width-num', '0');
    const zero = count(play);
    set('width-num', '4');
    set('width-den', '2');
    const whole = count(play);
    submit(goal, '6/20');
    const unsimplified = goal.querySelector('.verdict').textContent.includes('скорот');
    const before = goal.querySelector('.done-mark').textContent;
    submit(goal, '3 / 10');
    submit(postcard, '1/2');
    return { initial, zero, whole, goal: count(goal), postcard: count(postcard), before, unsimplified,
      done: [play, goal, postcard].map(block => block.querySelector('.done-mark').textContent) };
  })()`);
  expect("l11: сітка змінює перетин, зараховує тільки скорочені відповіді у вправах",
    JSON.stringify(grids) === JSON.stringify({ initial: [12, 6], zero: [12, 0], whole: [6, 4],
      goal: [20, 6], postcard: [12, 6], before: "", unsimplified: true, done: ["", "✓", "✓"] }), JSON.stringify(grids));

  const homework = await evaluate(`(() => {
    const task = document.querySelector('[data-problem="8(6)"]');
    task.querySelector('.answer-input').value = '11/2';
    task.querySelector('.answer-box .btn').click();
    const collision = task.querySelector('.verdict').classList.contains('ok');
    const answer = (num, value) => {
      const problem = document.querySelector('[data-problem="' + num + '"]');
      problem.querySelector('.answer-input').value = value;
      problem.querySelector('.answer-box .btn').click();
      return problem.querySelector('.verdict').classList.contains('ok');
    };
    const answers = ${JSON.stringify(problems.map(b => [b.num, b.answer]))};
    const failures = answers.flatMap(([num, values]) => values.filter(value => !answer(num, value)).map(value => num + '=' + value));
    return { collision, failures, done: document.querySelectorAll('.hw-item.hw-done').length,
      summary: document.querySelector('.homework-overview').textContent, mixed: answer('8(6)', ' 1  1 / 2 '),
      minus: answer('12(5)', '8x − a − 2*y') };
  })()`);
  expect("l11: усі форми відповідей, мішаний запис, знаки й ДЗ 6/6",
    !homework.collision && !homework.failures.length && homework.done === 6 &&
    homework.summary.includes("6 з 6") && homework.mixed && homework.minus, JSON.stringify(homework));

  const quest = await evaluate(`(() => {
    const block = document.querySelector('[data-exercise="telescope-product"]');
    const solve = (index, choice, answer) => {
      block.querySelector('[data-case="' + index + '"]').click();
      block.querySelector('[data-choice="' + choice + '"]').click();
      block.querySelector('[data-act="next"]').click();
      block.querySelector('.answer-input').value = answer;
      block.querySelector('[data-act="check"]').click();
      block.querySelector('[data-act="next"]').click();
      return block.querySelector('.done-mark').textContent;
    };
    return [solve(0, 1, '5/8'), solve(1, 2, '4/5')];
  })()`);
  expect("l11: Ванілька зараховує обидві розминки разом", JSON.stringify(quest) === '["","✓"]');
  await call("Page.reload");
  await new Promise(resolve => setTimeout(resolve, 600));
  expect("l11: сітка, ДЗ і розминка збережені після перезавантаження", await evaluate(`
    ['pie-goal', 'postcard', 'telescope-product'].every(id => document.querySelector('[data-exercise="' + id + '"] .done-mark').textContent === '✓') &&
    document.querySelector('.homework-overview').textContent.includes('6 з 6')`));

  await call("Emulation.setDeviceMetricsOverride", { width: 380, height: 840, deviceScaleFactor: 1, mobile: true });
  await evaluate("document.querySelector('[data-exercise=pie-play]').scrollIntoView({block:'center'})");
  await new Promise(resolve => setTimeout(resolve, 150));
  const shot = await call("Page.captureScreenshot", { format: "png" });
  const screenshot = path.join(os.tmpdir(), "chys-l11-grid-380.png");
  fs.writeFileSync(screenshot, Buffer.from(shot.data, "base64"));
  console.log("  Знімок: " + screenshot);
  await call("Emulation.clearDeviceMetricsOverride");

  const defaultUrl = await evaluate("location.href");
  if (defaultUrl.startsWith("file:") && fs.existsSync(path.join(__dirname, "../../lesson11/stable-finale.jpg"))) {
    const url = new URL(defaultUrl);
    url.searchParams.set("postcards", "");
    await call("Page.navigate", { url: url.href });
    await new Promise(resolve => setTimeout(resolve, 600));
    const photos = await evaluate(`
      ['[data-exercise="postcard"] img', '.figure img'].map(selector => document.querySelector(selector)?.naturalWidth ?? 0)`);
    expect("l11: два зимові фото завантажуються в домашній версії", photos.every(width => width === 960), photos.join(", "));
    await call("Page.navigate", { url: defaultUrl });
    await new Promise(resolve => setTimeout(resolve, 600));
  }

  await evaluate(saved === null ? "localStorage.removeItem('chyslomahiya.v1')" : `localStorage.setItem('chyslomahiya.v1', ${JSON.stringify(saved)})`);
  await call("Page.reload");
  await new Promise(resolve => setTimeout(resolve, 600));
};
