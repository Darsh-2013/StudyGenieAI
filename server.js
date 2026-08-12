import "dotenv/config";
import express from "express";

import {
    generateText,
    getAIModel
} from "./server/services/ai.js";


const app = express();

const PORT =
    process.env.PORT || 3000;


app.use(
    express.json({
        limit: "100kb"
    })
);


app.use(
    express.static(".")
);


/* =====================================================
   INPUT CLEANER
===================================================== */

function cleanInput(
    value,
    maxLength = 500
) {

    if (
        typeof value !== "string"
    ) {
        return "";
    }


    return value
        .trim()
        .slice(0, maxLength);
}


/* =====================================================
   AI ERROR HANDLER
===================================================== */

function handleAIError(
    res,
    err,
    label
) {

    console.error(
        `❌ ${label}:`,
        err
    );


    if (
        err?.code ===
        "MISSING_API_KEY"
    ) {

        return res.status(500).json({
            error:
                "AI service is not configured on the server."
        });

    }


    const status =
        Number(err?.status)
        ||
        Number(err?.statusCode);


    if (status === 429) {

        return res.status(429).json({
            error:
                "AI quota/rate limit reached. Please try again later."
        });

    }


    return res.status(500).json({
        error:
            "AI service error. Check the server terminal."
    });

}


/* =====================================================
   SUMMARY
===================================================== */

app.post(
    "/generate",
    async (req, res) => {

        const chapter =
            cleanInput(
                req.body?.chapter
            );


        if (!chapter) {

            return res.status(400).json({
                error:
                    "Please enter a chapter name."
            });

        }


        try {

            const answer =
                await generateText(`
You are StudyGenie AI, a Class 8 CBSE study assistant.

Explain the chapter "${chapter}" for a Class 8 CBSE student.

Use:

- Simple language
- Clear headings
- Bullet points
- Important definitions
- Examples where useful
- Accurate school-level information

Keep it useful for revision without becoming unnecessarily long.
`);


            res.json({
                answer
            });


        } catch (err) {

            handleAIError(
                res,
                err,
                "SUMMARY ERROR"
            );

        }

    }
);


/* =====================================================
   AI TUTOR
===================================================== */

app.post(
    "/ask",
    async (req, res) => {

        const question =
            cleanInput(
                req.body?.question,
                1000
            );


        if (!question) {

            return res.status(400).json({
                error:
                    "Please enter a question."
            });

        }


        try {

            const answer =
                await generateText(`
You are StudyGenie AI, a helpful Class 8 CBSE study assistant.

Answer this student's question:

"${question}"

Rules:

- Use simple Class 8 level language.
- Be accurate and clear.
- Use examples when useful.
- If the question is ambiguous, state the assumption you are making.
`);


            res.json({
                answer
            });


        } catch (err) {

            handleAIError(
                res,
                err,
                "ASK AI ERROR"
            );

        }

    }
);


/* =====================================================
   QUIZ
===================================================== */

app.post(
    "/quiz",
    async (req, res) => {

        const chapter =
            cleanInput(
                req.body?.chapter
            );


        if (!chapter) {

            return res.status(400).json({
                error:
                    "Please enter a chapter name."
            });

        }


        try {

            const text =
                await generateText(`
Create a Class 8 CBSE quiz about the chapter "${chapter}".

Create EXACTLY 5 multiple-choice questions.

Each question must have EXACTLY 4 options.

Return ONLY valid JSON.

{
  "quiz": [
    {
      "question": "Question text",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "correctAnswer": 0
    }
  ]
}

Rules:

- correctAnswer must be 0, 1, 2, or 3.
- Questions must be appropriate for Class 8 CBSE.
- Cover important concepts.
`);


            const cleaned =
                text
                    .replace(
                        /^```json\s*/i,
                        ""
                    )
                    .replace(
                        /^```\s*/i,
                        ""
                    )
                    .replace(
                        /\s*```$/i,
                        ""
                    )
                    .trim();


            const quizData =
                JSON.parse(cleaned);


            if (
                !Array.isArray(
                    quizData.quiz
                )
                ||
                quizData.quiz.length !== 5
            ) {

                throw new Error(
                    "AI returned an invalid quiz length."
                );

            }


            for (
                const question
                of quizData.quiz
            ) {

                if (
                    typeof question.question
                    !== "string"
                    ||
                    !Array.isArray(
                        question.options
                    )
                    ||
                    question.options.length !== 4
                    ||
                    !Number.isInteger(
                        question.correctAnswer
                    )
                    ||
                    question.correctAnswer < 0
                    ||
                    question.correctAnswer > 3
                ) {

                    throw new Error(
                        "AI returned an invalid quiz structure."
                    );

                }

            }


            res.json(
                quizData
            );


        } catch (err) {

            handleAIError(
                res,
                err,
                "QUIZ ERROR"
            );

        }

    }
);


/* =====================================================
   QUICK NOTES
===================================================== */

app.post(
    "/notes",
    async (req, res) => {

        const chapter =
            cleanInput(
                req.body?.chapter
            );


        if (!chapter) {

            return res.status(400).json({
                error:
                    "Please enter a chapter name."
            });

        }


        try {

            const answer =
                await generateText(`
Create concise quick-revision notes for the Class 8 CBSE chapter "${chapter}".

Include:

1. Key Concepts
2. Important Definitions
3. Important Facts
4. Important Exam Points
5. 3 Important Questions

Rules:

- Simple Class 8 language.
- Clear headings and bullet points.
- Concise but useful.
- Do not invent facts.
`);


            res.json({
                answer
            });


        } catch (err) {

            handleAIError(
                res,
                err,
                "NOTES ERROR"
            );

        }

    }
);


/* =====================================================
   DIAGRAM GENERATOR
===================================================== */

app.post(
    "/diagram",
    async (req, res) => {

        const topic =
            cleanInput(
                req.body?.topic,
                300
            );


        if (!topic) {

            return res.status(400).json({
                error:
                    "Please enter a diagram topic."
            });

        }


        try {

            const text =
                await generateText(`
You are StudyGenie AI, a Class 8 CBSE educational assistant.

Create a clear educational flowchart/diagram for:

"${topic}"

The diagram must help a Class 8 student understand the concept.

Return ONLY valid Mermaid.js flowchart code.

Do NOT use markdown code fences.
Do NOT include explanations before or after the diagram.

Use this format:

flowchart TD
A["Main Concept"] --> B["Important Part"]
B --> C["Next Part"]
B --> D["Another Part"]

Rules:

- Use flowchart TD.
- Keep labels short and easy to read.
- Use only safe Mermaid syntax.
- Avoid special characters that can break Mermaid.
- Include the most important concepts.
- Keep it reasonably simple.
- Do not invent scientific facts.
`);


            let mermaid =
                text
                    .replace(
                        /^```mermaid\s*/i,
                        ""
                    )
                    .replace(
                        /^```\s*/i,
                        ""
                    )
                    .replace(
                        /\s*```$/i,
                        ""
                    )
                    .trim();


            if (
                !mermaid
                    .toLowerCase()
                    .startsWith("flowchart")
            ) {

                throw new Error(
                    "AI returned an invalid diagram."
                );

            }


            res.json({
                mermaid
            });


        } catch (err) {

            handleAIError(
                res,
                err,
                "DIAGRAM ERROR"
            );

        }

    }
);


/* =====================================================
   HEALTH
===================================================== */

app.get(
    "/health",
    (req, res) => {

        res.json({

            status: "ok",

            service:
                "StudyGenie AI",

            aiModel:
                getAIModel()

        });

    }
);


/* =====================================================
   START SERVER
===================================================== */

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `🚀 StudyGenie AI 3.1 server running on port ${PORT}`
        );

        console.log(
            `🤖 Configured AI model: ${getAIModel()}`
        );

    }
);