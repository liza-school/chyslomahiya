// Урок 12: тренажер порядку дій. Клік не по черзі відхиляється; правильна послідовність зараховується.
module.exports = async function checkOpsteps({ evaluate, expect, go }) {
  await go("#/l/l12");
  const result = JSON.parse(await evaluate(`(async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const block = document.querySelector('[data-exercise="brackets"]');
    const sim = block.querySelector('.sim');
    const rounds = Number(sim.querySelector('.ops-counter').textContent.match(/Вираз \\d+ з (\\d+)/)[1]);
    const controls = () => [...sim.querySelectorAll('.ops-op, .ops-bline')].filter((b) => b.dataset.order);

    // Клік по останній дії замість першої має відхилитись.
    const early = controls().reduce((a, b) => (Number(a.dataset.order) > Number(b.dataset.order) ? a : b));
    early.click();
    const rejected = !early.classList.contains('done') && !!sim.querySelector('.verdict.no');

    let badgesOk = true;
    for (let r = 0; r < rounds; r++) {
      const pending = controls().filter((b) => !b.classList.contains('done'))
        .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
      for (const control of pending) {
        control.click();
        await pause(5);
        const badge = control.classList.contains('ops-bline')
          ? (control.querySelector('.ops-badge') || {}).textContent
          : control.textContent;
        if (badge !== control.dataset.order) badgesOk = false;
      }
      if (r + 1 < rounds) { sim.querySelector('[data-act="ops-next"]').click(); await pause(5); }
    }
    const done = (JSON.parse(localStorage.getItem('chyslomahiya.v1') || '{}').done) || {};
    return JSON.stringify({ rounds, rejected, badgesOk, done: !!done['l12:brackets'],
      mark: block.querySelector('.done-mark').textContent });
  })()`));
  expect("l12: тренажер порядку дій відхиляє клік не по черзі, нумерує кроки й зараховується",
    result.rounds === 4 && result.rejected && result.badgesOk && result.done && result.mark === "✓",
    JSON.stringify(result));
};
