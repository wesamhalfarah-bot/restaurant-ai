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
      return res.status(200).json({ reply: "ERROR: API key is missing in Vercel settings.", restaurants: [] });
    }

    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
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

    const data = await r.json();

    if (data.error) {
      return res.status(200).json({ reply: "ERROR: " + data.error.message, restaurants: [] });
    }

    const text = data.candidates[0].content.parts[0].text;
    res.status(200).json(JSON.parse(text));
  } catch (e) {
    res.status(200).json({ reply: "ERROR: " + e.message, restaurants: [] });
  }
};
