// Урок 11: порції по кроках, ретро, старі зарахування й ДЗ.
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
  const duplicates = ["2(3)", "2(4)", "5(1)", "5(2)", "5(3)", "5(4)"];
  expect("l11: 61 унікальна задача з підручника, рівно шість домашніх",
    problems.length === 61 && new Set(problems.map(problem => problem.question.match(/<b>(.*)<\/b>/)[1])).size === 61 &&
    problems.every(problem => !duplicates.includes(problem.num)) &&
    JSON.stringify(problems.filter(problem => problem.homework).map(problem => problem.num)) === JSON.stringify(numbers));

  await go("#/l/l11");
  const saved = await evaluate("localStorage.getItem('chyslomahiya.v1')");
  await evaluate(`(() => {
    const saved = JSON.parse(localStorage.getItem('chyslomahiya.v1') || '{"done":{}}');
    saved.done['l11:p2-3'] = true;
    saved.done['l11:p5-4'] = true;
    localStorage.setItem('chyslomahiya.v1', JSON.stringify(saved));
  })()`);
  await call("Page.reload");
  await new Promise(resolve => setTimeout(resolve, 600));
  expect("l11: зарахування старих повторів перейшли до №1(3) і №4(4)", await evaluate(`
    ['1(3)', '4(4)'].every(num => document.querySelector('[data-problem="' + num + '"] .done-mark').textContent === '✓')`));

  const grids = await evaluate(`(() => {
    const find = id => document.querySelector('[data-exercise="' + id + '"]');
    const [coins, coinsGoal, play, goal, transfer, postcard] =
      ['pie-play', 'coins-goal', 'strip-play', 'pie-goal', 'strip-transfer', 'postcard'].map(find);
    const next = block => block.querySelector('[data-act="product-next"]').click();
    const finish = block => [1, 2, 3].forEach(() => next(block));
    const count = (block, selector) => block.querySelectorAll(selector).length;
    const set = (name, value) => {
      const select = play.querySelector('[data-field="' + name + '"]');
      select.value = value;
      select.dispatchEvent(new Event('change'));
    };
    const submit = (block, value) => {
      block.querySelector('.answer-input').value = value;
      block.querySelector('[data-act="product-check"]').click();
    };
    const countCoins = [count(coins, '.product-pile'), count(coins, '.product-coin')];
    next(coins);
    countCoins.push(count(coins, '.product-coin.portion'));
    next(coins);
    countCoins.push(count(coins, '.product-pile'), count(coins, '.product-remainder .product-coin'));
    next(coins);
    countCoins.push(count(coins, '.product-coin.selected'));
    finish(coinsGoal);
    submit(coinsGoal, '1/3');
    set('base-num', '0');
    finish(play);
    const zero = count(play, '.portion-strip');
    set('base-num', '4');
    set('base-den', '2');
    finish(play);
    const whole = play.querySelector('.portion-strip').style.width;
    finish(goal);
    const strip = [goal.querySelector('.portion-strip').style.width, count(goal, '.portion-strip .product-cell'), count(goal, '.portion-strip .selected')];
    submit(goal, '6/20');
    const unsimplified = goal.querySelector('.verdict').textContent.includes('скорот');
    const before = goal.querySelector('.done-mark').textContent;
    submit(goal, '3 / 10');
    finish(transfer);
    submit(transfer, '3/14');
    const area = [count(postcard, '.product-cell')];
    next(postcard);
    area.push(count(postcard, '.product-cell.portion'));
    next(postcard);
    area.push(count(postcard, '.product-cell'));
    next(postcard);
    area.push(count(postcard, '.product-cell'), count(postcard, '.product-cell.selected'));
    submit(postcard, '1/2');
    return { countCoins, zero, whole, strip, area, before, unsimplified,
      done: [coins, coinsGoal, play, goal, transfer, postcard].map(block => block.querySelector('.done-mark').textContent) };
  })()`);
  expect("l11: ґалеони, смужка й листівка показують поділ по черзі та перевіряють скорочений дріб",
    JSON.stringify(grids) === JSON.stringify({ countCoins: [4, 12, 9, 3, 3, 6], zero: 0, whole: "100%",
      strip: ["40%", 4, 3], area: [3, 2, 9, 12, 6], before: "", unsimplified: true,
      done: ["", "✓", "", "✓", "✓", "✓"] }), JSON.stringify(grids));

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

  const quests = await evaluate(`(() => {
    const solve = (block, index, answers) => {
      block.querySelector('[data-case="' + index + '"]').click();
      for (const answer of answers) {
        if (typeof answer === 'number') {
          block.querySelector('[data-choice="' + answer + '"]').click();
        } else {
          block.querySelector('.answer-input').value = answer;
          block.querySelector('[data-act="check"]').click();
        }
        block.querySelector('[data-act="next"]').click();
      }
      return block.querySelector('.done-mark').textContent;
    };
    return [
      ['cancel-before-product', [0, '5/6'], [1, '4/15']],
      ['powers-retro', [2, '1/2'], ['-1/6', '1/12']],
      ['distribute-choose', [1, '7'], [2, '49/40']],
      ['telescope-product', [1, '5/8'], [2, '4/5']],
    ].map(([id, first, second]) => {
      const block = document.querySelector('[data-exercise="' + id + '"]');
      return [solve(block, 0, first), solve(block, 1, second)];
    });
  })()`);
  expect("l11: чотири покрокові тренажери зараховують вправу після обох задач",
    quests.length === 4 && quests.every(([first, second]) => first === "" && second === "✓"), JSON.stringify(quests));
  await call("Page.reload");
  await new Promise(resolve => setTimeout(resolve, 600));
  expect("l11: нові тренажери, ДЗ і старі зарахування збережені після перезавантаження", await evaluate(`
    ['coins-goal', 'pie-goal', 'strip-transfer', 'postcard', 'cancel-before-product', 'powers-retro', 'distribute-choose', 'telescope-product'].every(id =>
      document.querySelector('[data-exercise="' + id + '"] .done-mark').textContent === '✓') &&
    document.querySelector('[data-problem="4(4)"] .done-mark').textContent === '✓' &&
    document.querySelector('.homework-overview').textContent.includes('6 з 6')`));

  await call("Emulation.setDeviceMetricsOverride", { width: 380, height: 840, deviceScaleFactor: 1, mobile: true });
  for (const [id, name] of [["pie-play", "coins"], ["pie-goal", "strip"]]) {
    await evaluate(`(() => {
      const block = document.querySelector('[data-exercise="${id}"]');
      const next = block.querySelector('[data-act="product-next"]');
      next.click(); next.click(); next.click();
      block.scrollIntoView({ block: 'center' });
    })()`);
    await new Promise(resolve => setTimeout(resolve, 150));
    const shot = await call("Page.captureScreenshot", { format: "png" });
    const screenshot = path.join(os.tmpdir(), "chys-l11-" + name + "-380.png");
    fs.writeFileSync(screenshot, Buffer.from(shot.data, "base64"));
    console.log("  Знімок: " + screenshot);
  }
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
