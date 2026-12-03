(() => {
  "use strict";

  const C = window.GAME_CONFIG;

  // Pixel sizes of the building pieces (must match styles.css)
  const FLOOR_PX = 22;
  const LOBBY_PX = 34;
  const CAP_PX = 74;    // crane / spire on top
  const TOP_PAD = 96;   // breathing room above the building for the altimeter
  const LOW_TIME_MS = 10000;

  // Point tiers, highest first. Every 10 points = one floor.
  const TIERS = [
    { points: 100, key: "krill",  label: `One in a ${C.title}`, speech: "Speechless",     emoji: "🦐" },
    { points: 85,  key: "deep",   label: "Deep cut",            speech: "Silver-tongued", emoji: "🟨" },
    { points: 60,  key: "rare",   label: "Rare",                speech: "Articulate",     emoji: "🟦" },
    { points: 30,  key: "common", label: "Common",              speech: "Small talk",     emoji: "🟧" },
    { points: 10,  key: "basic",  label: "Extremely common",    speech: "Babble",         emoji: "⬜" },
  ];
  const VALID_POINTS = TIERS.map((t) => t.points);
  const tierOf = (points) => TIERS.find((t) => points >= t.points) || TIERS[TIERS.length - 1];
  const floorsFor = (points) => Math.round(points / 10);

  // Height lines drawn across the sky
  const MILESTONES = [
    { floors: 3,  label: "Townhouse" },
    { floors: 8,  label: "Mid-rise" },
    { floors: 16, label: "High-rise" },
    { floors: 30, label: "Skyscraper" },
    { floors: 48, label: "Supertall" },
    { floors: 64, label: "Megatall" },
  ];
  const CLOUDS = [
    { floors: 12, x: 8,  size: 1 },
    { floors: 21, x: 68, size: 0.8 },
    { floors: 35, x: 14, size: 1.2 },
    { floors: 50, x: 72, size: 1 },
    { floors: 66, x: 6,  size: 0.9 },
  ];
  // Final rank by share of the maximum possible score
  const RANKS = [
    [0, "Empty lot"], [0.01, "Garden shed"], [0.2, "Townhouse"], [0.4, "Office block"],
    [0.6, "Skyscraper"], [0.8, "Supertall landmark"], [0.95, "Wonder of the world"],
  ];
  // Sky colour stops by progress (bottom colour, top colour)
  const SKY = [
    [0,    "#d8ecf7", "#8cc3e8"],
    [0.45, "#a9d0ee", "#3f7cc4"],
    [0.75, "#6683c0", "#1b2f6b"],
    [1,    "#2e3f78", "#060b22"],
  ];

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const meters = (floors) => Math.round(floors * C.floorHeightMeters);

  // ---------- data ----------
  const questions = C.questions.map((q) => ({
    prompt: q.prompt,
    description: q.description || "",
    anyAnswer: !!q.anyAnswer,
    anyAnswerPoints: q.anyAnswerPoints || 100,
    answers: (q.answers || []).map((a) =>
      Array.isArray(a)
        ? { name: a[0], points: a[1], aliases: a[2] || [], note: a[3] || "" }
        : { aliases: [], note: "", ...a }
    ),
  }));
  // Flag data-entry mistakes in the browser console
  questions.forEach((q, i) => {
    q.answers.forEach((a) => {
      if (!VALID_POINTS.includes(a.points)) {
        console.warn(`Q${i + 1} "${a.name}" has ${a.points} points; expected one of ${VALID_POINTS.join(", ")}.`);
      }
    });
    const tops = q.answers.filter((a) => a.points === 100).length;
    if (tops > 2) console.warn(`Q${i + 1} has ${tops} answers worth 100. Keep it to one or two.`);
  });
  const maxPointsFor = (q) => (q.anyAnswer ? q.anyAnswerPoints : Math.max(0, ...q.answers.map((a) => a.points)));
  const MAX_TOTAL = questions.reduce((sum, q) => sum + maxPointsFor(q), 0);
  const REGULAR_COUNT = questions.filter((q) => !q.anyAnswer).length;

  // ---------- elements ----------
  const ui = {
    scene: $("scene"), world: $("world"), floors: $("floors"), layer: $("sceneLayer"),
    stars: $("stars"), crane: $("crane"), spire: $("spire"),
    altPoints: $("altPoints"), altFloors: $("altFloors"),
    input: $("guessInput"), form: $("guessForm"), feedback: $("feedback"),
    suggest: $("suggest"), result: $("result"), misses: $("misses"),
    timer: $("timer"), timerFill: $("timerFill"), timerNum: $("timerNum"),
  };

  let state = null;

  // ---------- screens ----------
  function showScreen(name) {
    for (const s of ["start", "question", "end"]) $("screen-" + s).hidden = s !== name;
  }

  function setSheet(n) {
    $("tbSheet").textContent = "A-" + String(n).padStart(2, "0");
  }

  function init() {
    document.title = C.title;
    $("tbProject").textContent = C.projectLabel || C.title;
    $("tbClient").textContent = "—";
    $("startTitle").textContent = C.title;
    $("startDescription").textContent = C.description || "";
    $("startSubject").textContent = C.subjectName;
    // Bonus rounds stay a surprise: only regular categories are counted anywhere up front.
    $("ruleCount").textContent = REGULAR_COUNT;
    $("ruleSeconds").textContent = C.secondsPerQuestion;

    const ladder = $("ladder");
    for (const t of TIERS) {
      const li = el("li");
      const sw = el("span", "swatch");
      sw.style.setProperty("--tier", `var(--${t.key})`);
      li.append(sw, el("span", "pts", t.points), el("span", null, t.label), el("span", "ladder-speech", t.speech));
      ladder.append(li);
    }

    renderCouple();

    buildBackdrop();

    $("startForm").addEventListener("submit", onStartSubmit);
    $("againBtn").addEventListener("click", startGame);
    $("homeBtn").addEventListener("click", goHome);

    const scope = Leaderboard.isShared ? "" : "(this device only)";
    $("boardScopeStart").textContent = scope;
    $("boardScopeEnd").textContent = scope;
    try { $("playerName").value = localStorage.getItem(NAME_KEY) || ""; } catch { /* storage blocked */ }
    loadBoard($("boardStart"));
    $("copyBtn").addEventListener("click", copyResult);
    $("skipBtn").addEventListener("click", () => !state.busy && endRound(null, "skip"));
    $("suggestYes").addEventListener("click", acceptSuggestion);
    $("suggestNo").addEventListener("click", rejectSuggestion);
    ui.form.addEventListener("submit", onSubmit);
    window.addEventListener("resize", updateScene);

    updateScene();
  }

  // ---------- player name + leaderboard ----------
  const NAME_KEY = "krillingun-name";
  let player = "";

  const cleanName = (s) => s.replace(/\s+/g, " ").trim().slice(0, 20);

  function onStartSubmit(e) {
    e.preventDefault();
    const name = cleanName($("playerName").value);
    if (!name) {
      $("nameError").textContent = "Enter your name to get on the leaderboard.";
      $("playerName").focus();
      return;
    }
    $("nameError").textContent = "";
    player = name;
    try { localStorage.setItem(NAME_KEY, name); } catch { /* storage blocked */ }
    $("tbClient").textContent = name;
    startGame();
  }

  function goHome() {
    stopTimer();
    showScreen("start");
    setSheet(0);
    loadBoard($("boardStart"));
    $("playerName").focus();
  }

  async function loadBoard(list, highlightId) {
    list.replaceChildren(el("li", "empty", "Loading…"));
    try {
      renderBoard(list, await Leaderboard.top(), highlightId);
    } catch (err) {
      console.error(err);
      list.replaceChildren(el("li", "empty", "Couldn't load the leaderboard."));
    }
  }

  function renderBoard(list, rows, highlightId) {
    list.replaceChildren();
    if (!rows.length) {
      list.append(el("li", "empty", "No scores yet. Be the first to build."));
      return;
    }
    rows.forEach((r, i) => {
      const li = el("li", String(r.id) === String(highlightId) ? "me" : "");
      li.append(
        el("span", "b-rank", i + 1),
        el("span", "b-name", r.name),
        el("span", "b-floors", `${r.floors} fl`),
        el("span", "b-points", r.points)
      );
      list.append(li);
    });
  }

  async function saveScore() {
    const status = $("boardStatus");
    const list = $("boardEnd");
    status.textContent = "Saving your score…";
    list.replaceChildren();
    try {
      const saved = await Leaderboard.submit({ name: player, points: state.points, floors: state.floors });
      const rows = await Leaderboard.top();
      renderBoard(list, rows, saved.id);
      const rank = await Leaderboard.rankOf(saved);
      status.textContent = rank ? `${player}, you placed #${rank}.` : "";
    } catch (err) {
      console.error(err);
      status.textContent = "Couldn't save your score. Check your connection and try again later.";
      loadBoard(list);
    }
  }

  function startGame() {
    state = {
      q: 0, tried: new Set(), results: [],
      points: 0, floors: 0, pending: null, busy: false, sections: [],
    };
    bubblesShown = 0;
    ui.floors.replaceChildren();
    ui.crane.hidden = false;
    ui.spire.hidden = true;
    showScreen("question");
    renderQuestion();
    updateScene();
  }

  // ---------- timer ----------
  const timer = { id: 0, deadline: 0, remaining: 0, paused: false };

  function startTimer() {
    timer.remaining = C.secondsPerQuestion * 1000;
    resumeTimer();
  }
  function resumeTimer() {
    timer.paused = false;
    timer.deadline = performance.now() + timer.remaining;
    ui.timer.classList.remove("paused");
    clearInterval(timer.id);
    timer.id = setInterval(tick, 100);
    tick();
  }
  // Paused while the "Did you mean...?" prompt is up, so answering it is never a race.
  function pauseTimer() {
    timer.remaining = Math.max(0, timer.deadline - performance.now());
    timer.paused = true;
    clearInterval(timer.id);
    ui.timer.classList.add("paused");
  }
  function stopTimer() {
    clearInterval(timer.id);
  }
  function tick() {
    const left = Math.max(0, timer.deadline - performance.now());
    renderTimer(left);
    if (left <= 0) {
      stopTimer();
      if (state && !state.busy) endRound(null, "time");
    }
  }
  function renderTimer(ms) {
    const total = C.secondsPerQuestion * 1000;
    ui.timerFill.style.transform = `scaleX(${ms / total})`;
    ui.timerNum.textContent = Math.ceil(ms / 1000);
    ui.timer.classList.toggle("low", ms > 0 && ms <= LOW_TIME_MS);
  }

  // ---------- question flow ----------
  function renderQuestion() {
    const q = questions[state.q];
    Object.assign(state, { pending: null, busy: false });
    state.tried.clear();

    $("progressLabel").textContent = q.anyAnswer
      ? "Bonus round"
      : `Category ${state.q + 1} / ${REGULAR_COUNT}`;
    setSheet(state.q + 1);
    $("prompt").textContent = q.prompt;
    $("qDescription").textContent = q.description;
    $("qDescription").hidden = !q.description;

    ui.misses.replaceChildren();
    setFeedback("");
    ui.suggest.hidden = true;
    ui.result.hidden = true;
    ui.form.hidden = false;
    $("guessMeta").hidden = false;

    renderPips();

    ui.input.value = "";
    ui.input.disabled = false;
    ui.input.focus();
    startTimer();
  }

  function onSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    const raw = ui.input.value.trim();
    if (!raw) return;

    const q = questions[state.q];

    // Bonus round: whatever they type is a winner.
    if (q.anyAnswer) {
      return endRound({ name: raw.replace(/\s+/g, " ").slice(0, 40), points: q.anyAnswerPoints, aliases: [], note: "" });
    }

    const m = Matcher.match(raw, q.answers);

    if (m.type === "exact") return endRound(m.answer);

    // Don't re-offer a suggestion the player already said "No" to.
    if (m.type === "suggest" && !state.tried.has(Matcher.normalize(raw))) {
      state.pending = { raw, answer: m.answer };
      $("suggestName").textContent = m.answer.name;
      ui.suggest.hidden = false;
      ui.input.disabled = true;
      setFeedback("");
      pauseTimer();
      $("suggestYes").focus();
      return;
    }

    registerMiss(raw);
  }

  function acceptSuggestion() {
    if (!state.pending) return;
    const { answer } = state.pending;
    state.pending = null;
    ui.suggest.hidden = true;
    endRound(answer);
  }

  function rejectSuggestion() {
    if (!state.pending) return;
    const { raw } = state.pending;
    state.pending = null;
    ui.suggest.hidden = true;
    ui.input.disabled = false;
    registerMiss(raw);
    if (!state.busy) {
      resumeTimer();
      ui.input.focus();
    }
  }

  // Wrong answers cost nothing but time: keep guessing until the clock runs out.
  function registerMiss(raw) {
    const key = Matcher.normalize(raw);
    if (!state.tried.has(key)) {
      state.tried.add(key);
      ui.misses.append(el("li", null, raw));
    }

    ui.input.classList.remove("shake");
    void ui.input.offsetWidth; // restart animation
    ui.input.classList.add("shake");

    setFeedback("Try again", "bad");
    ui.input.select();
  }

  // reason: "time" | "skip" (only used when answer is null)
  function endRound(answer, reason) {
    state.busy = true;
    stopTimer();
    const q = questions[state.q];
    const points = answer ? answer.points : 0;
    const floors = floorsFor(points);
    state.results.push({ prompt: q.prompt, answer, points });
    state.points += points;
    state.floors += floors;

    if (floors > 0) addSection(floors, tierOf(points), answer.name);
    updateScene();
    renderPips();
    showResult(q, answer, reason);
  }

  function showResult(q, answer, reason) {
    ui.form.hidden = true;
    $("guessMeta").hidden = true;
    ui.suggest.hidden = true;
    ui.timer.classList.remove("low", "paused");
    setFeedback("");

    const card = ui.result;
    card.replaceChildren();
    const sorted = [...q.answers].sort((a, b) => b.points - a.points);

    if (answer) {
      const tier = tierOf(answer.points);
      card.className = "result tier-" + tier.key;
      card.append(
        el("span", "badge", tier.label),
        el("span", "badge-speech", tier.speech),
        el("div", "result-name", answer.name),
        el("div", "result-floors", `+${answer.points} points · ${plural(floorsFor(answer.points), "floor")}`)
      );

      if (answer.note) card.append(el("p", "result-fact", answer.note));

      const meter = el("div", "meter");
      for (const t of [...TIERS].reverse()) meter.append(el("i", t.points <= answer.points ? "on" : "", t.points));
      card.append(meter);

      if (q.anyAnswer) {
        card.append(el("p", "result-note", "Every answer is a winner on a day like today."));
      } else {
        const rarer = sorted.filter((a) => a.points > answer.points).slice(0, 3).map((a) => a.name);
        card.append(el("p", "result-note",
          rarer.length ? `Even rarer: ${rarer.join(", ")}.` : "Nothing on the list is rarer. Perfect pick!"));
      }
    } else {
      const heading = { time: "Time's up!", skip: "Skipped" }[reason] || "No answer";
      card.className = "result is-miss";
      card.append(el("span", "badge", "0 points"), el("div", "result-name", heading));
      const top = sorted[0];
      if (q.anyAnswer || !top) {
        card.append(el("p", "result-note", `Any answer would have scored ${maxPointsFor(q)} points!`));
      } else {
        card.append(el("p", "result-note", `The rarest answer was ${top.name} (${top.points} points).`));
        if (top.note) card.append(el("p", "result-fact", top.note));
      }
    }

    const last = state.q === questions.length - 1;
    const next = el("button", "btn btn-primary", last ? "See your building" : "Next category →");
    next.addEventListener("click", nextQuestion);
    card.append(next);
    card.hidden = false;
    setTimeout(() => next.focus(), 50);
  }

  function nextQuestion() {
    state.q++;
    if (state.q >= questions.length) finish();
    else renderQuestion();
  }

  function finish() {
    stopTimer();
    ui.crane.hidden = true;
    ui.spire.hidden = false;
    updateScene();
    renderPips();
    showScreen("end");
    setSheet(0);

    const share = MAX_TOTAL ? state.points / MAX_TOTAL : 0;
    const rank = [...RANKS].reverse().find(([min]) => share >= min)[1];
    $("endPoints").textContent = state.points;
    $("endFloors").textContent = state.floors;
    $("endMeters").textContent = meters(state.floors);
    $("endRank").textContent = rank;
    $("endOf").textContent = `Out of a possible ${MAX_TOTAL} points.`;

    const list = $("summary");
    list.replaceChildren();
    state.results.forEach((r) => {
      const li = el("li");
      const badge = el("span", "badge", r.answer ? `+${r.points}` : "0");
      if (r.answer) badge.style.setProperty("--tier", `var(--${tierOf(r.points).key})`);
      li.append(el("span", "s-prompt", r.prompt), el("span", "s-answer", r.answer ? r.answer.name : "—"), badge);
      list.append(li);
    });

    saveScore();
  }

  async function copyResult() {
    const lines = state.results.map((r, i) =>
      `${r.answer ? tierOf(r.points).emoji : "⬛"} ${i + 1}. ${r.answer ? r.answer.name : "—"} (+${r.points})`
    );
    const text = `${C.title}: ${state.points} points, ${state.floors} floors\n${lines.join("\n")}`;
    const btn = $("copyBtn");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = el("textarea");
      ta.value = text;
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    btn.textContent = "Copied!";
    setTimeout(() => (btn.textContent = "Copy result"), 1500);
  }

  // ---------- small UI bits ----------
  function setFeedback(text, kind) {
    ui.feedback.textContent = text;
    ui.feedback.className = "feedback" + (kind ? " " + kind : "");
  }

  function renderPips() {
    const pips = $("pips");
    pips.replaceChildren();
    questions.forEach((q, i) => {
      // Don't reveal a bonus pip until the player reaches it
      if (q.anyAnswer && (!state || state.q < i)) return;
      const r = state && state.results[i];
      let cls = "pip";
      if (r) cls += r.answer ? " tier-" + tierOf(r.points).key : " miss";
      else if (state && i === state.q) cls += " current";
      pips.append(el("span", cls));
    });
  }

  // ---------- building ----------
  function addSection(floors, tier, name) {
    const index = ui.floors.children.length;
    const section = el("div", "section tier-" + tier.key);
    // Art-deco style setbacks: each new section is a bit narrower
    const widthPct = Math.max(64, 100 - index * 5);
    section.style.width = widthPct + "%";
    state.sections.push({ floors, tier, name, widthPct });
    for (let i = 0; i < floors; i++) {
      const f = el("div", "floor");
      f.style.animationDelay = i * 90 + "ms";
      section.append(f);
    }
    ui.floors.append(section);
  }

  function buildBackdrop() {
    // Distant low city skyline, deterministic so it doesn't jump on reload
    const box = $("backdrop");
    let seed = 7;
    const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let x = -2; x < 100; ) {
      const w = 3 + rand() * 5;
      const b = el("i");
      b.style.left = x + "%";
      b.style.width = w + "%";
      b.style.height = 24 + rand() * 90 + "px";
      box.append(b);
      x += w + rand() * 1.5;
    }
  }

  function updateScene() {
    const points = state ? state.points : 0;
    const floors = state ? state.floors : 0;
    const sceneH = ui.scene.clientHeight;
    const groundPx = parseFloat(getComputedStyle(ui.scene).getPropertyValue("--ground")) || 56;

    // Scale the whole building so it always fits in view
    const needed = LOBBY_PX + floors * FLOOR_PX + CAP_PX;
    const available = sceneH - groundPx - TOP_PAD;
    const s = Math.max(0.05, Math.min(1.2, available / needed));
    ui.world.style.setProperty("--s", s.toFixed(4));

    // Sky darkens as you climb
    const p = MAX_TOTAL ? Math.min(1, points / MAX_TOTAL) : 0;
    const [bottom, top] = skyAt(p);
    ui.scene.style.setProperty("--sky-bottom", bottom);
    ui.scene.style.setProperty("--sky-top", top);
    ui.scene.classList.toggle("is-high", p > 0.6);
    ui.stars.style.opacity = Math.max(0, (p - 0.55) / 0.45).toFixed(2);

    // Milestone lines + clouds, positioned in screen space so text stays legible
    const yOf = (f) => groundPx + (LOBBY_PX + f * FLOOR_PX) * s;
    ui.layer.replaceChildren();
    for (const c of CLOUDS) {
      const y = yOf(c.floors);
      if (y > sceneH) continue;
      const d = el("div", "cloud");
      d.style.bottom = y + "px";
      d.style.left = c.x + "%";
      d.style.transform = `scale(${Math.max(0.35, s * c.size)})`;
      ui.layer.append(d);
    }
    for (const m of MILESTONES) {
      const y = yOf(m.floors);
      if (y > sceneH - 40) continue;
      const d = el("div", "marker" + (floors >= m.floors ? " reached" : ""));
      d.style.bottom = y + "px";
      d.append(el("span", null, `${m.label} · ${m.floors} fl`));
      ui.layer.append(d);
    }

    renderBubbles(s, groundPx, sceneH);
    tweenAltimeter(points, floors);
  }

  // Speech bubbles: each section of the tower "says" the answer that built it.
  // Drawn in screen space (not scaled with the building) so they stay readable on phones.
  let bubblesShown = 0;
  function renderBubbles(s, groundPx, sceneH) {
    const sections = state ? state.sections : [];
    const BUBBLE_H = 26, GAP = 4;
    let below = 0;
    const items = sections.map((sec, i) => {
      const mid = groundPx + (LOBBY_PX + (below + sec.floors / 2) * FLOOR_PX) * s;
      below += sec.floors;
      return {
        ...sec, i,
        y: mid - BUBBLE_H / 2,
        side: i % 2 ? "left" : "right",
        offset: 70 * s * (sec.widthPct / 100) + 12, // half the section's width + a gap
      };
    });

    // On each side, push bubbles up so they never overlap
    for (const side of ["left", "right"]) {
      let minY = groundPx + 6;
      for (const it of items.filter((x) => x.side === side)) {
        it.y = Math.max(it.y, minY);
        minY = it.y + BUBBLE_H + GAP;
      }
    }

    for (const it of items) {
      if (it.y + BUBBLE_H > sceneH - 6) continue;
      const isNew = it.i >= bubblesShown;
      const b = el("div", `bubble bubble-${it.side} tier-${it.tier.key}${isNew ? " pop" : ""}`);
      b.append(el("span", null, it.name));
      b.style.bottom = it.y + "px";
      b.style[it.side] = `calc(50% + ${it.offset}px)`;
      b.style.maxWidth = `calc(50% - ${it.offset + 12}px)`;
      // Pop in after the floors have finished stacking
      if (isNew) b.style.animationDelay = it.floors * 90 + 350 + "ms";
      ui.layer.append(b);
    }
    bubblesShown = sections.length;
  }

  // Couple's names with IPA pronunciations on the start screen
  function renderCouple() {
    const box = $("couple");
    const people = C.couple || [];
    box.replaceChildren();
    people.forEach((p, i) => {
      if (i > 0) box.append(el("span", "couple-plus", "+"));
      const who = el("span", "couple-person");
      who.append(el("span", "couple-name", p.name));
      if (p.ipa) who.append(el("span", "couple-ipa", `/${p.ipa}/`));
      if (p.role) who.append(el("span", "couple-role", p.role));
      box.append(who);
    });
    box.hidden = !people.length;
  }

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")";
  }
  function skyAt(p) {
    for (let i = 1; i < SKY.length; i++) {
      if (p <= SKY[i][0]) {
        const [p0, b0, t0] = SKY[i - 1];
        const [p1, b1, t1] = SKY[i];
        const t = (p - p0) / (p1 - p0);
        return [mix(b0, b1, t), mix(t0, t1, t)];
      }
    }
    const last = SKY[SKY.length - 1];
    return [last[1], last[2]];
  }

  const shown = { points: 0, floors: 0 };
  let raf = 0;
  function tweenAltimeter(points, floors) {
    cancelAnimationFrame(raf);
    const from = { ...shown }, t0 = performance.now(), dur = 900;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      shown.points = from.points + (points - from.points) * e;
      shown.floors = from.floors + (floors - from.floors) * e;
      ui.altPoints.textContent = Math.round(shown.points);
      ui.altFloors.textContent = Math.round(shown.floors);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  init();
})();
