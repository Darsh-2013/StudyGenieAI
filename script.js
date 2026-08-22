const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];


/* =====================================================
   STATE
===================================================== */

const state = JSON.parse(
    localStorage.getItem("studygenie3") ||
    '{"topics":0,"quizzes":0,"xp":0,"bestScore":null,"streak":1}'
);

let currentQuiz = null;
let currentDiagramTopic = "";
let currentSummary = "";
let currentTutorAnswer = "";
let currentNotes = "";


/* =====================================================
   STATE / STATS
===================================================== */

function saveState() {

    localStorage.setItem(
        "studygenie3",
        JSON.stringify(state)
    );

    updateStats();
}


function getLevel(xp) {

    return Math.floor(xp / 100) + 1;
}


function getLevelProgress(xp) {

    const level = getLevel(xp);
    const previous = (level - 1) * 100;
    const current = Math.max(0, xp - previous);

    return Math.min(100, current);
}


function updateStats() {

    $("#topicsCount").textContent = state.topics;
    $("#quizCount").textContent = state.quizzes;
    $("#xpCount").textContent = state.xp;

    $("#bestScore").textContent =
        state.bestScore === null
            ? "—"
            : `${state.bestScore}%`;

    $("#streakCount").textContent = state.streak;

    const level = getLevel(state.xp);
    const levelProgress = getLevelProgress(state.xp);

    const levelEl = $("#levelCount");
    if (levelEl) levelEl.textContent = `Level ${level}`;

    const sidebarLevel = $("#sidebarLevel");
    if (sidebarLevel) {
        sidebarLevel.textContent = `Level ${level} • ${state.xp} XP`;
    }

    $("#sidebarProgress").textContent =
        `${levelProgress}%`;

    $("#sidebarProgressBar").style.width =
        `${levelProgress}%`;
}


/* =====================================================
   NAVIGATION
===================================================== */

function showSection(id) {

    $$(".section").forEach(section => {

        section.classList.toggle(
            "active",
            section.id === id
        );

    });


    $$(".nav-item[data-section]").forEach(nav => {

        nav.classList.toggle(
            "active",
            nav.dataset.section === id
        );

    });


    const titles = {

        dashboard:
            "Good morning, learner 👋",

        study:
            "Let's make studying easier.",

        tutor:
            "Your AI Tutor is ready.",

        quiz:
            "Ready to test yourself?",

        notes:
            "Time for a quick revision.",

        diagrams:
            "Let's visualize the concept."

    };


    $("#pageTitle").textContent =
        titles[id] || titles.dashboard;


    document
        .querySelector(".sidebar")
        ?.classList.remove("open");


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


$$("[data-section]").forEach(btn => {

    btn.addEventListener(
        "click",
        () => showSection(btn.dataset.section)
    );

});


$$("[data-go]").forEach(btn => {

    btn.addEventListener("click", () => {

        const target = btn.dataset.go;

        if (!target) return;

        showSection(target);

        const section = document.getElementById(target);

        if (section) {
            section.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });

});


/* =====================================================
   MOBILE MENU
===================================================== */

$("#mobileMenu").addEventListener(
    "click",
    (event) => {
        event.stopPropagation();
        $(".sidebar").classList.toggle("open");
    }
);


// Close the mobile sidebar when tapping/clicking anywhere outside it.
document.addEventListener("click", (event) => {

    const sidebar = $(".sidebar");
    const menuButton = $("#mobileMenu");

    if (!sidebar || !menuButton) return;

    if (
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !menuButton.contains(event.target)
    ) {
        sidebar.classList.remove("open");
    }

});


/* =====================================================
   THEME
===================================================== */

$("#themeToggle").addEventListener(
    "click",
    () => {

        const dark =
            document.documentElement.dataset.theme === "dark";

        document.documentElement.dataset.theme =
            dark ? "" : "dark";

        localStorage.setItem(
            "studygenieTheme",
            dark ? "light" : "dark"
        );

    }
);


if (
    localStorage.getItem("studygenieTheme")
    === "dark"
) {
    document.documentElement.dataset.theme =
        "dark";
}


/* =====================================================
   HELPERS
===================================================== */

function loading(el) {

    el.innerHTML = `
        <div class="loading">
            Thinking
            <i class="dot"></i>
            <i class="dot"></i>
            <i class="dot"></i>
        </div>
    `;
}


function toast(message) {

    const t = $("#toast");

    t.textContent = message;

    t.classList.add("show");

    setTimeout(
        () => t.classList.remove("show"),
        2600
    );
}


function escapeHTML(text) {

    const div =
        document.createElement("div");

    div.textContent =
        text ?? "";

    return div.innerHTML;
}


/* =====================================================
   BASIC MARKDOWN
===================================================== */

function basicMarkdown(text) {

    let safe =
        escapeHTML(text);

    safe = safe.replace(
        /^### (.*)$/gm,
        "<h3>$1</h3>"
    );

    safe = safe.replace(
        /^## (.*)$/gm,
        "<h2>$1</h2>"
    );

    safe = safe.replace(
        /^# (.*)$/gm,
        "<h1>$1</h1>"
    );

    safe = safe.replace(
        /^\s*[-*] (.*)$/gm,
        "<li>$1</li>"
    );

    safe = safe.replace(
        /(<li>.*<\/li>\n?)+/gs,
        match => `<ul>${match}</ul>`
    );

    safe = safe.replace(
        /\*\*(.*?)\*\*/g,
        "<strong>$1</strong>"
    );

    safe = safe.replace(
        /\n{2,}/g,
        "</p><p>"
    );

    safe = `<p>${safe}</p>`;

    safe = safe.replace(
        /<p>\s*(<h[1-3]>)/g,
        "$1"
    );

    safe = safe.replace(
        /(<\/h[1-3]>)\s*<\/p>/g,
        "$1"
    );

    return safe;
}


/* =====================================================
   API
===================================================== */

async function post(endpoint, body) {

    const response =
        await fetch(endpoint, {

            method: "POST",

            headers: {
                "Content-Type":
                    "application/json"
            },

            body:
                JSON.stringify(body)

        });


    const data =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            data.error ||
            "Something went wrong."
        );

    }


    return data;
}


/* =====================================================
   SUMMARY
===================================================== */

$("#summaryBtn").addEventListener(
    "click",
    async () => {

        const chapter =
            $("#chapterInput")
                .value
                .trim();


        if (!chapter) {
            return toast(
                "Enter a chapter name first."
            );
        }


        loading(
            $("#summaryResult")
        );


        currentSummary = "";

        const downloadButton =
            $("#summaryDownloadBtn");

        if (downloadButton) {
            downloadButton.disabled = true;
        }


        try {

            const data =
                await post(
                    "/generate",
                    { chapter }
                );


            currentSummary =
                data.answer || "";


            $("#summaryResult").innerHTML =
                basicMarkdown(currentSummary);


            if (downloadButton) {
                downloadButton.disabled =
                    !currentSummary.trim();
            }


            state.topics += 1;
            state.xp += 10;

            saveState();

        } catch (e) {

            $("#summaryResult").innerHTML =
                `<p>${escapeHTML(e.message)}</p>`;

        }

    }
);


/* =====================================================
   DOWNLOAD SUMMARY
===================================================== */

const summaryDownloadButton =
    $("#summaryDownloadBtn");

if (summaryDownloadButton) {

    summaryDownloadButton.addEventListener(
        "click",
        downloadSummary
    );

}


function downloadSummary() {

    if (!currentSummary.trim()) {

        return toast(
            "Generate a summary first."
        );

    }


    const chapter =
        $("#chapterInput")
            .value
            .trim();


    const safeChapter =
        chapter
            .replace(
                /[^a-z0-9]+/gi,
                "-"
            )
            .replace(
                /^-+|-+$/g,
                ""
            )
            .toLowerCase()
            ||
            "studygenie-summary";


    const content =
`StudyGenie AI 3.1
Class 8 CBSE Study Summary
Chapter: ${chapter || "Untitled"}

${currentSummary}
`;


    const blob =
        new Blob(
            [content],
            {
                type:
                    "text/plain;charset=utf-8"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const link =
        document.createElement("a");


    link.href =
        url;


    link.download =
        `${safeChapter}-summary.txt`;


    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);


    toast(
        "Summary downloaded! 🎉"
    );
}


/* =====================================================
   AI TUTOR
===================================================== */

$("#askBtn").addEventListener(
    "click",
    async () => {

        const question =
            $("#questionInput").value.trim();

        if (!question) {
            return toast("Type your doubt first.");
        }

        loading($("#askResult"));
        currentTutorAnswer = "";
        setActionButtons("tutor", false);

        try {

            const data = await post("/ask", { question });

            currentTutorAnswer = data.answer || "";

            $("#askResult").innerHTML =
                basicMarkdown(currentTutorAnswer);

            setActionButtons("tutor", !!currentTutorAnswer.trim());

            state.xp += 5;
            saveState();

        } catch (e) {

            $("#askResult").innerHTML =
                `<p>${escapeHTML(e.message)}</p>`;

        }
    }
);


/* =====================================================
   NOTES
===================================================== */

$("#notesBtn").addEventListener(
    "click",
    async () => {

        const chapter =
            $("#notesChapterInput").value.trim();

        if (!chapter) {
            return toast("Enter a chapter name first.");
        }

        loading($("#notesResult"));
        currentNotes = "";
        setActionButtons("notes", false);

        try {

            const data = await post("/notes", { chapter });

            currentNotes = data.answer || "";

            $("#notesResult").innerHTML =
                basicMarkdown(currentNotes);

            setActionButtons("notes", !!currentNotes.trim());

            state.topics += 1;
            state.xp += 8;
            saveState();

        } catch (e) {

            $("#notesResult").innerHTML =
                `<p>${escapeHTML(e.message)}</p>`;

        }
    }
);


/* =====================================================
   QUIZ
===================================================== */

$("#quizBtn").addEventListener(
    "click",
    async () => {

        const chapter =
            $("#quizChapterInput")
                .value
                .trim();


        if (!chapter) {
            return toast(
                "Enter a chapter name first."
            );
        }


        loading(
            $("#quizResult")
        );


        try {

            const data =
                await post(
                    "/quiz",
                    { chapter }
                );


            currentQuiz =
                data.quiz;


            renderQuiz();

        } catch (e) {

            $("#quizResult").innerHTML =
                `<p>${escapeHTML(e.message)}</p>`;

        }

    }
);


function renderQuiz() {

    const container =
        $("#quizResult");


    container.innerHTML =
        currentQuiz.map(
            (q, qi) => `

                <div
                    class="quiz-question"
                    data-question="${qi}"
                >

                    <h4>
                        ${qi + 1}.
                        ${escapeHTML(q.question)}
                    </h4>

                    ${q.options
                        .map(
                            (o, oi) => `

                                <button
                                    class="option"
                                    data-q="${qi}"
                                    data-o="${oi}"
                                >
                                    ${escapeHTML(o)}
                                </button>

                            `
                        )
                        .join("")}

                </div>

            `
        ).join("");


    container.insertAdjacentHTML(
        "beforeend",
        `
            <button
                class="primary full"
                id="submitQuiz"
                style="margin-top:15px"
            >
                Submit quiz
            </button>
        `
    );


    $$(".option").forEach(btn => {

        btn.addEventListener(
            "click",
            () => {

                $$(
                    `.option[data-q="${btn.dataset.q}"]`
                ).forEach(x =>
                    x.classList.remove("selected")
                );


                btn.classList.add("selected");

            }
        );

    });


    $("#submitQuiz")
        .addEventListener(
            "click",
            submitQuiz
        );
}


function submitQuiz() {

    let answered = 0;
    let score = 0;
    const wrong = [];

    currentQuiz.forEach((q, qi) => {

        const selected = document.querySelector(
            `.option[data-q="${qi}"].selected`
        );

        if (selected) {
            answered++;

            const chosen = Number(selected.dataset.o);

            if (chosen === q.correctAnswer) {
                score++;
            } else {
                wrong.push({
                    question: q.question,
                    correct: q.options?.[q.correctAnswer] || "Correct answer",
                    chosen: q.options?.[chosen] || "Unknown"
                });
            }
        }
    });

    if (answered < currentQuiz.length) {
        return toast("Answer all 5 questions first.");
    }

    const percent = Math.round(
        score / currentQuiz.length * 100
    );

    const earnedXP = 15 + score * 5;

    state.quizzes += 1;
    state.xp += earnedXP;

    state.bestScore =
        state.bestScore === null
            ? percent
            : Math.max(state.bestScore, percent);

    saveState();

    $("#quizResult").insertAdjacentHTML(
        "afterbegin",
        `
            <div class="tool-card" style="margin-bottom:14px">
                <h3>🎉 You scored ${score}/5 (${percent}%)</h3>
                <p>${
                    percent >= 80
                        ? "Excellent work! 🔥"
                        : percent >= 60
                            ? "Good job — keep practicing!"
                            : "Nice attempt. Review the chapter and try again!"
                }</p>
                <p><strong>+${earnedXP} XP</strong></p>
            </div>
        `
    );

    const review = $("#quizReview");

    if (review) {
        review.hidden = false;
        review.innerHTML = `
            <h3>📝 Answer Review</h3>
            ${currentQuiz.map((q, i) => {
                const selected = document.querySelector(
                    `.option[data-q="${i}"].selected`
                );
                const chosen = selected
                    ? Number(selected.dataset.o)
                    : -1;
                const correct = chosen === q.correctAnswer;
                const explanation =
                    q.explanation ||
                    `The correct answer is <strong>${escapeHTML(q.options?.[q.correctAnswer] || "shown above")}</strong>. Review this concept once more.`;

                return `
                    <div style="margin:12px 0;padding:12px;border-radius:12px;border:1px solid var(--border,#ddd)">
                        <strong>${i + 1}. ${escapeHTML(q.question)}</strong>
                        <p>${correct ? "✅ Correct" : "❌ Incorrect"}</p>
                        <p><strong>Correct answer:</strong> ${escapeHTML(q.options?.[q.correctAnswer] || "—")}</p>
                        <p>${basicMarkdown(explanation)}</p>
                    </div>
                `;
            }).join("")}
        `;
    }

    toast(`Quiz complete! +${earnedXP} XP`);

    const submit = $("#submitQuiz");
    if (submit) submit.disabled = true;
}


/* =====================================================
   DIAGRAM GENERATOR
===================================================== */

$("#diagramBtn").addEventListener(
    "click",
    generateDiagram
);


$("#diagramRegenerateBtn").addEventListener(
    "click",
    generateDiagram
);


async function generateDiagram() {

    const topic =
        $("#diagramInput")
            .value
            .trim();


    if (!topic) {

        return toast(
            "Enter a diagram topic first."
        );

    }


    currentDiagramTopic =
        topic;


    loading(
        $("#diagramResult")
    );


    $("#diagramExplainBtn").disabled =
        true;

    $("#diagramRegenerateBtn").disabled =
        true;

    $("#diagramDownloadBtn").disabled =
        true;

    $("#diagramCopyBtn").disabled =
        true;


    $("#diagramExplanation").hidden =
        true;


    try {

        const data =
            await post(
                "/diagram",
                { topic }
            );


        const mermaidCode =
            data.mermaid;


        $("#diagramResult").innerHTML =
            `<div class="mermaid"></div>`;


        const diagram =
            $("#diagramResult .mermaid");


        diagram.textContent =
            mermaidCode;


        await mermaid.run({
            nodes: [diagram]
        });


        $("#diagramExplainBtn").disabled =
            false;

        $("#diagramRegenerateBtn").disabled =
            false;

        $("#diagramDownloadBtn").disabled =
            false;

        $("#diagramCopyBtn").disabled =
            false;


        state.xp += 10;

        saveState();


        toast(
            "Diagram generated! 🎉"
        );


    } catch (e) {

        $("#diagramResult").innerHTML =
            `
                <div class="empty-state">
                    ${escapeHTML(e.message)}
                </div>
            `;

    }

}


/* =====================================================
   DIAGRAM EXPLANATION
===================================================== */

$("#diagramExplainBtn").addEventListener(
    "click",
    explainDiagram
);


async function explainDiagram() {

    if (!currentDiagramTopic) {

        return toast(
            "Generate a diagram first."
        );

    }


    const result =
        $("#diagramExplanation");


    result.hidden = false;

    loading(result);


    try {

        const data =
            await post(
                "/ask",
                {
                    question:
                        `Explain the following Class 8 CBSE topic clearly and step-by-step: ${currentDiagramTopic}`
                }
            );


        result.innerHTML =
            basicMarkdown(data.answer);


        state.xp += 5;

        saveState();


    } catch (e) {

        result.innerHTML =
            `<p>${escapeHTML(e.message)}</p>`;

    }

}


/* =====================================================
   DOWNLOAD SVG
===================================================== */

$("#diagramDownloadBtn").addEventListener(
    "click",
    downloadDiagram
);


async function downloadDiagram() {

    const svg =
        $("#diagramResult svg");


    if (!svg) {

        return toast(
            "Generate a diagram first."
        );

    }


    const serializer =
        new XMLSerializer();


    let source =
        serializer.serializeToString(svg);


    if (!source.includes("xmlns=")) {

        source =
            source.replace(
                "<svg",
                '<svg xmlns="http://www.w3.org/2000/svg"'
            );

    }


    const blob =
        new Blob(
            [source],
            {
                type:
                    "image/svg+xml;charset=utf-8"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const link =
        document.createElement("a");


    const filename =
        currentDiagramTopic
            .replace(
                /[^a-z0-9]+/gi,
                "-"
            )
            .toLowerCase()
            ||
            "studygenie-diagram";


    link.href = url;

    link.download =
        `${filename}.svg`;


    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);


    toast(
        "Diagram downloaded! 🎉"
    );
}


/* =====================================================
   COPY SVG
===================================================== */

$("#diagramCopyBtn").addEventListener(
    "click",
    copyDiagram
);


async function copyDiagram() {

    const svg =
        $("#diagramResult svg");


    if (!svg) {

        return toast(
            "Generate a diagram first."
        );

    }


    const serializer =
        new XMLSerializer();


    const source =
        serializer.serializeToString(svg);


    try {

        await navigator.clipboard.writeText(
            source
        );


        toast(
            "Diagram copied! 📋"
        );


    } catch {

        toast(
            "Could not copy diagram."
        );

    }

}


/* =====================================================
   CONTENT ACTIONS
===================================================== */

function setActionButtons(type, enabled) {

    const ids = type === "tutor"
        ? ["tutorCopyBtn", "tutorDownloadBtn"]
        : ["notesCopyBtn", "notesDownloadBtn"];

    ids.forEach(id => {
        const btn = $("#" + id);
        if (btn) btn.disabled = !enabled;
    });
}


function downloadTextFile(filename, content) {

    if (!content || !content.trim()) {
        return toast("Generate the content first.");
    }

    const blob = new Blob(
        [content],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}


async function copyText(content, successMessage) {

    if (!content || !content.trim()) {
        return toast("Generate the content first.");
    }

    try {
        await navigator.clipboard.writeText(content);
        toast(successMessage);
    } catch {
        toast("Could not copy. Try again.");
    }
}


const tutorCopyBtn = $("#tutorCopyBtn");
const tutorDownloadBtn = $("#tutorDownloadBtn");
const notesCopyBtn = $("#notesCopyBtn");
const notesDownloadBtn = $("#notesDownloadBtn");


if (tutorCopyBtn) {
    tutorCopyBtn.addEventListener("click", () =>
        copyText(currentTutorAnswer, "Tutor answer copied! 📋")
    );
}


if (tutorDownloadBtn) {
    tutorDownloadBtn.addEventListener("click", () =>
        downloadTextFile(
            "studygenie-ai-tutor-answer.txt",
            `StudyGenie AI 3.2 - AI Tutor\n\n${currentTutorAnswer}`
        )
    );
}


if (notesCopyBtn) {
    notesCopyBtn.addEventListener("click", () =>
        copyText(currentNotes, "Quick notes copied! 📋")
    );
}


if (notesDownloadBtn) {
    notesDownloadBtn.addEventListener("click", () => {

        const chapter =
            $("#notesChapterInput")?.value.trim() ||
            "Quick Notes";

        const filename = chapter
            .replace(/[^a-z0-9]+/gi, "-")
            .replace(/^-+|-+$/g, "")
            .toLowerCase() || "quick-notes";

        downloadTextFile(
            `${filename}-notes.txt`,
            `StudyGenie AI 3.2\nClass 8 CBSE Quick Notes\nChapter: ${chapter}\n\n${currentNotes}`
        );
    });
}


/* =====================================================
   STREAK SYSTEM
===================================================== */

function updateDailyStreak() {

    const today = new Date().toISOString().slice(0, 10);
    const last = state.lastActiveDate || null;

    if (!last) {
        state.streak = Math.max(1, state.streak || 1);
        state.lastActiveDate = today;
        saveState();
        return;
    }

    if (last === today) return;

    const lastDate = new Date(`${last}T00:00:00`);
    const todayDate = new Date(`${today}T00:00:00`);
    const diff = Math.round(
        (todayDate - lastDate) / 86400000
    );

    if (diff === 1) {
        state.streak = (state.streak || 1) + 1;
    } else if (diff > 1) {
        state.streak = 1;
    }

    state.lastActiveDate = today;
    saveState();
}


/* =====================================================
   STARTUP
===================================================== */

if (
    typeof mermaid !== "undefined"
) {

    mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "default"
    });

}


updateDailyStreak();
updateStats();