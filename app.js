// CrewClip for Meta Ray-Ban Display（README.md）
//   - 手順を 1 ステップずつカードで出す。つまむ（Enter）＝できた → 次へ。済ませた時刻を残す
//   - 最後に 1 問の確かめ（↑↓ で選んで、つまんで答える）。正解で記録の画面
//   - 操作は Neural Band・つるのタッチ → 上下左右（ArrowUp…）とつまむ（Enter）。戻る＝履歴（はじめの画面へ）
//   - Web アプリはグラスのマイク・カメラを使えない。記録はグラスの localStorage に置く（試作）
"use strict";

const STEPS = [
  { phase: "Watch first", title: "Why we lock out", video: true,
    body: "Watch the 12-second clip. A machine can start while your hands are inside." },
  { phase: "Before you start", title: "Tell the team",
    body: "Tell everyone nearby that Pump P-3 is going down for service." },
  { phase: "Shut down", title: "Stop Pump P-3",
    body: "Press STOP on the local panel. Wait until the shaft stops turning." },
  { phase: "Lock out", title: "Lock and tag the disconnect",
    body: "Turn the disconnect to OFF. Put on your own lock and tag.", danger: "One lock for each person working" },
  { phase: "Verify", title: "Try to start it",
    body: "Press START. The pump must not run. Then set the switch back to OFF." },
  { phase: "Release pressure", title: "Bleed the line",
    body: "Close the suction and discharge valves. Open the drain until the gauge reads 0." },
];
const QUIZ = {
  q: "Before you open the pump, what must be true?",
  choices: ["It has been off for 5 minutes", "It is locked, tagged, and won't start", "The front desk knows you're working"],
  answer: 1,
};
const KEY = "crewclip.glasses.v1";
const $ = (id) => document.getElementById(id);

let S = load() || fresh();
function fresh() { return { screen: "start", i: 0, startedAt: null, finishedAt: null, log: [], sel: 0, tries: 0, quizOk: false }; }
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
  $("start-action").textContent = doing ? `Continue (step ${S.i + 1})` : "Start";
  $("start-body").textContent = `${STEPS.length} steps · about 3 min · one quick check at the end`;
  pauseClip();
}
function drawStep() {
  const st = STEPS[S.i];
  $("step-count").textContent = `Step ${S.i + 1} of ${STEPS.length}`;
  $("step-phase").textContent = st.phase;
  $("bar").replaceChildren(...STEPS.map((_, k) => {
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
  $("quiz-q").textContent = QUIZ.q;
  $("choices").replaceChildren(...QUIZ.choices.map((c, k) => {
    const li = document.createElement("li");
    li.textContent = c;
    if (k === S.sel) li.className = "sel";
    return li;
  }));
}
function drawDone() {
  pauseClip();
  const n = S.log.filter(Boolean).length;
  $("done-sum").textContent = `${n} of ${STEPS.length} steps · check passed${S.tries > 1 ? ` (try ${S.tries})` : ""} · ${took(S.startedAt, S.finishedAt)}`;
  $("log").replaceChildren(...STEPS.map((st, k) => {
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
  if (S.finishedAt) S = fresh();
  if (!S.startedAt) S.startedAt = Date.now();
  if ((history.state || {}).screen !== "run") history.pushState({ screen: "run" }, "");
  keepAwake();
  show(S.log.length >= STEPS.length && S.log.every(Boolean) ? "quiz" : "step");
}
function doneStep() {
  S.log[S.i] = Date.now();
  if (S.i < STEPS.length - 1) { S.i++; show("step"); }
  else show("quiz");
}
function backStep() {
  if (S.i > 0) { S.i--; show("step"); }
  else history.back();   // 1 ステップ目で戻る → はじめの画面（popstate）
}
function answer() {
  S.tries++;
  const items = [...$("choices").children];
  if (S.sel === QUIZ.answer) {
    S.quizOk = true;
    items[S.sel].className = "right";
    $("quiz-note").textContent = "Correct. Lock, tag, and try to start.";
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
  if (S.screen === "start") { if (pinch || k === "ArrowRight") begin(); return; }
  if (S.screen === "step") {
    if (pinch || k === "ArrowRight" || k === "ArrowDown") doneStep();
    else backStep();
    return;
  }
  if (S.screen === "quiz") {
    if (S.quizOk) return;
    if (k === "ArrowUp" || k === "ArrowDown") {
      S.sel = (S.sel + (k === "ArrowDown" ? 1 : QUIZ.choices.length - 1)) % QUIZ.choices.length;
      $("quiz-note").textContent = "";
      drawQuiz();
      save();
    } else if (pinch || k === "ArrowRight") answer();
    else { S.i = STEPS.length - 1; show("step"); }
    return;
  }
  if (S.screen === "done" && (pinch || k === "ArrowRight")) { S = fresh(); show("start"); }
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
