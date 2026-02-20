let questions = [];
let answers = {};

// ✅ default state (do NOT read localStorage on init)
let state = {
  index: 0,
  correct: 0,
  attempted: 0,
  timeLeft: 120
};

let timerInterval = null;
let selected = [];

/* ============================
   INITIAL LOAD (questions + answers + progress.json)
============================ */
Promise.all([
  fetch("questions.json").then(r => r.json()),
  fetch("answers.json").then(r => r.json()),
  fetch("http://localhost:5000/load").then(r => r.json())
])
.then(([q, a, savedState]) => {
  questions = q;
  answers = a;

  // ✅ restore progress from file if available
  if (savedState && Object.keys(savedState).length) {
    state = savedState;
  }

  loadQuestion();
  updateTimerUI();
  startTimer();
});


/* ============================
   LOAD QUESTION
============================ */
function loadQuestion() {
  const q = questions[state.index];

  document.getElementById("questionText").innerText = q.question;
  document.getElementById("progress").innerText =
    `Question ${state.index + 1} / ${questions.length}`;

  document.getElementById("score").innerText =
    `Score: ${
      state.attempted
        ? Math.round((state.correct / state.attempted) * 100)
        : 0
    }%`;

  const optDiv = document.getElementById("options");
  optDiv.innerHTML = "";
  selected = [];

  q.options.forEach(opt => {
    const d = document.createElement("div");
    d.className = "option";
    d.innerText = opt;
    d.onclick = () => toggleOption(d, opt[0], q.multiple);
    optDiv.appendChild(d);
  });

  document.getElementById("actionBtn").innerText = "Skip";
}


/* ============================
   OPTION SELECTION
============================ */
function toggleOption(div, letter, multiple) {
  if (!multiple) {
    document.querySelectorAll(".option")
      .forEach(o => o.classList.remove("selected"));
    selected = [];
  }

  div.classList.toggle("selected");

  selected.includes(letter)
    ? selected = selected.filter(x => x !== letter)
    : selected.push(letter);

  document.getElementById("actionBtn").innerText = "Check";
}


/* ============================
   ACTION BUTTON
============================ */
document.getElementById("actionBtn").onclick = () => {
  const btn = document.getElementById("actionBtn");

  if (btn.innerText === "Skip") {
    nextQuestion();
  } else if (btn.innerText === "Check") {
    checkAnswer();
  } else {
    nextQuestion();
  }
};


/* ============================
   CHECK ANSWER
============================ */
function checkAnswer() {
  // ✅ stop timer on Check
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  const correctAns = answers[questions[state.index].id] || [];

  document.querySelectorAll(".option").forEach(o => {
    const letter = o.innerText[0];
    if (correctAns.includes(letter)) o.classList.add("correct");
    else if (selected.includes(letter)) o.classList.add("wrong");
  });

  if (
    JSON.stringify([...selected].sort()) ===
    JSON.stringify([...correctAns].sort())
  ) {
    state.correct++;
  }

  state.attempted++;
  save();

  document.getElementById("actionBtn").innerText = "Next";
}


/* ============================
   NEXT QUESTION
============================ */
function nextQuestion() {
  state.index++;
  state.timeLeft = 120;
  save();

  loadQuestion();

  // ✅ force UI reset immediately
  document.getElementById("timer").innerText = "02:00";

  startTimer();
}


/* ============================
   TIMER
============================ */
function startTimer() {
  if (timerInterval) clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    state.timeLeft--;

    // ✅ auto-next only after -3 minutes
    if (state.timeLeft <= -1800000) {
      nextQuestion();
      return;
    }

    updateTimerUI();
    save();
  }, 1000);
}

function updateTimerUI() {
  const sign = state.timeLeft < 0 ? "-" : "";
  const abs = Math.abs(state.timeLeft);
  const min = Math.floor(abs / 60);
  const sec = abs % 60;

  document.getElementById("timer").innerText =
    `${sign}${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}


/* ============================
   PAUSE / RESUME
============================ */
document.getElementById("pauseBtn").onclick = () => {
  const btn = document.getElementById("pauseBtn");

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.innerText = "Resume";
  } else {
    startTimer();
    btn.innerText = "Pause";
  }
};


/* ============================
   SAVE STATE
============================ */
function save() {
  // local backup (optional but safe)
  localStorage.setItem("progress", JSON.stringify(state));

  // backend persistence
  fetch("http://localhost:5000/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  });
}
