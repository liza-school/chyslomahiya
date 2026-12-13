/* Тренажер «винести за дужки»: познач спільний множник у кожному добутку.
   Не рахуємо — лише впізнаємо повторений множник. Після двох позначок з'являється A · (B ⟡ C). */
const FACTOROUT = (function () {
  const el = COURSE.el;
  const key = (chip) => (chip && chip.f ? chip.f[0] + "/" + chip.f[1] : String(chip));

  function chipInner(chip) {
    if (chip && chip.f) {
      return el("span", { class: "ops-frac" },
        el("span", { class: "ops-fnum", text: String(chip.f[0]) }),
        el("span", { class: "ops-fden", text: String(chip.f[1]) }));
    }
    return el("span", { text: String(chip) });
  }

  function staticChip(chip) { return el("span", { class: "fo-static" }, chipInner(chip)); }

  function without(term, commonKey) {
    let removed = false;
    return term.filter((chip) => {
      if (!removed && key(chip) === commonKey) { removed = true; return false; }
      return true;
    });
  }

  function train(cfg, onDone) {
    const rounds = cfg.rounds || [];
    let index = 0, finished = false;
    const root = el("div", { class: "sim fo-trainer" });
    const counter = el("p", { class: "ops-counter", "aria-live": "polite" });
    const note = el("p", { class: "ops-note" });
    const stage = el("div", { class: "ops-round" });
    const result = el("div", { class: "fo-result", hidden: "" });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const next = el("button", { type: "button", class: "btn", text: "Наступний вираз →", "data-act": "fo-next", hidden: "" });
    const again = el("button", { type: "button", class: "ghost-btn", text: "Спочатку вираз ↺", "data-act": "fo-again", hidden: "" });

    let picked;

    function joinDot(chips, makeNode) {
      const nodes = [];
      chips.forEach((chip, i) => {
        if (i > 0) nodes.push(el("span", { class: "fo-sign", text: "·" }));
        nodes.push(makeNode(chip));
      });
      return nodes;
    }

    function reveal(round) {
      const common = round.terms.flat().find((chip) => key(chip) === round.common);
      const inside = [];
      round.terms.forEach((term, i) => {
        if (i > 0) inside.push(el("span", { class: "fo-sign", text: " " + round.op + " " }));
        inside.push(...joinDot(without(term, round.common), staticChip));
      });
      result.replaceChildren(
        el("div", { class: "fo-factored" }, staticChip(common), el("span", { class: "fo-sign", text: "·" }),
          el("span", { class: "fo-static", text: "(" }), ...inside, el("span", { class: "fo-static", text: ")" })),
        round.note ? el("p", { class: "fo-after", text: round.note }) : null);
      result.hidden = false;
    }

    function drawRound() {
      const round = rounds[index];
      picked = new Set();
      const expr = el("div", { class: "ops-expr fo-expr" });
      round.terms.forEach((term, i) => {
        if (i > 0) expr.append(el("span", { class: "fo-sign", text: round.op }));
        const termNode = el("span", { class: "fo-term" });
        joinDot(term, (chip) => {
          const btn = el("button", { type: "button", class: "fo-chip", "data-key": key(chip),
            "aria-label": "множник" }, chipInner(chip));
          btn.addEventListener("click", () => pick(round, btn));
          return btn;
        }).forEach((node) => termNode.append(node));
        expr.append(termNode);
      });
      stage.replaceChildren(expr);
      note.textContent = "Признач спільний множник у кожному з двох добутків.";
      counter.textContent = "Вираз " + (index + 1) + " з " + rounds.length + ".";
      result.hidden = true;
      result.replaceChildren();
      verdict.textContent = "";
      verdict.className = "verdict";
      next.hidden = true;
      again.hidden = true;
    }

    function pick(round, btn) {
      if (picked.has(btn)) return;
      if (btn.dataset.key !== round.common) {
        verdict.className = "verdict no";
        verdict.textContent = "Цей множник є лише в одному добутку. Шукай той, що повторюється в обох.";
        return;
      }
      btn.classList.add("fo-common");
      picked.add(btn);
      if (picked.size < 2) {
        verdict.className = "verdict ok";
        verdict.textContent = "Є. Тепер познач такий самий множник у другому добутку.";
        return;
      }
      reveal(round);
      verdict.className = "verdict ok";
      if (index + 1 < rounds.length) {
        verdict.textContent = "Винесли за дужки. Що далі?";
        next.hidden = false;
        again.hidden = false;
        next.focus();
      } else {
        verdict.textContent = "Готово. Спільний множник бачиш одразу.";
        again.hidden = false;
        if (!finished) { finished = true; onDone(); }
      }
    }

    next.addEventListener("click", () => { if (index + 1 < rounds.length) { index++; drawRound(); } });
    again.addEventListener("click", drawRound);

    root.append(el("p", { class: "ops-intro", text: cfg.intro }), counter, note, stage, result,
      el("div", { class: "toolbar" }, next, again), verdict);
    drawRound();
    return root;
  }

  return { train };
})();
