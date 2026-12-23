import playlistEntries from "./bdix-playlist-data.json";
import { CategoryId, Channel, StreamSource } from "./types";

// Snapshot of https://raw.githubusercontent.com/saeidrahmanbd/BDIX-IPTV/main/IPTV-Playlist.m3u.
// URLs with embedded credentials or authentication tokens are excluded.
interface PlaylistEntry {
  name: string;
  group: string;
  country: string;
  logo: string;
  url: string;
  tvgId: string;
}

const CATEGORY_BY_GROUP: Record<string, CategoryId> = {
  "Indian Movies": "movies",
  "Indian Music": "music",
  "Indian Entertainment": "entertainment",
  Sports: "sports",
  Documentaries: "culture",
  Kids: "kids",
  Religious: "religious",
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isExcludedChannel(entry: PlaylistEntry): boolean {
  const identity = normalize(`${entry.name} ${entry.tvgId}`);
  return [
    "madani",
    "peacetv",
    "azantv",
    "islamictv",
    "medinalive",
    "alsunnahalnabawiyah",
  ].some((name) => identity.includes(name));
}

function titleCategory(name: string): CategoryId {
  const value = name.toLowerCase();
  if (/\b(sport|cricket|football|soccer|tennis|wrestling)\b/.test(value)) return "sports";
  if (/\b(movie|cinema|film)\b/.test(value)) return "movies";
  if (/\b(music|radio|fm)\b/.test(value)) return "music";
  if (/\b(kids|cartoon|junior)\b/.test(value)) return "kids";
  if (/\b(religious|religion|quran|islam|church|gospel|devotional)\b/.test(value)) return "religious";
  if (/\b(news|business|finance|weather|al.?jazeera|cnbc|bloomberg|reuters)\b/.test(value)) return "news";
  if (/\b(documentary|documentaries|nature|wildlife|earth)\b/.test(value)) return "culture";
  return "entertainment";
}

function categoryFor(entry: PlaylistEntry): CategoryId {
  return CATEGORY_BY_GROUP[entry.group] ?? titleCategory(entry.name);
}

function createChannel(
  entries: PlaylistEntry[],
  existingIds: Set<string>,
  sourceId: () => string,
): Channel {
  const first = entries[0];
  const baseId = `bdix-${normalize(first.name) || "channel"}`;
  let id = baseId;
  let suffix = 2;
  while (existingIds.has(id)) id = `${baseId}-${suffix++}`;
  existingIds.add(id);

  const sources: StreamSource[] = entries.map((entry, index) => ({
    id: sourceId(),
    name: `${entry.group} Stream${index ? ` ${index + 1}` : ""}`,
    type: "proxy",
    url: entry.url,
    isPrimary: index === 0,
  }));
  const category = categoryFor(first);
  const nameTags = first.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tag) => tag.length > 1);
  const tags = Array.from(new Set([...nameTags, first.country.toLowerCase(), category]));

  return {
    id,
    name: first.name,
    nameBn: first.name,
    category,
    country: first.country || undefined,
    logo: first.logo,
    description: `${first.name} live ${category} broadcast.`,
    descriptionBn: `${first.name}-এর লাইভ সম্প্রচার।`,
    themeColor: "#2563EB",
    defaultSourceId: sources[0].id,
    tags,
    sources,
    epg: [
      {
        title: "লাইভ সম্প্রচার",
        titleEn: "Live Broadcast",
        startTime: "00:00",
        endTime: "23:59",
        description: `${first.name}-এর লাইভ সম্প্রচার।`,
        descriptionEn: `Live broadcast of ${first.name}.`,
      },
    ],
  };
}

export function mergeBdixPlaylist(channels: Channel[]): Channel[] {
  const result = [...channels];
  const existingIds = new Set(result.map((channel) => channel.id));
  const aliases = new Map<string, Channel[]>();
  const addAlias = (value: string, channel: Channel) => {
    const key = normalize(value);
    if (!key) return;
    const matches = aliases.get(key) ?? [];
    if (!matches.includes(channel)) matches.push(channel);
    aliases.set(key, matches);
  };

  for (const channel of result) {
    addAlias(channel.name, channel);
    addAlias(channel.nameBn, channel);
    addAlias(channel.id, channel);
  }

  const existingSourceIds = new Set(result.flatMap((channel) => channel.sources.map((source) => source.id)));
  let sourceIndex = 0;
  const nextSourceId = () => {
    let id: string;
    do {
      id = `bdix-${++sourceIndex}`;
    } while (existingSourceIds.has(id));
    existingSourceIds.add(id);
    return id;
  };
  const groupedEntries = new Map<string, PlaylistEntry[]>();
  for (const entry of playlistEntries as PlaylistEntry[]) {
    if (isExcludedChannel(entry)) continue;
    const key = normalize(entry.name);
    if (!key) continue;
    const group = groupedEntries.get(key) ?? [];
    group.push(entry);
    groupedEntries.set(key, group);
  }

  for (const entries of groupedEntries.values()) {
    const candidateKeys = new Set<string>();
    for (const entry of entries) {
      candidateKeys.add(normalize(entry.name));
      candidateKeys.add(normalize(entry.tvgId.split(/[.@]/)[0]));
    }

    const candidates = new Set<Channel>();
    for (const key of candidateKeys) {
      for (const channel of aliases.get(key) ?? []) candidates.add(channel);
    }

    if (candidates.size === 1) {
      const channel = [...candidates][0];
      if (!channel.logo) {
        channel.logo = entries.find((entry) => entry.logo)?.logo ?? "";
      }
      const knownUrls = new Set(channel.sources.map((source) => source.url).filter(Boolean));
      const groupCounts = new Map<string, number>();
      for (const entry of entries) {
        if (knownUrls.has(entry.url)) continue;
        knownUrls.add(entry.url);
        const groupCount = (groupCounts.get(entry.group) ?? 0) + 1;
        groupCounts.set(entry.group, groupCount);
        channel.sources.push({
          id: nextSourceId(),
          name: `BDIX ${entry.group}${groupCount > 1 ? ` ${groupCount}` : ""}`,
          type: "proxy",
          url: entry.url,
        });
      }
      continue;
    }

    const channel = createChannel(entries, existingIds, nextSourceId);
    result.push(channel);
    addAlias(channel.name, channel);
    addAlias(channel.id, channel);
  }

  return result;
}
