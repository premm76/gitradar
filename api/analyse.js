const axios = require("axios");

function calculateStats(repos) {
  const languages = {};
  repos.forEach((repo) => {
    if (repo.language) languages[repo.language] = (languages[repo.language] || 0) + 1;
  });

  const threshold = new Date();
  threshold.setMonth(threshold.getMonth() - 6);
  const abandoned = repos.filter((repo) => new Date(repo.updated_at) < threshold).length;
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
  const score = repos.length * 2 + totalStars * 3 - abandoned;
  const rank = score > 100 ? "BEAST MODE" : score > 50 ? "SHIPPER" : score > 20 ? "GRINDER" : "RISING DEV";

  return {
    languages,
    abandoned,
    totalStars,
    rank,
    consistency: Math.min(100, Math.round((repos.length / 30) * 100)),
  };
}

async function generateAssessment(profile, stats) {
  if (!process.env.GEMINI_KEY) {
    return { aiError: "Add GEMINI_KEY in Vercel to unlock the AI assessment." };
  }

  const languages = Object.entries(stats.languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([language]) => language)
    .join(", ");
  const prompt = `Act as a senior technical recruiter. Assess this GitHub profile professionally and concisely. Name: ${profile.name || profile.login}. Repos: ${profile.public_repos}. Stars: ${stats.totalStars}. Languages: ${languages || "None"}. Consistency: ${stats.consistency}%. Return only valid JSON with this exact structure: {"score": number from 1 to 10, "summary":"one sentence", "strengths":["specific strength","specific strength"], "priorities":["specific improvement","specific improvement"], "verdict":"one professional recruiter note"}. Do not use markdown.`;
  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_KEY}`,
    { contents: [{ parts: [{ text: prompt }] }] },
  );
  const text = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty AI response");
  const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());

  return {
    aiRating: {
      score: Number(parsed.score) || 0,
      summary: parsed.summary || "Assessment completed from the available repository signal.",
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 2) : [],
      priorities: Array.isArray(parsed.priorities) ? parsed.priorities.slice(0, 2) : [],
      verdict: parsed.verdict || "Continue building focused, documented projects that demonstrate depth.",
    },
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const username = String(req.query.username || "").trim();
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) {
    return res.status(400).json({ error: "Enter a valid GitHub username." });
  }

  try {
    const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
    const [profileResponse, reposResponse] = await Promise.all([
      axios.get(`https://api.github.com/users/${username}`, { headers }),
      axios.get(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
    ]);
    const stats = calculateStats(reposResponse.data);
    let assessment;
    try {
      assessment = await generateAssessment(profileResponse.data, stats);
    } catch {
      assessment = { aiError: "AI assessment is temporarily unavailable. The GitHub scan still completed." };
    }
    return res.status(200).json({ profile: profileResponse.data, repos: reposResponse.data, stats, ...assessment });
  } catch (error) {
    if (error.response?.status === 404) return res.status(404).json({ error: "Profile not found. Check the GitHub username and try again." });
    return res.status(502).json({ error: "GitHub data is temporarily unavailable. Please try again." });
  }
};
