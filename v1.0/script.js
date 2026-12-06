const questionBank = {
  sentences: [
    "Practice makes perfect when you type every single day.",
    "Learning to code requires patience, curiosity, and consistent effort.",
    "The quick brown fox jumps over the lazy dog near the river.",
    "Good design is as little design as possible."
  ],
  words: [
    "keyboard monitor window project design layout button speed accuracy",
    "student campus library notebook schedule focus rhythm practice",
    "browser folder script style color border margin padding"
  ],
  coding: [
    "function calculateScore(input, target) { return input === target; }",
    "const items = document.querySelectorAll('.card');",
    "let count = 0; for (let i = 0; i < list.length; i++) { count++; }"
  ]
};

const keyboardRows = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'"],
  ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"],
  [" "]
];

const categorySelect = document.getElementById("category-select");
const modeSelect = document.getElementById("mode-select");
const soundToggle = document.getElementById("sound-toggle");
const keyboardToggle = document.getElementById("keyboard-toggle");
const quoteDisplay = document.getElementById("quote-display");
const quoteInput = document.getElementById("quote-input");
const timeEl = document.getElementById("time");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const progressBar = document.getElementById("progress-bar");
const virtualKeyboard = document.getElementById("virtual-keyboard");
const resultCard = document.getElementById("result-card");
const resultText = document.getElementById("result-text");
const mistakeSummaryEl = document.getElementById("mistake-summary");
const restartBtn = document.getElementById("restart-btn");
const clearHistoryBtn = document.getElementById("clear-history-btn");
const historyList = document.getElementById("history-list");

let timer = null;
let startTime = null;
let isStarted = false;
let mistakeMap = {};
let audioCtx = null;

function playBeep(isCorrect) {
  if (!soundToggle.checked) return;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = isCorrect ? "sine" : "sawtooth";
  osc.frequency.value = isCorrect ? 520 : 180;
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.06);
}

function buildKeyboard() {
  virtualKeyboard.innerHTML = "";
  keyboardRows.forEach((row) => {
    const rowDiv = document.createElement("div");
    rowDiv.className = "kb-row";
    row.forEach((keyChar) => {
      const keyDiv = document.createElement("div");
      keyDiv.className = "kb-key" + (keyChar === " " ? " space" : "");
      keyDiv.dataset.key = keyChar;
      keyDiv.innerText = keyChar === " " ? "SPACE" : keyChar.toUpperCase();
      rowDiv.appendChild(keyDiv);
    });
    virtualKeyboard.appendChild(rowDiv);
  });
}

function highlightNextKey(nextChar) {
  document.querySelectorAll(".kb-key").forEach((el) => el.classList.remove("active"));
  if (!nextChar) return;
  const normalized = nextChar.toLowerCase();
  const targetKey = document.querySelector(`.kb-key[data-key="${CSS.escape(normalized)}"]`);
  if (targetKey) {
    targetKey.classList.add("active");
  }
}

function getInitialTimeDisplay() {
  const mode = modeSelect.value;
  return mode === "free" ? "0" : mode;
}

function renderHistory() {
  const records = JSON.parse(localStorage.getItem("typing_history_v1") || "[]");
  historyList.innerHTML = "";
  if (records.length === 0) {
    historyList.innerHTML = "<li>尚無練習紀錄，完成一輪後會自動儲存！</li>";
    return;
  }
  records.slice(0, 5).forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${item.category}（${item.mode}）</span><strong>${item.wpm} WPM / 準確率 ${item.accuracy}%</strong>`;
    historyList.appendChild(li);
  });
}

function saveHistory(wpm, accuracy) {
  const categoryName = categorySelect.options[categorySelect.selectedIndex].text;
  const modeName = modeSelect.options[modeSelect.selectedIndex].text;
  const records = JSON.parse(localStorage.getItem("typing_history_v1") || "[]");
  records.unshift({ category: categoryName, mode: modeName, wpm, accuracy });
  localStorage.setItem("typing_history_v1", JSON.stringify(records.slice(0, 10)));
  renderHistory();
}

function loadNewRound() {
  clearInterval(timer);
  isStarted = false;
  mistakeMap = {};

  timeEl.innerText = getInitialTimeDisplay();
  wpmEl.innerText = "0";
  accuracyEl.innerText = "100";
  progressBar.style.width = "0%";
  resultCard.classList.add("hidden");
  quoteInput.value = "";
  quoteInput.disabled = false;

  const list = questionBank[categorySelect.value];
  const selectedText = list[Math.floor(Math.random() * list.length)];

  quoteDisplay.innerHTML = "";
  selectedText.split("").forEach((char, idx) => {
    const span = document.createElement("span");
    span.innerText = char;
    if (idx === 0) span.classList.add("current");
    quoteDisplay.appendChild(span);
  });

  highlightNextKey(selectedText[0]);
  quoteInput.focus();
}

function updateWPM(seconds) {
  if (seconds <= 0) return 0;
  const words = quoteInput.value.length / 5;
  const wpm = Math.round(words / (seconds / 60));
  wpmEl.innerText = wpm;
  return wpm;
}

function finishRound(elapsedSeconds) {
  clearInterval(timer);
  quoteInput.disabled = true;
  highlightNextKey(null);

  const safeSeconds = Math.max(1, elapsedSeconds);
  const finalWpm = updateWPM(safeSeconds);
  const finalAcc = Number(accuracyEl.innerText);

  resultText.innerText = `耗時 ${safeSeconds} 秒，平均速度 ${finalWpm} WPM，準確率 ${finalAcc}%。`;

  const entries = Object.entries(mistakeMap).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    mistakeSummaryEl.innerText = "完美表現，全程沒有打錯任何字元！";
  } else {
    const topMistakes = entries
      .slice(0, 5)
      .map(([char, count]) => `「${char === " " ? "空白鍵" : char}」${count}次`)
      .join("、");
    mistakeSummaryEl.innerText = `易錯字元分析：${topMistakes}`;
  }

  resultCard.classList.remove("hidden");
  saveHistory(finalWpm, finalAcc);
}

function startTimer() {
  startTime = new Date();
  const mode = modeSelect.value;

  timer = setInterval(() => {
    const elapsed = Math.floor((new Date() - startTime) / 1000);
    if (mode === "free") {
      timeEl.innerText = elapsed;
      updateWPM(elapsed);
    } else {
      const limit = Number(mode);
      const remaining = Math.max(0, limit - elapsed);
      timeEl.innerText = remaining;
      updateWPM(Math.max(1, elapsed));
      if (remaining <= 0) finishRound(limit);
    }
  }, 500);
}

quoteInput.addEventListener("input", () => {
  if (quoteInput.disabled) return;
  if (!isStarted) {
    isStarted = true;
    startTimer();
  }

  const arrayQuote = quoteDisplay.querySelectorAll("span");
  const arrayValue = quoteInput.value.split("");
  let correctCount = 0;
  let allMatched = true;
  let lastCharCorrect = true;

  arrayQuote.forEach((charSpan, index) => {
    charSpan.classList.remove("current");
    const typedChar = arrayValue[index];

    if (typedChar == null) {
      charSpan.classList.remove("correct", "incorrect");
      allMatched = false;
    } else if (typedChar === charSpan.innerText) {
      charSpan.classList.add("correct");
      charSpan.classList.remove("incorrect");
      correctCount++;
    } else {
      charSpan.classList.add("incorrect");
      charSpan.classList.remove("correct");
      allMatched = false;
      if (index === arrayValue.length - 1) {
        lastCharCorrect = false;
        const targetChar = charSpan.innerText;
        mistakeMap[targetChar] = (mistakeMap[targetChar] || 0) + 1;
      }
    }
  });

  if (arrayValue.length > 0) {
    playBeep(lastCharCorrect);
    accuracyEl.innerText = Math.round((correctCount / arrayValue.length) * 100);
  } else {
    accuracyEl.innerText = "100";
  }

  const progress = Math.min(100, Math.round((arrayValue.length / arrayQuote.length) * 100));
  progressBar.style.width = progress + "%";

  const nextIndex = arrayValue.length;
  if (nextIndex < arrayQuote.length) {
    arrayQuote[nextIndex].classList.add("current");
    highlightNextKey(arrayQuote[nextIndex].innerText);
  } else {
    highlightNextKey(null);
  }

  if (allMatched && arrayValue.length === arrayQuote.length) {
    const elapsed = Math.max(1, Math.floor((new Date() - startTime) / 1000));
    finishRound(elapsed);
  }
});

keyboardToggle.addEventListener("change", () => {
  virtualKeyboard.classList.toggle("hidden", !keyboardToggle.checked);
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("typing_history_v1");
  renderHistory();
});

categorySelect.addEventListener("change", loadNewRound);
modeSelect.addEventListener("change", loadNewRound);
restartBtn.addEventListener("click", loadNewRound);

buildKeyboard();
renderHistory();
loadNewRound();