// CrewClip for Meta Ray-Ban Display（README.md）
//   - はじめの画面で手順を選ぶ（保守＝ポンプのロックアウト／建設現場＝屋上端での墜落防止）
//   - 手順を 1 ステップずつカードで出す。つまむ（Enter）＝できた → 次へ。済ませた時刻を残す
//   - 最後に 1 問の確かめ（↑↓ で選んで、つまんで答える）。正解で記録の画面
//   - 操作は Neural Band・つるのタッチ → 上下左右（ArrowUp…）とつまむ（Enter）。戻る＝履歴（はじめの画面へ）
//   - Web アプリはグラスのマイク・カメラを使えない。記録はグラスの localStorage に置く（試作）
"use strict";

// 手順は 2 つ（2026-12-01 米倉さん「入れて」：保守だけでなく建設現場の手順も）。はじめの画面で ↑↓ で選ぶ
//   安全の見せ方は ../crewclip-安全表現チェック表.md（ロックアウト＝止める→遮断して錠とタグ→残圧を抜く→始動を試す／墜落防止＝定格アンカーのみ・はしご 4:1・上端 3 ft）
const PROCS = [
  { kind: "Maintenance", title: "Lock out Pump P-3 before service", clip: true,
    steps: [
      { phase: "Watch first", title: "Why we lock out", video: true,
        body: "Watch the 8-second clip. A machine can start while your hands are inside." },
      { phase: "Before you start", title: "Tell the team",
        body: "Tell everyone nearby that Pump P-3 is going down for service." },
      { phase: "Shut down", title: "Stop Pump P-3",
        body: "Press STOP on the local panel. Wait until the shaft stops turning." },
      { phase: "Lock out", title: "Lock and tag the disconnect",
        body: "Turn the disconnect to OFF. Put on your own lock and tag. Keep the key with you.", danger: "One lock for each person working" },
      { phase: "Release pressure", title: "Bleed the line",
        body: "Close the suction and discharge valves. Open the drain until the gauge reads 0." },
      { phase: "Verify", title: "Try to start it",
        body: "Press START. The pump must not run. Then set the local switch back to OFF." },
    ],
    quiz: { q: "Before you open the pump, what must be true?",
      choices: ["It has been off for 5 minutes", "It is locked, tagged, and won't start", "The front desk knows you're working"],
      answer: 1, ok: "Correct. Lock, tag, and try to start." } },
  { kind: "Jobsite", title: "Tie off before roof edge work",
    steps: [
      { phase: "Before you start", title: "Walk the work area",
        body: "Look for open edges, holes and overhead lines. Tell your lead about anything new." },
      { phase: "Harness", title: "Inspect your harness",
        body: "Straps, buckles and the back D-ring. No cuts, burns or frayed webbing.", danger: "Damaged? Tag it out and get another" },
      { phase: "Ladder", title: "Set the ladder at 4 to 1",
        body: "Base 1 ft out for every 4 ft up. Top 3 ft above the landing. Climb with three points of contact." },
      { phase: "Anchor", title: "Check the anchor is rated",
        body: "Use a rated anchor or the beam clamp. Not a guardrail, pipe or conduit.", danger: "A guardrail is not an anchor" },
      { phase: "Tie off", title: "Clip your lanyard",
        body: "Hook it to your back D-ring and the anchor. Gate closed and locked." },
      { phase: "Go", title: "Tell the crew you're tied off",
        body: "Say it out loud before you go near the edge." },
    ],
    quiz: { q: "Near the roof edge, what can you clip your lanyard to?",
      choices: ["The guardrail", "A rated anchor or beam clamp", "A conduit pipe"],
      answer: 1, ok: "Correct. A rated anchor only." } },
];
const KEY = "crewclip.glasses.v2";   // v2 = 手順を選べるように（v1 の記録は読まない）
const P = () => PROCS[S.proc] || PROCS[0];
const STEPS_ = () => P().steps;
const $ = (id) => document.getElementById(id);

let S = load() || fresh();
function fresh(proc = 0) { return { screen: "start", proc, pick: proc, i: 0, startedAt: null, finishedAt: null, log: [], sel: 0, tries: 0, quizOk: false }; }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Array.isArray(s.log) ? s : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 記録できなくても進められる */ } }

const clock = (t) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const day = (t) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
function took(a, b) {
  const s = Math.max(1, Math.round((b - a) / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

// ---------------------------------------------------------------- 画面
function show(name) {
  S.screen = name;
  save();
  for (const id of ["start", "step", "quiz", "done"]) $(id).hidden = id !== name;
  ({ start: drawStart, step: drawStep, quiz: drawQuiz, done: drawDone })[name]();
}
function drawStart() {
  const doing = S.startedAt && !S.finishedAt;
  if (S.pick == null) S.pick = S.proc || 0;
  $("procs").replaceChildren(...PROCS.map((p, k) => {
    const li = document.createElement("li");
    const t = document.createElement("b"); t.textContent = p.title;
    const m = document.createElement("span");
    m.textContent = `${p.kind} · ${p.steps.length} steps` + (doing && k === S.proc ? ` · on step ${S.i + 1}` : "");
    li.append(t, m);
    if (k === S.pick) li.className = "sel";
    return li;
  }));
  $("start-action").textContent = doing && S.pick === S.proc ? "Continue" : "Start";
  pauseClip();
}
function drawStep() {
  const st = STEPS_()[S.i];
  $("step-count").textContent = `Step ${S.i + 1} of ${STEPS_().length}`;
  $("step-phase").textContent = st.phase;
  $("bar").replaceChildren(...STEPS_().map((_, k) => {
    const b = document.createElement("i");
    if (S.log[k]) b.className = "done";
    if (k === S.i) b.className = "now";
    return b;
  }));
  $("step-title").textContent = st.title;
  $("step-body").textContent = st.body;
  $("step-danger").hidden = !st.danger;
  $("step-danger").textContent = st.danger ? `⚠ ${st.danger}` : "";
  $("media").hidden = !st.video;
  if (st.video) playClip(); else pauseClip();
}
function drawQuiz() {
  pauseClip();
  $("quiz-q").textContent = P().quiz.q;
  $("choices").replaceChildren(...P().quiz.choices.map((c, k) => {
    const li = document.createElement("li");
    li.textContent = c;
    if (k === S.sel) li.className = "sel";
    return li;
  }));
}
function drawDone() {
  pauseClip();
  const n = S.log.filter(Boolean).length;
  $("done-sum").textContent = `${n} of ${STEPS_().length} steps · check passed${S.tries > 1 ? ` (try ${S.tries})` : ""} · ${took(S.startedAt, S.finishedAt)}`;
  $("log").replaceChildren(...STEPS_().map((st, k) => {
    const li = document.createElement("li");
    const b = document.createElement("b"); b.textContent = S.log[k] ? "✓" : "–";
    const t = document.createElement("span"); t.textContent = st.title;
    const tm = document.createElement("time"); tm.textContent = S.log[k] ? clock(S.log[k]) : "";
    li.append(b, t, tm);
    return li;
  }));
  const li = document.createElement("li");
  li.textContent = `${day(S.finishedAt)} · by this headset`;
  $("log").append(li);
}
function playClip() { const v = $("clip"); try { v.currentTime = 0; const p = v.play(); if (p) p.catch(() => {}); } catch (e) { /* 再生できなくてもステップは進められる */ } }
function pauseClip() { try { $("clip").pause(); } catch (e) { /* なにもしない */ } }

// ---------------------------------------------------------------- 動き
function begin() {
  if (S.pick !== S.proc || S.finishedAt) S = fresh(S.pick || 0);
  if (!S.startedAt) S.startedAt = Date.now();
  if ((history.state || {}).screen !== "run") history.pushState({ screen: "run" }, "");
  keepAwake();
  show(S.log.length >= STEPS_().length && S.log.every(Boolean) ? "quiz" : "step");
}
function doneStep() {
  S.log[S.i] = Date.now();
  if (S.i < STEPS_().length - 1) { S.i++; show("step"); }
  else show("quiz");
}
function backStep() {
  if (S.i > 0) { S.i--; show("step"); }
  else history.back();   // 1 ステップ目で戻る → はじめの画面（popstate）
}
function answer() {
  S.tries++;
  const items = [...$("choices").children];
  if (S.sel === P().quiz.answer) {
    S.quizOk = true;
    items[S.sel].className = "right";
    $("quiz-note").textContent = P().quiz.ok;
    S.finishedAt = Date.now();
    save();
    setTimeout(() => show("done"), 1200);
  } else {
    items[S.sel].className = "wrong";
    $("quiz-note").textContent = "Not quite. Try again.";
    save();
  }
}

function onKey(e) {
  const k = e.key;
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(k)) return;
  e.preventDefault();
  const pinch = k === "Enter" || k === " ";
  if (S.screen === "start") {
    if (k === "ArrowUp" || k === "ArrowDown") { S.pick = ((S.pick || 0) + (k === "ArrowDown" ? 1 : PROCS.length - 1)) % PROCS.length; save(); drawStart(); }
    else if (pinch || k === "ArrowRight") begin();
    return;
  }
  if (S.screen === "step") {
    if (pinch || k === "ArrowRight" || k === "ArrowDown") doneStep();
    else backStep();
    return;
  }
  if (S.screen === "quiz") {
    if (S.quizOk) return;
    if (k === "ArrowUp" || k === "ArrowDown") {
      S.sel = (S.sel + (k === "ArrowDown" ? 1 : P().quiz.choices.length - 1)) % P().quiz.choices.length;
      $("quiz-note").textContent = "";
      drawQuiz();
      save();
    } else if (pinch || k === "ArrowRight") answer();
    else { S.i = STEPS_().length - 1; show("step"); }
    return;
  }
  if (S.screen === "done" && (pinch || k === "ArrowRight")) { S = fresh(S.proc || 0); show("start"); }
}

let lock = null;
async function keepAwake() {
  // 手を動かしている間に表示が消えないよう頼む（効かないこともある）
  try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } }
  catch (e) { lock = null; }
}

window.addEventListener("popstate", () => { if (S.screen !== "start") show("start"); });
document.addEventListener("keydown", onKey, true);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.screen !== "start") keepAwake(); });
// 開き直したら、はじめの画面から（途中なら「Continue」）
show(S.screen === "done" ? "done" : "start");
