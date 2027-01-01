// Read-only AniList GraphQL client for the Home / Discover pages.
// Korean comics only, adult titles excluded. Responses are cached for the
// session and in localStorage, so the pages still paint when offline.

const ENDPOINT = "https://graphql.anilist.co";
const TTL_MS = 30 * 60 * 1000;
const memory = new Map();

const FIELDS = `
  id
  title { english romaji }
  coverImage { extraLarge large color }
  bannerImage
  averageScore
  genres
  status
  chapters
  description(asHtml: false)
  siteUrl
  externalLinks { site url type language }
`;

export const GENRES = [
  "Action", "Fantasy", "Romance", "Comedy", "Drama", "Adventure",
  "Thriller", "Mystery", "Sports", "Horror", "Slice of Life", "Supernatural",
];

const storageKey = (key) => `gladhwa:anilist:${key}`;

function readStored(key) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(key)));
  } catch {
    return null;
  }
}

function clean(m) {
  return {
    id: m.id,
    title: m.title?.english || m.title?.romaji || "Untitled",
    cover: m.coverImage?.extraLarge || m.coverImage?.large || "",
    color: m.coverImage?.color || null,
    banner: m.bannerImage || null,
    score: m.averageScore || null,
    genres: m.genres || [],
    status: m.status ? m.status.replace(/_/g, " ").toLowerCase() : "",
    chapters: m.chapters || null,
    summary: (m.description || "")
      .replace(/<[^>]+>/g, "")
      .replace(/\(Source:[^)]*\)/g, "")
      .trim(),
    url: m.siteUrl,
    // Official places to read, as listed by AniList.
    links: (m.externalLinks || [])
      .filter((l) => l.type === "STREAMING" && /^https:\/\//.test(l.url))
      .map((l) => ({ site: l.site, url: l.url, language: l.language })),
  };
}

/** sort: TRENDING_DESC | POPULARITY_DESC | SCORE_DESC | START_DATE_DESC */
export async function fetchManhwa({ sort = "TRENDING_DESC", genre = null, page = 1, perPage = 20, status = null, search = null } = {}) {
  const key = ["v2", sort, genre, page, perPage, status, search].join("|");
  const cached = memory.get(key) || readStored(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.items;

  const query = `query ($page: Int, $perPage: Int, $sort: [MediaSort], $genre: String, $status: MediaStatus, $search: String) {
    Page(page: $page, perPage: $perPage) {
      media(type: MANGA, countryOfOrigin: "KR", isAdult: false, sort: $sort, genre: $genre, status: $status, search: $search) { ${FIELDS} }
    }
  }`;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { page, perPage, sort: [search ? "SEARCH_MATCH" : sort], genre, status, search } }),
    });
    if (!res.ok) throw new Error(res.status === 429 ? "AniList is busy. Try again in a minute." : `AniList error ${res.status}`);
    const json = await res.json();
    const items = json.data.Page.media.map(clean);
    const entry = { at: Date.now(), items };
    memory.set(key, entry);
    try {
      localStorage.setItem(storageKey(key), JSON.stringify(entry));
    } catch {
      /* storage full or blocked: memory cache still works */
    }
    return items;
  } catch (err) {
    if (cached) return cached.items; // stale beats empty
    throw err;
  }
}

export function clearManhwaCache() {
  memory.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("gladhwa:anilist:"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* nothing persisted */
  }
}
