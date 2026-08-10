import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

console.log(
    "API KEY Loaded:",
    process.env.GEMINI_API_KEY ? "YES" : "NO"
);

const app = express();

app.use(express.json());
app.use(express.static("."));

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});


// =====================================================
// 📚 GENERATE SUMMARY
// =====================================================

app.post("/generate", async (req, res) => {

    try {

        const { chapter } = req.body;

        console.log("Chapter received:", chapter);

        if (!chapter) {
            return res.status(400).json({
                answer: "Please enter a chapter name."
            });
        }

        const result = await ai.models.generateContent({

            model: "gemini-3.6-flash",

            contents: `
Explain the chapter "${chapter}" for Class 8 CBSE students.

Use:

- Simple language
- Clear headings
- Bullet points
- Important definitions
- Examples where useful

Keep it suitable for an 8th-grade student.
`
        });

        console.log("Gemini summary response received");

        res.json({
            answer: result.text
        });

    } catch (err) {

        console.error("SUMMARY ERROR:");
        console.error(err);

        res.status(500).json({
            answer: "Gemini API error. Check the terminal."
        });

    }

});


// =====================================================
// 🧠 ASK AI
// =====================================================

app.post("/ask", async (req, res) => {

    try {

        const { question } = req.body;

        console.log("Question received:", question);

        if (!question) {
            return res.status(400).json({
                answer: "Please enter a question."
            });
        }

        const result = await ai.models.generateContent({

            model: "gemini-3.6-flash",

            contents: `
You are StudyGenie AI, a helpful Class 8 CBSE study assistant.

Answer this student's question:

${question}

Rules:

- Use simple language.
- Keep it suitable for Class 8.
- Use examples when useful.
- Be accurate and clear.
`
        });

        console.log("Gemini answer response received");

        res.json({
            answer: result.text
        });

    } catch (err) {

        console.error("ASK AI ERROR:");
        console.error(err);

        res.status(500).json({
            answer: "Gemini API error while answering the question."
        });

    }

});


// =====================================================
// 🎯 GENERATE QUIZ
// =====================================================

app.post("/quiz", async (req, res) => {

    try {

        const { chapter } = req.body;

        console.log("Quiz requested for:", chapter);

        if (!chapter) {
            return res.status(400).json({
                error: "Please enter a chapter name."
            });
        }

        const result = await ai.models.generateContent({

            model: "gemini-3.6-flash",

            contents: `
Create a Class 8 CBSE quiz about the chapter "${chapter}".

Create EXACTLY 5 multiple-choice questions.

Each question must have EXACTLY 4 options.

Return ONLY valid JSON.
Do not use markdown.
Do not add explanations outside the JSON.

Use this exact structure:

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

- correctAnswer must be the NUMBER 0, 1, 2, or 3.
- 0 means the first option.
- 1 means the second option.
- 2 means the third option.
- 3 means the fourth option.
- Questions must be appropriate for Class 8 CBSE.
- Cover important concepts from the chapter.
`
        });

        console.log("Gemini quiz response received");

        let text = result.text.trim();

        // Remove accidental markdown code fences
        text = text
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();

        const quizData = JSON.parse(text);

        if (
            !quizData.quiz ||
            !Array.isArray(quizData.quiz) ||
            quizData.quiz.length !== 5
        ) {
            throw new Error("Invalid quiz format received from AI.");
        }

        res.json(quizData);

    } catch (err) {

        console.error("QUIZ ERROR:");
        console.error(err);

        res.status(500).json({
            error: "Could not generate quiz. Check the terminal."
        });

    }

});


// =====================================================
// 📖 GENERATE QUICK NOTES
// =====================================================

app.post("/notes", async (req, res) => {

    try {

        const { chapter } = req.body;

        console.log("Notes requested for:", chapter);

        if (!chapter) {
            return res.status(400).json({
                answer: "Please enter a chapter name."
            });
        }

        const result = await ai.models.generateContent({

            model: "gemini-3.6-flash",

            contents: `
Create quick revision notes for the Class 8 CBSE chapter "${chapter}".

Include:

1. ⭐ Key Concepts
2. 📌 Important Definitions
3. 💡 Important Facts
4. 📝 Important Exam Points
5. 🎯 3 Important Questions

Rules:

- Use very simple Class 8 level language.
- Use clear headings.
- Use bullet points.
- Keep the notes concise but useful.
- Do not make up facts.
- Make the notes useful for school exams.
`
        });

        console.log("Gemini notes response received");

        res.json({
            answer: result.text
        });

    } catch (err) {

        console.error("NOTES ERROR:");
        console.error(err);

        res.status(500).json({
            answer: "Gemini API error while generating notes. Check the terminal."
        });

    }

});


// =====================================================
// 🚀 START SERVER
// =====================================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {

    console.log(
        `🚀 Server running on port ${PORT}`
    );

});