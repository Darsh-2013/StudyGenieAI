import "dotenv/config";

import {
    GoogleGenAI
} from "@google/genai";


const apiKey =
    process.env.GEMINI_API_KEY;


const model =
    process.env.GEMINI_MODEL
    ||
    "gemini-3.6-flash";


if (!apiKey) {

    console.error(
        "❌ GEMINI_API_KEY is missing."
    );

}


const ai =
    apiKey
        ? new GoogleGenAI({
            apiKey
        })
        : null;


function requireAI() {

    if (!ai) {

        const error =
            new Error(
                "GEMINI_API_KEY is not configured."
            );

        error.code =
            "MISSING_API_KEY";

        throw error;

    }

}


export async function generateText(
    prompt
) {

    requireAI();


    const result =
        await ai.models.generateContent({

            model,

            contents: prompt

        });


    if (!result?.text) {

        throw new Error(
            "AI returned an empty response."
        );

    }


    return result.text.trim();
}


export function getAIModel() {

    return model;

}