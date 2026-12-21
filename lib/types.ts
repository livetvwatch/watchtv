export type CategoryId =
  | "all"
  | "news"
  | "entertainment"
  | "sports"
  | "kids"
  | "music"
  | "religious"
  | "movies"
  | "business"
  | "culture"
  | "favorites";

export interface StreamSource {
  id: string;
  name: string;
  type: "hls" | "proxy" | "youtube";
  url?: string;
  youtubeId?: string;
  channelId?: string;
  quality?: string;
  isPrimary?: boolean;
}

export interface EpgProgram {
  title: string;
  titleEn: string;
  startTime: string; // e.g. "16:00"
  endTime: string;   // e.g. "17:00"
  startAt?: string;
  endAt?: string;
  description?: string;
  descriptionEn?: string;
  category?: string;
}

export interface Channel {
  id: string;
  name: string;
  nameBn: string;
  category: CategoryId;
  logo: string;
  description: string;
  descriptionBn: string;
  badge?: string;
  themeColor: string;
  country?: "BD" | "IN";
  sources: StreamSource[];
  defaultSourceId: string;
  epg: EpgProgram[];
  tags: string[];
}
