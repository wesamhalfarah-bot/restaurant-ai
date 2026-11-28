const MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest"];

async function callGemini(model, prompt) {
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    }
  );
  return r.json();
}

module.exports = async (req, res) => {
  try {
    const question = (req.body && req.body.question) || "";

    const prompt =
      "You are a restaurant expert. Answer in English. " +
      "Suggest 3 to 5 real restaurants for this request. " +
      "If the user did not say a city, ask for the city and return an empty list. " +
      "Return ONLY JSON in this format: " +
      '{"reply":"short friendly text","restaurants":[{"name":"","description":""}]}. ' +
      "Request: " + question;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({ reply: "ERROR: API key is missing.", restaurants: [] });
    }

    let lastError = "Unknown error";

    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const data = await callGemini(model, prompt);

        if (data.candidates && data.candidates[0]) {
          const text = data.candidates[0].content.parts[0].text;
          return res.status(200).json(JSON.parse(text));
        }

        lastError = data.error ? data.error.message : "No answer";
        await new Promise(function (ok) { setTimeout(ok, 1000); });
      }
    }

    res.status(200).json({
      reply: "The AI is busy right now. Please try again in a minute.",
      restaurants: []
    });
  } catch (e) {
    res.status(200).json({ reply: "ERROR: " + e.message, restaurants: [] });
  }
};

