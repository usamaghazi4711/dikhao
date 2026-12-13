import { el, icon, label, modal } from "../ui/dom.js";
import { KEY_GUIDE } from "../urdu/roman.js";

function openHelp(e = "start") {
  let t = [
      ["start", "شروع کیسے کریں", "Getting started"],
      ["keys", "اردو کی بورڈ", "Urdu keyboard"],
      ["shortcuts", "شارٹ کٹس", "Shortcuts"],
    ],
    n = el("div", {
      class: "help",
    }),
    a = el("div", {
      class: "help-tabs",
    }),
    i = el("div", {
      class: "help-content",
    }),
    o = (s) => {
      if (
        (a.querySelectorAll("button").forEach((c) => c.classList.toggle("on", c.dataset.id === s)),
        (i.innerHTML = ""),
        s === "start")
      )
        i.append(
          helpRow(
            "mouse-pointer-click",
            "کسی بھی خانے پر کلک کریں اور لکھنا شروع کریں۔",
            "Click any box and start typing.",
          ),
          helpRow(
            "languages",
            "رومن اردو میں لکھیں: salam لکھ کر جگہ دبائیں تو سلام بن جائے گا۔ غلط بنے تو فوراً Backspace دبائیں۔",
            "Type Roman Urdu: salam then space gives سلام. If it is wrong, press Backspace right away.",
          ),
          helpRow(
            "keyboard",
            "F2 دبا کر انگریزی اور اردو کے درمیان بدلیں۔",
            "Press F2 to switch between English and Urdu.",
          ),
          helpRow(
            "move",
            "خانے کو کنارے سے پکڑ کر کھسکائیں، کونوں سے چھوٹا بڑا کریں۔",
            "Drag a box by its edge to move it, use the corners to resize.",
          ),
          helpRow(
            "layout-template",
            "ہر سلائیڈ کی ترتیب بدل سکتے ہیں، آپ کا لکھا ہوا متن نہیں مٹے گا۔",
            "You can change any slide layout. Your text stays.",
          ),
          helpRow(
            "grip-vertical",
            "دائیں طرف سلائیڈوں کو کھینچ کر ترتیب بدلیں۔ دائیں کلک سے مزید کام۔",
            "Drag slides on the right to reorder. Right click for more.",
          ),
          helpRow(
            "hard-drive",
            "ہر تبدیلی خود بخود اس ڈیوائس پر محفوظ ہوتی ہے، انٹرنیٹ کے بغیر بھی۔",
            "Every change saves on this device by itself, even without internet.",
          ),
          helpRow(
            "image-plus",
            "تصویر لگانے کے لیے: شامل کریں میں تصویر دبائیں، یا تصویر کاپی کر کے Ctrl+V کریں، یا فائل سلائیڈ پر کھینچ کر چھوڑیں۔",
            "To add a picture: Insert, Picture. Or copy a picture and press Ctrl+V, or drag the file onto the slide.",
          ),
          helpRow(
            "shapes",
            "شکل پر دو بار کلک کر کے اس کے اندر لکھیں۔ اوپر کا گول نشان کھینچ کر گھمائیں۔",
            "Double click a shape to type inside it. Drag the round handle on top to rotate.",
          ),
          helpRow(
            "table",
            "جدول میں Tab سے اگلے خانے میں جائیں۔ آخری خانے میں Tab دبائیں تو نئی قطار بن جائے گی۔",
            "In a table, Tab goes to the next cell. Tab in the last cell adds a new row.",
          ),
        );
      else if (s === "keys") {
        let c = el("div", {
          class: "key-grid",
        });
        for (let [d, u] of KEY_GUIDE)
          c.appendChild(
            el(
              "div",
              {
                class: "key",
              },
              el(
                "kbd",
                {
                  dir: "ltr",
                },
                d,
              ),
              el("span", {}, u),
            ),
          );
        i.append(
          el(
            "p",
            {
              class: "help-p",
            },
            label(
              "اردو فونیٹک کی بورڈ میں ہر حرف کی اپنی کلید ہے۔ بڑے حروف کے لیے Shift دبائیں۔ ہندسے ہمیشہ 0 سے 9 لکھے جاتے ہیں۔",
              "In the phonetic keyboard each letter has its own key. Hold Shift for the capital letters. Numbers are always written 0 to 9.",
            ),
          ),
          c,
        );
      } else {
        let c = [
          ["Ctrl+M", "نئی سلائیڈ", "New slide"],
          ["Ctrl+D", "نقل بنائیں", "Duplicate"],
          ["Ctrl+Z", "واپس", "Undo"],
          ["Ctrl+Y", "دوبارہ", "Redo"],
          ["Ctrl+B / I / U", "موٹا، ترچھا، خط کشیدہ", "Bold, italic, underline"],
          ["Ctrl+F", "تلاش", "Find"],
          ["Ctrl+H", "تبدیل", "Replace"],
          ["Ctrl+C / V", "خانہ کاپی اور چسپاں", "Copy and paste a box"],
          ["F2", "انگریزی / اردو", "English or Urdu typing"],
          ["Enter", "چنے ہوئے خانے میں لکھیں", "Type in the selected box"],
          ["Esc", "لکھنا ختم کریں", "Stop typing"],
          ["Delete", "خانہ یا سلائیڈ حذف کریں", "Delete box or slide"],
          ["Arrows", "خانہ کھسکائیں", "Nudge a box"],
          ["Page Up / Down", "پچھلی یا اگلی سلائیڈ", "Previous or next slide"],
          ["Ctrl+X", "کاٹیں", "Cut"],
          ["Ctrl+G", "چیزیں جوڑیں", "Group objects"],
          ["Ctrl+Shift+G", "گروپ الگ کریں", "Ungroup"],
          ["Ctrl+] / [", "ایک قدم آگے یا پیچھے", "Bring forward or send backward"],
          ["Ctrl+Shift+] / [", "سب سے آگے یا پیچھے", "Bring to front or send to back"],
          ["Ctrl+Arrows", "1 پوائنٹ کھسکائیں", "Nudge by 1 point"],
          [
            "Shift",
            "گھماتے وقت 15 درجے کے قدم، کونے سے سائز بدلتے وقت شکل برقرار",
            "Rotate in 15° steps, keep shape when resizing",
          ],
          ["Alt", "کھینچتے وقت سیدھ کی لکیریں بند", "Drag without snapping"],
          ["Tab", "اگلی چیز چنیں، جدول میں اگلا خانہ", "Select the next object, or next table cell"],
        ];
        i.append(
          el(
            "table",
            {
              class: "keys-table",
            },
            ...c.map(([d, u, h]) =>
              el(
                "tr",
                {},
                el(
                  "td",
                  {},
                  el(
                    "kbd",
                    {
                      dir: "ltr",
                    },
                    d,
                  ),
                ),
                el("td", {}, label(u, h)),
              ),
            ),
          ),
        );
      }
    };
  for (let [s, c, d] of t) {
    let u = el(
      "button",
      {
        class: "help-tab",
        type: "button",
        dataset: {
          id: s,
        },
      },
      label(c, d),
    );
    (u.addEventListener("click", () => o(s)), a.appendChild(u));
  }
  (n.append(a, i),
    o(e),
    modal({
      ur: "رہنمائی",
      en: "Help guide",
      body: n,
      cancel: false,
      okUr: "بند کریں",
      okEn: "Close",
      wide: true,
    }));
}
function helpRow(e, t, n) {
  return el(
    "div",
    {
      class: "help-row",
    },
    icon(e, 18),
    label(t, n),
  );
}

export { openHelp };
