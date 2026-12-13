// Урок 12: тренажер «винести за дужки». Чужий множник відхиляється; дві позначки спільного виносять дріб.
module.exports = async function checkFactorout({ evaluate, expect, go }) {
  await go("#/l/l12");
  const result = JSON.parse(await evaluate(`(async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const block = document.querySelector('[data-exercise="factor-out"]');
    const sim = block.querySelector('.sim');
    const rounds = Number(sim.querySelector('.ops-counter').textContent.match(/Вираз \\d+ з (\\d+)/)[1]);

    // Спільний множник = ключ, що є в обох добутках.
    const commonKey = () => {
      const terms = [...sim.querySelectorAll('.fo-term')].map((t) =>
        [...t.querySelectorAll('.fo-chip')].map((c) => c.dataset.key));
      return terms[0].find((k) => terms[1].includes(k));
    };
    const chips = () => [...sim.querySelectorAll('.fo-chip')];

    // Клік по множнику лише з одного добутку відхиляється.
    const common = commonKey();
    const lone = chips().find((c) => c.dataset.key !== common);
    lone.click();
    const rejected = !lone.classList.contains('fo-common') && !!sim.querySelector('.verdict.no');

    let revealedEach = true;
    for (let r = 0; r < rounds; r++) {
      const target = commonKey();
      const pair = chips().filter((c) => c.dataset.key === target);
      pair[0].click(); await pause(5);
      pair[1].click(); await pause(5);
      if (sim.querySelector('.fo-result').hidden) revealedEach = false;
      if (r + 1 < rounds) { sim.querySelector('[data-act="fo-next"]').click(); await pause(5); }
    }
    const done = (JSON.parse(localStorage.getItem('chyslomahiya.v1') || '{}').done) || {};
    return JSON.stringify({ rounds, rejected, revealedEach, done: !!done['l12:factor-out'],
      mark: block.querySelector('.done-mark').textContent });
  })()`));
  expect("l12: тренажер «винести за дужки» відхиляє чужий множник, виносить спільний і зараховується",
    result.rounds === 3 && result.rejected && result.revealedEach && result.done && result.mark === "✓",
    JSON.stringify(result));
};
