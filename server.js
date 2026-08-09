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
            contents: `Explain the chapter "${chapter}" for Class 8 CBSE students in very simple language with headings and bullet points.`,
        });

        console.log("Gemini response received");

        res.json({
            answer: result.text
        });

    } catch (err) {
        console.error("FULL ERROR:");
        console.error(err);

        res.status(500).json({
            answer: "Gemini API error. Check the terminal."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});