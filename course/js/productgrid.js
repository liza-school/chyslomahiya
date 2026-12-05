/* Частина від частини в купках, на смужці та на сітці. */
const PRODUCTGRID = (function () {
  const el = COURSE.el;

  function cells(count, active, selected) {
    return Array.from({ length: count }, (_, index) => el("span", {
      class: "product-cell" + (index < selected ? " selected" : index < active ? " portion" : ""),
    }));
  }

  function drawStrip(board, stage, [baseNum, baseDen], [partNum, partDen]) {
    const whole = el("div", { class: "product-strip" }, cells(baseDen, stage ? baseNum : 0, 0));
    whole.style.setProperty("--product-columns", baseDen);
    board.replaceChildren(whole);
    if (stage < 2 || baseNum === 0) return;
    const portion = el("div", { class: "product-strip portion-strip" }, cells(partDen, partDen, stage === 3 ? partNum : 0));
    portion.style.width = (100 * baseNum / baseDen) + "%";
    portion.style.setProperty("--product-columns", partDen);
    board.append(portion);
  }

  function drawGrid(board, stage, [baseNum, baseDen], [partNum, partDen], photo) {
    const rows = stage >= 2 ? partDen : 1;
    const grid = el("div", { class: "product-area-grid" });
    grid.style.setProperty("--product-columns", baseDen);
    grid.style.setProperty("--product-rows", rows);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < baseDen; col++) {
        const portion = stage > 0 && col < baseNum;
        const selected = stage === 3 && portion && row < partNum;
        const merged = stage === 2 && !portion;
        if (merged && row > 0) continue;
        grid.append(el("span", {
          class: "product-cell" + (selected ? " selected" : portion ? " portion" : ""),
          style: "grid-column:" + (col + 1) + ";grid-row:" + (row + 1) + (merged ? " / span " + rows : ""),
        }));
      }
    }
    const image = photo ? el("img", { src: photo, alt: "" }) : null;
    board.replaceChildren(...(image ? [image, grid] : [grid]));
  }

  function drawCoins(board, stage, [baseNum, baseDen], [partNum, partDen], total) {
    const portion = total * baseNum / baseDen;
    const piles = stage < 2 ? baseDen : partDen;
    const perPile = (stage < 2 ? total : portion) / piles;
    const tray = el("div", { class: "product-tray" });
    for (let index = 0; index < piles; index++) {
      const active = stage > 0 && (stage >= 2 || index < baseNum);
      const selected = stage === 3 && index < partNum;
      const pile = el("div", { class: "product-pile" }, Array.from({ length: perPile }, () => el("span", {
        class: "product-coin" + (selected ? " selected" : active ? " portion" : ""),
      })));
      tray.append(pile);
    }
    board.replaceChildren(tray);
    if (stage >= 2 && portion < total) {
      board.append(el("div", { class: "product-remainder" },
        el("span", { text: "Поза порцією" }),
        Array.from({ length: total - portion }, () => el("span", { class: "product-coin" }))
      ));
    }
  }

  function fractionControls(label, key, pair, onChange) {
    const numerator = el("select", { "data-field": key + "-num", "aria-label": label + ", чисельник" });
    const denominator = el("select", { "data-field": key + "-den", "aria-label": label + ", знаменник" });
    for (let value = 1; value <= 8; value++) denominator.append(el("option", { value, text: value }));
    denominator.value = pair[1];

    function fillNumerators(value) {
      numerator.replaceChildren();
      for (let index = 0; index <= Number(denominator.value); index++) {
        numerator.append(el("option", { value: index, text: index }));
      }
      numerator.value = Math.min(value, Number(denominator.value));
    }

    function update() {
      pair[0] = Number(numerator.value);
      pair[1] = Number(denominator.value);
      onChange();
    }

    fillNumerators(pair[0]);
    numerator.addEventListener("change", update);
    denominator.addEventListener("change", () => {
      fillNumerators(Number(numerator.value));
      update();
    });
    return el("fieldset", {}, el("legend", { text: label }), numerator, el("span", { text: " / ", "aria-hidden": "true" }), denominator);
  }

  function create(cfg, onDone) {
    const play = cfg.goal === "play";
    const kind = cfg.model || "grid";
    const base = [...cfg.width];
    const part = [...cfg.height];
    let stage = 0;
    const root = el("div", { class: "sim product-grid" });
    const board = el("div", { class: "product-board " + kind + (cfg.photo ? " with-photo" : ""), role: "img" });
    const readout = el("p", { class: "product-readout", "aria-live": "polite" });
    const next = el("button", { type: "button", class: "btn", "data-act": "product-next", onclick: advance });
    const back = el("button", { type: "button", class: "ghost-btn", text: "Спочатку ↺", onclick: () => {
      reset();
      next.focus();
    } });
    const field = el("input", { class: "answer-input", type: "text", "aria-label": "Скорочений дріб", placeholder: "Скорочений дріб", autocomplete: "off" });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const check = el("button", { type: "button", class: "btn", text: "Перевірити ✓", "data-act": "product-check", onclick: submit });
    const response = el("div", {}, el("div", { class: "toolbar" }, field, check), verdict);

    function result() {
      const numerator = base[0] * part[0];
      const denominator = base[1] * part[1];
      const divisor = numerator ? FRAC.gcd(numerator, denominator) : denominator;
      return { raw: numerator + "/" + denominator, reduced: numerator / divisor + "/" + denominator / divisor,
        whole: divisor === denominator ? String(numerator / divisor) : "" };
    }

    function draw() {
      root.dataset.stage = stage;
      const start = base.join("/");
      const take = part.join("/");
      const steps = [
        kind === "coins" ? "Ціле — " + cfg.total + " ґалеонів." : "Перед тобою ціле.",
        "Виділено " + start + " від цілого. Це порція для наступного кроку.",
        "Виділену порцію поділено на " + part[1] + " рівних частин.",
        "Взято " + take + " від порції " + start + ". Яка це частка від цілого?",
      ];
      const picture = { strip: drawStrip, coins: drawCoins, grid: drawGrid }[kind];
      picture(board, stage, base, part, kind === "coins" ? cfg.total : cfg.photo);
      let description = steps[stage];
      if (kind === "coins") {
        const amount = cfg.total * base[0] / base[1];
        const amounts = ["", " У порції " + amount + ".", " У купці " + amount / part[1] + ".", " Вибрано " + amount * part[0] / part[1] + "."];
        description += amounts[stage];
      }
      board.setAttribute("aria-label", description);
      readout.textContent = steps[stage];
      if (play && stage === 3) {
        const answer = result();
        readout.textContent = take + " від " + start + " = " + answer.raw + (answer.reduced !== answer.raw ? " = " + answer.reduced : "") + ".";
      }
      const actions = ["Відкласти " + start, "Поділити порцію на " + part[1], "Взяти " + part[0] + " з " + part[1]];
      next.textContent = actions[stage] || "";
      next.hidden = stage === 3;
      back.hidden = stage === 0;
      response.hidden = stage !== 3;
    }

    function advance() {
      if (stage === 3) return;
      stage++;
      draw();
      if (stage === 3) (play ? back : field).focus();
    }

    function reset() {
      stage = 0;
      field.value = "";
      verdict.textContent = "";
      verdict.className = "verdict";
      draw();
    }

    function submit() {
      if (stage !== 3 || play) return;
      const value = field.value.trim().replace(/\s*\/\s*/g, "/");
      const answer = result();
      if (value && (value === answer.reduced || value === answer.whole)) {
        verdict.className = "verdict ok";
        verdict.textContent = "Так. " + part.join("/") + " від " + base.join("/") + " = " + answer.reduced + ".";
        onDone();
        return;
      }
      verdict.className = "verdict no";
      verdict.textContent = value === answer.raw ? "Частку знайдено. Тепер скороти дріб." : "Звір із цілим. Запиши, яку частину всього взяли.";
    }

    root.append(el("p", { text: cfg.intro }));
    if (play && kind === "strip") {
      root.append(el("div", { class: "product-controls" },
        fractionControls("Порція від цілого", "base", base, reset),
        fractionControls("Частка від порції", "part", part, reset)
      ));
    }
    root.append(board, readout, el("div", { class: "toolbar" }, next, back));
    if (!play) {
      field.addEventListener("keydown", event => { if (event.key === "Enter") check.click(); });
      root.append(response);
    }
    draw();
    return root;
  }

  return { create };
})();
