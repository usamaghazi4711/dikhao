import { PHONETIC_KEYS, normalizeDigits, romanToUrdu } from "./roman.js";

var typing = {
    mode: "roman",
    english: false,
    onChange: null,
  },
  lastConversion = null,
  skipWord = null,
  handledKey = false,
  WORD_END_KEYS = new Set([" ", "Enter", "Tab"]),
  PUNCTUATION = {
    ".": "۔",
    ",": "،",
    "?": "؟",
    ";": "؛",
    "!": "!",
    ":": ":",
  };
function setTypingMode(e) {
  ((typing.mode = e), (typing.english = false), typing.onChange && typing.onChange());
}
function toggleEnglish() {
  typing.mode !== "off" && ((typing.english = !typing.english), typing.onChange && typing.onChange());
}
function isTypingTarget(e) {
  return e
    ? !!(
        e.isContentEditable ||
        e.tagName === "TEXTAREA" ||
        (e.tagName === "INPUT" && (e.type === "text" || e.type === "search") && e.dataset.urdu !== "off")
      )
    : false;
}
function insertText(e) {
  document.execCommand("insertText", false, e);
}
function wordBeforeCaret(e) {
  if (e.isContentEditable) {
    let a = window.getSelection();
    if (!a.rangeCount || !a.isCollapsed) return null;
    let i = a.getRangeAt(0),
      o = i.startContainer;
    if (o.nodeType !== 3) return null;
    let c = o.nodeValue.slice(0, i.startOffset).match(/[A-Za-z']+$/);
    return c
      ? {
          word: c[0],
          select() {
            let d = document.createRange();
            (d.setStart(o, i.startOffset - c[0].length),
              d.setEnd(o, i.startOffset),
              a.removeAllRanges(),
              a.addRange(d));
          },
        }
      : null;
  }
  let t = e.selectionStart;
  if (t == null || t !== e.selectionEnd) return null;
  let n = e.value.slice(0, t).match(/[A-Za-z']+$/);
  return n
    ? {
        word: n[0],
        select() {
          e.setSelectionRange(t - n[0].length, t);
        },
      }
    : null;
}
function textBeforeCaret(e, t) {
  if (e.isContentEditable) {
    let n = window.getSelection();
    if (!n.rangeCount) return "";
    let a = n.getRangeAt(0);
    return a.startContainer.nodeType !== 3
      ? ""
      : a.startContainer.nodeValue.slice(Math.max(0, a.startOffset - t), a.startOffset);
  }
  return e.value.slice(Math.max(0, e.selectionStart - t), e.selectionStart);
}
function selectBack(e, t) {
  if (e.isContentEditable) {
    let n = window.getSelection(),
      a = n.getRangeAt(0),
      i = document.createRange();
    (i.setStart(a.startContainer, a.startOffset - t),
      i.setEnd(a.startContainer, a.startOffset),
      n.removeAllRanges(),
      n.addRange(i));
  } else {
    let n = e.selectionStart;
    e.setSelectionRange(n - t, n);
  }
}
function convertWord(e) {
  let t = wordBeforeCaret(e);
  if (!t) return false;
  if (skipWord && skipWord === t.word) return ((skipWord = null), false);
  let n = romanToUrdu(t.word);
  return !n || n === t.word
    ? false
    : (t.select(),
      insertText(n),
      (lastConversion = {
        roman: t.word,
        urdu: n,
        at: Date.now(),
      }),
      true);
}
function onTypingKeydown(e) {
  handledKey = false;
  let t = e.target;
  if (e.key === "F2") {
    (isTypingTarget(t) || document.querySelector('.txt[contenteditable="true"]')) &&
      (e.preventDefault(), toggleEnglish());
    return;
  }
  if (
    !(!isTypingTarget(t) || typing.mode === "off" || typing.english) &&
    !(e.ctrlKey || e.metaKey || e.altKey || e.isComposing)
  ) {
    if (typing.mode === "phonetic") {
      let n = PHONETIC_KEYS[e.key];
      n && e.key.length === 1 && (e.preventDefault(), insertText(n), (handledKey = true));
      return;
    }
    if (e.key === "Backspace" && lastConversion && Date.now() - lastConversion.at < 8e3) {
      let n = textBeforeCaret(t, lastConversion.urdu.length + 1);
      if (n === lastConversion.urdu + " " || n === lastConversion.urdu) {
        e.preventDefault();
        let a = n.length;
        (selectBack(t, a),
          insertText(lastConversion.roman),
          (skipWord = lastConversion.roman),
          (lastConversion = null),
          (handledKey = true));
        return;
      }
    }
    if (WORD_END_KEYS.has(e.key)) {
      if (e.key === "Tab" && !t.isContentEditable) return;
      (convertWord(t), (handledKey = true));
      return;
    }
    if (PUNCTUATION[e.key] && e.key.length === 1) {
      let n = !!wordBeforeCaret(t);
      convertWord(t);
      let a = textBeforeCaret(t, 1);
      ((n || /[؀-ۿ\s]/.test(a) || a === "") && (e.preventDefault(), insertText(PUNCTUATION[e.key])),
        (handledKey = true));
      return;
    }
    e.key.length === 1 && (lastConversion = null);
  }
}
function onTypingBeforeInput(e) {
  let t = e.target;
  isTypingTarget(t) &&
    e.inputType === "insertText" &&
    e.data &&
    /[٠-٩۰-۹]/.test(e.data) &&
    e.cancelable &&
    (e.preventDefault(), insertText(normalizeDigits(e.data)));
}
function onTypingInput(e) {
  let t = e.target;
  if (!isTypingTarget(t) || handledKey) {
    handledKey = false;
    return;
  }
  if (!(typing.mode !== "roman" || typing.english) && e.inputType === "insertText" && e.data === " ")
    if (t.isContentEditable) {
      let n = window.getSelection();
      (n.modify && n.modify("move", "backward", "character"),
        convertWord(t),
        n.modify && n.modify("move", "forward", "character"));
    } else {
      let n = t.selectionStart;
      (t.setSelectionRange(n - 1, n - 1), convertWord(t));
      let a = t.selectionStart;
      t.setSelectionRange(a + 1, a + 1);
    }
}
function onTypingPaste(e) {
  if (!(e.target.closest ? e.target.closest('[contenteditable="true"]') : null)) return;
  e.preventDefault();
  let n = (e.clipboardData && e.clipboardData.getData("text/plain")) || "";
  insertText(
    normalizeDigits(
      n.replace(
        /\r\n?/g,
        `
`,
      ),
    ),
  );
}
function installTyping() {
  (document.addEventListener("keydown", onTypingKeydown, true),
    document.addEventListener("beforeinput", onTypingBeforeInput, true),
    document.addEventListener("input", onTypingInput, true),
    document.addEventListener("paste", onTypingPaste, true));
}
function insertUrdu(e) {
  insertText(normalizeDigits(e));
}

export { insertUrdu, installTyping, setTypingMode, toggleEnglish, typing };
