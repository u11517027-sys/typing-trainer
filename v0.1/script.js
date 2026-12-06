const quotes = [
  "Practice makes perfect when you type every single day.",
  "Learning to code requires patience, curiosity, and consistent effort.",
  "The quick brown fox jumps over the lazy dog near the river.",
  "Good design is as little design as possible."
];

const quoteDisplay = document.getElementById("quote-display");
const quoteInput = document.getElementById("quote-input");
const timeEl = document.getElementById("time");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const restartBtn = document.getElementById("restart-btn");

let timer = null;
let startTime = null;
let isStarted = false;

function loadNewQuote() {
  clearInterval(timer);
  isStarted = false;
  timeEl.innerText = "0";
  wpmEl.innerText = "0";
  accuracyEl.innerText = "100";
  quoteInput.value = "";
  quoteInput.disabled = false;

  const randomIndex = Math.floor(Math.random() * quotes.length);
  const selectedQuote = quotes[randomIndex];

  quoteDisplay.innerHTML = "";
  selectedQuote.split("").forEach((char) => {
    const span = document.createElement("span");
    span.innerText = char;
    quoteDisplay.appendChild(span);
  });

  quoteInput.focus();
}

function startTimer() {
  startTime = new Date();
  timer = setInterval(() => {
    const seconds = Math.floor((new Date() - startTime) / 1000);
    timeEl.innerText = seconds;
    calculateWPM(seconds);
  }, 1000);
}

function calculateWPM(seconds) {
  if (seconds === 0) return;
  const typedChars = quoteInput.value.length;
  const words = typedChars / 5;
  const minutes = seconds / 60;
  const wpm = Math.round(words / minutes);
  wpmEl.innerText = wpm;
}

quoteInput.addEventListener("input", () => {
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
    }
  });

  if (arrayValue.length > 0) {
    const accuracy = Math.round((correctCount / arrayValue.length) * 100);
    accuracyEl.innerText = accuracy;
  } else {
    accuracyEl.innerText = "100";
  }

  if (allMatched && arrayValue.length === arrayQuote.length) {
    clearInterval(timer);
    const totalSeconds = Math.max(1, Math.floor((new Date() - startTime) / 1000));
    calculateWPM(totalSeconds);
    quoteInput.disabled = true;
  }
});

restartBtn.addEventListener("click", loadNewQuote);

loadNewQuote();