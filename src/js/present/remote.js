// Phone as a remote. Works on the live site through a tiny relay at /relay/ on the same server.
// The laptop and the phone only need internet; they do not need the same Wi-Fi.
import qrcode from "qrcode-generator";
import { el, icon, label } from "../ui/dom.js";

const RELAY = "/relay/";

export async function relayAvailable() {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(RELAY + "ping", { cache: "no-store", signal: ctl.signal });
    clearTimeout(t);
    return r.ok && (await r.text()).trim() === "ok";
  } catch {
    return false;
  }
}
function newRoom() {
  const a = "abcdefghijkmnpqrstuvwxyz23456789";
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => a[x % a.length]).join("");
}
async function post(room, chan, data) {
  try {
    await fetch(`${RELAY}${room}/${chan}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    });
    return true;
  } catch {
    return false;
  }
}
async function poll(room, chan, after) {
  try {
    const r = await fetch(`${RELAY}${room}/${chan}?after=${after}`, { cache: "no-store" });
    if (r.status !== 200) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export function qrSvg(text, size = 220) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount(),
    m = 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  const wrap = el("div", { class: "qr" });
  wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + m * 2} ${n + m * 2}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
  return wrap;
}

// Laptop side: reads phone commands and shares the current slide.
export class RemoteHost {
  constructor(room, onCmd, onPhone) {
    this.room = room;
    this.onCmd = onCmd;
    this.onPhone = onPhone;
    this.seq = 0;
    this.last = null;
    this.alive = true;
    this.loop();
  }
  async loop() {
    while (this.alive) {
      const r = await poll(this.room, "cmd", this.seq);
      if (!this.alive) break;
      if (r && r.seq > this.seq) {
        this.seq = r.seq;
        const cmds = (r.data && r.data.cmds) || [];
        for (const c of cmds) {
          if (this.last != null && c.id <= this.last) continue;
          this.last = c.id;
          if (c.cmd === "hello") this.onPhone && this.onPhone();
          else this.onCmd(c);
        }
      }
      await new Promise((res) => setTimeout(res, 600));
    }
  }
  publish(state) {
    this.pending = state;
    if (this.pubT) return;
    this.pubT = setTimeout(() => {
      this.pubT = 0;
      if (this.alive) post(this.room, "state", { ...this.pending, at: Date.now() });
    }, 250);
  }
  stop() {
    this.alive = false;
    clearTimeout(this.pubT);
    post(this.room, "state", { ended: true });
  }
}

// Dialog on the laptop with the QR code.
export async function remoteDialog({ root, current, attach, onCmd }) {
  const old = root.querySelector(".remote-dlg");
  if (old) return old.remove();
  const box = el("div", { class: "remote-dlg" });
  const close = el("button", { class: "sb", type: "button", title: "بند کریں · Close" }, icon("x", 18));
  close.addEventListener("click", () => box.remove());
  box.append(el("div", { class: "remote-head" }, label("فون کو ریموٹ بنائیں", "Use your phone as a remote"), close));
  const stop = (e) => e.stopPropagation();
  ["pointerdown", "pointerup", "click", "wheel"].forEach((t) => box.addEventListener(t, stop));
  root.appendChild(box);
  const body = el("div", { class: "remote-body" }, el("p", {}, label("جانچ ہو رہی ہے…", "Checking…")));
  box.appendChild(body);
  if (!(await relayAvailable())) {
    body.replaceChildren(
      el(
        "p",
        {},
        label(
          "فون ریموٹ صرف لائیو ویب سائٹ dikhao.qawexsolutions.com پر چلتا ہے، اور انٹرنیٹ چاہیے۔",
          "The phone remote works on the live site dikhao.qawexsolutions.com and needs internet.",
        ),
      ),
    );
    return;
  }
  let host = current();
  if (!host) {
    const status = { el: null };
    host = new RemoteHost(newRoom(), onCmd, () => {
      if (status.el) status.el.replaceChildren(icon("check", 16), label("فون جڑ گیا", "Phone connected"));
      if (status.el) status.el.classList.add("ok");
    });
    host.status = status;
    attach(host);
  }
  const url = location.href.split("#")[0] + "#remote/" + host.room;
  const st = el("div", { class: "remote-status" }, label("فون کا انتظار ہے", "Waiting for the phone"));
  host.status.el = st;
  body.replaceChildren(
    qrSvg(url, 200),
    el(
      "ol",
      { class: "remote-steps" },
      el("li", {}, label("فون کے کیمرے سے یہ کوڈ اسکین کریں", "Scan this code with the phone camera")),
      el("li", {}, label("فون پر بڑے بٹن سے اگلی سلائیڈ پر جائیں", "Tap the big button on the phone for the next slide")),
    ),
    el("input", { class: "field remote-url", readonly: true, value: url, dir: "ltr", onclick: (e) => e.target.select() }),
    st,
  );
}

// ---------------- phone page: #remote/<room> ----------------
export function renderRemotePage(root, room) {
  document.title = "ریموٹ · Dikhao remote";
  root.innerHTML = "";
  const base = Date.now();
  let n = 0;
  const cmds = [];
  const sendCmd = (cmd, extra = {}) => {
    cmds.push({ id: base + ++n, cmd, ...extra });
    while (cmds.length > 20) cmds.shift();
    post(room, "cmd", { cmds });
    if (navigator.vibrate) navigator.vibrate(12);
  };
  const count = el("div", { class: "rm-count", dir: "ltr" }, "– / –");
  const title = el("div", { class: "rm-title" });
  const timer = el("div", { class: "rm-timer", dir: "ltr" }, "00:00");
  const notes = el("div", { class: "rm-notes", dir: "rtl" });
  const nextT = el("div", { class: "rm-next" });
  const status = el("div", { class: "rm-status" }, label("لیپ ٹاپ سے جڑ رہے ہیں…", "Connecting to the laptop…"));
  const big = (ic, ur, en, cmd, cls) => {
    const b = el("button", { class: "rm-btn " + cls, type: "button" }, icon(ic, 30), label(ur, en));
    b.addEventListener("click", () => sendCmd(cmd));
    return b;
  };
  let size = 22;
  const zoom = (d) => {
    size = Math.max(14, Math.min(44, size + d));
    notes.style.fontSize = size + "px";
  };
  const zIn = el("button", { class: "rm-z", type: "button", title: "بڑے حروف · Larger" }, icon("plus", 18));
  const zOut = el("button", { class: "rm-z", type: "button", title: "چھوٹے حروف · Smaller" }, icon("minus", 18));
  zIn.addEventListener("click", () => zoom(3));
  zOut.addEventListener("click", () => zoom(-3));
  zoom(0);
  root.appendChild(
    el(
      "div",
      { class: "rm", dir: "rtl" },
      el("header", { class: "rm-head" }, el("span", { class: "brand-ur" }, "دکھاؤ"), el("span", {}, label("ریموٹ", "Remote")), count, timer),
      status,
      title,
      el("div", { class: "rm-notes-wrap" }, el("div", { class: "rm-notes-bar" }, label("نوٹس", "Notes"), zOut, zIn), notes),
      nextT,
      el(
        "div",
        { class: "rm-btns" },
        big("chevron-right", "پچھلی", "Previous", "prev", "rm-prev"),
        big("circle-stop", "کالی اسکرین", "Black", "black", "rm-black"),
        big("chevron-left", "اگلی", "Next", "next", "rm-nextbtn"),
      ),
    ),
  );
  let seq = 0,
    st = null,
    gotAt = 0;
  sendCmd("hello");
  const fmt = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  setInterval(() => {
    if (st && !st.ended) timer.textContent = fmt(st.elapsed + (Date.now() - gotAt));
  }, 500);
  (async function loop() {
    for (;;) {
      const r = await poll(room, "state", seq);
      if (r && r.seq > seq) {
        seq = r.seq;
        st = r.data;
        gotAt = Date.now();
        if (st.ended) {
          status.replaceChildren(label("پیشکش ختم ہو گئی", "The show has ended"));
          status.className = "rm-status";
        } else {
          status.replaceChildren(icon("check", 16), label("جڑا ہوا", "Connected"));
          status.className = "rm-status ok";
          const end = st.idx >= st.total;
          count.textContent = end ? "End" : `${st.idx + 1} / ${st.total}`;
          title.textContent = st.title || "";
          notes.textContent = st.notes || "";
          nextT.replaceChildren(
            st.steps > st.step
              ? label(`اسی سلائیڈ پر ${st.steps - st.step} حصے باقی`, `${st.steps - st.step} more on this slide`)
              : st.next
                ? label("اگلی: " + st.next, "Next slide")
                : label("یہ آخری سلائیڈ ہے", "Last slide"),
          );
        }
      }
      await new Promise((res) => setTimeout(res, 900));
    }
  })();
}
