const notesBtn = document.getElementById("notesBtn");
const generateBtn = document.getElementById("generateBtn");
const askAiBtn = document.getElementById("askAiBtn");
const quizBtn = document.getElementById("quizBtn");

const chapterInput = document.getElementById("chapter");
const questionInput = document.getElementById("question");

const output = document.getElementById("output");

let currentQuiz = [];


// =====================================================
// 📚 GENERATE SUMMARY
// =====================================================

generateBtn.onclick = async function () {

    const chapter = chapterInput.value.trim();

    if (chapter === "") {
        output.innerHTML = `
            <h3>❌ Chapter Missing</h3>
            <p>Please enter a chapter name.</p>
        `;
        return;
    }

    output.innerHTML = `
        <h3>⏳ Generating Summary...</h3>
        <p>StudyGenie AI is thinking 🤖</p>
    `;

    try {

        const response = await fetch("/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                chapter: chapter
            })
        });

        const data = await response.json();

        output.innerHTML = `
            <h3>📚 ${escapeHtml(chapter)}</h3>
            <div class="ai-answer">
                ${formatAnswer(data.answer)}
            </div>
        `;

    } catch (error) {

        console.error(error);

        output.innerHTML = `
            <h3>❌ Connection Error</h3>
            <p>Failed to connect to StudyGenie AI.</p>
        `;
    }
};


// =====================================================
// 🧠 ASK AI
// =====================================================

askAiBtn.onclick = async function () {

    const question = questionInput.value.trim();

    if (question === "") {

        output.innerHTML = `
            <h3>❌ Question Missing</h3>
            <p>Please enter a question first.</p>
        `;

        return;
    }

    output.innerHTML = `
        <h3>🧠 Thinking...</h3>
        <p>StudyGenie AI is preparing your answer 🤖</p>
    `;

    try {

        const response = await fetch("/ask", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question
            })
        });

        const data = await response.json();

        output.innerHTML = `
            <h3>🧠 AI Answer</h3>

            <div class="question-display">
                <strong>Question:</strong>
                ${escapeHtml(question)}
            </div>

            <div class="ai-answer">
                ${formatAnswer(data.answer)}
            </div>
        `;

    } catch (error) {

        console.error(error);

        output.innerHTML = `
            <h3>❌ Connection Error</h3>
            <p>Failed to connect to StudyGenie AI.</p>
        `;
    }
};


// =====================================================
// 🎯 GENERATE QUIZ
// =====================================================

quizBtn.onclick = async function () {

    const chapter = chapterInput.value.trim();

    if (chapter === "") {

        output.innerHTML = `
            <h3>❌ Chapter Missing</h3>
            <p>Enter a chapter name first to generate a quiz.</p>
        `;

        return;
    }

    output.innerHTML = `
        <h3>🎯 Generating Quiz...</h3>
        <p>StudyGenie AI is creating 5 questions 🤖</p>
    `;

    try {

        const response = await fetch("/quiz", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                chapter: chapter
            })
        });

        const data = await response.json();

        if (!data.quiz || !Array.isArray(data.quiz)) {
            throw new Error("Invalid quiz received");
        }

        currentQuiz = data.quiz;

        displayQuiz();

    } catch (error) {

        console.error(error);

        output.innerHTML = `
            <h3>❌ Quiz Error</h3>
            <p>Could not generate the quiz. Check the terminal.</p>
        `;
    }
};


// =====================================================
// 🎯 DISPLAY QUIZ
// =====================================================

function displayQuiz() {

    let html = `
        <h3>🎯 StudyGenie Quiz</h3>

        <p class="quiz-subtitle">
            Choose the correct answer for each question.
        </p>

        <div class="quiz-container">
    `;

    currentQuiz.forEach((question, index) => {

        html += `
            <div class="quiz-question">

                <h4>
                    ${index + 1}. ${escapeHtml(question.question)}
                </h4>

                <div class="options">
        `;

        question.options.forEach((option, optionIndex) => {

            html += `
                <label class="quiz-option">

                    <input
                        type="radio"
                        name="question-${index}"
                        value="${optionIndex}"
                    >

                    <span>
                        ${escapeHtml(option)}
                    </span>

                </label>
            `;

        });

        html += `
                </div>
            </div>
        `;

    });

    html += `
        </div>

        <button
            id="submitQuizBtn"
            class="tool-button quiz-submit"
        >
            ✅ Submit Quiz
        </button>

        <div id="quizResult"></div>
    `;

    output.innerHTML = html;


    document.getElementById("submitQuizBtn").onclick = submitQuiz;
}


// =====================================================
// 🏆 SUBMIT QUIZ
// =====================================================

function submitQuiz() {

    let score = 0;
    let answered = 0;

    currentQuiz.forEach((question, index) => {

        const selected = document.querySelector(
            `input[name="question-${index}"]:checked`
        );

        if (selected) {

            answered++;

            const selectedAnswer =
                Number(selected.value);

            if (selectedAnswer === question.correctAnswer) {
                score++;
            }
        }
    });


    const result = document.getElementById("quizResult");


    if (answered < currentQuiz.length) {

        result.innerHTML = `
            <div class="quiz-result">
                ⚠️ Please answer all ${currentQuiz.length} questions.
            </div>
        `;

        return;
    }


    const percentage =
        Math.round((score / currentQuiz.length) * 100);


    let message = "";

    if (percentage === 100) {
        message = "🔥 PERFECT SCORE! You're a StudyGenie champion!";
    } else if (percentage >= 80) {
        message = "🌟 Excellent work!";
    } else if (percentage >= 60) {
        message = "👍 Good job! Keep practicing.";
    } else {
        message = "📚 Keep studying—you'll improve!";
    }


    result.innerHTML = `
        <div class="quiz-result">

            <h3>🏆 Quiz Complete!</h3>

            <p>
                Score:
                <strong>
                    ${score}/${currentQuiz.length}
                </strong>
            </p>

            <p>
                Percentage:
                <strong>
                    ${percentage}%
                </strong>
            </p>

            <p>
                ${message}
            </p>

        </div>
    `;
}


// =====================================================
// ⌨️ ENTER KEY SUPPORT
// =====================================================

chapterInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        generateBtn.click();
    }

});


questionInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        askAiBtn.click();
    }

});


// =====================================================
// 🛡️ HTML SAFETY
// =====================================================

function escapeHtml(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}


// =====================================================
// 📝 FORMAT AI RESPONSE
// =====================================================

function formatAnswer(text) {

    if (!text) {
        return "<p>❌ No answer received from AI.</p>";
    }

    return escapeHtml(text)
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n\n/g, "</p><p>")
        .replace(/\n/g, "<br>");
}
// =====================================================
// 📖 QUICK NOTES
// =====================================================

notesBtn.onclick = async function () {

    const chapter = chapterInput.value.trim();

    if (chapter === "") {

        output.innerHTML = `
            <h3>❌ Chapter Missing</h3>
            <p>Enter a chapter name first to generate quick notes.</p>
        `;

        return;
    }

    output.innerHTML = `
        <h3>📖 Generating Quick Notes...</h3>
        <p>StudyGenie AI is preparing your notes 🤖</p>
    `;

    try {

        const response = await fetch("/notes", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                chapter: chapter
            })

        });

        const data = await response.json();

        if (!data.answer) {
            throw new Error("No notes received");
        }

        output.innerHTML = `
            <h3>📖 Quick Notes — ${escapeHtml(chapter)}</h3>

            <div class="ai-answer">
                ${formatAnswer(data.answer)}
            </div>
        `;

    } catch (error) {

        console.error("NOTES ERROR:", error);

        output.innerHTML = `
            <h3>❌ Notes Error</h3>
            <p>Could not generate notes. Check the terminal.</p>
        `;
    }

};