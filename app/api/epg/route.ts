import { CHANNELS } from "@/lib/channels";
import { EpgProgram } from "@/lib/types";
import { cacheLife } from "next/cache";

const PAGE_SLUGS: Record<string, string> = {
  starjalsha: "star-jalsha-hd",
  abpananda: "abp-ananda",
  zee24ghanta: "zee-24-ghanta",
  news18bangla: "news18-bangla",
  tv9bangla: "tv9-bangla",
  aajtak: "aaj-tak",
  ndtvindia: "ndtv-india",
  indiatoday: "india-today",
  ddnational: "dd-national",
  wion: "wion",
  republicbangla: "republic-bangla",
  kolkatatv: "kolkata-tv",
  ddbangla: "dd-bangla",
  ddurdu: "dd-urdu",
  ddsports: "dd-sports",
  ddnews: "dd-news-hd",
  ddindia: "dd-india",
  news18india: "news18-india",
  indiatv: "india-tv",
  zeenews: "zee-news",
  sansadtv: "sansad-tv",
  "9xm": "9xm",
  b4umusic: "b4u-music",
  b4umovies: "b4u-movies",
  b4ukadak: "b4u-kadak",
  "the-movie-club": "the-movie-club",
  "yrf-music": "yrf-music",
  aasthabhajan: "aastha-bhajan",
  sanskartv: "sanskar-tv",
  zeebusiness: "zee-business",
  cnbctv18: "cnbc-tv18",
  sangeetbangla: "sangeet-bangla",
  rupasibangla: "rupasi-bangla",
  ptcpunjabi: "ptc-punjabi-hd",
  sonyaath: "sony-aath",
  sonysportsten1: "sony-sports-ten-1-hd",
  sonysportsten2: "sony-sports-ten-2-hd",
  sonysportsten3: "sony-sports-ten-3-hindi",
  sonysportsten5: "sony-sports-ten-5-hd",
  starsports1: "star-sports-1-hd",
  starsports2: "star-sports-2",
  starsportsselect1: "star-sports-select-1-hd",
  starsportsselect2: "star-sports-select-2-hd",
  tencricket: "ten-cricket",
  goldmines: "goldmines-movies",
  bhojpuricinema: "bhojpuri-cinema",
  bollygold: "bollygold",
  epickids: "epic-kids",
  greengoldkids: "green-gold-kids-tv",
  "9xjalwa": "9x-jalwa",
  ddbharati: "dd-bharati",
  ddkisan: "dd-kisan",
  zeebangla: "zee-bangla-hd",
  colorsbangla: "colors-bangla",
  jalshamovies: "jalsha-movies-hd",
  sonymax: "sony-max-hd",
  sonytv: "sony-entertainment-television-hd",
  starplus: "star-plus-hd",
  zeetv: "zee-tv-hd",
  sonysab: "sony-sab-hd",
  sonypix: "sony-pix-hd",
  colorscineplex: "colors-cineplex",
  enterr10bangla: "enterr10-bangla",
  aakaashaath: "aakaash-aath",
};

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)));
}

function htmlText(value: string): string {
  return decodeHtml(value.replace(/<script\b[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, " ")
    .replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
  if (!match) return null;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hour += 12;
  return hour * 60 + Number(match[2]);
}

function parsePage(html: string, now: Date): EpgProgram[] {
  const scheduleAt = html.search(/Today(?:'|&#0?39;)?s Schedule/i);
  if (scheduleAt < 0) return [];
  const tail = html.slice(scheduleAt);
  const headings = [...tail.matchAll(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]\s*>/gi)];
  const entries: { title: string; start: number; end: number }[] = [];

  for (let index = 0; index < headings.length; index += 1) {
    const title = htmlText(headings[index][1]);
    if (!title || /schedule|related channels|frequently asked|now showing/i.test(title)) continue;
    const blockEnd = headings[index + 1]?.index ?? Math.min(tail.length, headings[index].index! + 2200);
    const block = tail.slice(headings[index].index, blockEnd);
    const times = [...htmlText(block).matchAll(/(\d{1,2}:\d{2}\s*[AP]M)\s*[–—-]\s*(\d{1,2}:\d{2}\s*[AP]M)/gi)];
    const range = times[0];
    if (!range) continue;
    const start = parseClock(range[1]);
    const end = parseClock(range[2]);
    if (start === null || end === null) continue;
    entries.push({ title, start, end });
  }

  if (!entries.length) return [];
  const nowParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(now);
  const currentMinutes = Number(nowParts.find((part) => part.type === "hour")?.value || 0) * 60 +
    Number(nowParts.find((part) => part.type === "minute")?.value || 0);
  let dayOffset = entries[0].start > currentMinutes + 90 ? -1 : 0;
  let previousStart = entries[0].start;
  const date = new Date(now);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
  const [year, month, day] = today.split("-").map(Number);
  const localDay = new Date(Date.UTC(year, month - 1, day));

  return entries.map((entry) => {
    if (entry.start + 12 * 60 < previousStart) dayOffset += 1;
    previousStart = entry.start;
    const startDate = new Date(localDay.getTime() + dayOffset * 86400000);
    const endOffset = entry.end <= entry.start ? dayOffset + 1 : dayOffset;
    const endDate = new Date(localDay.getTime() + endOffset * 86400000);
    const startAt = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate(), 0, entry.start) - 330 * 60000);
    const endAt = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate(), 0, entry.end) - 330 * 60000);
    return {
      title: entry.title,
      titleEn: entry.title,
      startTime: `${String(Math.floor(entry.start / 60)).padStart(2, "0")}:${String(entry.start % 60).padStart(2, "0")}`,
      endTime: `${String(Math.floor(entry.end / 60)).padStart(2, "0")}:${String(entry.end % 60).padStart(2, "0")}`,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
    };
  });
}

async function loadLiveProgrammes(): Promise<Record<string, EpgProgram[]>> {
  "use cache";
  cacheLife("hours");

  const eligible = CHANNELS.filter((channel) => channel.country === "IN" && PAGE_SLUGS[channel.id]);
  const results: Record<string, EpgProgram[]> = {};
  const batchSize = 8;
  for (let index = 0; index < eligible.length; index += batchSize) {
    const batch = eligible.slice(index, index + batchSize);
    await Promise.all(batch.map(async (channel) => {
      const slug = PAGE_SLUGS[channel.id];
      try {
        const response = await fetch(`https://www.epgschedule.com/channel/${slug}/`, {
          headers: { Accept: "text/html", "User-Agent": "WatchTV/1.0 (TV schedule viewer)" },
        });
        if (!response.ok) return;
        const programs = parsePage(await response.text(), new Date());
        if (programs.length) results[channel.id] = programs;
      } catch {
        // A channel without a published EPG keeps its bundled schedule.
      }
    }));
  }
  return results;
}

export async function GET() {
  const programmes = await loadLiveProgrammes();
  return Response.json(programmes, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=1800" },
  });
}
