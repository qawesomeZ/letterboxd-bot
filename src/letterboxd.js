import Parser from "rss-parser";

const parser = new Parser({
  customFields: {
    item: [
      ["letterboxd:memberRating", "rating"],
      ["letterboxd:filmTitle", "filmTitle"],
      ["letterboxd:filmYear", "filmYear"],
      ["letterboxd:rewatch", "rewatch"],
      ["tmdb:movieId", "tmdbMovieId"],
    ],
  },
  timeout: 10_000,
});

/**
 * Fetch the public RSS feed for a Letterboxd user.
 * Returns an array of review items (diary entries that have a review body).
 */
export async function fetchReviews(lbHandle) {
  const url = `https://letterboxd.com/${lbHandle}/rss/`;

  let feed;
  try {
    feed = await parser.parseURL(url);
  } catch (err) {
    // 404 → handle doesn't exist; other errors → transient
    if (err.message?.includes("404")) {
      throw new Error(`Letterboxd profile not found: ${lbHandle}`);
    }
    throw err;
  }

  // Only return items that are actual reviews (have a description/body beyond
  // just "watched" entries). Letterboxd diary entries without a review text
  // still appear in the feed but their <description> only contains the rating
  // line and film link — we filter by checking for a <p> tag with real text.
  return feed.items.filter((item) => hasReviewText(item));
}

function hasReviewText(item) {
  const desc = item.content || item.contentSnippet || "";
  // Letterboxd wraps the review body in <p> tags inside the description.
  // A plain "watched" diary entry only has the film header and rating, no <p>.
  return /<p>/.test(desc) || (item.contentSnippet?.length ?? 0) > 80;
}

/**
 * Parse a Letterboxd RSS item into a clean object.
 */
export function parseItem(item) {
  const rating = ratingToStars(item.rating);
  const rewatch = item.rewatch === "Yes";

  // Strip HTML from the description to get plain review text
  const rawHtml = item.content ?? item.contentSnippet ?? "";
  const reviewText = stripHtml(rawHtml).trim();

  return {
    guid: item.guid,
    filmTitle: item.filmTitle ?? item.title ?? "Unknown film",
    filmYear: item.filmYear ?? null,
    rating,
    rewatch,
    reviewText: reviewText.slice(0, 1800), // Discord embed limit safety
    url: item.link,
    pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
    thumbnail: extractThumbnail(item.content ?? ""),
  };
}

function ratingToStars(raw) {
  if (!raw) return null;
  const num = parseFloat(raw);
  if (isNaN(num)) return null;
  const full = Math.floor(num);
  const half = num % 1 >= 0.5;
  return "★".repeat(full) + (half ? "½" : "");
}

function stripHtml(html) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

function extractThumbnail(html) {
  const match = html.match(/<img[^>]+src="([^"]+)"/i);
  return match ? match[1] : null;
}
