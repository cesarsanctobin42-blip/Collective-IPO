import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";

type Tab = "map" | "rank" | "challenges" | "squads" | "profile";

type UserProfile = {
  name: string;
  username: string;
  avatar: string;
  neighborhood: string;
  bio: string;
  pushNotifications: boolean;
  shareLiveStatus: boolean;
};

const createEmojiAvatar = (emoji: string, start: string, end: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs><rect width="160" height="160" rx="46" fill="#111b2d"/><circle cx="80" cy="80" r="67" fill="url(#g)"/><circle cx="80" cy="80" r="57" fill="#172236"/><text x="80" y="103" text-anchor="middle" font-size="66">${emoji}</text></svg>`,
  )}`;

const profileAvatarPresets = [
  { emoji: "🛹", label: "Skater", value: createEmojiAvatar("🛹", "#22d3ee", "#3b82f6") },
  { emoji: "🚲", label: "Rider", value: createEmojiAvatar("🚲", "#a3e635", "#22d3ee") },
  { emoji: "🎧", label: "Music", value: createEmojiAvatar("🎧", "#c084fc", "#fb7185") },
  { emoji: "⚽", label: "Football", value: createEmojiAvatar("⚽", "#a3e635", "#16a34a") },
  { emoji: "📸", label: "Creator", value: createEmojiAvatar("📸", "#fb7185", "#f59e0b") },
  { emoji: "🧗", label: "Climber", value: createEmojiAvatar("🧗", "#22d3ee", "#c084fc") },
];

const initialUserProfile: UserProfile = {
  name: "Alex V.",
  username: "@alex_kortrijk",
  avatar: profileAvatarPresets[0].value,
  neighborhood: "Kortrijk Centrum",
  bio: "Exploring every hidden spot in Kortrijk 🚲🔥",
  pushNotifications: true,
  shareLiveStatus: true,
};

const storageKeys = {
  userXP: "roam-kortrijk:userXP",
  visitedSpots: "roam-kortrijk:visitedSpots",
  userProfile: "roam-kortrijk:userProfile",
  completedChallenges: "roam-kortrijk:completedChallenges",
  squads: "roam-kortrijk:squads",
} as const;

function readLocalStorage(key: string): unknown {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function saveLocalStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing or full when photos are large.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const avatars = [
  "https://i.pravatar.cc/160?img=12",
  "https://i.pravatar.cc/160?img=47",
  "https://i.pravatar.cc/160?img=32",
  "https://i.pravatar.cc/160?img=5",
  "https://i.pravatar.cc/160?img=25",
];

function Icon({
  name,
  size = 22,
  strokeWidth = 2,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
}) {
  const paths: Record<string, ReactNode> = {
    map: (
      <>
        <path d="m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z" />
        <path d="M8 3v15M16 6v15" />
      </>
    ),
    trophy: (
      <>
        <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0Z" />
        <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
      </>
    ),
    spark: (
      <path d="m13 2-1.8 6.2L5 10l6.2 1.8L13 18l1.8-6.2L21 10l-6.2-1.8ZM5 17l-.7 2.3L2 20l2.3.7L5 23l.7-2.3L8 20l-2.3-.7Z" />
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    chat: (
      <>
        <path d="M21 12a8 8 0 0 1-8 8H6l-4 2 1.4-4.2A9 9 0 1 1 21 12Z" />
        <path d="M8 12h.01M12 12h.01M16 12h.01" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    crosshair: (
      <>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    arrow: <path d="m9 18 6-6-6-6" />,
    flame: (
      <path d="M12.5 2s1 4-2 6c-2.5 1.7-4.5 3.7-4.5 7a6 6 0 0 0 12 0c0-2.3-1-4.8-3-6.5.1 2.5-1 4-2.3 4.8.5-3.8-.2-7.8-.2-11.3Z" />
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    shoe: (
      <path d="M5 4c1 5 2 8 6 9l6 1c3 .6 4 2 3.5 4.5-.2 1-1 1.5-2 1.5H5c-2 0-3-1-3-3 0-1.4 1-2.4 3-3.2V4Z" />
    ),
    camera: (
      <>
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <circle cx="12" cy="13" r="4" />
        <path d="m8 6 1.5-2h5L16 6" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function TopBar({ userXP, userProfile }: { userXP: number; userProfile: UserProfile }) {
  const level = Math.floor(userXP / 200) + 1;
  const firstName = userProfile.name.split(" ")[0];
  return (
    <header className="topbar">
      <div className="avatar-wrap">
        <img src={userProfile.avatar} alt={userProfile.name} />
        <span className="level-dot">{level}</span>
      </div>
      <div className="topbar-copy">
        <span>READY TO ROAM?</span>
        <strong>Hey, {firstName}</strong>
      </div>
      <div className="points-pill">
        <span className="xp-gem">✦</span>
        <strong>{userXP.toLocaleString()}</strong>
        <small>XP</small>
      </div>
    </header>
  );
}

const thePentaLocation: [number, number] = [50.8240808, 3.2513689];
const groteMarktLocation: [number, number] = [50.8276, 3.2649];

type KortrijkSpot = {
  coordinates: [number, number];
  name: string;
  code: string;
  color: "coral" | "cyan" | "lime" | "violet";
  category: string;
  xp: number;
  description: string;
  photo: string;
};

const unsplashPhoto = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&h=800&q=85`;

const thePentaSpot: KortrijkSpot = {
  coordinates: thePentaLocation,
  name: "The Penta Howest",
  code: "PNT",
  color: "cyan",
  category: "Campus · Student Hub",
  xp: 25,
  description:
    "Howest's creative student hub at Kortrijk Weide. Meet your crew, catch a campus event or start a city exploration from building P.",
  photo: "/location-photos/pnt.webp",
};

const kortrijkSpots: KortrijkSpot[] = [
  {
    coordinates: [50.8364, 3.2572],
    name: "Kortrijkse Bergen",
    code: "BMX",
    color: "coral",
    category: "Action · BMX & Jumps",
    xp: 50,
    description:
      "Hidden BMX dirt track with custom jumps in an adventurous piece of no-man's-land. Bring your bike and test the ramps!",
    photo: "/location-photos/bmx.webp",
  },
  {
    coordinates: [50.8321, 3.2698],
    name: "Verborgen Klimmuur",
    code: "CLM",
    color: "lime",
    category: "Action · Outdoor Boulder",
    xp: 45,
    description:
      "A compact outdoor climbing wall hidden between the city streets. Test the 3.3 metre boulder lines and challenge your crew.",
    photo: "/location-photos/clm.webp",
  },
  {
    coordinates: [50.8194, 3.2745],
    name: "Geheime Tunnel R8",
    code: "R8",
    color: "violet",
    category: "Urban · Exploration",
    xp: 55,
    description:
      "A raw pedestrian tunnel beneath the R8 with concrete textures, echoes and changing street art. Explore respectfully in daylight.",
    photo: "/location-photos/r8.webp",
  },
  {
    coordinates: [50.8277045, 3.2660223],
    name: "Grote Markt",
    code: "GRT",
    color: "lime",
    category: "Culture · City Heart",
    xp: 30,
    description:
      "Kortrijk's historic meeting place, surrounded by landmark façades and terraces. Find the best angle on the Belfry.",
    photo: "/location-photos/grt.webp",
  },
  {
    coordinates: [50.8290803, 3.2691925],
    name: "Begijnhofpark",
    code: "BGN",
    color: "cyan",
    category: "Chill · Heritage Park",
    xp: 35,
    description:
      "A quiet green pocket beside the historic Beguinage. Perfect for a calm break, sketching or catching up with friends.",
    photo: "/location-photos/bgn.webp",
  },
  {
    coordinates: [50.834412, 3.2581656],
    name: "Koningin Astridpark",
    code: "AST",
    color: "lime",
    category: "Chill · Green Escape",
    xp: 30,
    description:
      "A spacious neighbourhood park with mature trees, winding paths and plenty of grass for an easy afternoon outside.",
    photo: "/location-photos/ast.webp",
  },
  {
    coordinates: [50.8333101, 3.2679739],
    name: "Buda Beach",
    code: "BDA",
    color: "coral",
    category: "Social · Riverside",
    xp: 40,
    description:
      "Kortrijk's relaxed riverside hangout on Buda Island. Grab the steps, watch the Leie and meet the city at sunset.",
    photo: "/location-photos/bda.webp",
  },
  {
    coordinates: [50.8257378, 3.254706],
    name: "Nelson Mandelaplein",
    code: "NLM",
    color: "violet",
    category: "Urban · Open Space",
    xp: 35,
    description:
      "A broad contemporary square at Kortrijk Weide where students, skaters and event crowds cross paths.",
    photo: "/location-photos/nlm.webp",
  },
  {
    coordinates: [50.829331, 3.2719552],
    name: "Plein",
    code: "PLN",
    color: "cyan",
    category: "Social · Hangout",
    xp: 25,
    description:
      "A lively city square made for quick meetups, people watching and a spontaneous stop between the centre and Groeninge.",
    photo: "/location-photos/pln.webp",
  },
  {
    coordinates: [50.8286257, 3.2756156],
    name: "Groeningepark",
    code: "GRN",
    color: "lime",
    category: "Culture · Hidden Garden",
    xp: 40,
    description:
      "A green historic park near the Groeninge Gate. Walk the shaded paths and discover a quieter side of central Kortrijk.",
    photo: "/location-photos/grn.webp",
  },
  {
    coordinates: [50.8225125, 3.2512247],
    name: "Magdalenapark",
    code: "MAG",
    color: "lime",
    category: "Chill · Campus Green",
    xp: 30,
    description:
      "A relaxed green space near the campus district, ideal for lunch outside, frisbee or a study break in the sun.",
    photo: "/location-photos/mag.webp",
  },
  {
    coordinates: [50.8473679, 3.254539],
    name: "De Warande",
    code: "WRD",
    color: "coral",
    category: "Play · Adventure Park",
    xp: 45,
    description:
      "A large adventure and play landscape in Heule with room to roam, climb and spend an active afternoon outdoors.",
    photo: "/location-photos/wrd.webp",
  },
  {
    coordinates: [50.8305771, 3.2560514],
    name: "Texture",
    code: "TXT",
    color: "violet",
    category: "Culture · Design",
    xp: 40,
    description:
      "A bold riverside museum dedicated to flax, design and Kortrijk's creative history. Check the architecture from every angle.",
    photo: "/location-photos/txt.webp",
  },
  {
    coordinates: [50.8306107, 3.2668995],
    name: "Broeltorens",
    code: "BRL",
    color: "cyan",
    category: "Culture · Iconic View",
    xp: 45,
    description:
      "Kortrijk's twin medieval towers frame one of the best views over the Leie. Cross the bridge and capture the city icon.",
    photo: "/location-photos/brl.webp",
  },
  {
    coordinates: [50.8260125, 3.2546653],
    name: "Kortrijk Weide",
    code: "WDE",
    color: "coral",
    category: "Social · Events & Fire",
    xp: 50,
    description:
      "A changing urban field for events, outdoor gatherings and evenings around the designated fire place near the campus.",
    photo: "/location-photos/wde.webp",
  },
  {
    coordinates: [50.8142107, 3.2362059],
    name: "Skatepark Luxaplast",
    code: "SKT",
    color: "coral",
    category: "Action · Skatepark",
    xp: 50,
    description:
      "A concrete skate spot in Marke with ramps and lines for boards, scooters and BMX. Bring your setup and land something new.",
    photo: "/location-photos/skt.webp",
  },
  {
    coordinates: [50.8079278, 3.2908569],
    name: "Stadsgroen Vlasakker",
    code: "VLS",
    color: "lime",
    category: "Nature · Wild Trail",
    xp: 45,
    description:
      "A wilder stretch of city green with natural paths and open space. Follow the trail, slow down and leave the streets behind.",
    photo: "/location-photos/vls.webp",
  },
  {
    coordinates: [50.810712, 3.243618],
    name: "Geheime Tunnel R8 · Rodenburg",
    code: "R8R",
    color: "violet",
    category: "Adventure & Urbex",
    xp: 75,
    description:
      "Hidden historic clay-train tunnel underneath the R8 ring road—search for the old tracks in Rodenburg.",
    photo: unsplashPhoto("photo-1789681128038-630fa3db466b"),
  },
  {
    coordinates: [50.830292, 3.266177],
    name: "De Golf (Bar Amorse)",
    code: "GLF",
    color: "cyan",
    category: "Water & Leie",
    xp: 45,
    description:
      "Wait by the Leie river near Bar Amorse to watch a massive wave make the river flow backwards when big ships pass.",
    photo: unsplashPhoto("photo-1602361563339-0023db07a42e"),
  },
  {
    coordinates: [50.82854, 3.27677],
    name: "StreetArtedelContento",
    code: "SAC",
    color: "violet",
    category: "Urban & Street Art",
    xp: 50,
    description:
      "Vibrant street art hotspot created by Kortrijk's most colorful artist playing with public space.",
    photo: unsplashPhoto("photo-1790175139074-e18223b34398"),
  },
  {
    coordinates: [50.827504, 3.267719],
    name: "Slechtvalkenkast (Sint-Maartenstoren)",
    code: "SLK",
    color: "lime",
    category: "Urban Wildlife",
    xp: 55,
    description:
      "Spot the peregrine falcons—the fastest animals on earth—nesting high up in the Sint-Maarten church tower.",
    photo: unsplashPhoto("photo-1712841355673-b593765b7af7"),
  },
  {
    coordinates: [50.818973, 3.303619],
    name: "The Daltons (4 Windmolens)",
    code: "DLT",
    color: "cyan",
    category: "Adventure & Wind",
    xp: 50,
    description:
      "Stand right underneath the 4 giant wind turbines, look up at the spinning blades, and play wind-turbine tag.",
    photo: unsplashPhoto("photo-1508791290064-c27cc1ef7a9a"),
  },
  {
    coordinates: [50.805455, 3.293972],
    name: "Kulak Tuin & Vallei",
    code: "KUL",
    color: "lime",
    category: "Secret Nature",
    xp: 45,
    description: "Kortrijk's best-kept green secret hidden around the Kulak campus valley.",
    photo: unsplashPhoto("photo-1709328177959-686e739afd01"),
  },
  {
    coordinates: [50.846608, 3.257725],
    name: "Flaxie Boomhut (De Warande)",
    code: "FLX",
    color: "lime",
    category: "Secret Spot",
    xp: 50,
    description:
      "Unique architectural treehouse built by Nester hanging high in the trees of Park De Warande in Heule.",
    photo: unsplashPhoto("photo-1550934482-7904d33d1b54"),
  },
  {
    coordinates: [50.830595, 3.287049],
    name: "Vlot Te Water Laten (Kanaal)",
    code: "VLT",
    color: "cyan",
    category: "Water Adventure",
    xp: 65,
    description:
      "Official spot along the canal where you are allowed to launch and test your own homemade raft.",
    photo: unsplashPhoto("photo-1690905765803-926f79b91ba0"),
  },
  {
    coordinates: [50.82807, 3.26865],
    name: "Wildebraskubus",
    code: "WLD",
    color: "coral",
    category: "Adventure & Play",
    xp: 50,
    description:
      "Find the hidden Wildebras cube and explore the steep slopes of De Put near the Begijnhof.",
    photo: unsplashPhoto("photo-1528559811539-b7ba8ccccda2"),
  },
  {
    coordinates: [50.794236, 3.236449],
    name: "Keizersberg Aalbeke",
    code: "KZA",
    color: "lime",
    category: "Nature & Animals",
    xp: 45,
    description:
      "Wild grazing zone with ponies and sheep overlooking the dramatic contrast of nature and the highway.",
    photo: unsplashPhoto("photo-1792293103102-01302ec18c24"),
  },
  {
    coordinates: [50.823032, 3.231941],
    name: "Neerbeekvallei (Bissegem)",
    code: "NRB",
    color: "lime",
    category: "Secret Nature",
    xp: 45,
    description:
      "Secret green valley hidden right in the heart of Bissegem stretching towards the Leie.",
    photo: unsplashPhoto("photo-1664832832333-3a64864a91eb"),
  },
  {
    coordinates: [50.842349, 3.162485],
    name: "Modderglijbaan (Wevelgem)",
    code: "MDG",
    color: "coral",
    category: "Wild Action",
    xp: 60,
    description: "Bring a bucket of water and create your own giant natural mud slide.",
    photo: unsplashPhoto("photo-1612499347231-dd7504c80e92"),
  },
  {
    coordinates: [50.841391, 3.245213],
    name: "Wildebras Clubhuis Emiel Hullebroeck",
    code: "WCE",
    color: "coral",
    category: "Clubhouse & Hangout",
    xp: 50,
    description:
      "Community youth clubhouse along the Heulebeek featuring 'De Klimboot' wooden climbing structure.",
    photo: unsplashPhoto("photo-1750698242502-da48e1c26e2d"),
  },
  {
    coordinates: [50.838606, 3.26661],
    name: "Wildebras Clubhuis Rubensplein",
    code: "WCR",
    color: "coral",
    category: "Clubhouse & Hangout",
    xp: 45,
    description: "Neighborhood youth hangout and self-built play zone at Rubensplein.",
    photo: unsplashPhoto("photo-1783779190932-9a2849a84353"),
  },
  {
    coordinates: [50.803016, 3.303272],
    name: "Vliegerspot & Kijkvijver Bellegem",
    code: "VKB",
    color: "cyan",
    category: "Viewpoint & Wind",
    xp: 50,
    description: "Panoramic vista over Bellegem and the ultimate windy hilltop for flying kites.",
    photo: unsplashPhoto("photo-1489011397388-494518edf378"),
  },
];

const allKortrijkSpots = [thePentaSpot, ...kortrijkSpots];

function createSpotMarkerIcon(spot: KortrijkSpot, index: number, visited: boolean) {
  const primary = index === 0;
  return L.divIcon({
    className: "spot-marker-wrapper",
    html: visited
      ? '<div class="leaflet-visited-marker"><span>✓</span></div>'
      : `<div class="leaflet-spot-marker ${spot.color}"><span>${spot.code}</span></div>`,
    iconSize: primary ? [52, 52] : [44, 44],
    iconAnchor: primary ? [26, 48] : [22, 40],
  });
}

function InteractiveMap({
  onSelectSpot,
  recenterToken,
  gpsCenterToken,
  userLocation,
  visibleColors,
  visitedSpots,
}: {
  onSelectSpot: (spot: KortrijkSpot) => void;
  recenterToken: number;
  gpsCenterToken: number;
  userLocation: [number, number];
  visibleColors: KortrijkSpot["color"][];
  visitedSpots: Record<string, number>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const spotMarkersRef = useRef<Array<{ marker: L.Marker; spot: KortrijkSpot; index: number }>>([]);
  const currentLocationMarkerRef = useRef<L.CircleMarker | null>(null);
  const selectSpotRef = useRef(onSelectSpot);
  const [mapReady, setMapReady] = useState(false);
  selectSpotRef.current = onSelectSpot;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    // React Strict Mode mounts effects twice in development. Ensure Leaflet receives
    // a completely clean DOM node before creating the next map instance.
    container.replaceChildren();
    delete (container as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
    let isMounted = true;

    const map = L.map(container, {
      center: thePentaLocation,
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: true,
      touchZoom: true,
      dragging: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomSnap: 1,
    });

    const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    });
    const handleTilesLoaded = () => {
      if (isMounted) setMapReady(true);
    };
    tiles.on("load", handleTilesLoaded);
    tiles.addTo(map);

    kortrijkSpots.forEach((spot, index) => {
      const marker = L.marker(spot.coordinates, {
        icon: createSpotMarkerIcon(spot, index, Boolean(visitedSpots[spot.code])),
        title: spot.name,
      }).addTo(map);

      marker.bindTooltip(spot.name, {
        className: "spot-map-tooltip",
        direction: "top",
        offset: [0, index === 0 ? -43 : -35],
        permanent: index === 0,
      });

      marker.on("click", () => selectSpotRef.current(spot));
      spotMarkersRef.current.push({ marker, spot, index });
    });

    const currentLocationMarker = L.circleMarker(userLocation, {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#22d3ee",
      fillOpacity: 1,
      className: "current-location-marker",
    }).addTo(map);
    currentLocationMarker.bindTooltip("Jij bent hier · The Penta Howest", {
      direction: "top",
      offset: [0, -9],
    });
    currentLocationMarker.on("click", () => selectSpotRef.current(thePentaSpot));
    currentLocationMarkerRef.current = currentLocationMarker;

    mapRef.current = map;
    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize();
      map.dragging.enable();
      map.touchZoom.enable();
      map.scrollWheelZoom.enable();
      map.doubleClickZoom.enable();
      map.keyboard.enable();
    }, 50);

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current === map) map.invalidateSize({ pan: false });
    });
    resizeObserver.observe(container);

    return () => {
      isMounted = false;
      window.clearTimeout(invalidateTimer);
      resizeObserver.disconnect();
      tiles.off("load", handleTilesLoaded);
      map.off();
      map.remove();
      mapRef.current = null;
      spotMarkersRef.current = [];
      currentLocationMarkerRef.current = null;
      container.replaceChildren();
      delete (container as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
    };
  }, []);

  useEffect(() => {
    currentLocationMarkerRef.current?.setLatLng(userLocation);
  }, [userLocation]);

  useEffect(() => {
    if (gpsCenterToken > 0) {
      mapRef.current?.flyTo(userLocation, 17, { duration: 0.8 });
    }
  }, [gpsCenterToken, userLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    spotMarkersRef.current.forEach(({ marker, spot }) => {
      if (visibleColors.includes(spot.color)) {
        if (!map.hasLayer(marker)) marker.addTo(map);
      } else if (map.hasLayer(marker)) {
        marker.removeFrom(map);
      }
    });
  }, [visibleColors]);

  useEffect(() => {
    spotMarkersRef.current.forEach(({ marker, spot, index }) => {
      marker.setIcon(createSpotMarkerIcon(spot, index, Boolean(visitedSpots[spot.code])));
    });

    const currentMarker = currentLocationMarkerRef.current;
    if (currentMarker) {
      const visited = Boolean(visitedSpots[thePentaSpot.code]);
      currentMarker.setStyle({
        color: visited ? "#0f172a" : "#ffffff",
        fillColor: visited ? "#a3e635" : "#22d3ee",
      });
      currentMarker.setRadius(visited ? 10 : 8);
      currentMarker.getElement()?.classList.toggle("visited", visited);
      currentMarker.setTooltipContent(
        visited ? "✓ Visited · The Penta Howest" : "Jij bent hier · The Penta Howest",
      );
    }
  }, [visitedSpots]);

  useEffect(() => {
    if (recenterToken > 0) {
      mapRef.current?.flyTo(thePentaLocation, 17, { duration: 0.8 });
    }
  }, [recenterToken]);

  return (
    <>
      <div
        ref={containerRef}
        className="leaflet-map"
        aria-label="Interactieve kaart van Kortrijk"
      />
      {!mapReady && <div className="map-load-status">Kaart laden…</div>}
    </>
  );
}

function MapScreen({
  userXP,
  userProfile,
  onSelectSpot,
  visitedSpots,
}: {
  userXP: number;
  userProfile: UserProfile;
  onSelectSpot: (spot: KortrijkSpot) => void;
  visitedSpots: Record<string, number>;
}) {
  const [recenterToken, setRecenterToken] = useState(0);
  const [gpsCenterToken, setGpsCenterToken] = useState(0);
  const [userLocation, setUserLocation] = useState<[number, number]>(groteMarktLocation);
  const [filterOpen, setFilterOpen] = useState(false);
  const [visibleColors, setVisibleColors] = useState<KortrijkSpot["color"][]>([
    "coral",
    "cyan",
    "lime",
    "violet",
  ]);
  const nearestSpot = kortrijkSpots.find((spot) => spot.code === "MAG")!;
  const filterOptions: Array<[KortrijkSpot["color"], string]> = [
    ["coral", "Action"],
    ["cyan", "Social"],
    ["lime", "Green"],
    ["violet", "Culture"],
  ];

  const toggleColor = (color: KortrijkSpot["color"]) => {
    setVisibleColors((current) =>
      current.includes(color) ? current.filter((item) => item !== color) : [...current, color],
    );
  };

  const locateWithDeviceGps = () => {
    try {
      navigator.geolocation?.getCurrentPosition(
        ({ coords }) => {
          const nextLocation: [number, number] = [coords.latitude, coords.longitude];
          setUserLocation(nextLocation);
          setGpsCenterToken((value) => value + 1);
        },
        () => {},
      );
    } catch {
      // Keep the current fallback location when geolocation is unavailable or blocked.
    }
  };

  return (
    <main className="map-screen">
      <TopBar userXP={userXP} userProfile={userProfile} />
      <div className="map-canvas">
        <InteractiveMap
          onSelectSpot={onSelectSpot}
          recenterToken={recenterToken}
          gpsCenterToken={gpsCenterToken}
          userLocation={userLocation}
          visibleColors={visibleColors}
          visitedSpots={visitedSpots}
        />

        <button
          className={`map-filter ${filterOpen ? "active" : ""}`}
          aria-label="Map filters"
          aria-expanded={filterOpen}
          onClick={() => setFilterOpen((open) => !open)}
        >
          <span className="filter-lines">≡</span> SPOTS {visibleColors.length}/4
        </button>
        {filterOpen && (
          <div className="map-filter-panel">
            <strong>Show on map</strong>
            {filterOptions.map(([color, label]) => (
              <label key={color}>
                <input
                  type="checkbox"
                  checked={visibleColors.includes(color)}
                  onChange={() => toggleColor(color)}
                />
                <i className={color} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}
        <button
          className="my-gps"
          aria-label="Locate me using real GPS"
          onClick={locateWithDeviceGps}
        >
          📍 My GPS
        </button>
        <button
          className="locate"
          aria-label="Centreer kaart op Kortrijk"
          onClick={() => setRecenterToken((value) => value + 1)}
        >
          <Icon name="crosshair" size={21} />
        </button>

        <section className="nearby-panel">
          <div className="nearby-heading">
            <div>
              <span className="eyebrow">
                <i /> NEAREST SPOT
              </span>
              <h2>{nearestSpot.name}</h2>
            </div>
            <span className="distance">{distanceFromPenta(nearestSpot)}</span>
          </div>
          <div className="nearby-bottom">
            <div className="mini-avatars">
              {avatars.slice(0, 3).map((avatar) => (
                <img key={avatar} src={avatar} alt="" />
              ))}
              <span>+8</span>
            </div>
            <button className="checkin-mini" onClick={() => onSelectSpot(nearestSpot)}>
              View spot <Icon name="arrow" size={16} />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

type SpotLeader = {
  name: string;
  visits: number;
  avatar: string;
};

const leaderHandles = [
  "@lucas_k",
  "@aya.moves",
  "@jules1302",
  "@lina.v",
  "@milanrides",
  "@zoe.outside",
  "@senne.jpg",
  "@amir.explores",
  "@lotte.loops",
  "@robinruns",
  "@noa.inmotion",
  "@eliaswest",
];

function leaderboardForSpot(spot: KortrijkSpot): SpotLeader[] {
  const seed = [...spot.code].reduce((total, character) => total + character.charCodeAt(0), 0);
  const topVisits = 13 + (seed % 9);
  return Array.from({ length: 5 }, (_, index) => ({
    name: leaderHandles[(seed + index * 3) % leaderHandles.length],
    visits: Math.max(3, topVisits - [0, 3, 5, 8, 10][index]),
    avatar: `https://i.pravatar.cc/160?img=${((seed + index * 11) % 60) + 1}`,
  }));
}

function distanceFromPenta(spot: KortrijkSpot) {
  const [lat1, lon1] = thePentaLocation;
  const [lat2, lon2] = spot.coordinates;
  const radius = 6371;
  const latDelta = ((lat2 - lat1) * Math.PI) / 180;
  const lonDelta = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(lonDelta / 2) ** 2;
  const kilometres = radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return kilometres < 1 ? `${Math.round(kilometres * 1000)}m` : `${kilometres.toFixed(1)}km`;
}

function SpotSheet({
  selectedSpot,
  userProfile,
  close,
  onCheckIn,
  visitCount,
  onSelectSpot,
  onNotify,
}: {
  selectedSpot: KortrijkSpot;
  userProfile: UserProfile;
  close: () => void;
  onCheckIn: () => void;
  visitCount: number;
  onSelectSpot: (spot: KortrijkSpot) => void;
  onNotify: (title: string, detail: string) => void;
}) {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const baseLeaders = leaderboardForSpot(selectedSpot);
  const localLeaders: SpotLeader[] =
    visitCount > 0
      ? [
          {
            name: userProfile.name,
            visits: baseLeaders[0].visits + visitCount,
            avatar: userProfile.avatar,
          },
          ...baseLeaders.slice(0, 4),
        ]
      : baseLeaders;
  const selectedIndex = kortrijkSpots.findIndex((spot) => spot.code === selectedSpot.code);
  const similarSpots = [1, 2, 3].map(
    (offset) => kortrijkSpots[(selectedIndex + offset) % kortrijkSpots.length],
  );

  useEffect(() => {
    setUploadedPhoto(null);
  }, [selectedSpot.code]);

  useEffect(
    () => () => {
      if (uploadedPhoto) URL.revokeObjectURL(uploadedPhoto);
    },
    [uploadedPhoto],
  );

  const navigateToSpot = () => {
    const [latitude, longitude] = selectedSpot.coordinates;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handlePhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadedPhoto(URL.createObjectURL(file));
    onNotify("Photo ready", `Your photo for ${selectedSpot.name} is shown in the preview.`);
    event.target.value = "";
  };

  return (
    <div className="sheet-backdrop" onMouseDown={close}>
      <section className="spot-sheet" onMouseDown={(event) => event.stopPropagation()}>
        <div className="sheet-handle" />
        <button className="sheet-close" onClick={close} aria-label="Close">
          <Icon name="close" size={19} />
        </button>
        <div className="spot-photo">
          <img
            src={uploadedPhoto ?? selectedSpot.photo}
            alt={`${selectedSpot.name} in Kortrijk`}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null;
              currentTarget.src = "/location-photos/pnt.webp";
            }}
          />
          <div className="photo-scrim" />
          <span className={`photo-category ${selectedSpot.color}`}>
            <i />
            {selectedSpot.category}
          </span>
        </div>
        <div className="sheet-body">
          <div className="spot-title-row">
            <div>
              <span className="gps-status">
                <i /> {distanceFromPenta(selectedSpot)} away <b>·</b> GPS Ready
              </span>
              <h2>{selectedSpot.name}</h2>
            </div>
            <div className="reward-pill">+{selectedSpot.xp} XP</div>
          </div>
          <section className="secret-card">
            <div className="secret-heading">
              <span className="secret-icon">
                <Icon name="spark" size={18} />
              </span>
              <div>
                <small>THE SECRET</small>
                <strong>What to do</strong>
              </div>
            </div>
            <p>{selectedSpot.description}</p>
            <div className="info-tags">
              <span>Free Entry</span>
              <span>Outdoor</span>
              <span>{selectedSpot.category.split(" · ")[0]}</span>
              <span>Local Pick</span>
            </div>
          </section>
          <div className="spot-actions">
            <button
              className={`checkin-button ${visitCount > 0 ? "success" : ""}`}
              onClick={onCheckIn}
            >
              <span>
                <Icon name={visitCount > 0 ? "check" : "crosshair"} size={21} />
              </span>
              {visitCount > 0 ? "Checked In ✓ (+1 Visit)" : `Check-In Now (+${selectedSpot.xp} XP)`}
            </button>
            <button
              className="square-action"
              aria-label={`Navigate to ${selectedSpot.name}`}
              onClick={navigateToSpot}
            >
              <Icon name="arrow" size={21} />
              <small>Navigate</small>
            </button>
            <button
              className="square-action camera-action"
              aria-label="Upload spot photo"
              onClick={() => uploadInputRef.current?.click()}
            >
              <Icon name="camera" size={21} />
              <small>Upload</small>
            </button>
            <input
              ref={uploadInputRef}
              className="visually-hidden"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
            />
          </div>
          <div className="king-heading">
            <div>
              <span className="crown">♛</span>
              <div>
                <small>SPOT LEADERBOARD</small>
                <strong>King of {selectedSpot.name}</strong>
              </div>
            </div>
            <span>This week</span>
          </div>
          <div className="current-mayor">
            <img src={localLeaders[0].avatar} alt="" />
            <div>
              <small>CURRENT MAYOR</small>
              <strong>
                {localLeaders[0].name} <span>· {localLeaders[0].visits} visits</span>
              </strong>
            </div>
            <span className="mayor-crown">♛</span>
          </div>
          <div className="local-list">
            {localLeaders.slice(1).map((leader, index) => (
              <div className="local-row" key={leader.name}>
                <span className={`local-rank rank-${index + 2}`}>{index + 2}</span>
                <img src={leader.avatar} alt="" />
                <strong>{leader.name}</strong>
                <span className="visits">{leader.visits} visits</span>
              </div>
            ))}
          </div>
          <div className="similar-heading">
            <div>
              <small>KEEP EXPLORING</small>
              <strong>Nearby & similar spots</strong>
            </div>
            <span>See map</span>
          </div>
          <div className="similar-scroll">
            {similarSpots.map((spot) => (
              <button
                className={`similar-card ${spot.color}`}
                key={spot.code}
                onClick={() => onSelectSpot(spot)}
              >
                <span className="similar-icon">{spot.code.slice(0, 1)}</span>
                <small>{distanceFromPenta(spot)} AWAY</small>
                <strong>{spot.name}</strong>
                <p>{spot.category}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const cityLeaders = [
  ["Elias", "8,920", "31 spots", avatars[3]],
  ["Robin", "8,450", "29 spots", avatars[4]],
  ["Zoë", "7,980", "27 spots", avatars[2]],
  ["Senne", "7,120", "24 spots", avatars[0]],
  ["Lotte", "6,840", "22 spots", "https://i.pravatar.cc/160?img=44"],
  ["You", "4,280", "18 spots", avatars[1]],
  ["Amir", "4,110", "16 spots", "https://i.pravatar.cc/160?img=11"],
];

function Leaderboard({
  userXP,
  userProfile,
  onNotify,
}: {
  userXP: number;
  userProfile: UserProfile;
  onNotify: (title: string, detail: string) => void;
}) {
  const [scope, setScope] = useState<"friends" | "all">("all");
  const list =
    scope === "all"
      ? cityLeaders
      : [cityLeaders[1], cityLeaders[2], cityLeaders[5], cityLeaders[6]];
  return (
    <main className="page-screen leaderboard-screen">
      <div className="page-header">
        <div>
          <span className="eyebrow lime">KORTRIJK IS MOVING</span>
          <h1>City ranking</h1>
        </div>
        <button
          className="round-button"
          aria-label="Ranking notifications"
          onClick={() =>
            onNotify("Ranking update", "You are 160 XP away from overtaking the next explorer.")
          }
        >
          <Icon name="bell" size={20} />
        </button>
      </div>
      <div className="scope-toggle">
        <button className={scope === "friends" ? "active" : ""} onClick={() => setScope("friends")}>
          Friends
        </button>
        <button className={scope === "all" ? "active" : ""} onClick={() => setScope("all")}>
          All Kortrijk
        </button>
      </div>
      <div className="season-row">
        <span>WEEK 24</span>
        <span>
          <Icon name="clock" size={14} /> Resets in 3d 14h
        </span>
      </div>
      {scope === "all" && (
        <div className="podium">
          {[1, 0, 2].map((index, place) => {
            const rank = [2, 1, 3][place];
            return (
              <div className={`podium-person place-${rank}`} key={cityLeaders[index][0]}>
                {rank === 1 && <span className="podium-crown">♛</span>}
                <div className="podium-avatar">
                  <img src={cityLeaders[index][3]} alt="" />
                  <b>{rank}</b>
                </div>
                <strong>{cityLeaders[index][0]}</strong>
                <span>{cityLeaders[index][1]} XP</span>
              </div>
            );
          })}
        </div>
      )}
      <section className="rank-card">
        <div className="rank-card-head">
          <strong>{scope === "all" ? "Top explorers" : "Your crew"}</strong>
          <span>XP · SPOTS</span>
        </div>
        {list.slice(scope === "all" ? 3 : 0).map(([name, xp, spots, avatar], index) => {
          const realRank = scope === "all" ? index + 4 : index + 1;
          const isCurrentUser = name === "You";
          return (
            <div className={`city-rank-row ${isCurrentUser ? "current-user" : ""}`} key={name}>
              <span className="city-rank-num">{realRank}</span>
              <img src={isCurrentUser ? userProfile.avatar : avatar} alt="" />
              <div>
                <strong>{isCurrentUser ? userProfile.name : name}</strong>
                <span>{spots}</span>
              </div>
              <b>
                {isCurrentUser ? userXP.toLocaleString() : xp}
                <small> XP</small>
              </b>
            </div>
          );
        })}
      </section>
      <div className="streak-banner">
        <span className="streak-icon">
          <Icon name="flame" size={24} />
        </span>
        <div>
          <small>YOUR WEEKLY STREAK</small>
          <strong>5 weeks on fire</strong>
        </div>
        <span>+12%</span>
      </div>
    </main>
  );
}

type Quest = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  reward: number;
  icon: string;
  color: "cyan" | "coral" | "lime" | "violet";
  countdown?: string;
};

function Challenges({
  visitedSpots,
  claimedChallenges,
  onClaim,
  onViewMap,
}: {
  visitedSpots: Record<string, number>;
  claimedChallenges: Set<string>;
  onClaim: (quest: Quest) => void;
  onViewMap: () => void;
}) {
  const visitedCodes = new Set(
    Object.keys(visitedSpots).filter((code) => (visitedSpots[code] ?? 0) > 0),
  );
  const countVisited = (codes: string[]) => codes.filter((code) => visitedCodes.has(code)).length;
  const uniqueVisitedCount = visitedCodes.size;
  const mayorCount = uniqueVisitedCount;
  const quests: Quest[] = [
    {
      id: "weekly-explorer",
      eyebrow: "WEEKLY QUEST",
      title: "Weekly Explorer",
      description: "Visit 5 different spots in Kortrijk this week.",
      progress: uniqueVisitedCount,
      target: 5,
      reward: 500,
      icon: "map",
      color: "cyan",
      countdown: "Ends in 4 days",
    },
    {
      id: "urbex-hunter",
      eyebrow: "SECRET QUEST",
      title: "Urbex & Secret Hunter",
      description: "Check in at Geheime Tunnel R8 or Wildebraskubus.",
      progress: Math.min(1, countVisited(["R8", "R8R", "WLD"])),
      target: 1,
      reward: 250,
      icon: "crosshair",
      color: "violet",
    },
    {
      id: "water-adventurer",
      eyebrow: "CATEGORY QUEST",
      title: "Leie & Water Adventurer",
      description: "Visit 2 water or river spots around Kortrijk.",
      progress: countVisited(["GLF", "VLT", "BDA"]),
      target: 2,
      reward: 300,
      icon: "spark",
      color: "cyan",
    },
    {
      id: "adrenaline-junkie",
      eyebrow: "ACTION QUEST",
      title: "Action & Adrenaline Junkie",
      description: "Check in at 2 BMX, climbing, mud or skate spots.",
      progress: countVisited(["BMX", "CLM", "MDG", "SKT"]),
      target: 2,
      reward: 350,
      icon: "shoe",
      color: "coral",
    },
    {
      id: "neighborhood-king",
      eyebrow: "MAYOR QUEST",
      title: "King of the Neighborhood",
      description: "Become the #1 Mayor of at least 3 different Kortrijk spots.",
      progress: mayorCount,
      target: 3,
      reward: 400,
      icon: "trophy",
      color: "lime",
    },
    {
      id: "green-oasis",
      eyebrow: "NATURE QUEST",
      title: "Green Oasis Chill",
      description: "Discover 3 parks or secret nature valleys.",
      progress: countVisited(["KUL", "NRB", "VLS", "AST", "BGN", "GRN", "MAG", "KZA"]),
      target: 3,
      reward: 250,
      icon: "map",
      color: "lime",
    },
  ];
  const claimableXP = quests
    .filter((quest) => quest.progress >= quest.target && !claimedChallenges.has(quest.id))
    .reduce((total, quest) => total + quest.reward, 0);
  const activeCount = quests.filter((quest) => !claimedChallenges.has(quest.id)).length;

  return (
    <main className="page-screen challenges-screen">
      <div className="page-header">
        <div>
          <span className="eyebrow coral">GO FURTHER</span>
          <h1>Challenges</h1>
        </div>
        <div className="streak-small">
          <Icon name="clock" size={17} /> 4d
        </div>
      </div>

      <section className="quest-summary">
        <div className="quest-summary-title">
          <div>
            <small>QUEST BOARD</small>
            <strong>Keep exploring Kortrijk</strong>
          </div>
          <span>
            <Icon name="clock" size={13} /> Weekly reset · 4d
          </span>
        </div>
        <div className="quest-summary-stats">
          <div>
            <strong>{activeCount}</strong>
            <span>ACTIVE</span>
          </div>
          <div>
            <strong>{quests.length - activeCount}</strong>
            <span>COMPLETED</span>
          </div>
          <div className={claimableXP > 0 ? "claimable" : ""}>
            <strong>{claimableXP}</strong>
            <span>XP READY</span>
          </div>
        </div>
      </section>

      <div className="section-title quest-section-title">
        <div>
          <small>6 LIVE CHALLENGES</small>
          <h2>Your quest log</h2>
        </div>
        <span>{uniqueVisitedCount} spots found</span>
      </div>

      <div className="quest-list">
        {quests.map((quest) => {
          const completed = quest.progress >= quest.target;
          const claimed = claimedChallenges.has(quest.id);
          const visibleProgress = Math.min(quest.progress, quest.target);
          const percentage = Math.min(100, (visibleProgress / quest.target) * 100);
          return (
            <article
              className={`quest-card ${completed ? "ready" : ""} ${claimed ? "claimed" : ""}`}
              key={quest.id}
            >
              <div className="quest-card-head">
                <span className={`quest-icon ${quest.color}`}>
                  <Icon name={quest.icon} size={21} />
                </span>
                <div>
                  <small>{quest.eyebrow}</small>
                  <h2>{quest.title}</h2>
                </div>
                <span className="quest-reward">+{quest.reward} XP</span>
              </div>
              <p>{quest.description}</p>
              <div className="quest-progress-meta">
                <strong>
                  {visibleProgress} / {quest.target}
                </strong>
                <span>{claimed ? "Reward claimed" : `${Math.round(percentage)}% complete`}</span>
              </div>
              <div className="quest-progress">
                <i style={{ width: `${percentage}%` }} />
              </div>
              <div className="quest-card-actions">
                {quest.countdown && !claimed && <span>{quest.countdown}</span>}
                {claimed ? (
                  <button disabled>
                    <Icon name="check" size={15} /> Completed ✓
                  </button>
                ) : completed ? (
                  <button className="claim" onClick={() => onClaim(quest)}>
                    Claim +{quest.reward} XP Reward
                  </button>
                ) : (
                  <button onClick={onViewMap}>
                    View Spots on Map <Icon name="arrow" size={14} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function ProfileSettingsDrawer({
  userProfile,
  onClose,
  onSave,
  onNotify,
  onResetDemoData,
}: {
  userProfile: UserProfile;
  onClose: () => void;
  onSave: (profile: UserProfile) => void;
  onNotify: (title: string, detail: string) => void;
  onResetDemoData: () => void;
}) {
  const [draft, setDraft] = useState(userProfile);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const neighborhoods = [
    "Kortrijk Centrum",
    "Heule",
    "Marke",
    "Bissegem",
    "Bellegem",
    "Kooigem",
    "Kuurne",
  ];

  const handleAvatarUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        setDraft((current) => ({ ...current, avatar: reader.result as string }));
      }
    });
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const updatePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Complete all three password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setPasswordError("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    onNotify("Password updated ✓", "Your new password is ready to use.");
  };

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const username = draft.username.trim().startsWith("@")
      ? draft.username.trim()
      : `@${draft.username.trim()}`;
    onSave({ ...draft, name: draft.name.trim(), username });
    onClose();
    onNotify("Profile updated ✓", "Your changes are now live across Roam Kortrijk.");
  };

  return (
    <div className="profile-drawer-backdrop" onMouseDown={onClose}>
      <form
        className="profile-drawer"
        onSubmit={saveProfile}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="profile-drawer-head">
          <div>
            <span className="eyebrow lime">ACCOUNT SETTINGS</span>
            <h2>Edit Profile</h2>
            <p>Make your explorer identity yours.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close profile settings">
            <Icon name="close" size={20} />
          </button>
        </header>

        <div className="profile-drawer-scroll">
          <section className="settings-section avatar-settings">
            <div className="settings-section-title">
              <span>01</span>
              <div>
                <strong>Your avatar</strong>
                <small>Pick a preset or upload your own.</small>
              </div>
            </div>
            <div className="avatar-preview-row">
              <img src={draft.avatar} alt="Profile preview" />
              <label className="upload-avatar">
                <Icon name="camera" size={17} />
                Upload photo
                <input type="file" accept="image/*" onChange={handleAvatarUpload} />
              </label>
            </div>
            <div className="avatar-preset-grid">
              {profileAvatarPresets.map((preset) => (
                <button
                  type="button"
                  className={draft.avatar === preset.value ? "selected" : ""}
                  key={preset.label}
                  aria-label={`Use ${preset.label} avatar`}
                  onClick={() => setDraft((current) => ({ ...current, avatar: preset.value }))}
                >
                  <img src={preset.value} alt="" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-title">
              <span>02</span>
              <div>
                <strong>Personal info</strong>
                <small>Shown to explorers and squad members.</small>
              </div>
            </div>
            <div className="profile-field-row">
              <label>
                <span>Display Name</span>
                <input
                  required
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>Username</span>
                <input
                  required
                  value={draft.username}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, username: event.target.value }))
                  }
                />
              </label>
            </div>
            <label>
              <span>Bio</span>
              <textarea
                rows={3}
                maxLength={120}
                value={draft.bio}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, bio: event.target.value }))
                }
                placeholder="Exploring every hidden spot in Kortrijk 🚲🔥"
              />
              <small className="field-count">{draft.bio.length}/120</small>
            </label>
            <label>
              <span>Neighborhood</span>
              <select
                value={draft.neighborhood}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, neighborhood: event.target.value }))
                }
              >
                {neighborhoods.map((neighborhood) => (
                  <option key={neighborhood}>{neighborhood}</option>
                ))}
              </select>
            </label>
          </section>

          <section className="settings-section">
            <div className="settings-section-title">
              <span>03</span>
              <div>
                <strong>App preferences</strong>
                <small>Choose how friends can reach you.</small>
              </div>
            </div>
            <label className="preference-toggle">
              <div>
                <strong>Push Notifications</strong>
                <small>Nearby Spots & Squad Invites</small>
              </div>
              <input
                type="checkbox"
                checked={draft.pushNotifications}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    pushNotifications: event.target.checked,
                  }))
                }
              />
              <i />
            </label>
            <label className="preference-toggle">
              <div>
                <strong>Share Live Status</strong>
                <small>Let friends see when you are exploring</small>
              </div>
              <input
                type="checkbox"
                checked={draft.shareLiveStatus}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    shareLiveStatus: event.target.checked,
                  }))
                }
              />
              <i />
            </label>
          </section>

          <section className="settings-section security-section">
            <div className="settings-section-title">
              <span>04</span>
              <div>
                <strong>Password & Security</strong>
                <small>Keep your explorer account protected.</small>
              </div>
            </div>
            <label>
              <span>Current Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="••••••••"
              />
            </label>
            <div className="profile-field-row">
              <label>
                <span>New Password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="8+ characters"
                />
              </label>
              <label>
                <span>Confirm Password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat password"
                />
              </label>
            </div>
            {passwordError && <p className="password-error">{passwordError}</p>}
            <button className="update-password-button" type="button" onClick={updatePassword}>
              <Icon name="lock" size={15} /> Update Password
            </button>
          </section>

          <button
            className="reset-demo-button"
            type="button"
            onClick={() => {
              onResetDemoData();
              onClose();
            }}
          >
            Reset Demo Progress
          </button>
        </div>

        <div className="profile-drawer-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">
            Save Changes <Icon name="check" size={16} />
          </button>
        </div>
      </form>
    </div>
  );
}

function Profile({
  userXP,
  userProfile,
  onUpdateProfile,
  onResetDemoData,
  visitedSpots,
  onSelectSpot,
  onNotify,
}: {
  userXP: number;
  userProfile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onResetDemoData: () => void;
  visitedSpots: Record<string, number>;
  onSelectSpot: (spot: KortrijkSpot) => void;
  onNotify: (title: string, detail: string) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [passportFilter, setPassportFilter] = useState<"all" | "unlocked" | "locked">("all");
  const level = Math.floor(userXP / 200) + 1;
  const levelProgress = ((userXP % 200) / 200) * 100;
  const visitedCodes = Object.keys(visitedSpots).filter((code) => visitedSpots[code] > 0);
  const visitedCount = visitedCodes.length;
  const mayorSpots = allKortrijkSpots.filter((spot) => visitedSpots[spot.code] > 0);
  const filteredSpots = allKortrijkSpots.filter((spot) => {
    const unlocked = Boolean(visitedSpots[spot.code]);
    if (passportFilter === "unlocked") return unlocked;
    if (passportFilter === "locked") return !unlocked;
    return true;
  });
  const activitySpots = [...mayorSpots].reverse();
  const achievements = [
    { name: "First Steps", detail: "Visit 1 spot", unlocked: visitedCount >= 1, icon: "shoe" },
    { name: "Urban Explorer", detail: "Visit 3 spots", unlocked: visitedCount >= 3, icon: "map" },
    {
      name: "Kortrijk Legend",
      detail: "Visit 5 spots",
      unlocked: visitedCount >= 5,
      icon: "trophy",
    },
    {
      name: "Spot Mayor",
      detail: "Reach #1 locally",
      unlocked: mayorSpots.length > 0,
      icon: "spark",
    },
  ];

  return (
    <main className="page-screen profile-screen">
      <div className="profile-top">
        <button
          className="round-button"
          aria-label="Profile notifications"
          onClick={() =>
            onNotify("All caught up", "You have no new profile notifications right now.")
          }
        >
          <Icon name="bell" size={19} />
        </button>
        <div className="profile-avatar">
          <img src={userProfile.avatar} alt={userProfile.name} />
          <span>LVL {level}</span>
        </div>
        <button
          className="profile-edit-button"
          aria-label="Edit Profile and account settings"
          onClick={() => setSettingsOpen(true)}
        >
          <span>Edit Profile</span>
          <b>⚙</b>
        </button>
      </div>
      <div className="profile-name">
        <h1>{userProfile.name}</h1>
        <span>
          {userProfile.username} · {userProfile.neighborhood}
        </span>
        <p>{userProfile.bio}</p>
      </div>
      <div className="profile-stats">
        <div>
          <strong>{userXP.toLocaleString()}</strong>
          <span>TOTAL XP</span>
        </div>
        <div>
          <strong>{visitedCount}</strong>
          <span>SPOTS</span>
        </div>
        <div>
          <strong>{level}</strong>
          <span>LEVEL</span>
        </div>
      </div>
      <section className="explorer-progress-card">
        <div className="explorer-progress-head">
          <div>
            <small>EXPLORER LEVEL {level}</small>
            <strong>
              {200 - (userXP % 200)} XP to level {level + 1}
            </strong>
          </div>
          <span>
            {visitedCount} / {allKortrijkSpots.length}
          </span>
        </div>
        <div className="explorer-progress-track">
          <i style={{ width: `${levelProgress}%` }} />
        </div>
        <p>
          <Icon name="map" size={14} />
          Spots Discovered:{" "}
          <strong>
            {visitedCount} / {allKortrijkSpots.length}
          </strong>
        </p>
      </section>

      <div className="passport-heading">
        <div>
          <small>LOCAL STATUS</small>
          <h2>My Mayor Titles</h2>
        </div>
        <span>{mayorSpots.length}</span>
      </div>
      {mayorSpots.length > 0 ? (
        <div className="mayor-title-scroll">
          {mayorSpots.map((spot) => (
            <button key={spot.code} onClick={() => onSelectSpot(spot)}>
              <span>♛</span>
              Mayor of {spot.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="mayor-empty">
          <span>♛</span>
          <div>
            <strong>Your first title is waiting</strong>
            <small>Check in at any spot to become its Mayor.</small>
          </div>
        </div>
      )}

      <div className="passport-heading">
        <div>
          <small>CITY PASSPORT</small>
          <h2>Kortrijk stamps</h2>
        </div>
        <span>
          {visitedCount} / {allKortrijkSpots.length}
        </span>
      </div>
      <div className="passport-filters">
        {[
          ["all", `All (${allKortrijkSpots.length})`],
          ["unlocked", `Unlocked (${visitedCount})`],
          ["locked", `Locked (${allKortrijkSpots.length - visitedCount})`],
        ].map(([value, label]) => (
          <button
            key={value}
            className={passportFilter === value ? "active" : ""}
            onClick={() => setPassportFilter(value as "all" | "unlocked" | "locked")}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="passport-stamp-grid">
        {filteredSpots.map((spot) => {
          const visitCount = visitedSpots[spot.code] ?? 0;
          const unlocked = visitCount > 0;
          return (
            <button
              className={`passport-stamp ${unlocked ? "unlocked" : "locked"}`}
              key={spot.code}
              onClick={() =>
                unlocked
                  ? onSelectSpot(spot)
                  : onNotify("Stamp locked", `Explore ${spot.name} and check in to unlock it.`)
              }
            >
              <div className="passport-stamp-photo">
                <img
                  src={spot.photo}
                  alt=""
                  onError={({ currentTarget }) => {
                    currentTarget.onerror = null;
                    currentTarget.src = "/location-photos/pnt.webp";
                  }}
                />
                {unlocked ? (
                  <span className="visited-ink">VISITED ✓</span>
                ) : (
                  <span className="locked-stamp-icon">
                    <Icon name="lock" size={18} />
                  </span>
                )}
              </div>
              <strong>{unlocked ? spot.name : spot.name}</strong>
              <small>{unlocked ? `${spot.category}` : "???"}</small>
              {unlocked && <b>{visitCount}x</b>}
            </button>
          );
        })}
      </div>

      <div className="passport-heading achievement-heading">
        <div>
          <small>MILESTONES</small>
          <h2>Achievements</h2>
        </div>
        <span>{achievements.filter((badge) => badge.unlocked).length} / 4</span>
      </div>
      <div className="achievement-grid">
        {achievements.map((badge) => (
          <div className={`achievement-badge ${badge.unlocked ? "unlocked" : ""}`} key={badge.name}>
            <span>
              <Icon name={badge.icon} size={20} />
            </span>
            <div>
              <strong>{badge.name}</strong>
              <small>{badge.unlocked ? "Unlocked" : badge.detail}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="passport-heading activity-head">
        <div>
          <small>RECENT</small>
          <h2>Activity</h2>
        </div>
        {activitySpots.length > 2 && (
          <button onClick={() => setShowAllActivity((show) => !show)}>
            {showAllActivity ? "Show less" : "See all"}
          </button>
        )}
      </div>
      <div className="activity-list">
        {activitySpots.length > 0 ? (
          activitySpots.slice(0, showAllActivity ? activitySpots.length : 2).map((spot) => (
            <div key={spot.code}>
              <span className="activity-icon cyan">
                <Icon name="check" size={18} />
              </span>
              <p>
                <strong>Checked in at {spot.name}</strong>
                <small>
                  {visitedSpots[spot.code]} visit{visitedSpots[spot.code] === 1 ? "" : "s"} · Mayor
                  title unlocked
                </small>
              </p>
            </div>
          ))
        ) : (
          <div className="activity-empty">
            <span className="activity-icon cyan">
              <Icon name="map" size={18} />
            </span>
            <p>
              <strong>No passport activity yet</strong>
              <small>Check in on the map to start your explorer history.</small>
            </p>
          </div>
        )}
      </div>
      {settingsOpen && (
        <ProfileSettingsDrawer
          userProfile={userProfile}
          onClose={() => setSettingsOpen(false)}
          onSave={onUpdateProfile}
          onNotify={onNotify}
          onResetDemoData={onResetDemoData}
        />
      )}
    </main>
  );
}

type SquadMessage = {
  id: string;
  sender: string;
  text: string;
  time: string;
  avatar: string;
};

type Squad = {
  id: string;
  emoji: string;
  title: string;
  category: string;
  spot: string;
  dateTime: string;
  participantCount: number;
  maxPlayers: number;
  memberAvatars: string[];
  joined: boolean;
  admin?: boolean;
  messages: SquadMessage[];
};

const squadAvatars = [
  avatars[0],
  avatars[2],
  avatars[3],
  avatars[4],
  "https://i.pravatar.cc/160?img=44",
  "https://i.pravatar.cc/160?img=11",
];

const initialSquads: Squad[] = [
  {
    id: "football-kooigem",
    emoji: "⚽",
    title: "5v5 Voetbal",
    category: "SPORT",
    spot: "'t Pleintje Kooigem",
    dateTime: "Today, 16:30",
    participantCount: 5,
    maxPlayers: 10,
    memberAvatars: squadAvatars.slice(0, 5),
    joined: false,
    messages: [
      {
        id: "football-1",
        sender: "Lucas",
        text: "Ik ben er iets voor half vijf.",
        time: "14:08",
        avatar: squadAvatars[0],
      },
      {
        id: "football-2",
        sender: "Aya",
        text: "Ik neem een bal mee! Wie speelt keeper?",
        time: "14:12",
        avatar: squadAvatars[1],
      },
    ],
  },
  {
    id: "bmx-bergen",
    emoji: "🚲",
    title: "BMX & Jumps",
    category: "ACTION",
    spot: "Kortrijkse Bergen",
    dateTime: "Tomorrow, 14:00",
    participantCount: 3,
    maxPlayers: 6,
    memberAvatars: squadAvatars.slice(2, 5),
    joined: false,
    messages: [
      {
        id: "bmx-1",
        sender: "Milan",
        text: "Helm niet vergeten morgen.",
        time: "18:42",
        avatar: squadAvatars[2],
      },
      {
        id: "bmx-2",
        sender: "Senne",
        text: "De nieuwe ramp ligt er supergoed bij!",
        time: "18:47",
        avatar: squadAvatars[3],
      },
    ],
  },
  {
    id: "campfire-weide",
    emoji: "🔥",
    title: "Kampvuur & Chill",
    category: "SOCIAL",
    spot: "Vuurplaats Weide",
    dateTime: "Friday, 20:00",
    participantCount: 6,
    maxPlayers: 8,
    memberAvatars: squadAvatars,
    joined: false,
    messages: [
      {
        id: "fire-1",
        sender: "Zoë",
        text: "Ik maak een playlist voor vrijdag.",
        time: "20:03",
        avatar: squadAvatars[4],
      },
      {
        id: "fire-2",
        sender: "Lotte",
        text: "Wie brengt er marshmallows en muziek mee?",
        time: "20:09",
        avatar: squadAvatars[5],
      },
    ],
  },
  {
    id: "bouldering-wall",
    emoji: "🧗",
    title: "Boulderen",
    category: "CLIMB",
    spot: "Verborgen Klimmuur",
    dateTime: "Saturday, 15:00",
    participantCount: 2,
    maxPlayers: 5,
    memberAvatars: squadAvatars.slice(1, 3),
    joined: false,
    messages: [
      {
        id: "climb-1",
        sender: "Amir",
        text: "Ik neem wat extra chalk mee.",
        time: "09:31",
        avatar: squadAvatars[1],
      },
      {
        id: "climb-2",
        sender: "Robin",
        text: "Afspreken aan de ingang om 14u50?",
        time: "09:38",
        avatar: squadAvatars[2],
      },
    ],
  },
];

function Squads({
  squads,
  setSquads,
  userProfile,
}: {
  squads: Squad[];
  setSquads: Dispatch<SetStateAction<Squad[]>>;
  userProfile: UserProfile;
}) {
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [groupName, setGroupName] = useState("");
  const [spotCode, setSpotCode] = useState(allKortrijkSpots[0].code);
  const [dateTime, setDateTime] = useState("Vandaag, 18:00");
  const [maxPlayers, setMaxPlayers] = useState("6");
  const threadRef = useRef<HTMLDivElement>(null);
  const selectedSquad = squads.find((squad) => squad.id === selectedSquadId) ?? null;
  const quickReplies = ["Ik doe mee! 👋", "Onderweg!", "Hoe laat precies?"];

  useEffect(() => {
    if (selectedSquad) {
      threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
    }
  }, [selectedSquad?.messages.length]);

  const toggleJoin = (squadId: string) => {
    setSquads((current) =>
      current.map((squad) => {
        if (squad.id !== squadId || squad.admin) return squad;
        const joined = !squad.joined;
        return {
          ...squad,
          joined,
          participantCount: Math.max(0, squad.participantCount + (joined ? 1 : -1)),
          memberAvatars: joined
            ? [...squad.memberAvatars, userProfile.avatar]
            : squad.memberAvatars.filter((avatar) => avatar !== userProfile.avatar),
        };
      }),
    );
  };

  const sendMessage = (text: string) => {
    const trimmedMessage = text.trim();
    if (!selectedSquad || !trimmedMessage) return;
    setSquads((current) =>
      current.map((squad) => {
        if (squad.id !== selectedSquad.id) return squad;
        const shouldJoin = !squad.joined;
        return {
          ...squad,
          joined: true,
          participantCount: squad.participantCount + (shouldJoin ? 1 : 0),
          memberAvatars: shouldJoin
            ? [...squad.memberAvatars, userProfile.avatar]
            : squad.memberAvatars,
          messages: [
            ...squad.messages,
            {
              id: `message-${Date.now()}`,
              sender: "You",
              text: trimmedMessage,
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              avatar: userProfile.avatar,
            },
          ],
        };
      }),
    );
    setMessage("");
  };

  const createGroup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const spot = allKortrijkSpots.find((item) => item.code === spotCode) ?? allKortrijkSpots[0];
    const newSquad: Squad = {
      id: `squad-${Date.now()}`,
      emoji: "✨",
      title: groupName.trim(),
      category: "YOUR GROUP",
      spot: spot.name,
      dateTime: dateTime.trim(),
      participantCount: 1,
      maxPlayers: Math.max(2, Number(maxPlayers) || 6),
      memberAvatars: [userProfile.avatar],
      joined: true,
      admin: true,
      messages: [
        {
          id: `welcome-${Date.now()}`,
          sender: "You",
          text: "Groep aangemaakt — wie doet mee?",
          time: "Now",
          avatar: userProfile.avatar,
        },
      ],
    };
    setSquads((current) => [newSquad, ...current]);
    setSelectedSquadId(newSquad.id);
    setCreateOpen(false);
    setGroupName("");
    setSpotCode(allKortrijkSpots[0].code);
    setDateTime("Vandaag, 18:00");
    setMaxPlayers("6");
  };

  if (selectedSquad) {
    return (
      <main className="squads-screen squad-room">
        <header className="squad-room-header">
          <button
            className="squad-back"
            aria-label="Back to squads"
            onClick={() => setSelectedSquadId(null)}
          >
            <Icon name="arrow" size={20} />
          </button>
          <div>
            <span className="eyebrow">LIVE SQUAD CHAT</span>
            <h1>
              {selectedSquad.emoji} {selectedSquad.title}
            </h1>
            <div className="squad-room-meta">
              <span>📍 {selectedSquad.spot}</span>
              <b>
                {selectedSquad.participantCount}/{selectedSquad.maxPlayers}
              </b>
            </div>
          </div>
          <button
            className={`squad-join ${selectedSquad.joined ? "joined" : ""}`}
            onClick={() => toggleJoin(selectedSquad.id)}
            disabled={selectedSquad.admin}
          >
            {selectedSquad.admin ? "Admin" : selectedSquad.joined ? "Joined ✓" : "Join Group"}
          </button>
        </header>

        <div className="squad-thread" ref={threadRef}>
          <div className="chat-date-pill">{selectedSquad.dateTime}</div>
          {selectedSquad.messages.map((item) => (
            <div className={`chat-message ${item.sender === "You" ? "mine" : ""}`} key={item.id}>
              {item.sender !== "You" && <img src={item.avatar} alt="" />}
              <div>
                <span>
                  {item.sender === "You" ? userProfile.name : item.sender} · {item.time}
                </span>
                <p>{item.text}</p>
              </div>
              {item.sender === "You" && <img src={userProfile.avatar} alt="" />}
            </div>
          ))}
        </div>

        <div className="squad-composer">
          <div className="quick-replies">
            {quickReplies.map((reply) => (
              <button key={reply} onClick={() => sendMessage(reply)}>
                {reply}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(message);
            }}
          >
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Message the squad…"
              aria-label="Chat message"
            />
            <button type="submit" disabled={!message.trim()}>
              Send
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="squads-screen squad-lobby">
      <header className="squads-header">
        <div>
          <span className="eyebrow lime">FIND YOUR PEOPLE</span>
          <h1>Kortrijk Squads</h1>
          <p>Meet up, move and explore together.</p>
        </div>
        <button className="create-squad-button" onClick={() => setCreateOpen(true)}>
          <span>+</span> Create Group
        </button>
      </header>

      <div className="squad-live-row">
        <span>
          <i /> LIVE AROUND KORTRIJK
        </span>
        <b>{squads.length} active</b>
      </div>

      <div className="squad-list">
        {squads.map((squad) => {
          const lastMessage = squad.messages.at(-1);
          return (
            <button
              className="squad-card"
              key={squad.id}
              onClick={() => setSelectedSquadId(squad.id)}
            >
              <div className="squad-card-top">
                <span className="squad-emoji">{squad.emoji}</span>
                <div className="squad-card-title">
                  <span>{squad.category}</span>
                  <h2>{squad.title}</h2>
                  <p>📍 {squad.spot}</p>
                </div>
                <Icon name="arrow" size={18} />
              </div>
              <div className="squad-schedule">
                <span>
                  <Icon name="clock" size={14} /> {squad.dateTime}
                </span>
                <strong>
                  {squad.participantCount}/{squad.maxPlayers} joined
                </strong>
              </div>
              <div className="squad-card-bottom">
                <div className="squad-avatars">
                  {squad.memberAvatars.slice(0, 4).map((avatar, index) => (
                    <img src={avatar} alt="" key={`${avatar}-${index}`} />
                  ))}
                  {squad.participantCount > 4 && <span>+{squad.participantCount - 4}</span>}
                </div>
                <div className="last-message">
                  <span>
                    {lastMessage?.sender === "You"
                      ? userProfile.name
                      : (lastMessage?.sender ?? "Squad")}
                  </span>
                  <p>{lastMessage?.text ?? "Start the conversation"}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {createOpen && (
        <div className="squad-modal-backdrop" onMouseDown={() => setCreateOpen(false)}>
          <form
            className="squad-modal"
            onSubmit={createGroup}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="squad-modal-head">
              <div>
                <span className="eyebrow lime">START SOMETHING</span>
                <h2>Create a Group</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setCreateOpen(false)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <label>
              <span>Group Name / Activity</span>
              <input
                required
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="Basketbal 3v3"
              />
            </label>
            <label>
              <span>Kortrijk Spot</span>
              <select value={spotCode} onChange={(event) => setSpotCode(event.target.value)}>
                {allKortrijkSpots.map((spot) => (
                  <option value={spot.code} key={spot.code}>
                    {spot.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="squad-form-row">
              <label>
                <span>Date & Time</span>
                <input
                  required
                  value={dateTime}
                  onChange={(event) => setDateTime(event.target.value)}
                  placeholder="Vandaag, 18:00"
                />
              </label>
              <label>
                <span>Max Players</span>
                <input
                  required
                  type="number"
                  min="2"
                  max="50"
                  value={maxPlayers}
                  onChange={(event) => setMaxPlayers(event.target.value)}
                />
              </label>
            </div>
            <button className="squad-submit" type="submit">
              Create & open chat <Icon name="arrow" size={17} />
            </button>
          </form>
        </div>
      )}
    </main>
  );
}

function BottomNav({ tab, setTab }: { tab: Tab; setTab: (tab: Tab) => void }) {
  const items: [Tab, string, string][] = [
    ["map", "map", "Map"],
    ["rank", "trophy", "Ranking"],
    ["challenges", "spark", "Challenges"],
    ["squads", "chat", "Squads"],
    ["profile", "user", "Profile"],
  ];
  return (
    <nav className="bottom-nav">
      {items.map(([value, icon, label]) => (
        <button key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>
          <span>
            <Icon name={icon} size={21} />
          </span>
          <small>{label}</small>
        </button>
      ))}
    </nav>
  );
}

function loadUserProfile() {
  const saved = readLocalStorage(storageKeys.userProfile);
  if (!isRecord(saved)) return initialUserProfile;
  return {
    name: typeof saved.name === "string" ? saved.name : initialUserProfile.name,
    username: typeof saved.username === "string" ? saved.username : initialUserProfile.username,
    avatar: typeof saved.avatar === "string" ? saved.avatar : initialUserProfile.avatar,
    neighborhood:
      typeof saved.neighborhood === "string" ? saved.neighborhood : initialUserProfile.neighborhood,
    bio: typeof saved.bio === "string" ? saved.bio : initialUserProfile.bio,
    pushNotifications:
      typeof saved.pushNotifications === "boolean"
        ? saved.pushNotifications
        : initialUserProfile.pushNotifications,
    shareLiveStatus:
      typeof saved.shareLiveStatus === "boolean"
        ? saved.shareLiveStatus
        : initialUserProfile.shareLiveStatus,
  };
}

function loadVisitedSpots() {
  const saved = readLocalStorage(storageKeys.visitedSpots);
  if (!isRecord(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] >= 0,
    ),
  );
}

function loadCompletedChallenges() {
  const saved = readLocalStorage(storageKeys.completedChallenges);
  return new Set(Array.isArray(saved) ? saved.filter((item) => typeof item === "string") : []);
}

function loadSquads() {
  const saved = readLocalStorage(storageKeys.squads);
  if (
    !Array.isArray(saved) ||
    !saved.every(
      (squad) =>
        isRecord(squad) &&
        typeof squad.id === "string" &&
        typeof squad.title === "string" &&
        Array.isArray(squad.messages) &&
        Array.isArray(squad.memberAvatars),
    )
  ) {
    return initialSquads;
  }
  return saved as Squad[];
}

export default function App() {
  const [tab, setTab] = useState<Tab>("map");
  const [userProfile, setUserProfile] = useState<UserProfile>(loadUserProfile);
  const [selectedSpot, setSelectedSpot] = useState<KortrijkSpot | null>(null);
  const [visitedSpots, setVisitedSpots] = useState<Record<string, number>>(loadVisitedSpots);
  const [claimedChallenges, setClaimedChallenges] = useState<Set<string>>(loadCompletedChallenges);
  const [squads, setSquads] = useState<Squad[]>(loadSquads);
  const [userXP, setUserXP] = useState(() => {
    const saved = readLocalStorage(storageKeys.userXP);
    return typeof saved === "number" && Number.isFinite(saved) ? saved : 450;
  });
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (title: string, detail: string) => {
    setToast({ title, detail });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    saveLocalStorage(storageKeys.userXP, userXP);
  }, [userXP]);

  useEffect(() => {
    saveLocalStorage(storageKeys.visitedSpots, visitedSpots);
  }, [visitedSpots]);

  useEffect(() => {
    saveLocalStorage(storageKeys.userProfile, userProfile);
  }, [userProfile]);

  useEffect(() => {
    saveLocalStorage(storageKeys.completedChallenges, [...claimedChallenges]);
  }, [claimedChallenges]);

  useEffect(() => {
    saveLocalStorage(storageKeys.squads, squads);
  }, [squads]);

  const checkIn = () => {
    if (!selectedSpot) return;
    setVisitedSpots((current) => ({
      ...current,
      [selectedSpot.code]: (current[selectedSpot.code] ?? 0) + 1,
    }));
    setUserXP((value) => value + selectedSpot.xp);
    showToast(
      `Checked in! +${selectedSpot.xp} XP`,
      `You are now the Mayor of ${selectedSpot.name}!`,
    );
  };

  const claimChallenge = (quest: Quest) => {
    if (claimedChallenges.has(quest.id)) return;
    setClaimedChallenges((current) => new Set(current).add(quest.id));
    setUserXP((value) => value + quest.reward);
    showToast(`Challenge complete! +${quest.reward} XP`, `${quest.title} reward claimed.`);
  };

  const updateUserProfile = (profile: UserProfile) => {
    const previousAvatar = userProfile.avatar;
    setUserProfile(profile);
    setSquads((current) =>
      current.map((squad) => ({
        ...squad,
        memberAvatars: squad.memberAvatars.map((avatar) =>
          avatar === previousAvatar ? profile.avatar : avatar,
        ),
        messages: squad.messages.map((message) =>
          message.sender === "You" ? { ...message, avatar: profile.avatar } : message,
        ),
      })),
    );
  };

  const resetDemoData = () => {
    try {
      Object.values(storageKeys).forEach((key) => localStorage.removeItem(key));
    } catch {
      // Reset in-memory state even when browser storage is unavailable.
    }
    setUserXP(450);
    setVisitedSpots({});
    setUserProfile({ ...initialUserProfile });
    setClaimedChallenges(new Set());
    setSquads(
      initialSquads.map((squad) => ({
        ...squad,
        memberAvatars: [...squad.memberAvatars],
        messages: squad.messages.map((message) => ({ ...message })),
      })),
    );
    setSelectedSpot(null);
    showToast("Demo progress reset", "Roam Kortrijk is back to its starting state.");
  };

  return (
    <div className="app-shell">
      <div className="phone-app">
        {tab === "map" && (
          <MapScreen
            userXP={userXP}
            userProfile={userProfile}
            onSelectSpot={setSelectedSpot}
            visitedSpots={visitedSpots}
          />
        )}
        {tab === "rank" && (
          <Leaderboard userXP={userXP} userProfile={userProfile} onNotify={showToast} />
        )}
        {tab === "challenges" && (
          <Challenges
            visitedSpots={visitedSpots}
            claimedChallenges={claimedChallenges}
            onClaim={claimChallenge}
            onViewMap={() => setTab("map")}
          />
        )}
        {tab === "squads" && (
          <Squads squads={squads} setSquads={setSquads} userProfile={userProfile} />
        )}
        {tab === "profile" && (
          <Profile
            userXP={userXP}
            userProfile={userProfile}
            onUpdateProfile={updateUserProfile}
            onResetDemoData={resetDemoData}
            visitedSpots={visitedSpots}
            onSelectSpot={setSelectedSpot}
            onNotify={showToast}
          />
        )}
        <BottomNav tab={tab} setTab={setTab} />
        {selectedSpot && (
          <SpotSheet
            selectedSpot={selectedSpot}
            userProfile={userProfile}
            close={() => setSelectedSpot(null)}
            onCheckIn={checkIn}
            visitCount={visitedSpots[selectedSpot.code] ?? 0}
            onSelectSpot={setSelectedSpot}
            onNotify={showToast}
          />
        )}
        {toast && (
          <div className="toast">
            <span>
              <Icon name="spark" size={18} />
            </span>
            <div>
              <strong>{toast.title}</strong>
              <small>{toast.detail}</small>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
