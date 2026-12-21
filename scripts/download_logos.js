/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

const LOGOS_DIR = path.join(__dirname, "..", "public", "logos");
if (!fs.existsSync(LOGOS_DIR)) {
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
}

// Load real channels
const channels = JSON.parse(fs.readFileSync("/tmp/real_channels.json", "utf8"));

// Wikipedia and direct URL mappings for channels
const WIKI_MAPPINGS = {
  jamuna: { wiki: "যমুনা_টেলিভিশন", direct: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Jamuna_TV_logo.svg" },
  somoy: { wiki: "Somoy_TV", direct: "https://upload.wikimedia.org/wikipedia/en/c/c4/SOMOY_TV_Logo.svg" },
  ekattor: { wiki: "Ekattor_TV", direct: "https://upload.wikimedia.org/wikipedia/en/5/57/Ekattor_TV_logo.svg" },
  channel24: { wiki: "Channel_24_(Bangladeshi_TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/9/9b/Logo_of_Channel_24_%28Bangladesh%29.svg" },
  independent: { wiki: "Independent_Television_(Bangladesh)", direct: "https://upload.wikimedia.org/wikipedia/en/c/c1/Independent_Television_Logo.svg" },
  news24: { wiki: "News24_(Bangladeshi_TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/2/26/News24_Logo_Bangladesh.png" },
  deshtv: { wiki: "Desh_TV", direct: "https://upload.wikimedia.org/wikipedia/commons/e/ee/Logo_of_Desh_TV.svg" },
  boishakhi: { wiki: "Boishakhi_TV", direct: "https://upload.wikimedia.org/wikipedia/en/c/c7/Boishakhi_TV_logo.svg" },
  ntv: { wiki: "NTV_(Bangladesh)", direct: "https://upload.wikimedia.org/wikipedia/en/e/ef/NTV_%28Bangladesh%29_logo.svg" },
  rtv: { wiki: "RTV_(Bangladeshi_TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/4/4e/Rtv_bangladesh.svg" },
  duronto: { wiki: "Duronto_TV", direct: "https://upload.wikimedia.org/wikipedia/en/d/d7/Duronto_TV_Logo.png" },
  banglavision: { wiki: "Banglavision", direct: "https://upload.wikimedia.org/wikipedia/en/1/1d/Banglavision.svg" },
  maasranga: { wiki: "Maasranga_Television", direct: "https://upload.wikimedia.org/wikipedia/en/3/39/Maasranga_Television_Logo.jpg" },
  atnbangla: { wiki: "ATN_Bangla", direct: "https://upload.wikimedia.org/wikipedia/commons/9/95/ATN_Bangla_Logo_without_slogan.svg" },
  madanitv: { wiki: "Madani_Channel", direct: "https://upload.wikimedia.org/wikipedia/en/4/41/Madani_Channel_logo.png" },
  makkahlive: { wiki: "Al_Quran_Al_Kareem_TV", direct: "https://upload.wikimedia.org/wikipedia/commons/4/4e/Quran_Hadeeth_TV_Logo.png" },
  madinahlive: { wiki: "Sunnah_TV", direct: "https://upload.wikimedia.org/wikipedia/commons/4/4e/Quran_Hadeeth_TV_Logo.png" },
  tsports: { wiki: "T_Sports", direct: "https://upload.wikimedia.org/wikipedia/commons/4/4c/T_Sports_logo.svg" },
  gazitv: { wiki: "Gazi_TV", direct: "https://upload.wikimedia.org/wikipedia/en/7/71/GTV_%28Bangladeshi_TV_channel%29_logo.png" },
  nexustv: { wiki: "Nexus_Television", direct: "https://upload.wikimedia.org/wikipedia/en/5/52/Nexus_Television_logo.svg" },
  channels: { wiki: "Channel_S", direct: "https://upload.wikimedia.org/wikipedia/en/e/e9/Channel_S_logo.png" },
  mytv: { wiki: "My_TV_(Bangladesh)", direct: "https://upload.wikimedia.org/wikipedia/en/c/c9/My_TV_%28Bangladesh%29_logo.png" },
  btv: { wiki: "Bangladesh_Television", direct: "https://upload.wikimedia.org/wikipedia/en/2/23/Bangladesh_Television_logo.svg" },

  // Indian & International Channels
  abpananda: { wiki: "ABP_Ananda", direct: "https://upload.wikimedia.org/wikipedia/en/2/23/ABP_Ananda_Logo.svg" },
  zee24ghanta: { wiki: "Zee_24_Ghanta", direct: "https://upload.wikimedia.org/wikipedia/en/8/8c/Zee_24_Ghanta_Logo_2023.png" },
  news18bangla: { wiki: "News18_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/6/6d/News18_Bangla_Logo.png" },
  tv9bangla: { wiki: "TV9_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/d/da/TV9_Bangla_Logo.png" },
  aajtak: { wiki: "Aaj_Tak", direct: "https://upload.wikimedia.org/wikipedia/en/7/77/Aaj_Tak_logo.svg" },
  ndtvindia: { wiki: "NDTV_India", direct: "https://upload.wikimedia.org/wikipedia/commons/a/a3/NDTV_India_Logo_Updated.png" },
  indiatoday: { wiki: "India_Today_(TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/9/93/India_Today_Television_logo.svg" },
  ddnational: { wiki: "DD_National", direct: "https://upload.wikimedia.org/wikipedia/commons/0/07/DD_National_Logo.svg" },
  wion: { wiki: "WION", direct: "https://upload.wikimedia.org/wikipedia/en/e/eb/WION_logo.svg" },
  republicbangla: { wiki: "Republic_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/a/a9/Republic_Bangla_Logo.png" },
  kolkatatv: { wiki: "Kolkata_TV", direct: "https://upload.wikimedia.org/wikipedia/en/3/36/Kolkata_TV_logo.png" },
  ddbangla: { wiki: "DD_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/c/cb/DD_Bangla_logo.png" },
  ddsports: { wiki: "DD_Sports", direct: "https://upload.wikimedia.org/wikipedia/en/4/48/DD_Sports.png" },
  ddnews: { wiki: "DD_News", direct: "https://upload.wikimedia.org/wikipedia/commons/4/42/DD_News_Logo.svg" },
  ddindia: { wiki: "DD_India", direct: "https://upload.wikimedia.org/wikipedia/en/3/33/DD_India_logo.svg" },
  news18india: { wiki: "News18_India", direct: "https://upload.wikimedia.org/wikipedia/commons/4/4b/News18_India_logo.svg" },
  indiatv: { wiki: "India_TV", direct: "https://upload.wikimedia.org/wikipedia/en/5/52/India_TV_logo.svg" },
  zeenews: { wiki: "Zee_News", direct: "https://upload.wikimedia.org/wikipedia/commons/2/27/Zee_News_Logo_2025.svg" },
  sansadtv: { wiki: "Sansad_TV", direct: "https://upload.wikimedia.org/wikipedia/en/7/77/Sansad_TV_Logo.svg" },
  "9xm": { wiki: "9XM", direct: "https://upload.wikimedia.org/wikipedia/commons/a/a8/9XM_logo.svg" },
  b4umusic: { wiki: "B4U_Music", direct: "https://upload.wikimedia.org/wikipedia/en/d/dc/B4U_Music_logo.svg" },
  b4umovies: { wiki: "B4U_Movies", direct: "https://upload.wikimedia.org/wikipedia/en/c/cc/B4U_Movies_logo.svg" },
  b4ukadak: { wiki: "B4U_Kadak", direct: "https://upload.wikimedia.org/wikipedia/en/c/cc/B4U_Movies_logo.svg" },
  aasthabhajan: { wiki: "Aastha_TV", direct: "https://upload.wikimedia.org/wikipedia/en/1/12/Aastha_TV_logo.png" },
  sanskartv: { wiki: "Sanskar_TV", direct: "https://upload.wikimedia.org/wikipedia/en/f/f4/Sanskar_TV_logo.png" },
  zeebusiness: { wiki: "Zee_Business", direct: "https://upload.wikimedia.org/wikipedia/commons/2/23/Zee_Business_Logo_2025.svg" },
  cnbctv18: { wiki: "CNBC_TV18", direct: "https://upload.wikimedia.org/wikipedia/en/1/1d/CNBC-TV18_logo.svg" },
  sangeetbangla: { wiki: "Sangeet_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/e/e7/Sangeet_Bangla_logo.png" },
  rupasibangla: { wiki: "Rupashi_Bangla_(TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/f/fa/Rupashi_Bangla_Logo.png" },
  ptcpunjabi: { wiki: "PTC_Punjabi", direct: "https://upload.wikimedia.org/wikipedia/en/7/7e/PTC_Punjabi_Logo.png" },
  sonyaath: { wiki: "Sony_Aath", direct: "https://upload.wikimedia.org/wikipedia/en/4/47/Sony_Aath_logo.svg" },
  sonysportsten1: { wiki: "Sony_Sports_Ten_1", direct: "https://upload.wikimedia.org/wikipedia/en/c/cd/Sony_Sports_Network.svg" },
  sonysportsten2: { wiki: "Sony_Sports_Ten_2", direct: "https://upload.wikimedia.org/wikipedia/en/c/cd/Sony_Sports_Network.svg" },
  sonysportsten3: { wiki: "Sony_Sports_Ten_3", direct: "https://upload.wikimedia.org/wikipedia/en/c/cd/Sony_Sports_Network.svg" },
  sonysportsten5: { wiki: "Sony_Sports_Ten_5", direct: "https://upload.wikimedia.org/wikipedia/en/c/cd/Sony_Sports_Network.svg" },
  starsports2: { wiki: "Star_Sports_2", direct: "https://upload.wikimedia.org/wikipedia/commons/c/cb/Star_Sports_logo_2023.svg" },
  starsportsselect1: { wiki: "Star_Sports_Select_1", direct: "https://upload.wikimedia.org/wikipedia/commons/c/cb/Star_Sports_logo_2023.svg" },
  tencricket: { wiki: "Ten_Cricket", direct: "https://upload.wikimedia.org/wikipedia/en/c/cd/Sony_Sports_Network.svg" },
  redbulltv: { wiki: "Red_Bull_TV", direct: "https://upload.wikimedia.org/wikipedia/commons/4/49/Red_Bull_TV_logo.svg" },
  goldmines: { wiki: "Goldmines_Telefilms", direct: "https://upload.wikimedia.org/wikipedia/en/d/da/Goldmines_TV_logo.png" },
  bhojpuricinema: { wiki: "Bhojpuri_Cinema_(TV_channel)", direct: "https://upload.wikimedia.org/wikipedia/en/e/ec/Bhojpuri_Cinema_Logo.png" },
  greengoldkids: { wiki: "Green_Gold_Animation", direct: "https://upload.wikimedia.org/wikipedia/en/6/60/Green_Gold_Animation_logo.png" },
  "9xjalwa": { wiki: "9X_Jalwa", direct: "https://upload.wikimedia.org/wikipedia/commons/4/4b/9X_Jalwa_logo.svg" },
  ddbharati: { wiki: "DD_Bharati", direct: "https://upload.wikimedia.org/wikipedia/commons/4/43/DD_Bharati_Logo.svg" },
  ddkisan: { wiki: "DD_Kisan", direct: "https://upload.wikimedia.org/wikipedia/commons/4/41/DD_Kisan_Logo.svg" },
  starjalsha: { wiki: "Star_Jalsha", direct: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Star_Jalsha_logo_2023.png" },
  zeebangla: { wiki: "Zee_Bangla", direct: "https://upload.wikimedia.org/wikipedia/commons/9/9f/%E0%A6%9C%E0%A6%BF_%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE_%E0%A7%A8%E0%A7%A6%E0%A7%A8%E0%A7%AB.svg" },
  colorsbangla: { wiki: "Colors_Bangla", direct: "https://upload.wikimedia.org/wikipedia/en/7/7f/Colors_Bangla_logo.svg" },
  jalshamovies: { wiki: "Jalsha_Movies", direct: "https://upload.wikimedia.org/wikipedia/commons/5/5e/Jalsha_Movies_logo_2023.png" }
};

// Generate branded SVG vector logo
function generateBrandSvg(id, name, nameBn, themeColor) {
  const primaryColor = themeColor || "#e11d48";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" width="100%" height="100%">
  <defs>
    <linearGradient id="bg_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.85" />
      <stop offset="60%" stop-color="#121216" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#09090b" stop-opacity="1" />
    </linearGradient>
    <filter id="shadow_${id}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.7"/>
    </filter>
  </defs>
  <rect width="360" height="200" rx="24" fill="url(#bg_${id})" />
  <rect x="2" y="2" width="356" height="196" rx="22" fill="none" stroke="${primaryColor}" stroke-opacity="0.4" stroke-width="2" />
  
  <!-- Ambient circle glow -->
  <circle cx="180" cy="72" r="38" fill="${primaryColor}" fill-opacity="0.2" />
  <circle cx="180" cy="72" r="28" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.3" stroke-width="1.5" />
  
  <!-- Play emblem -->
  <polygon points="174,60 192,72 174,84" fill="#ffffff" filter="url(#shadow_${id})" />
  
  <!-- Channel English Name -->
  <text x="180" y="132" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="0.5" filter="url(#shadow_${id})">
    ${name.toUpperCase()}
  </text>
  
  <!-- Channel Bengali / Tag Subtitle -->
  <text x="180" y="156" font-family="'Hind Siliguri', system-ui, sans-serif" font-size="13" font-weight="700" fill="#f43f5e" text-anchor="middle">
    ${nameBn || name}
  </text>
  
  <!-- Quality pill -->
  <rect x="145" y="168" width="70" height="18" rx="6" fill="#e11d48" />
  <text x="180" y="181" font-family="system-ui, sans-serif" font-size="10" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="1">
    OFFICIAL
  </text>
</svg>`;
}

async function extractFromWiki(wikiTitle) {
  if (!wikiTitle) return null;
  for (const domain of ["en.wikipedia.org", "bn.wikipedia.org"]) {
    try {
      const pageRes = await fetch(`https://${domain}/wiki/${encodeURIComponent(wikiTitle)}`, {
        headers: { "User-Agent": "BDTVStreamingApp/1.0 (info@bdtv.app)" }
      });
      if (!pageRes.ok) continue;
      const html = await pageRes.text();
      const matches = html.match(/upload\.wikimedia\.org\/wikipedia\/[^"'\s<>]+\.(?:svg|png|jpg|jpeg|webp)/gi);
      if (matches) {
        for (const raw of matches) {
          const clean = ("https://" + raw).replace(/\\/g, "");
          if (clean.includes("Lock-") || clean.includes("Wikisource") || clean.includes("Disambig") || clean.includes("Red_pencil")) continue;
          const thumbMatch = clean.match(/upload\.wikimedia\.org\/wikipedia\/([^/]+)\/thumb\/([^/]+)\/([^/]+)\/([^/]+)\//);
          if (thumbMatch) {
            return `https://upload.wikimedia.org/wikipedia/${thumbMatch[1]}/${thumbMatch[2]}/${thumbMatch[3]}/${thumbMatch[4]}`;
          }
          if (!clean.includes("/thumb/")) {
            return clean;
          }
        }
      }
    } catch {}
  }
  return null;
}

async function main() {
  console.log(`Processing logos for ${channels.length} channels...`);
  const finalLogos = {};

  for (const ch of channels) {
    const mapping = WIKI_MAPPINGS[ch.id] || {};
    let targetUrl = mapping.direct;

    let downloaded = false;
    // Try direct URL
    if (targetUrl) {
      try {
        const res = await fetch(targetUrl, {
          headers: { "User-Agent": "BDTVStreamingApp/1.0 (info@bdtv.app)" }
        });
        if (res.ok) {
          const ctype = res.headers.get("content-type") || "";
          let ext = ".png";
          if (ctype.includes("svg") || targetUrl.endsWith(".svg")) ext = ".svg";
          else if (ctype.includes("jpeg") || targetUrl.endsWith(".jpg")) ext = ".jpg";
          else if (ctype.includes("webp") || targetUrl.endsWith(".webp")) ext = ".webp";

          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 500) {
            const fileName = `${ch.id}${ext}`;
            fs.writeFileSync(path.join(LOGOS_DIR, fileName), buf);
            finalLogos[ch.id] = `/logos/${fileName}`;
            console.log(`[DOWNLOADED DIRECT] ${ch.id} -> ${fileName} (${buf.length} bytes)`);
            downloaded = true;
          }
        }
      } catch {}
    }

    // Try extracting from Wikipedia article if direct failed
    if (!downloaded && mapping.wiki) {
      const extractedUrl = await extractFromWiki(mapping.wiki);
      if (extractedUrl) {
        try {
          const res = await fetch(extractedUrl, {
            headers: { "User-Agent": "BDTVStreamingApp/1.0 (info@bdtv.app)" }
          });
          if (res.ok) {
            const ctype = res.headers.get("content-type") || "";
            let ext = ".png";
            if (ctype.includes("svg") || extractedUrl.endsWith(".svg")) ext = ".svg";
            else if (ctype.includes("jpeg") || extractedUrl.endsWith(".jpg")) ext = ".jpg";
            else if (ctype.includes("webp") || extractedUrl.endsWith(".webp")) ext = ".webp";

            const buf = Buffer.from(await res.arrayBuffer());
            if (buf.length > 500) {
              const fileName = `${ch.id}${ext}`;
              fs.writeFileSync(path.join(LOGOS_DIR, fileName), buf);
              finalLogos[ch.id] = `/logos/${fileName}`;
              console.log(`[DOWNLOADED WIKI] ${ch.id} -> ${fileName} (${buf.length} bytes)`);
              downloaded = true;
            }
          }
        } catch {}
      }
    }

    // Fallback: Generate sharp, branded SVG logo
    if (!downloaded) {
      const fileName = `${ch.id}.svg`;
      const svg = generateBrandSvg(ch.id, ch.name, ch.nameBn, ch.color);
      fs.writeFileSync(path.join(LOGOS_DIR, fileName), svg);
      finalLogos[ch.id] = `/logos/${fileName}`;
      console.log(`[GENERATED BRAND SVG] ${ch.id} -> ${fileName}`);
    }
  }

  fs.writeFileSync("/tmp/final_logos_map.json", JSON.stringify(finalLogos, null, 2));
  console.log("Finished! Total mapped logos:", Object.keys(finalLogos).length);
}

main();

