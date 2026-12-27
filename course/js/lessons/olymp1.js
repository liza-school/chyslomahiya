/* Олімпіадний урок І семестру. Блоки беруться з занять 1–13; окремі ключі дають нову спробу. */
(function () {
  const blocks = [];
  const parts = [];

  function take(lessonId, blockId) {
    const lesson = COURSE.getLesson(lessonId);
    const block = lesson?.blocks.find((item) => item.id === blockId);
    if (!block) throw new Error("Олімпіадний урок: не знайдено " + lessonId + ":" + blockId);
    blocks.push({
      ...block,
      id: lessonId + "-" + blockId,
      title: (block.title || "Спробуй сама") + " · урок " + lesson.num,
      homework: false,
    });
  }

  function part(id, title, question, items) {
    parts.push({ id, title, start: blocks.length });
    blocks.push({
      type: "story", id: "intro-" + id, title: "Перед стартом",
      html: "<p>" + question + "</p><p>Спочатку спробуй сама. Якщо застрягла, відкрий підказку.</p>",
    });
    items.forEach(([lessonId, blockId]) => take(lessonId, blockId));
  }

  part("coins", "Монети: поділи випадки", "Який наступний крок відсіє найбільше монет?", [
    ["l06", "sim-coin4"],
    ["l01", "p13"],
    ["l02", "p4"],
    ["l02", "p6"],
    ["l06", "p26"],
  ]);

  part("invariants", "Відра й неможливість", "Що не змінюється після кожного ходу?", [
    ["l03", "learn-map"],
    ["l03", "p13"],
    ["l03", "p14"],
    ["l05", "q-buy-jug2"],
    ["l09", "thought-proof"],
  ]);

  part("pairs", "Пари й приховані множники", "Яку пару чисел зручно скласти або скоротити?", [
    ["l04", "p8"],
    ["l04", "p13"],
    ["l05", "p11"],
    ["l06", "p20"],
  ]);

  part("gauss-sum", "Коли сума ділиться", "Чи можна сказати, на що ділиться сума, не рахуючи її?", [
    ["l13", "q-step"],
    ["l13", "p-share"],
    ["l13", "p-divide"],
  ]);

  part("last-digit", "Остання цифра", "Чи треба рахувати все число, щоб знайти його хвіст?", [
    ["l07", "sim-cycle-easy"],
    ["l07", "p22"],
    ["l07", "p30"],
  ]);

  part("digits", "Цифри на місцях", "Яку цифру варто вибрати першою?", [
    ["l08", "sim-arrange-olymp"],
    ["l08", "p31"],
    ["l08", "sim-pos-olymp"],
    ["l08", "p33"],
    ["l08", "sim-cross-min"],
    ["l08", "p35"],
  ]);

  part("fractions", "Дроби: межа й короткий хід", "Де межа, яку не можна переступити?", [
    ["l09", "thought-bound"],
    ["l09", "thought-all"],
    ["l12", "factor-out"],
    ["l12", "p4-11"],
    ["l12", "review-16"],
  ]);

  part("telescopes", "Ланцюжки Ванільки", "Які сусідні частини зникнуть?", [
    ["l09", "thought-cancel"],
    ["l10", "p12-1"],
    ["l11", "telescope-product"],
    ["l11", "p14"],
    ["l12", "inner-first"],
    ["l12", "p9-3"],
  ]);

  COURSE.addLesson({
    id: "olymp1", num: "І семестр", collection: true,
    label: "Олімпіадний урок · І семестр",
    title: "Канікулярна олімпіадна експедиція",
    subtitle: "Вісім маршрутів із задачами уроків 1–13. Обирай частину й іди у власному темпі.",
    goals: [
      "знаходити короткий хід замість довгого рахунку",
      "пояснювати, чому відповідь повна або чому задача неможлива",
      "переносити знайдений прийом у нову задачу",
    ],
    parts,
    blocks,
  });
})();
