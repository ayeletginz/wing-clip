const QUESTIONS = [
  "מה המסר המרכזי של השיר?",
  "מה היית רוצה שהצופים ירגישו בזמן הצפייה בקליפ?",
  "עם איזו מחשבה או תובנה היית רוצה שהם יישארו בסוף הקליפ?",
  "מה החיבור האישי שלך לשיר? האם יש סיפור או השראה שעומדים מאחוריו?",
  "האם יש משפט, רגע מוזיקלי או חלק מסוים בשיר שחשוב לך לקבל בו דגש ויזואלי מיוחד?",
];
const KEY = "wing-clip-form";
const $ = (id) => document.getElementById(id);
const form = $("form");

$("questions").innerHTML = QUESTIONS.map((q, i) => `
  <div class="q"><label for="q${i + 1}"><span class="num" aria-hidden="true">${i + 1}</span><span>${q}</span></label>
  <textarea id="q${i + 1}" name="q${i + 1}" rows="3" maxlength="5000"></textarea></div>`).join("");

const FIELDS = ["name", "song", ...QUESTIONS.map((_, i) => `q${i + 1}`)];
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } },
  clear() { try { localStorage.removeItem(KEY); } catch {} },
};
const draft = store.get();
FIELDS.forEach((f) => { if (draft[f]) $(f).value = draft[f]; });

const values = () => Object.fromEntries(FIELDS.map((f) => [f, $(f).value.trim()]));
function refresh() {
  const v = values();
  $("progress").style.transform = `scaleX(${FIELDS.filter((f) => v[f]).length / FIELDS.length})`;
  document.querySelectorAll(".q textarea").forEach((t) => {
    t.parentElement.classList.toggle("filled", !!t.value.trim());
    t.style.height = "auto";
    t.style.height = t.scrollHeight + 3 + "px";
  });
}
function setErr(f, on) {
  $("e-" + f).hidden = !on;
  on ? $(f).setAttribute("aria-invalid", "true") : $(f).removeAttribute("aria-invalid");
}
form.addEventListener("input", (e) => {
  refresh();
  if ((e.target.id === "name" || e.target.id === "song") && e.target.value.trim()) setErr(e.target.id, false);
  $("formErr").hidden = true;
  if (!store.set(values())) $("draftNote").hidden = true;
});
addEventListener("resize", refresh);
document.fonts?.ready.then(refresh);
refresh();

function fail(msg) { $("formErr").textContent = msg; $("formErr").hidden = false; }

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = form.querySelector(".btn-send");
  if (btn.disabled) return;
  const v = values();
  const missing = ["name", "song"].filter((f) => { setErr(f, !v[f]); return !v[f]; });
  if (missing.length) { $(missing[0]).focus(); return; }
  if (!QUESTIONS.some((_, i) => v[`q${i + 1}`])) { fail("עוד לא נכתבה אף תשובה. אפשר להתחיל מהשאלה שהכי קל לענות עליה"); return; }

  btn.disabled = true;
  $("sendText").textContent = "שולחים";
  $("formErr").hidden = true;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 45000);
  try {
    const body = new URLSearchParams();
    for (const [f, entry] of Object.entries(WING_FORM.fields)) body.set("entry." + entry, v[f]);
    // גוגל לא מחזיר אישור קריא לאתר חיצוני; תקלה בחיבור כן נתפסת כאן
    if (!form.website.value) await fetch(WING_FORM.url, { method: "POST", mode: "no-cors", signal: ctl.signal, body });
    store.clear();
    finish(v);
  } catch (err) {
    console.error(err);
    fail("התשובות לא נשלחו. כל מה שכתבת עדיין כאן, כדאי לבדוק את החיבור לאינטרנט ולנסות שוב");
  } finally {
    clearTimeout(timer);
    btn.disabled = false;
    $("sendText").textContent = "שליחת התשובות";
  }
});

function finish(v) {
  form.hidden = true;
  document.body.classList.add("sent");
  QUESTIONS.forEach((q, i) => {
    const a = v[`q${i + 1}`];
    if (!a) return;
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = q; dd.textContent = a;
    $("recap").append(dt, dd);
  });
  $("progress").style.transform = "scaleX(1)";
  $("done").hidden = false;
  scrollTo(0, 0);
  $("done").focus({ preventScroll: true });
}
