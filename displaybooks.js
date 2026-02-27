const fs = require("fs");

const data = JSON.parse(fs.readFileSync("books.json", "utf-8"));


console.log(`Total books scraped: ${data.length}\n`);

console.table(
  data.map((book, index) => ({
    "#": index + 1,
    Title: book.title,
    Price: book.price,
    Rating: book.rating,
    Availability: book.availability,
  }))
);