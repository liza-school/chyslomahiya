/* Перетин двох часток на сітці. */
const PRODUCTGRID = (function () {
  const el = COURSE.el;

  function create(cfg, onDone) {
    const play = cfg.goal === "play";
    let [widthNum, widthDen] = cfg.width;
    let [heightNum, heightDen] = cfg.height;
    const root = el("div", { class: "sim product-grid" });
    const board = el("div", { class: "product-board" + (cfg.photo ? " with-photo" : ""), role: "img" });
    const equation = el("p", { class: "product-equation", "aria-live": "polite" });
    const cells = el("div", { class: "product-cells", "aria-hidden": "true" });
    if (cfg.photo) board.append(el("img", { src: cfg.photo, alt: "" }));
    board.append(cells);
    root.append(el("p", { text: cfg.intro }));

    function fractionControls(label, key, num, den, onChange) {
      const numerator = el("select", { "data-field": key + "-num", "aria-label": label + ", чисельник" });
      const denominator = el("select", { "data-field": key + "-den", "aria-label": label + ", знаменник" });
      for (let value = 1; value <= 8; value++) denominator.append(el("option", { value, text: value }));
      denominator.value = den;

      function fillNumerators(value) {
        numerator.replaceChildren();
        for (let index = 0; index <= Number(denominator.value); index++) {
          numerator.append(el("option", { value: index, text: index }));
        }
        numerator.value = Math.min(value, Number(denominator.value));
      }

      function update() {
        onChange(Number(numerator.value), Number(denominator.value));
        draw();
      }

      fillNumerators(num);
      numerator.addEventListener("change", update);
      denominator.addEventListener("change", () => {
        fillNumerators(Number(numerator.value));
        update();
      });
      return el("fieldset", {}, el("legend", { text: label }), numerator, el("span", { text: " / ", "aria-hidden": "true" }), denominator);
    }

    function draw() {
      cells.style.setProperty("--product-cols", widthDen);
      cells.replaceChildren();
      for (let row = 0; row < heightDen; row++) {
        for (let col = 0; col < widthDen; col++) {
          const column = col < widthNum;
          const band = row < heightNum;
          const cell = el("span", { class: "product-cell" });
          cell.classList.toggle("column", column);
          cell.classList.toggle("row", band);
          cell.classList.toggle("overlap", column && band);
          cells.append(cell);
        }
      }
      board.setAttribute("aria-label", `Сітка ${widthDen} на ${heightDen}. Позначено ${widthNum} стовпчиків і ${heightNum} рядків.`);
      equation.textContent = `${widthNum}/${widthDen} · ${heightNum}/${heightDen}`;
      if (play) {
        const numerator = widthNum * heightNum;
        const denominator = widthDen * heightDen;
        const divisor = numerator ? FRAC.gcd(numerator, denominator) : denominator;
        equation.textContent += ` = ${numerator}/${denominator}`;
        if (divisor > 1) equation.textContent += ` = ${numerator / divisor}/${denominator / divisor}`;
      }
    }

    if (play) {
      root.append(el("div", { class: "product-controls" },
        fractionControls("Ширина", "width", widthNum, widthDen, (num, den) => { widthNum = num; widthDen = den; }),
        fractionControls("Висота", "height", heightNum, heightDen, (num, den) => { heightNum = num; heightDen = den; })
      ));
    }
    root.append(board, el("p", { class: "product-key", text: "Жовті стовпчики × блакитні рядки. Клітинки з крапками — перетин." }), equation);
    draw();
    if (play) return root;

    const top = widthNum * heightNum;
    const bottom = widthDen * heightDen;
    const divisor = top ? FRAC.gcd(top, bottom) : bottom;
    const answer = `${top / divisor}/${bottom / divisor}`;
    const field = el("input", { class: "answer-input", type: "text", "aria-label": "Скорочений дріб", placeholder: "Скорочений дріб", autocomplete: "off" });
    const verdict = el("div", { class: "verdict", "aria-live": "polite" });
    const button = el("button", { type: "button", class: "btn", text: "Перевірити ✓", onclick: () => {
      const value = field.value.trim().replace(/\s*\/\s*/g, "/");
      if (value === answer || (bottom === divisor && value === String(top / divisor))) {
        verdict.className = "verdict ok";
        verdict.textContent = `Так. Перетин займає ${top} з ${bottom} клітинок. Скорочений дріб — ${answer}.`;
        onDone();
        return;
      }
      verdict.className = "verdict no";
      verdict.textContent = value === `${top}/${bottom}`
        ? "Частку клітинок знайшла. Тепер скороти дріб."
        : "Порахуй клітинки з крапками й усі клітинки. Запиши та скороти дріб.";
    } });
    field.addEventListener("keydown", (event) => { if (event.key === "Enter") button.click(); });
    root.append(el("div", { class: "toolbar" }, field, button), verdict);
    return root;
  }

  return { create };
})();
