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

const categorySelect = document.getElementById("category-select");
const modeSelect = document.getElementById("mode-select");
const quoteDisplay = document.getElementById("quote-display");
const quoteInput = document.getElementById("quote-input");
const timeEl = document.getElementById("time");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const mistakeSummaryEl = document.getElementById("mistake-summary");
const restartBtn = document.getElementById("restart-btn");

let timer = null;
let startTime = null;
let isStarted = false;
let mistakeMap = {};

function getInitialTimeDisplay() {
  const mode = modeSelect.value;
  return mode === "free" ? "0" : mode;
}

function loadNewRound() {
  clearInterval(timer);
  isStarted = false;
  mistakeMap = {};

  timeEl.innerText = getInitialTimeDisplay();
  wpmEl.innerText = "0";
  accuracyEl.innerText = "100";
  mistakeSummaryEl.innerText = "";
  quoteInput.value = "";
  quoteInput.disabled = false;

  const category = categorySelect.value;
  const list = questionBank[category];
  const selectedText = list[Math.floor(Math.random() * list.length)];

  quoteDisplay.innerHTML = "";
  selectedText.split("").forEach((char) => {
    const span = document.createElement("span");
    span.innerText = char;
    quoteDisplay.appendChild(span);
  });

  quoteInput.focus();
}

function renderMistakeSummary() {
  const entries = Object.entries(mistakeMap).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    mistakeSummaryEl.innerText = "目前沒有記錄到打錯的字元，繼續保持！";
    return;
  }

  const topMistakes = entries
    .slice(0, 5)
    .map(([char, count]) => `「${char === " " ? "空白鍵" : char}」${count}次`)
    .join("、");

  mistakeSummaryEl.innerText = `易錯字元提示：${topMistakes}`;
}

function finishRound(elapsedSeconds) {
  clearInterval(timer);
  quoteInput.disabled = true;
  const safeSeconds = Math.max(1, elapsedSeconds);
  updateWPM(safeSeconds);
  renderMistakeSummary();
}

function updateWPM(seconds) {
  if (seconds <= 0) return;
  const typedChars = quoteInput.value.length;
  const words = typedChars / 5;
  const minutes = seconds / 60;
  wpmEl.innerText = Math.round(words / minutes);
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

      if (remaining <= 0) {
        finishRound(limit);
      }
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

  arrayQuote.forEach((charSpan, index) => {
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
        const targetChar = charSpan.innerText;
        mistakeMap[targetChar] = (mistakeMap[targetChar] || 0) + 1;
      }
    }
  });

  if (arrayValue.length > 0) {
    accuracyEl.innerText = Math.round((correctCount / arrayValue.length) * 100);
  } else {
    accuracyEl.innerText = "100";
  }

  if (allMatched && arrayValue.length === arrayQuote.length) {
    const elapsed = Math.max(1, Math.floor((new Date() - startTime) / 1000));
    finishRound(elapsed);
  }
});

categorySelect.addEventListener("change", loadNewRound);
modeSelect.addEventListener("change", loadNewRound);
restartBtn.addEventListener("click", loadNewRound);

loadNewRound();