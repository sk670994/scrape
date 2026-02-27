const { chromium } = require("playwright");
const fs = require("fs");
const { spawnSync } = require("child_process");

const OLLAMA_PATH = "C:\\Users\\sk670\\AppData\\Local\\Programs\\Ollama\\ollama.exe";
const MODEL_NAME = "gpt-oss:120b-cloud";

async function scrapeBooks() {
  console.log("🚀 Starting scraper...");

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    const baseUrl = "https://books.toscrape.com/catalogue/category/books/travel_2/";
    let books = [];
    let pageNumber = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      const pageUrl = pageNumber === 1
        ? `${baseUrl}index.html`
        : `${baseUrl}page-${pageNumber}.html`;
      console.log(`📄 Loading Page ${pageNumber}: ${pageUrl}`);
      await page.goto(pageUrl, { waitUntil: "domcontentloaded" });

      const pageBooks = await page.$$eval(".product_pod", (els) =>
        els.map(el => {
          const title = el.querySelector("h3 a")?.getAttribute("title");
          const price = el.querySelector(".price_color")?.innerText;
          const ratingClass = el.querySelector(".star-rating")?.classList[1];
          const availability = el.querySelector(".availability")?.innerText.trim();
          return { title, price, rating: ratingClass, availability };
        })
      );

      books = books.concat(pageBooks);
      console.log(`✅ Extracted ${pageBooks.length} books.`);
      hasNextPage = (await page.$(".next")) !== null;
      pageNumber++;
    }

    fs.writeFileSync("books.json", JSON.stringify(books, null, 2));
    console.log(`📁 Scraped ${books.length} books. Data saved to books.json`);

    console.log("Sending data to Ollama for enrichment...");

    const prompt = `
You are a book assistant.
Summarize each book in 1 line including title, price, rating, availability
and also tell me about the recipe of masala dosa  
.

Books JSON:
${JSON.stringify(books, null, 2)}
`;

    const result = spawnSync(OLLAMA_PATH, ["run", MODEL_NAME], {
      input: prompt,
      encoding: "utf-8",
      maxBuffer: 1024 * 1024 * 5
    });

    if (result.error) throw result.error;

    console.log("✅ Ollama Response:\n", result.stdout);

    fs.writeFileSync("books_enriched.json", JSON.stringify({ books, ollamaResponse: result.stdout }, null, 2));
    console.log("📁 Enriched data saved to books_enriched.json");

  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    if (browser) await browser.close();
    console.log("🔒 Browser closed.");
  }
}

scrapeBooks();