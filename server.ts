import express from "express";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import path from "path";
import https from "https";

const PORT = 3000;

// Helper for fetching with SSL bypass if needed
async function fetchWithSslBypass(url: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const agent = new https.Agent({ rejectUnauthorized: false });
    const req = https.get(url, { agent, timeout: timeoutMs }, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to load: ${res.statusCode}`));
        return;
      }
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    });

    req.on("error", (err) => reject(err));
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timed out"));
    });
  });
}

// Simple in-memory caches to avoid rate limits
const cache = {
  flights: { data: null, timestamp: 0 },
  earthquakes: { data: null, timestamp: 0 },
  satellites: { data: null, timestamp: 0 },
  satcat: { data: null, timestamp: 0 }
};

const CACHE_TTL = {
  flights: 10 * 1000,       // 10 seconds
  earthquakes: 60 * 1000,   // 60 seconds
  satellites: 3600 * 1000,  // 1 hour
  satcat: 86400 * 1000     // 24 hours
};

async function startServer() {
  const app = express();
  app.use(cors());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: Date.now() });
  });

  let mockFlightData: any[] | null = null;
  let lastFlightMockUpdate = Date.now();

  // OpenSky Network API Proxy
  app.get("/api/flights", async (req, res) => {
    const now = Date.now();
    if (cache.flights.data && now - cache.flights.timestamp < CACHE_TTL.flights) {
      return res.json(cache.flights.data);
    }
    try {
      // NOTE: OpenSky imposes strict rate limits on unauthenticated requests.
      const response = await fetch("https://opensky-network.org/api/states/all", { 
        signal: AbortSignal.timeout(3000),
        headers: {
          "User-Agent": "Omniscience-X/1.0"
        }
      });
      if (!response.ok) {
        throw new Error(`OpenSky API responded with ${response.status}`);
      }
      const data = await response.json();
      cache.flights = { data, timestamp: now };
      res.json(data);
    } catch (error) {
      if (!cache.flights.data || cache.flights.data.states.length < 500) {
        const dtSec = (now - lastFlightMockUpdate) / 1000;
        lastFlightMockUpdate = now;
        
        if (!mockFlightData) {
          const airports = [
            "ap-del", "ap-bom", "ap-blr", "ap-maa", "ap-atl", "ap-lhr", "ap-hnd", "ap-sin", 
            "ap-lax", "ap-dfw", "ap-den", "ap-pek", "ap-ist", "ap-jfk", "ap-fra", "ap-hkg"
          ];
          mockFlightData = Array.from({ length: 900 }).map((_, i) => {
            const h = Math.random() * 360;
            const isInd = Math.random() < 0.45;
            const lat = isInd ? (8 + Math.random() * 27) : (Math.random() - 0.5) * 160;
            const lon = isInd ? (68 + Math.random() * 27) : (Math.random() - 0.5) * 360;
            
            const originIdx = Math.floor(Math.random() * airports.length);
            const destIdx = (originIdx + 1 + Math.floor(Math.random() * (airports.length - 1))) % airports.length;
            
            return [
              `mock24${i}`, `FLT${i}`, isInd ? "VABB" : "Unknown", Math.floor(now/1000), Math.floor(now/1000),
              lon, lat, 8000 + Math.random() * 10000, false, 250, h,
              airports[originIdx], airports[destIdx] // Add O-D IDs
            ];
          });
        } else {
          mockFlightData.forEach(state => {
             const heading = state[10];
             const vel = state[9];
             const distInMeters = vel * dtSec;
             const dLat = (distInMeters * Math.cos(heading * Math.PI / 180)) / 111111;
             const dLon = (distInMeters * Math.sin(heading * Math.PI / 180)) / (111111 * Math.cos(state[6] * Math.PI / 180));
             state[6] += dLat;
             state[5] += dLon;
             if (Math.abs(state[6]) > 80 || Math.abs(state[5]) > 180) {
                state[5] = (Math.random() - 0.5) * 360;
                state[6] = (Math.random() - 0.5) * 160;
             }
          });
        }
        cache.flights = { data: { time: Math.floor(now / 1000), states: mockFlightData }, timestamp: now };
      }
      res.json(cache.flights.data);
    }
  });

  // USGS Earthquakes API Proxy
  app.get("/api/earthquakes", async (req, res) => {
    const now = Date.now();
    if (cache.earthquakes.data && now - cache.earthquakes.timestamp < CACHE_TTL.earthquakes) {
      return res.json(cache.earthquakes.data);
    }
    try {
      const response = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson", { 
        signal: AbortSignal.timeout(3000),
        headers: { "User-Agent": "Omniscience-X/1.0" }
      });
      if (!response.ok) {
        throw new Error(`USGS API responded with ${response.status}`);
      }
      const data = await response.json();
      cache.earthquakes = { data, timestamp: now };
      res.json(data);
    } catch (error) {
      if (!cache.earthquakes.data || cache.earthquakes.data.features.length < 2) {
        const mockFeatures = Array.from({ length: 20 }).map((_, i) => {
          const lon = (Math.random() - 0.5) * 360;
          const lat = (Math.random() - 0.5) * 180;
          const depth = Math.random() * 50;
          const mag = 2.0 + Math.random() * 5.0;
          return {
            type: "Feature",
            properties: {
               mag, place: `Mock Region ${i}`, time: Date.now()
            },
            geometry: {
               type: "Point",
               coordinates: [lon, lat, depth]
            }
          };
        });
        cache.earthquakes = { data: { type: "FeatureCollection", features: mockFeatures }, timestamp: now };
      }
      res.json(cache.earthquakes.data);
    }
  });

  // Celestrak Satellites (Active) Text TLE Proxy
  app.get("/api/satellites", async (req, res) => {
    const now = Date.now();
    if (cache.satellites.data && now - cache.satellites.timestamp < CACHE_TTL.satellites) {
      return res.type('text/plain').send(cache.satellites.data);
    }
    
    // Try multiple sources if one fails
    const sources = [
      "https://www.amsat.org/tle/current/nasabare.txt",
      "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle",
      "https://celestrak.org/NORAD/elements/gp.php?GROUP=last-30-days&FORMAT=tle"
    ];

    let fetchedText = null;
    for (const url of sources) {
      try {
        console.log(`Fetching satellites from ${url}...`);
        
        // Use more standard headers first
        const headers: Record<string, string> = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
          "Accept": "*/*"
        };
        
        if (url.includes("celestrak")) {
          headers["Referer"] = "https://celestrak.org/visual.php";
          headers["Origin"] = "https://celestrak.org";
        }

        const response = await fetch(url, { 
          signal: AbortSignal.timeout(10000),
          headers
        });
        
        if (response.ok) {
          fetchedText = await response.text();
        } else {
          console.warn(`Standard fetch failed for ${url} (Status ${response.status})`);
        }

        if (fetchedText && fetchedText.length > 1000) {
          console.log(`Successfully fetched ${fetchedText.length} bytes from ${url}`);
          break;
        } else {
          fetchedText = null; 
        }
      } catch (error: any) {
        console.warn(`Standard fetch encountered error for ${url}:`, error.message);
      }
      
      // Bypass as fallback
      if (!fetchedText) {
        try {
          console.log(`Trying bypass for ${url}...`);
          fetchedText = await fetchWithSslBypass(url, 12000);
          if (fetchedText && fetchedText.length > 1000) {
             console.log(`Successfully fetched ${fetchedText.length} bytes via bypass from ${url}`);
             break;
          } else {
            fetchedText = null;
          }
        } catch (bypassError: any) {
          console.error(`Bypass fetch also failed for ${url}:`, bypassError.message);
        }
      }
    }

    if (fetchedText) {
      cache.satellites = { data: fetchedText, timestamp: now };
      res.type('text/plain').send(fetchedText);
    } else {
      // Robust mock fallback with real TLEs for key assets
      if (!cache.satellites.data) {
        const mockText = `ISS (ZARYA)             
1 25544U 98067A   23281.33282245  .00018512  00000+0  33827-3 0  9997
2 25544  51.6415 158.0772 0004940 334.8252  63.5358 15.49658055419266
TIANGONG                
1 48274U 21035A   23281.28292824  .00010996  00000+0  16238-3 0  9995
2 48274  41.4727 337.8926 0005707 241.6546  14.6534 15.61118671131102
HUBBLE SPACE TELESCOPE  
1 20580U 90037B   23281.42858801  .00002133  00000+0  10619-3 0  9990
2 20580  28.4690  87.2796 0002626 128.8471 231.2580 15.08866753457195
NOAA 19                 
1 33591U 09005A   23281.54589211  .00000095  00000+0  94186-4 0  9991
2 33591  99.1864 256.4521 0013917 197.6432 162.4578 14.12450412754628
STARLINK-1007           
1 44713U 19074A   23281.25001157  .00001222  00000+0  84439-4 0  9999
2 44713  53.0543 147.2842 0001403 103.5421 256.5782 15.06394321217039`;
        cache.satellites = { data: mockText, timestamp: now };
      }
      res.type('text/plain').send(cache.satellites.data);
    }
  });

  // Celestrak SatCat Proxy
  app.get("/api/satellites/catalog", async (req, res) => {
    const now = Date.now();
    if (cache.satcat.data && now - cache.satcat.timestamp < CACHE_TTL.satcat) {
      return res.type('text/csv').send(cache.satcat.data);
    }

    const url = "https://celestrak.org/pub/satcat.csv";
    try {
      console.log(`Fetching SatCat from ${url}...`);
      const response = await fetch(url, { 
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      if (response.ok) {
        const text = await response.text();
        cache.satcat = { data: text, timestamp: now };
        return res.type('text/csv').send(text);
      }
    } catch (e) {
      console.warn(`Failed to fetch SatCat:`, e);
    }
    
    if (!cache.satcat.data) {
      cache.satcat = { data: "OBJECT_NAME,NORAD_CAT_ID,OWNER,LAUNCH_DATE,DECAY_DATE\nISS (ZARYA),25544,ISS,1998-11-20,\nTIANGONG,48274,PRC,2021-04-29,\nHUBBLE SPACE TELESCOPE,20580,US,1990-04-24,", timestamp: now };
    }
    res.type('text/csv').send(cache.satcat.data);
  });

  // Major Global Shipping Routes (Ocean-safe waypoints)
  const MAJOR_ROUTES = [
    { 
      name: "Trans-Pacific North", 
      segments: [
        [31.2, 121.5], [30.0, 125.0], [35.0, 150.0], [45.0, 180.0], [45.0, -150.0], [33.7, -118.2]
      ] 
    },
    { 
      name: "Euro-Asia Channel", 
      segments: [
        [51.9, 4.1], [48.0, -5.0], [36.0, -9.0], [36.0, -5.6], [37.0, 5.0], [37.0, 12.0], [33.0, 25.0], [29.9, 32.5], 
        [25.0, 35.0], [15.0, 42.0], [12.0, 45.0], [10.0, 55.0], [8.0, 65.0], [6.0, 78.0], [1.3, 103.8], [15.0, 115.0], [31.2, 121.5]
      ] 
    },
    {
      name: "Arabian Sea Silk Road",
      segments: [
        [25.0, 55.0], [22.0, 65.0], [19.0, 72.8], [15.0, 73.8], [10.0, 76.4], [7.0, 79.0], [10.0, 85.0], [18.0, 90.0]
      ]
    },
    {
      name: "Bay of Bengal Corridor",
      segments: [
        [1.3, 103.8], [6.0, 95.0], [13.0, 90.0], [20.0, 88.0], [22.5, 88.3]
      ]
    },
    {
      name: "Indian Coastal Link",
      segments: [
        [22.7, 69.7], [20.0, 70.0], [18.9, 72.9], [15.4, 73.8], [12.9, 74.8], [10.1, 76.4], [8.5, 78.1], [13.1, 80.3], [17.7, 83.2], [20.3, 86.7], [22.5, 88.3]
      ]
    },
    { 
      name: "Trans-Atlantic Express", 
      segments: [
        [40.7, -74.0], [42.0, -60.0], [45.0, -40.0], [48.0, -20.0], [50.0, -10.0], [51.9, 4.1]
      ] 
    },
    { 
      name: "Persian Gulf Export", 
      segments: [
        [25.0, 55.0], [26.0, 56.5], [24.0, 58.5], [20.0, 60.0], [12.0, 45.0], [10.0, 70.0], [6.0, 78.0], [1.3, 103.8] // Hormuz safely
      ] 
    },
    { 
      name: "Cape Route", 
      segments: [
        [51.9, 4.1], [36.0, -9.0], [15.0, -20.0], [0.0, -10.0], [-15.0, 5.0], [-34.0, 18.0], [-34.0, 40.0], [0.0, 60.0], [6.0, 78.0], [1.3, 103.8]
      ] 
    }
  ];

  let mockShips: any[] | null = null;
  let lastShipMockUpdate = Date.now();

  // Mock Maritime (AIS) Proxy
  app.get("/api/maritime", async (req, res) => {
    const now = Date.now();
    const dtSec = (now - lastShipMockUpdate) / 1000;
    lastShipMockUpdate = now;

    if (!mockShips) {
      const shipTypes = ["Cargo", "Tanker", "Passenger", "Fishing", "Military", "Tug", "Yacht"];
      const flags = ["Panama", "Marshall Islands", "Liberia", "Bahamas", "Malta", "Singapore", "Hong Kong", "Greece", "USA"];
      const statuses = ["Under Way", "At Anchor", "Moored", "NUC (Not Under Command)", "Restricted Maneuverability"];
      
      mockShips = Array.from({ length: 500 }).map((_, i) => {
        const type = shipTypes[Math.floor(Math.random() * shipTypes.length)];
        const gt = 5000 + Math.random() * 150000;
        // Bias 50% towards India-centric routes
        const indiaRouteNames = ["Arabian Sea Silk Road", "Bay of Bengal Corridor", "Indian Coastal Link"];
        const useIndiaRoute = Math.random() < 0.5;
        const potentialRoutes = useIndiaRoute 
          ? MAJOR_ROUTES.filter(r => indiaRouteNames.includes(r.name))
          : MAJOR_ROUTES;
        const route = potentialRoutes[Math.floor(Math.random() * potentialRoutes.length)];
        // Pick a random spot along the route
        const segmentIdx = Math.floor(Math.random() * (route.segments.length - 1));
        const p1 = route.segments[segmentIdx];
        const p2 = route.segments[segmentIdx + 1];
        const t = Math.random();
        
        const lat = p1[0] + (p2[0] - p1[0]) * t + (Math.random() - 0.5) * 0.1; // Reduced jitter
        const lon = p1[1] + (p2[1] - p1[1]) * t + (Math.random() - 0.5) * 0.1;

        // Calculate heading from p1 to p2
        const heading = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180 / Math.PI;

        // Logical O-D based on route name
        let originId = 'pt-sha';
        let destId = 'pt-sin';
        if (route.name.includes("Indian")) { originId = "pt-mun"; destId = "pt-jnp"; }
        if (route.name.includes("Arabian")) { originId = "pt-dub"; destId = "pt-mun"; }
        if (route.name.includes("Bay of Bengal")) { originId = "pt-sin"; destId = "pt-kol"; }

        return {
          mmsi: `12345${i.toString().padStart(3, '0')}`,
          name: `VESSEL-${i.toString().padStart(3, '0')}_${type.toUpperCase().substring(0, 3)}`,
          type: type,
          flag: flags[Math.floor(Math.random() * flags.length)],
          built: 1990 + Math.floor(Math.random() * 34),
          gt: Math.floor(gt),
          dwt: Math.floor(gt * 1.5),
          draught: (Math.random() * 15).toFixed(1),
          status: statuses[Math.floor(Math.random() * statuses.length)],
          destination: `Port-${Math.floor(Math.random() * 50)}`,
          eta: new Date(now + Math.random() * 86400000 * 5).toISOString(),
          lat: lat,
          lon: lon,
          speed: 12 + Math.random() * 8, // knots (more realistic cargo speeds)
          heading: (heading + 360) % 360,
          originId,
          destinationId: destId
        };
      });
    } else {
      mockShips.forEach(ship => {
        const distInMeters = ship.speed * 0.514444 * dtSec; // knots to m/s
        const dLat = (distInMeters * Math.cos(ship.heading * Math.PI / 180)) / 111111;
        const dLon = (distInMeters * Math.sin(ship.heading * Math.PI / 180)) / (111111 * Math.cos(ship.lat * Math.PI / 180));
        ship.lat += dLat;
        ship.lon += dLon;
        
        // Random heading change
        if (Math.random() < 0.05) ship.heading = (ship.heading + (Math.random() - 0.5) * 10) % 360;

        if (Math.abs(ship.lat) > 80 || Math.abs(ship.lon) > 180) {
           ship.lon = (Math.random() - 0.5) * 360;
           ship.lat = (Math.random() - 0.5) * 140;
           ship.heading = Math.random() * 360;
        }
      });
    }
    res.json({ ships: mockShips });
  });

  app.get("/api/maritime/routes", (req, res) => {
    // Return GeoJSON for major shipping lanes
    const features = MAJOR_ROUTES.map(route => ({
      type: "Feature",
      properties: { name: route.name, type: "shipping_lane" },
      geometry: {
        type: "LineString",
        coordinates: route.segments.map(s => [s[1], s[0]]) // GeoJSON is [lon, lat]
      }
    }));

    res.json({
      type: "FeatureCollection",
      features: features
    });
  });

  app.get("/api/volcanoes", (req, res) => {
    // Mock volcanic data based on major active volcanoes
    const volcanoes = [
      { name: "Etna", lat: 37.751, lon: 14.993, status: "Erupting", alert: "Red", type: "Stratovolcano" },
      { name: "Kilauea", lat: 19.417, lon: -155.283, status: "Active", alert: "Orange", type: "Shield Volcano" },
      { name: "Sakurajima", lat: 31.593, lon: 130.657, status: "Erupting", alert: "Red", type: "Stratovolcano" },
      { name: "Stromboli", lat: 38.789, lon: 15.213, status: "Minor Activity", alert: "Yellow", type: "Stratovolcano" },
      { name: "Fuego", lat: 14.473, lon: -90.880, status: "Erupting", alert: "Red", type: "Stratovolcano" },
      { name: "Merapi", lat: -7.540, lon: 110.446, status: "Active", alert: "Orange", type: "Stratovolcano" },
      { name: "Popocatepetl", lat: 19.023, lon: -98.622, status: "Active", alert: "Orange", type: "Stratovolcano" },
      { name: "Erebus", lat: -77.533, lon: 167.150, status: "Active", alert: "Yellow", type: "Stratovolcano" },
      { name: "Yasur", lat: -19.530, lon: 169.442, status: "Erupting", alert: "Red", type: "Cinder Cone" },
      { name: "Nyiragongo", lat: -1.520, lon: 29.250, status: "Active", alert: "Orange", type: "Stratovolcano" }
    ];
    res.json({ volcanoes });
  });

  app.get("/api/infrastructure", (req, res) => {
    const infrastructure = [
      // Spaceports
      { id: 'sp-ksc', name: "Kennedy Space Center", lat: 28.5721, lon: -80.6480, type: "Spaceport", operator: "NASA", status: "Active" },
      { id: 'sp-baí', name: "Baikonur Cosmodrome", lat: 45.9646, lon: 63.3052, type: "Spaceport", operator: "Roscosmos", status: "Active" },
      { id: 'sp-kou', name: "Guiana Space Centre", lat: 5.2393, lon: -52.7685, type: "Spaceport", operator: "ESA", status: "Active" },
      { id: 'sp-tan', name: "Tanegashima Space Center", lat: 30.3748, lon: 130.9577, type: "Spaceport", operator: "JAXA", status: "Active" },
      { id: 'sp-vaf', name: "Vandenberg Space Force Base", lat: 34.7420, lon: -120.5724, type: "Spaceport", operator: "USSF", status: "Active" },
      { id: 'sp-jiu', name: "Jiuquan Satellite Launch Center", lat: 40.9578, lon: 100.2917, type: "Spaceport", operator: "CNSA", status: "Active" },
      { id: 'sp-shar', name: "Satish Dhawan Space Centre", lat: 13.7196, lon: 80.2304, type: "Spaceport", operator: "ISRO", status: "Active" },
      
      // Global Major Airports
      { id: 'ap-del', name: "Indira Gandhi Int'l", lat: 28.5562, lon: 77.1000, type: "Airport", code: "DEL", capacity: "Primary Hub" },
      { id: 'ap-bom', name: "Chhatrapati Shivaji Maharaj Int'l", lat: 19.0887, lon: 72.8679, type: "Airport", code: "BOM", capacity: "Primary Hub" },
      { id: 'ap-blr', name: "Kempegowda Int'l", lat: 13.1986, lon: 77.7066, type: "Airport", code: "BLR", capacity: "Primary Hub" },
      { id: 'ap-maa', name: "Chennai International", lat: 12.9941, lon: 80.1709, type: "Airport", code: "MAA", capacity: "Major" },
      { id: 'ap-atl', name: "Hartsfield-Jackson Atlanta", lat: 33.6407, lon: -84.4277, type: "Airport", code: "ATL", capacity: "High" },
      { id: 'ap-lhr', name: "London Heathrow", lat: 51.4700, lon: -0.4543, type: "Airport", code: "LHR", capacity: "High" },
      { id: 'ap-hnd', name: "Tokyo Haneda", lat: 35.5494, lon: 139.7798, type: "Airport", code: "HND", capacity: "High" },
      { id: 'ap-sin', name: "Singapore Changi", lat: 1.3644, lon: 103.9915, type: "Airport", code: "SIN", capacity: "High" },
      { id: 'ap-lax', name: "Los Angeles Int'l", lat: 33.9416, lon: -118.4085, type: "Airport", code: "LAX", capacity: "High" },
      { id: 'ap-dfw', name: "Dallas-Fort Worth Int'l", lat: 32.8998, lon: -97.0403, type: "Airport", code: "DFW", capacity: "High" },
      { id: 'ap-den', name: "Denver International", lat: 39.8561, lon: -104.6737, type: "Airport", code: "DEN", capacity: "High" },
      { id: 'ap-pek', name: "Beijing Capital", lat: 40.0799, lon: 116.6031, type: "Airport", code: "PEK", capacity: "High" },
      { id: 'ap-ist', name: "Istanbul Airport", lat: 41.2753, lon: 28.7519, type: "Airport", code: "IST", capacity: "High" },
      { id: 'ap-jfk', name: "John F. Kennedy Int'l", lat: 40.6413, lon: -73.7781, type: "Airport", code: "JFK", capacity: "High" },
      { id: 'ap-fra', name: "Frankfurt Airport", lat: 50.0379, lon: 8.5622, type: "Airport", code: "FRA", capacity: "Major" },
      { id: 'ap-hkg', name: "Hong Kong International", lat: 22.3080, lon: 113.9185, type: "Airport", code: "HKG", capacity: "Major" },
      
      // Major Maritime Ports
      { id: 'pt-sha', name: "Port of Shanghai", lat: 30.6272, lon: 122.0645, type: "Port", throughput: "World #1", status: "Operational" },
      { id: 'pt-sin', name: "Port of Singapore", lat: 1.2644, lon: 103.8392, type: "Port", throughput: "World #2", status: "Operational" },
      { id: 'pt-rot', name: "Port of Rotterdam", lat: 51.9488, lon: 4.1433, type: "Port", throughput: "Europe #1", status: "Operational" },
      { id: 'pt-lax', name: "Port of Los Angeles", lat: 33.7292, lon: -118.2620, type: "Port", throughput: "USA #1", status: "Operational" },
      { id: 'pt-mun', name: "Mundra Port", lat: 22.7483, lon: 69.7042, type: "Port", throughput: "India #1", status: "Operational" },
      { id: 'pt-jnp', name: "JNP/Nhava Sheva", lat: 18.9497, lon: 72.9469, type: "Port", throughput: "India Hub", status: "Operational" },
      { id: 'pt-bus', name: "Port of Busan", lat: 35.1000, lon: 129.0300, type: "Port", throughput: "High", status: "Operational" },
      { id: 'pt-hka', name: "Port of Hong Kong", lat: 22.3333, lon: 114.1500, type: "Port", throughput: "High", status: "Operational" },
      { id: 'pt-dub', name: "Jebel Ali, Dubai", lat: 24.9857, lon: 55.0684, type: "Port", throughput: "High", status: "Operational" },
      { id: 'pt-ant', name: "Port of Antwerp", lat: 51.2194, lon: 4.4025, type: "Port", throughput: "Major", status: "Operational" },
      { id: 'pt-hamb', name: "Port of Hamburg", lat: 53.5414, lon: 9.9839, type: "Port", throughput: "Major", status: "Operational" }
    ];
    res.json({ infrastructure });
  });

  // Vite middleware for development or Static files for production
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite middleware for development...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static dist folder for production...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
