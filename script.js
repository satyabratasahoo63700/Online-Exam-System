// Global Variables
let currentQuestionIndex = 0;
let questions = [];
let answers = [];
let timer = 1800; // 30 minutes in seconds
let timerInterval;
let warningCount = 0;
let isFullscreen = false;
let activityLog = [];
let idleTimer;
let lastActivity = Date.now();
let webcamStream;

// Sample Questions (in a real app, this would come from a server)
const sampleQuestions = [
  {
    question: "What is the capital of France?",
    options: ["Paris", "London", "Berlin", "Madrid"],
    correct: "A",
  },
  {
    question: "Which planet is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Saturn"],
    correct: "B",
  },
  {
    question: "What is 2 + 2?",
    options: ["3", "4", "5", "6"],
    correct: "B",
  },
  {
    question: "Who wrote 'Romeo and Juliet'?",
    options: [
      "Charles Dickens",
      "William Shakespeare",
      "Jane Austen",
      "Mark Twain",
    ],
    correct: "B",
  },
  {
    question: "What is the largest ocean on Earth?",
    options: [
      "Atlantic Ocean",
      "Indian Ocean",
      "Arctic Ocean",
      "Pacific Ocean",
    ],
    correct: "D",
  },
  {
    question: "Which element has the chemical symbol 'O'?",
    options: ["Gold", "Oxygen", "Silver", "Iron"],
    correct: "B",
  },
  {
    question: "What year did World War II end?",
    options: ["1944", "1945", "1946", "1947"],
    correct: "B",
  },
  {
    question:
      "Which programming language is known as the 'mother of all languages'?",
    options: ["Python", "Java", "C", "JavaScript"],
    correct: "C",
  },
  {
    question: "What is the square root of 144?",
    options: ["10", "11", "12", "13"],
    correct: "C",
  },
  {
    question: "Which country is known as the Land of the Rising Sun?",
    options: ["China", "Japan", "Thailand", "South Korea"],
    correct: "B",
  },
];

// Utility Functions
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function showPage(pageId) {
  document
    .querySelectorAll(".page")
    .forEach((page) => page.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
}

function showModal(modalId) {
  document.getElementById(modalId).classList.add("active");
}

function hideModal(modalId) {
  document.getElementById(modalId).classList.remove("active");
}

function logActivity(activity) {
  const timestamp = new Date().toLocaleTimeString();
  activityLog.unshift(`${timestamp}: ${activity}`);
  if (activityLog.length > 20) activityLog.pop(); // Keep only last 20 entries
  updateActivityLog();
}

function updateActivityLog() {
  const logContainer = document.getElementById("activity-log");
  logContainer.innerHTML = activityLog
    .map((entry) => `<div class="log-entry">${entry}</div>`)
    .join("");
}

function updateProgressBar() {
  const answered = answers.filter((answer) => answer !== null).length;
  const progress = (answered / questions.length) * 100;
  document.getElementById("progress-fill").style.width = `${progress}%`;
}

function updatePalette() {
  const paletteGrid = document.getElementById("palette-grid");
  paletteGrid.innerHTML = "";
  questions.forEach((_, index) => {
    const item = document.createElement("div");
    item.className = `palette-item ${answers[index] !== null ? "answered" : ""} ${index === currentQuestionIndex ? "active" : ""}`;
    item.textContent = index + 1;
    item.addEventListener("click", () => goToQuestion(index));
    paletteGrid.appendChild(item);
  });
}

function goToQuestion(index) {
  currentQuestionIndex = index;
  displayQuestion();
  updatePalette();
}

function displayQuestion() {
  const question = questions[currentQuestionIndex];
  document.getElementById("question-number").textContent =
    `Question ${currentQuestionIndex + 1}`;
  document.getElementById("question-text").textContent = question.question;

  const optionsContainer = document.getElementById("options");
  optionsContainer.innerHTML = "";

  question.options.forEach((option, index) => {
    const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
    const optionDiv = document.createElement("div");
    optionDiv.className = "option";
    optionDiv.innerHTML = `
            <input type="radio" name="answer" value="${optionLetter}" id="option-${optionLetter}">
            <label for="option-${optionLetter}">${optionLetter}. ${option}</label>
        `;
    optionDiv.addEventListener("click", () => selectAnswer(optionLetter));
    optionsContainer.appendChild(optionDiv);
  });

  // Check if already answered
  if (answers[currentQuestionIndex] !== null) {
    document.getElementById(`option-${answers[currentQuestionIndex]}`).checked =
      true;
  }
}

function selectAnswer(answer) {
  answers[currentQuestionIndex] = answer;
  updatePalette();
  updateProgressBar();
  saveToLocalStorage();
}

function startTimer() {
  timerInterval = setInterval(() => {
    timer--;
    document.getElementById("timer-display").textContent = formatTime(timer);

    if (timer <= 0) {
      autoSubmit();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
}

function requestFullscreen() {
  const elem = document.documentElement;
  if (elem.requestFullscreen) {
    elem.requestFullscreen();
  } else if (elem.webkitRequestFullscreen) {
    elem.webkitRequestFullscreen();
  } else if (elem.msRequestFullscreen) {
    elem.msRequestFullscreen();
  }
  isFullscreen = true;
}

function exitFullscreen() {
  if (document.exitFullscreen) {
    document.exitFullscreen();
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  } else if (document.msExitFullscreen) {
    document.msExitFullscreen();
  }
  isFullscreen = false;
}

function detectFullscreenChange() {
  const isCurrentlyFullscreen = !!(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.msFullscreenElement
  );

  if (isFullscreen && !isCurrentlyFullscreen) {
    // User exited fullscreen
    showWarning("Exited fullscreen mode");
  }
  isFullscreen = isCurrentlyFullscreen;
}

function showWarning(message) {
  warningCount++;
  document.getElementById("warning-count").textContent = warningCount;
  document.getElementById("warning-message").textContent = message;
  document.getElementById("modal-warning-count").textContent = warningCount;
  showModal("warning-modal");

  logActivity(`Warning ${warningCount}: ${message}`);

  if (warningCount >= 3) {
    setTimeout(() => {
      autoSubmit();
    }, 2000);
  }
}

function autoSubmit() {
  stopTimer();
  calculateResults();
  showPage("result-page");
  logActivity("Exam auto-submitted due to violations or time up");
}

function calculateResults() {
  let correct = 0;
  let answered = 0;

  questions.forEach((question, index) => {
    if (answers[index] !== null) {
      answered++;
      if (answers[index] === question.correct) {
        correct++;
      }
    }
  });

  const score = Math.round((correct / questions.length) * 100);

  document.getElementById("total-questions").textContent = questions.length;
  document.getElementById("answered-questions").textContent = answered;
  document.getElementById("score").textContent = `${score}%`;
  document.getElementById("final-warnings").textContent = warningCount;

  // Question review
  const reviewContainer = document.getElementById("question-review");
  reviewContainer.innerHTML = "";

  questions.forEach((question, index) => {
    const reviewItem = document.createElement("div");
    reviewItem.className = "question-review-item";
    const userAnswer = answers[index];
    const isCorrect = userAnswer === question.correct;
    reviewItem.innerHTML = `
            <h4>Question ${index + 1}: ${isCorrect ? "✓" : "✗"}</h4>
            <p>${question.question}</p>
            <p>Your answer: ${userAnswer ? `${userAnswer}. ${question.options[userAnswer.charCodeAt(0) - 65]}` : "Not answered"}</p>
            <p>Correct answer: ${question.correct}. ${question.options[question.correct.charCodeAt(0) - 65]}</p>
        `;
    reviewContainer.appendChild(reviewItem);
  });
}

function saveToLocalStorage() {
  localStorage.setItem("examAnswers", JSON.stringify(answers));
  localStorage.setItem("examTimer", timer);
  localStorage.setItem("examWarnings", warningCount);
  localStorage.setItem("examActivityLog", JSON.stringify(activityLog));
}

function clearSavedExam() {
  localStorage.removeItem("examAnswers");
  localStorage.removeItem("examTimer");
  localStorage.removeItem("examWarnings");
  localStorage.removeItem("examActivityLog");
}

function loadFromLocalStorage() {
  const savedAnswers = localStorage.getItem("examAnswers");
  const savedTimer = localStorage.getItem("examTimer");
  const savedWarnings = localStorage.getItem("examWarnings");
  const savedLog = localStorage.getItem("examActivityLog");

  if (savedAnswers) answers = JSON.parse(savedAnswers);
  if (savedTimer) timer = parseInt(savedTimer);
  if (savedWarnings) warningCount = parseInt(savedWarnings);
  if (savedLog) activityLog = JSON.parse(savedLog);
}

function startWebcam() {
  navigator.mediaDevices
    .getUserMedia({ video: true })
    .then((stream) => {
      webcamStream = stream;
      document.getElementById("webcam").srcObject = stream;
      logActivity("Webcam started");
    })
    .catch((err) => {
      console.error("Error accessing webcam:", err);
      logActivity("Failed to access webcam");
    });
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach((track) => track.stop());
    logActivity("Webcam stopped");
  }
}

function resetIdleTimer() {
  lastActivity = Date.now();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    showWarning("Inactivity detected");
  }, 30000); // 30 seconds of inactivity
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  // Theme toggle
  document.getElementById("theme-toggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const icon = document.querySelector("#theme-toggle i");
    icon.className = document.body.classList.contains("dark")
      ? "fas fa-sun"
      : "fas fa-moon";
  });

  // Login form
  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    // Simple login validation (in real app, this would be server-side)
    const studentId = document.getElementById("student-id").value;
    const password = document.getElementById("password").value;

    if (studentId && password) {
      showPage("instructions-page");
      logActivity("User logged in");
    }
  });

  // Start exam
  document.getElementById("start-exam-btn").addEventListener("click", () => {
    // Initialize exam, clear any previous saved state
    clearSavedExam();
    questions = shuffleArray([...sampleQuestions]);
    questions.forEach((question) => {
      const correctOptionText =
        question.options[question.correct.charCodeAt(0) - 65];
      question.options = shuffleArray([...question.options]);
      const newCorrectIndex = question.options.findIndex(
        (option) => option === correctOptionText,
      );
      question.correct = String.fromCharCode(65 + newCorrectIndex);
    });

    answers = new Array(questions.length).fill(null);
    timer = 1800;
    warningCount = 0;
    activityLog = [];

    showPage("exam-page");
    displayQuestion();
    updatePalette();
    updateProgressBar();
    document.getElementById("timer-display").textContent = formatTime(timer);
    document.getElementById("warning-count").textContent = warningCount;
    startTimer();
    requestFullscreen();
    startWebcam();
    resetIdleTimer();

    logActivity("Exam started");
  });

  // Navigation buttons
  document.getElementById("prev-btn").addEventListener("click", () => {
    if (currentQuestionIndex > 0) {
      currentQuestionIndex--;
      displayQuestion();
      updatePalette();
    }
  });

  document.getElementById("next-btn").addEventListener("click", () => {
    if (currentQuestionIndex < questions.length - 1) {
      currentQuestionIndex++;
      displayQuestion();
      updatePalette();
    }
  });

  // Submit button
  document.getElementById("submit-btn").addEventListener("click", () => {
    showModal("confirmation-modal");
  });

  // Confirmation modal
  document.getElementById("confirm-submit").addEventListener("click", () => {
    hideModal("confirmation-modal");
    stopTimer();
    calculateResults();
    showPage("result-page");
    stopWebcam();
    logActivity("Exam manually submitted");
  });

  document.getElementById("cancel-submit").addEventListener("click", () => {
    hideModal("confirmation-modal");
  });

  // Warning modal
  document
    .getElementById("warning-acknowledge")
    .addEventListener("click", () => {
      hideModal("warning-modal");
    });

  // Restart exam
  document.getElementById("restart-btn").addEventListener("click", () => {
    location.reload();
  });

  // Anti-cheating measures
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      showWarning("Tab switched or window minimized");
    }
  });

  document.addEventListener("fullscreenchange", detectFullscreenChange);
  document.addEventListener("webkitfullscreenchange", detectFullscreenChange);
  document.addEventListener("msfullscreenchange", detectFullscreenChange);

  // Activity tracking
  document.addEventListener("mousemove", resetIdleTimer);
  document.addEventListener("keydown", resetIdleTimer);
  document.addEventListener("click", resetIdleTimer);

  // Prevent right-click and some keyboard shortcuts
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "F12" ||
      (e.ctrlKey && (e.key === "u" || e.key === "s" || e.key === "i"))
    ) {
      e.preventDefault();
      showWarning("Attempted to open developer tools or view source");
    }
  });

  // Window focus/blur
  window.addEventListener("blur", () => {
    logActivity("Window lost focus");
  });

  window.addEventListener("focus", () => {
    logActivity("Window regained focus");
  });

  // Update warning count display
  document.getElementById("warning-count").textContent = warningCount;
  updateActivityLog();
});
