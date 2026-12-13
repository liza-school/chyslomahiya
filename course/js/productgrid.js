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

  function pizzaDisk(slices, label) {
    const total = slices.reduce((sum, [size]) => sum + size, 0);
    let start = 0;
    const stops = [];
    for (const [size, tone] of slices) {
      const end = start + 360 * size / total;
      const edge = Math.max(start, end - 2);
      stops.push("var(--pizza-" + tone + ") " + start + "deg " + edge + "deg");
      stops.push("var(--pizza-cut) " + edge + "deg " + end + "deg");
      start = end;
    }
    return el("div", { class: "pizza-disk", role: label ? "img" : undefined, "aria-label": label,
      style: "background-image:conic-gradient(" + stops.join(",") + ")" });
  }

  function drawPizza(board, stage, [baseNum, baseDen], [partNum, partDen]) {
    const slices = [];
    for (let slice = 0; slice < baseDen; slice++) {
      const portion = stage > 0 && slice < baseNum;
      const count = stage === 3 || (stage === 2 && portion) ? partDen : 1;
      for (let index = 0; index < count; index++) {
        const chosen = stage === 3 && portion && index < partNum;
        slices.push([1 / count, chosen ? "selected" : portion ? "portion" : "whole"]);
      }
    }
    board.replaceChildren(pizzaDisk(slices));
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

  function fractionControls(label, key, pair, onChange, { minimum = 0, stacked = false } = {}) {
    const numerator = el("select", { "data-field": key + "-num", "aria-label": label + ", чисельник" });
    const denominator = el("select", { "data-field": key + "-den", "aria-label": label + ", знаменник" });
    for (let value = 1; value <= 8; value++) denominator.append(el("option", { value, text: value }));
    denominator.value = pair[1];

    function fillNumerators(value) {
      numerator.replaceChildren();
      for (let index = minimum; index <= Number(denominator.value); index++) {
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
    const fields = stacked ? el("div", { class: "division-fraction-control" }, numerator, denominator)
      : [numerator, el("span", { text: " / ", "aria-hidden": "true" }), denominator];
    return el("fieldset", {}, el("legend", { text: label }), fields);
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
    const question = el("span", { class: "product-question" });
    const field = el("input", { class: "answer-input", type: "text", autocomplete: "off" });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const check = el("button", { type: "submit", class: "btn", text: "Перевірити ✓", "data-act": "product-check" });
    const back = el("button", { type: "button", class: "ghost-btn", text: "Спочатку ↺", onclick: () => {
      reset();
      field.focus();
    } });
    const form = el("form", { class: "product-form", onsubmit: submit },
      el("label", { class: "product-field" }, question, field),
      el("div", { class: "toolbar" }, check, back), verdict
    );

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
      const units = kind === "coins" ? "купок" : kind === "grid" ? "стовпчиків" : "частин";
      const divisions = kind === "coins" ? "купок" : kind === "grid" ? "рядків" : "частин";
      const steps = [
        kind === "coins" ? "Ціле — " + cfg.total + " ґалеонів." : "Перед тобою ціле.",
        "Виділено " + start + " від цілого. Це порція для наступного кроку.",
        "Кількість рівних " + divisions + " у порції — " + part[1] + ".",
        "Взято " + take + " від порції " + start + ".",
      ];
      const prompts = [
        kind === "grid" ? "Ширина рамки — " + start + " від ширини листівки. Скільки стовпчиків займає рамка?"
          : "Скільки " + units + " із " + base[1] + " треба відкласти, щоб отримати " + start + " від цілого?",
        "Треба взяти " + take + " від порції. Скільки рівних " + divisions + " має бути в порції?",
        "У порції є " + part[1] + " рівних частин. Скільки з них беремо, щоб мати " + take + " від порції?",
        "Яку частку від цілого отримали? Впиши скорочений дріб.",
      ];
      const picture = { strip: drawStrip, coins: drawCoins, grid: drawGrid, pizza: drawPizza }[kind];
      picture(board, stage, base, part, kind === "coins" ? cfg.total : cfg.photo);
      let description = steps[stage];
      if (kind === "coins") {
        const amount = cfg.total * base[0] / base[1];
        const amounts = ["", " У порції " + amount + ".", " У купці " + amount / part[1] + ".", " Вибрано " + amount * part[0] / part[1] + "."];
        description += amounts[stage];
      }
      board.setAttribute("aria-label", description);
      readout.textContent = steps[stage];
      question.textContent = "Крок " + (stage + 1) + " з 4. " + (cfg.prompts?.[stage] || prompts[stage]);
      field.inputMode = stage === 3 ? "text" : "numeric";
      field.placeholder = stage === 3 ? "Скорочений дріб" : "Кількість";
      back.hidden = stage === 0;
    }

    function reset() {
      stage = 0;
      field.value = "";
      field.disabled = false;
      check.disabled = false;
      verdict.textContent = "";
      verdict.className = "verdict";
      draw();
    }

    function submit(event) {
      event.preventDefault();
      if (field.disabled) return;
      const value = field.value.trim().replace(/\s*\/\s*/g, "/").replace(/,/g, ".");
      if (stage < 3) {
        const counts = [base[0], part[1], part[0]];
        if (/^\d+$/.test(value) && Number(value) === counts[stage]) {
          stage++;
          field.value = "";
          verdict.textContent = "";
          verdict.className = "verdict";
          draw();
          field.focus();
          return;
        }
        const clues = [
          "Чисельник дробу " + base.join("/") + " показує, скільки частин відкласти.",
          "Знаменник дробу " + part.join("/") + " показує, на скільки частин поділити порцію.",
          "Чисельник дробу " + part.join("/") + " показує, скільки частин порції взяти.",
        ];
        verdict.className = "verdict no";
        verdict.textContent = value ? (cfg.clues?.[stage] || clues[stage]) : "Впиши кількість.";
        return;
      }

      const answer = result();
      const aliases = cfg.accept || [];
      if (value && (value === answer.reduced || value === answer.whole || aliases.some(alias => alias.replace(/,/g, ".") === value))) {
        verdict.className = "verdict ok";
        const simplified = answer.whole || answer.reduced;
        const product = answer.raw === simplified ? simplified : answer.raw + " = " + simplified;
        verdict.textContent = "Так. " + part.join("/") + " від " + base.join("/") + " = " + product + ".";
        if (cfg.afterAnswer) verdict.textContent += " " + cfg.afterAnswer;
        field.disabled = true;
        check.disabled = true;
        back.focus();
        if (!play) onDone();
        return;
      }
      verdict.className = "verdict no";
      verdict.textContent = !value ? "Впиши частку від цілого." : value === answer.raw
        ? "Частку знайдено. Тепер скороти дріб."
        : "Звір із цілим. Запиши, яку частину всього взяли.";
    }

    root.append(el("p", { text: cfg.intro }));
    if (play && kind === "strip") {
      root.append(el("div", { class: "product-controls" },
        fractionControls("Порція від цілого", "base", base, reset),
        fractionControls("Частка від порції", "part", part, reset)
      ));
    }
    root.append(board, readout, form);
    draw();
    return root;
  }

  function matchesQuotient(value, numerator, denominator) {
    const fraction = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(value);
    const decimal = /^(\d+)(?:[.,](\d+))?$/.exec(value);
    let n, d;
    if (fraction) {
      d = BigInt(fraction[3]);
      n = BigInt(fraction[1] || "0") * d + BigInt(fraction[2]);
    } else if (decimal) {
      const digits = decimal[2] || "";
      d = 10n ** BigInt(digits.length);
      n = BigInt(decimal[1] + digits);
    } else {
      return false;
    }
    return d > 0n && n * BigInt(denominator) === d * BigInt(numerator);
  }

  function divisionStrip(cfg, onDone) {
    const available = [...cfg.available], measure = [...cfg.measure];
    const play = cfg.goal === "play";
    let stage = 0, marked = false;
    const root = el("div", { class: "sim division-strip" + (play ? " division-play" : "") });
    const equation = el("p", { class: "product-readout" });
    const board = el("div", { class: "product-board" });
    const prompt = el("span", { class: "product-question" });
    const answer = el("input", { class: "answer-input", type: "text", autocomplete: "off", maxlength: 32 });
    const verify = el("button", { type: "submit", class: "btn", text: "Перевірити ✓", "data-act": "division-check" });
    const again = el("button", { type: "button", class: "ghost-btn", text: "Спочатку ↺", onclick: () => {
      reset();
      answer.focus();
    } });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const form = el("form", { class: "product-form", onsubmit: submit },
      el("label", { class: "product-field" }, prompt, answer),
      el("div", { class: "toolbar" }, verify, again), verdict
    );

    const prompts = [
      "Знайди найменший спільний знаменник. Скільки дрібних поділок має все ціле?",
      "Скільки цих поділок є у діленому?",
      "Скільки таких самих поділок є в одній порції?",
      "Скільки порцій поміститься? Впиши ціле число, дріб або мішане число.",
    ];
    const hints = [
      "Знайди найменше спільне кратне двох знаменників.",
      "Полічи або обчисли виділені поділки у верхній смужці.",
      "Полічи або обчисли виділені поділки в нижній смужці.",
      "Поділи кількість верхніх виділених поділок на кількість нижніх.",
    ];

    function counts() {
      const units = available[1] * measure[1] / FRAC.gcd(available[1], measure[1]);
      return [units, available[0] * units / available[1], measure[0] * units / measure[1]];
    }

    const bar = (n, d) => "<mfrac><mn>" + n + "</mn><mn>" + d + "</mn></mfrac>";

    function draw() {
      const [units, stock, portion] = counts();
      root.dataset.stage = stage;
      equation.innerHTML = "<math>" + bar(...available) + "<mo>:</mo>" + bar(...measure) + "</math>";
      board.replaceChildren();
      [stock, portion].forEach((filled, index) => {
        const segments = cells(units, filled, 0);
        if (index === 0 && (play || stage >= 3)) {
          const full = stock - stock % portion;
          for (let i = 0; i < stock; i++) {
            segments[i].classList.add(i >= full ? "division-remainder" : "division-group-" + (Math.floor(i / portion) % 2));
            if (i % portion === 0) {
              segments[i].classList.add("division-group-start");
              if (play && i < full && units <= 12) segments[i].textContent = String(Math.floor(i / portion) + 1);
            }
          }
        }
        const label = index === 0 ? (play ? "Залишилося" : "Ділене") : "Одна порція";
        const strip = el("div", { class: "product-strip", role: "img",
          "aria-label": label + ": " + filled + " поділок із " + units }, segments);
        strip.style.setProperty("--product-columns", units);
        board.append(el("p", { class: "division-label", text: label }), strip);
      });
      prompt.textContent = play ? "Скільки порцій?" : "Крок " + (Math.min(stage, 3) + 1) + " з 4. " + prompts[Math.min(stage, 3)];
      answer.inputMode = play || stage >= 3 ? "text" : "numeric";
      again.hidden = stage === 0;
    }

    function reset() {
      stage = 0;
      answer.value = "";
      answer.disabled = verify.disabled = false;
      verdict.textContent = "";
      verdict.className = "verdict";
      draw();
    }

    function submit(event) {
      event.preventDefault();
      const value = answer.value.trim();
      const values = counts();
      if (stage >= 4) return;
      const [, stock, portion] = values;
      const correct = !play && stage < 3 ? /^\d+$/.test(value) && Number(value) === values[stage]
        : matchesQuotient(value, stock, portion);
      if (!correct) {
        verdict.className = "verdict no";
        verdict.textContent = !value ? "Впиши відповідь." : play
          ? stock % portion ? "Полічи кольорові порції. Жовтий залишок порівняй із нижньою смужкою."
            : values[0] <= 12 ? "Полічи пронумеровані порції нагорі." : "Полічи кольорові порції нагорі."
          : hints[stage];
        return;
      }
      stage = play ? 4 : stage + 1;
      draw();
      if (stage < 4) {
        answer.value = "";
        verdict.textContent = "";
        verdict.className = "verdict";
        answer.focus();
        return;
      }
      const divisor = stock ? FRAC.gcd(stock, portion) : portion;
      const result = stock % portion === 0 ? "<mn>" + stock / portion + "</mn>" : bar(stock / divisor, portion / divisor);
      verdict.className = "verdict ok";
      verdict.innerHTML = "Так. <math><mn>" + stock + "</mn><mo>:</mo><mn>" + portion +
        "</mn><mo>=</mo>" + result + "</math> порції.";
      answer.disabled = verify.disabled = true;
      again.focus();
      if (!play && !marked) { marked = true; onDone(); }
    }

    root.append(el("p", { text: cfg.intro }));
    if (play) {
      root.append(el("div", { class: "product-controls" },
        fractionControls("Залишилося", "available", available, reset, { stacked: true }),
        fractionControls("Одна порція", "measure", measure, reset, { minimum: 1, stacked: true })
      ));
    }
    root.append(equation, board, form);
    draw();
    return root;
  }

  return { create, pizzaDisk, divisionStrip };
})();
