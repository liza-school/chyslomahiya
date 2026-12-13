/* Тренажер порядку дій: не рахуємо, лише тиснемо операції в порядку виконання.
   Кожна операція отримує номер кроку. Дужки й довга риска групують — дії всередині йдуть першими. */
const OPSTEPS = (function () {
  const el = COURSE.el;

  const RANK = { "²": 0, "^": 0, "·": 1, "×": 1, "*": 1, ":": 1, "÷": 1, "/": 1, "+": 2, "−": 2, "-": 2 };
  const rankOf = (op) => (op in RANK ? RANK[op] : 2);

  /* Малюємо вираз і дорогою збираємо кнопки-операції з їхнім рангом та глибиною групування. */
  function renderExpr(tokens, ops, onPick, depthStart, inBar) {
    const nodes = [];
    let depth = depthStart;
    for (const token of tokens) {
      if (typeof token === "string") {
        if (token === "(") depth++;
        else if (token === ")") depth = Math.max(0, depth - 1);
        nodes.push(el("span", { class: "ops-txt", text: token }));
      } else if (token.f) {
        nodes.push(el("span", { class: "ops-frac" },
          el("span", { class: "ops-fnum", text: String(token.f[0]) }),
          el("span", { class: "ops-fden", text: String(token.f[1]) })));
      } else if (token.op) {
        const sup = token.op === "²" || token.op === "^";
        const btn = el("button", { type: "button", class: "ops-op" + (sup ? " ops-sup" : ""),
          "data-order": token.order, "aria-label": "дія " + token.op,
          text: token.op === "^" ? "²" : token.op });
        const meta = { order: token.order, rank: rankOf(token.op), group: depth > 0 || inBar, btn };
        btn.addEventListener("click", () => onPick(meta));
        ops.push(meta);
        nodes.push(btn);
      } else if (token.bar) {
        const top = renderExpr(token.bar.top, ops, onPick, depth, true);
        const bottom = renderExpr(token.bar.bottom, ops, onPick, depth, true);
        const line = el("button", { type: "button", class: "ops-bline", "data-order": token.bar.order,
          "aria-label": "поділити чисельник на знаменник", disabled: token.bar.order == null ? "" : undefined });
        const bar = el("span", { class: "ops-bar" },
          el("span", { class: "ops-brow" }, top), line, el("span", { class: "ops-brow" }, bottom));
        if (token.bar.order != null) {
          const meta = { order: token.bar.order, rank: 1, group: depth > 0, btn: line, bar: true };
          line.addEventListener("click", () => onPick(meta));
          ops.push(meta);
        }
        nodes.push(bar);
      }
    }
    return nodes;
  }

  function nudge(expected, clicked) {
    if (expected.group && !clicked.group) return "Ще не час. Спершу те, що в дужках чи під рискою.";
    if (expected.rank < clicked.rank) {
      return expected.rank === 0 ? "Спершу піднеси до степеня." : "Множення й ділення раніше за додавання й віднімання.";
    }
    if (expected.rank === clicked.rank) return "Однаковий ранг — зліва направо. Є дія лівіше.";
    return "Ще не час. Спочатку інша дія.";
  }

  function train(cfg, onDone) {
    const rounds = cfg.rounds || [];
    let index = 0, finished = false;
    const root = el("div", { class: "sim ops-trainer" });
    const counter = el("p", { class: "ops-counter", "aria-live": "polite" });
    const note = el("p", { class: "ops-note" });
    const stage = el("div", { class: "ops-round" });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const next = el("button", { type: "button", class: "btn", text: "Наступний вираз →", "data-act": "ops-next", hidden: "" });
    const again = el("button", { type: "button", class: "ghost-btn", text: "Спочатку вираз ↺", "data-act": "ops-again", hidden: "" });

    let ops = [];

    function expected() {
      const pending = ops.filter((o) => !o.btn.classList.contains("done"));
      return pending.reduce((best, o) => (best && best.order < o.order ? best : o), null);
    }

    function drawRound() {
      const round = rounds[index];
      ops = [];
      const expr = el("div", { class: "ops-expr" }, renderExpr(round.tokens, ops, pick, 0, false));
      stage.replaceChildren(expr);
      note.textContent = round.note || "";
      note.hidden = !round.note;
      counter.textContent = "Вираз " + (index + 1) + " з " + rounds.length + ". Тисни дію, що виконується першою.";
      verdict.textContent = "";
      verdict.className = "verdict";
      next.hidden = true;
      again.hidden = true;
    }

    function pick(meta) {
      if (meta.btn.classList.contains("done")) return;
      const want = expected();
      if (!want || meta.order !== want.order) {
        verdict.className = "verdict no";
        verdict.textContent = want ? nudge(want, meta) : "Усі дії вже позначено.";
        return;
      }
      meta.btn.classList.add("done");
      meta.btn.setAttribute("aria-label", "крок " + meta.order + (meta.bar ? ": ділення" : ""));
      if (!meta.bar) meta.btn.textContent = String(meta.order);
      else meta.btn.append(el("span", { class: "ops-badge", text: String(meta.order) }));
      if (expected()) {
        verdict.className = "verdict ok";
        verdict.textContent = "Крок " + meta.order + " ✓. Що далі?";
        return;
      }
      verdict.className = "verdict ok";
      if (index + 1 < rounds.length) {
        verdict.textContent = "Весь порядок правильний!";
        next.hidden = false;
        again.hidden = false;
        next.focus();
      } else {
        verdict.textContent = "Готово. Порядок дій ти читаєш без помилок.";
        again.hidden = false;
        if (!finished) { finished = true; onDone(); }
      }
    }

    next.addEventListener("click", () => { if (index + 1 < rounds.length) { index++; drawRound(); } });
    again.addEventListener("click", drawRound);

    root.append(el("p", { class: "ops-intro", text: cfg.intro }), counter, note, stage,
      el("div", { class: "toolbar" }, next, again), verdict);
    drawRound();
    return root;
  }

  return { train };
})();
