const button = document.querySelector("button");
const output = document.getElementById("output");

button.onclick = async function () {

    const chapter = document.getElementById("chapter").value.trim();

    if (chapter === "") {
        output.innerHTML = "❌ Please enter a chapter name.";
        return;
    }

    output.innerHTML = "⏳ Generating AI Summary...";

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
            <h3>📚 ${chapter}</h3>
            <p>${data.answer}</p>
        `;

    } catch (error) {

        output.innerHTML = "❌ Failed to connect to Gemini AI.";

    }

};