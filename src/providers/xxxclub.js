const BASE_URL = "https://xxxclub.to";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: `${BASE_URL}/`,
};

async function fetchHtml(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while fetching ${url}`);
  }
  return await response.text();
}

function parseVideoCards(html) {
  const results = [];
  const cardRegex =
    /<a[^>]+href="([^"]*\/video\/[^"]+)"[^>]*>[\s\S]*?(?:title="([^"]+)"|alt="([^"]+)")[\s\S]*?(?:data-src|src)="([^"]+)"[\s\S]*?<\/a>/gi;

  let match;
  while ((match = cardRegex.exec(html)) !== null) {
    const rawUrl = match[1];
    const title = (match[2] || match[3] || "Untitled").trim();
    const poster = match[4];

    results.push({
      id: rawUrl,
      title,
      url: rawUrl.startsWith("http") ? rawUrl : `${BASE_URL}${rawUrl}`,
      poster: poster.startsWith("http") ? poster : `${BASE_URL}${poster}`,
    });
  }

  return results;
}

async function getHome(page = 1) {
  const url = page > 1 ? `${BASE_URL}/videos/latest/${page}` : `${BASE_URL}/videos/latest`;
  const html = await fetchHtml(url);
  return parseVideoCards(html);
}

async function search(query, page = 1) {
  const encoded = encodeURIComponent(query.trim());
  const url = `${BASE_URL}/search/${encoded}/${page}`;
  const html = await fetchHtml(url);
  return parseVideoCards(html);
}

async function getStreams(videoUrl) {
  const html = await fetchHtml(videoUrl);
  const streams = [];

  // Direct MP4 / M3U8 sources
  const sourceRegex = /(https?:\/\/[^\s"'<>]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/gi;
  const seen = new Set();

  let match;
  while ((match = sourceRegex.exec(html)) !== null) {
    const streamUrl = match[1];
    if (seen.has(streamUrl)) continue;
    seen.add(streamUrl);

    streams.push({
      name: "XXXClub",
      title: streamUrl.includes(".m3u8") ? "HLS Stream" : "Direct MP4",
      url: streamUrl,
      headers: HEADERS,
    });
  }

  // Fallback: embedded iframe player URLs
  if (streams.length === 0) {
    const iframeRegex = /<iframe[^>]+src="(https?:\/\/[^"]+)"/gi;
    while ((match = iframeRegex.exec(html)) !== null) {
      streams.push({
        name: "XXXClub Embed",
        title: "External Player",
        url: match[1],
        headers: HEADERS,
      });
    }
  }

  return streams;
}

module.exports = {
  getHome,
  search,
  getStreams,
};
