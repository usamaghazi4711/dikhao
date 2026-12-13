import { toast } from "../ui/dom.js";
import { addTextBox, app, selectedItems } from "../core/state.js";
import { editingEl, restoreFocus } from "./format.js";
import { normalizeDigits } from "../urdu/roman.js";
import { insertUrdu } from "../urdu/typing.js";
import { refreshRibbon } from "./ribbon.js";
import { notesEl, startEditing } from "./editor.js";

var recognizer = null;
function isListening() {
  return !!recognizer;
}
function toggleVoice() {
  if (recognizer) return stopVoice();
  let e = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!e) {
    toast(
      "اس براؤزر میں آواز سے لکھنا دستیاب نہیں۔ Chrome استعمال کریں۔",
      "Voice typing is not available in this browser. Try Chrome.",
      "warn",
    );
    return;
  }
  if (!navigator.onLine) {
    toast("آواز سے لکھنے کے لیے انٹرنیٹ چاہیے۔", "Voice typing needs internet.", "warn");
    return;
  }
  if (!app.editing) {
    let t = selectedItems().find((n) => n.type === "text");
    if (t) startEditing(t.id);
    else {
      let n = addTextBox();
      startEditing(n.id);
    }
  }
  ((recognizer = new e()),
    (recognizer.lang = "ur-PK"),
    (recognizer.continuous = true),
    (recognizer.interimResults = false),
    (recognizer.onresult = (t) => {
      for (let n = t.resultIndex; n < t.results.length; n++) {
        if (!t.results[n].isFinal) continue;
        let a = normalizeDigits(t.results[n][0].transcript.trim());
        a &&
          (app.editing && editingEl()
            ? (restoreFocus(), insertUrdu(a + " "))
            : document.activeElement === notesEl && insertUrdu(a + " "));
      }
    }),
    (recognizer.onerror = (t) => {
      t.error === "not-allowed" || t.error === "service-not-allowed"
        ? toast("مائیک کی اجازت نہیں ملی۔", "Microphone permission was not given.", "warn")
        : t.error === "network" &&
          toast("آواز سے لکھنے کے لیے انٹرنیٹ چاہیے۔", "Voice typing needs internet.", "warn");
    }),
    (recognizer.onend = () => {
      ((recognizer = null), refreshRibbon());
    }));
  try {
    (recognizer.start(), toast("بولیں، دکھاؤ لکھ رہا ہے", "Speak now, Dikhao is listening"));
  } catch {
    recognizer = null;
  }
  refreshRibbon();
}
function stopVoice() {
  if (recognizer) {
    try {
      recognizer.stop();
    } catch {}
    recognizer = null;
  }
  refreshRibbon();
}

export { isListening, stopVoice, toggleVoice };
