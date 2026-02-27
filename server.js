require("dotenv").config({ path: "./.env" });

const axios = require("axios");
const cheerio = require("cheerio");
const OpenAI = require("openai");

// Initialize Grok client (OpenAI-compatible)
const client = new OpenAI({
  apiKey: process.env.GROK_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

async function scrapeAndAnalyze() {
  try {
    console.log("Scraping website...");

    // 1️⃣ Scrape Website
    const url = "https://quotes.toscrape.com/";
    const response = await axios.get(url);

    const $ = cheerio.load(response.data);

    let quotes = [];

    $(".quote").each((i, el) => {
      const text = $(el).find(".text").text();
      quotes.push(text);
    });

    console.log("Scraped Quotes:");
    console.log(quotes);

    // 2️⃣ Create Prompt
    const prompt = `
Categorize the following quotes into themes:
Motivation, Life, Love, Success.
Do not include explanation
and in the end of each quote add the theme in small card design

Quotes:
${quotes.join("\n")}
`;

    console.log("Sending data to Grok...");

    // 3️⃣ Send to Grok
    const aiResponse = await client.chat.completions.create({
    
      messages: [
        { role: "user", content: prompt }
      ],
    });

    console.log("\nAI Response:");
    console.log(aiResponse.choices[0].message.content);

  } catch (error) {
    console.error("Error:");
    console.error(error.response?.data || error.message);
  }
}

scrapeAndAnalyze();