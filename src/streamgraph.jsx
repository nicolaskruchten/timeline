import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import * as d3 from "d3";

// ── World population estimates (year, millions) ──
const WORLD_POP = [
  [-3000,14],[-2500,20],[-2000,35],[-1500,50],[-1000,72],[-800,80],[-600,110],
  [-500,130],[-400,150],[-300,160],[-200,170],[-100,185],[0,200],[100,210],
  [200,225],[300,210],[400,195],[500,200],[600,210],[700,230],[800,250],
  [900,270],[1000,295],[1100,340],[1200,400],[1250,420],[1300,430],
  [1350,370],[1400,375],[1450,420],[1500,460],[1550,500],[1600,560],
  [1650,560],[1700,610],[1750,720],[1800,980],[1850,1260],[1900,1650],
  [1925,2000],[1950,2520],[1975,4060],[2000,6100]
];

// ── Empire data: [name, region, color, [[year,pop_millions],...]] ──
const EMPIRES = [
  // ─── ANCIENT NEAR EAST (pre-existing ME entities come later) ───
  ["Hittites","me","#FFAB00",[[-1650,0.5],[-1500,1],[-1350,2],[-1250,3],[-1178,2]]],
  ["Kassite Babylon","me","#FFD740",[[-1595,0.5],[-1400,1],[-1200,1.5],[-1155,1]]],
  ["Mitanni","me","#FFE57F",[[-1500,0.5],[-1400,1],[-1300,1.5],[-1260,0.5]]],

  // ─── EAST ASIA ───
  ["Shang","ea","#E74C3C",[[-1600,2],[-1400,5],[-1200,7],[-1046,5]]],
  ["Zhou","ea","#C0392B",[[-1046,5],[-900,8],[-700,15],[-500,20],[-350,22],[-256,18]]],
  ["Qin","ea","#E84393",[[-221,25],[-210,28],[-206,20]]],
  ["Han","ea","#D63031",[[-206,20],[-150,30],[-100,40],[0,50],[2,58],[100,55],[150,60],[180,50],[220,30]]],
  ["Jin","ea","#E17055",[[265,20],[290,30],[316,25],[350,20],[420,15]]],
  ["Sui","ea","#F39C12",[[581,30],[600,46],[618,35]]],
  ["Tang","ea","#E67E22",[[618,35],[650,45],[700,60],[750,80],[800,65],[850,55],[907,40]]],
  ["Song","ea","#D35400",[[960,40],[1000,60],[1050,80],[1100,100],[1150,110],[1200,120],[1250,110],[1279,70]]],
  ["Liao/Jin","ea","#BF360C",[[916,3],[1000,5],[1100,15],[1150,35],[1200,40],[1234,20]]],
  ["Yuan","ea","#FF5722",[[1271,65],[1290,75],[1310,85],[1340,80],[1368,60]]],
  ["Ming","ea","#FF7043",[[1368,60],[1400,75],[1450,90],[1500,110],[1550,130],[1600,160],[1630,150],[1644,100]]],
  ["Qing","ea","#E74C3C",[[1644,100],[1700,150],[1750,220],[1790,300],[1820,380],[1850,400],[1875,350],[1900,400],[1912,380]]],
  // Republic of China (1912-1949) then PRC
  ["China (ROC)","ea","#D32F2F",[[1912,400],[1920,420],[1930,470],[1940,510],[1949,540]]],
  ["China (PRC)","ea","#B71C1C",[[1949,540],[1955,610],[1960,660],[1965,715],[1970,820],[1975,920],[1980,980],[1985,1060],[1990,1140],[1995,1210],[2000,1270]]],
  ["Japan","ea","#FF1744",[[700,5],[800,6],[1000,7],[1200,8],[1400,10],[1500,12],[1600,15],[1700,28],[1800,30],[1868,33],[1900,44],[1940,73],[1950,84],[1970,104],[1990,124],[2000,127]]],
  ["Korea","ea","#FF6F00",[[668,3],[800,4],[1000,5],[1200,6],[1400,7],[1600,9],[1700,10],[1800,12],[1900,15],[1945,25],[1950,30],[1970,46],[1990,64],[2000,72]]],
  // Tibetan Empire (~618-842)
  ["Tibetan Empire","ea","#FF8A65",[[618,1],[650,2],[700,3],[750,3.5],[800,3],[842,2]]],
  // Xiongnu (~209 BC - 89 AD)
  ["Xiongnu","ea","#FFAB91",[[-209,1],[-150,2],[-100,3],[0,2],[50,1.5],[89,0.5]]],

  // ─── SOUTH ASIA ───
  ["Indus Valley","sa","#8E44AD",[[-2600,2],[-2200,4],[-2000,5],[-1900,3]]],
  // Vedic/Mahajanapada period — many kingdoms across the subcontinent
  ["Indian Kingdoms","sa","#D1C4E9",[[-1500,5],[-1000,10],[-800,15],[-600,25],[-500,30],[-322,25]]],
  ["Maurya","sa","#9B59B6",[[-322,25],[-280,40],[-250,50],[-220,45],[-185,30]]],
  // Satavahana (Deccan, ~230 BC - 220 AD)
  ["Satavahana","sa","#AB47BC",[[-230,3],[-100,8],[0,12],[100,15],[150,12],[220,5]]],
  // Kushan Empire (Central/NW India, ~30-375 AD)
  ["Kushan","sa","#CE93D8",[[30,3],[100,10],[150,15],[200,12],[250,10],[375,3]]],
  ["Gupta","sa","#7D3C98",[[320,15],[380,22],[420,26],[480,22],[550,15]]],
  ["Chola","sa","#6C3483",[[300,3],[600,5],[900,10],[1050,12],[1200,10],[1279,5]]],
  // Harsha's Empire (~606-647, brief unification of N. India)
  ["Harsha","sa","#E040FB",[[606,20],[625,28],[640,30],[647,25]]],
  // Chalukya (Deccan, ~543-757 & ~973-1189)
  ["Chalukya","sa","#EA80FC",[[543,3],[600,5],[650,8],[700,10],[757,5],[973,3],[1050,8],[1100,10],[1150,8],[1189,4]]],
  // Pala Empire (Bengal/Bihar, ~750-1161)
  ["Pala","sa","#BA68C8",[[750,5],[850,12],[950,15],[1050,12],[1100,8],[1161,3]]],
  // Rashtrakuta (Deccan, ~753-982)
  ["Rashtrakuta","sa","#AB47BC",[[753,3],[800,8],[850,10],[900,8],[982,4]]],
  // Pratihara (N. India, ~730-1036)
  ["Pratihara","sa","#CE93D8",[[730,3],[800,8],[850,12],[900,10],[950,8],[1036,3]]],
  ["Delhi Sultanate","sa","#A569BD",[[1206,30],[1300,50],[1350,60],[1400,70],[1450,65],[1526,55]]],
  ["Vijayanagara","sa","#BB8FCE",[[1336,10],[1400,15],[1450,20],[1500,25],[1565,20]]],
  ["Mughal","sa","#8E44AD",[[1526,30],[1575,50],[1600,80],[1650,100],[1700,150],[1750,80],[1800,30],[1857,10]]],
  ["British India","sa","#7B241C",[[1757,50],[1800,100],[1850,220],[1900,300],[1920,320],[1947,390]]],
  // Modern India (post-independence, present-day borders excl. Pak/Bangladesh)
  ["India","sa","#7B1FA2",[[1947,345],[1951,361],[1961,439],[1971,548],[1981,683],[1991,846],[2000,1050]]],
  // Pakistan (West Pakistan, then Pakistan post-1971)
  ["Pakistan","sa","#CE93D8",[[1947,34],[1951,34],[1960,45],[1970,58],[1980,80],[1990,108],[2000,140]]],
  // Bangladesh (East Pakistan 1947-71, then independent)
  ["Bangladesh","sa","#E1BEE7",[[1947,42],[1960,50],[1971,65],[1980,81],[1990,106],[2000,129]]],

  // ─── SOUTHEAST ASIA ───
  // Champa (central Vietnam, ~192-1832)
  ["Champa","se","#00BFA5",[[-100,0.2],[200,0.5],[500,1],[700,1.5],[900,2],[1100,1.5],[1400,1],[1600,0.5]]],
  // Srivijaya (Sumatra-based maritime, ~650-1377)
  ["Srivijaya","se","#64FFDA",[[650,1],[750,2],[850,3],[1000,3],[1100,2],[1200,1.5],[1377,0.5]]],
  // Khmer Empire (~802-1431, Angkor ~700K-900K at peak, total empire ~2-3M)
  ["Khmer","se","#1DE9B6",[[802,1],[900,1.5],[1000,2],[1100,2.5],[1200,3],[1250,3],[1350,2],[1431,1]]],
  // Pagan/Bagan (Burma, ~849-1297)
  ["Pagan","se","#A7FFEB",[[849,1],[950,2],[1050,3],[1150,3.5],[1250,3],[1287,2]]],
  // Dai Viet (Vietnam, ~938-1407, ~1428-1802)
  ["Dai Viet","se","#00C853",[[938,2],[1000,3],[1100,4],[1200,5],[1300,5],[1400,4],[1428,4],[1500,5],[1600,6],[1700,7],[1800,8]]],
  // Majapahit (Java-based, ~1293-1527)
  ["Majapahit","se","#69F0AE",[[1293,3],[1350,7],[1400,8],[1450,6],[1500,4],[1527,2]]],
  // Indonesia (Dutch East Indies → independent 1949)
  ["Indonesia","se","#26A69A",[[1800,16],[1850,25],[1900,38],[1920,49],[1940,62],[1949,70],[1960,88],[1970,115],[1980,148],[1990,179],[2000,212]]],

  // ─── MIDDLE EAST ───
  ["Akkad","me","#F4D03F",[[-2334,0.5],[-2280,1],[-2200,0.8],[-2154,0.3]]],
  ["Babylon","me","#F7DC6F",[[-1894,0.5],[-1750,1.5],[-1595,0.8]]],
  ["Neo-Assyria","me","#D4AC0D",[[-911,2],[-750,4],[-670,5],[-609,3]]],
  ["Achaemenid","me","#F1C40F",[[-550,5],[-500,25],[-480,35],[-400,30],[-330,25]]],
  ["Seleucid","me","#DAA520",[[-312,15],[-250,18],[-200,15],[-150,12],[-63,5]]],
  ["Parthian","me","#B8860B",[[-247,3],[-200,5],[-100,8],[0,10],[100,10],[200,8],[224,6]]],
  ["Sassanid","me","#CD853F",[[224,8],[300,12],[400,15],[500,18],[600,20],[651,15]]],
  ["Umayyad","me","#DAA520",[[661,15],[700,40],[720,55],[740,62],[750,50]]],
  ["Abbasid","me","#B8860B",[[750,50],[800,45],[850,40],[900,35],[1000,30],[1100,25],[1200,20],[1258,10]]],
  ["Safavid","me","#E9967A",[[1501,5],[1550,8],[1600,10],[1650,10],[1722,8]]],
  ["Ottoman","me","#F4A460",[[1299,2],[1400,5],[1453,8],[1500,12],[1550,20],[1600,28],[1650,25],[1700,28],[1800,32],[1850,35],[1900,25],[1922,15]]],

  // ─── EUROPE ───
  ["Greece (cities)","eu","#3498DB",[[-800,0.5],[-600,2],[-500,4],[-450,5],[-400,4],[-338,3]]],
  // Scythians/Sarmatians (~700 BC - 200 AD, steppe)
  ["Scythians","eu","#90CAF9",[[-700,0.5],[-500,1],[-300,2],[-100,2],[0,1.5],[200,1]]],
  ["Roman Republic","eu","#2980B9",[[-264,5],[-200,10],[-146,15],[-100,25],[-50,35],[-27,40]]],
  ["Roman Empire","eu","#1F618D",[[-27,40],[0,45],[50,55],[100,65],[150,70],[200,65],[250,55],[300,50],[350,45],[400,40],[476,20]]],
  ["Byzantine","eu","#2471A3",[[330,10],[400,15],[500,22],[550,26],[600,20],[700,12],[800,10],[900,12],[1000,12],[1050,15],[1100,10],[1200,8],[1300,6],[1400,5],[1453,3]]],
  // Turkic Khaganate (~552-744, Central Asian steppe)
  ["Turkic Khaganate","eu","#7E57C2",[[552,2],[600,4],[650,5],[700,4],[744,2]]],
  // Merovingian Franks (~481-751)
  ["Merovingians","eu","#42A5F5",[[481,3],[550,5],[600,6],[650,6],[700,6],[751,6]]],
  ["Carolingian/Franks","eu","#5499C7",[[768,8],[800,12],[840,13],[888,10]]],
  ["HRE","eu","#5DADE2",[[962,5],[1050,8],[1150,10],[1250,12],[1350,10],[1450,12],[1550,15],[1650,12],[1750,15],[1806,14]]],
  ["Spain","eu","#1A5276",[[1479,7],[1550,8],[1600,8],[1650,7],[1700,8],[1800,11],[1900,19],[1975,35],[2000,40]]],
  ["France","eu","#154360",[[1200,8],[1300,15],[1400,10],[1500,15],[1600,18],[1700,21],[1800,28],[1850,36],[1900,39],[1940,40],[1960,46],[1980,54],[2000,59]]],
  ["England/Britain","eu","#2E86C1",[[1066,2],[1200,3],[1300,4],[1400,2.5],[1500,3],[1600,5],[1700,6],[1750,7],[1800,11],[1850,22],[1900,38],[1950,50],[2000,59]]],
  ["Russian Empire","eu","#1B4F72",[[1547,8],[1600,12],[1700,18],[1750,25],[1800,40],[1850,65],[1900,130],[1917,170]]],
  ["Soviet Union","eu","#0D47A1",[[1922,130],[1940,195],[1950,180],[1970,243],[1991,290]]],
  // Modern Russia (post-Soviet)
  ["Russia","eu","#1565C0",[[1991,148],[1995,148],[2000,146]]],
  ["Poland-Lithuania","eu","#4FC3F7",[[1386,3],[1500,5],[1600,8],[1700,7],[1795,5]]],
  ["Austria-Hungary","eu","#81D4FA",[[1526,8],[1600,10],[1700,12],[1800,20],[1850,36],[1900,50],[1918,45]]],
  // Germany (unified modern state)
  ["Germany","eu","#90CAF9",[[1871,41],[1900,56],[1914,67],[1939,69],[1950,68],[1970,78],[1990,79],[2000,82]]],

  // ─── COLONIAL POSSESSIONS (excl. entities already tracked separately) ───
  // British colonies excl. Britain, India/Pak/Bangladesh, Nigeria, Egypt, Canada, Australia, USA
  // Includes: Sudan, South Africa, Gold Coast/Ghana, Kenya, Uganda, Rhodesia/Zimbabwe,
  // Malaya, Burma, Hong Kong, Caribbean, NZ, etc.
  ["British Colonies","co","#5C6BC0",[[1700,0.5],[1750,1],[1800,3],[1830,5],[1850,10],[1870,18],[1880,30],[1900,45],[1910,55],[1920,60],[1930,65],[1940,70],[1947,60],[1950,35],[1957,22],[1963,6],[1970,2]]],
  // French colonies excl. France, Vietnam (separate post-1945): Algeria, French West Africa,
  // French Equatorial Africa, Morocco, Tunisia, Madagascar, Syria/Lebanon, Indochina (to 1945)
  ["French Colonies","co","#7986CB",[[1830,1],[1850,3],[1870,5],[1884,10],[1900,25],[1910,35],[1920,48],[1930,60],[1940,65],[1945,42],[1950,35],[1954,32],[1960,5],[1962,2]]],
  // Portuguese colonies excl. Brazil: Angola, Mozambique, Goa, Guinea-Bissau, Timor, Cape Verde, São Tomé
  ["Portuguese Colonies","co","#9FA8DA",[[1500,0.5],[1600,1],[1700,1.5],[1800,4],[1850,5],[1900,8],[1920,10],[1940,13],[1950,15],[1960,17],[1970,20],[1975,15]]],
  // Dutch possessions excl. Indonesia (already tracked): Suriname, Curaçao, etc. — tiny
  // Philippines (Spanish 1565-1898, US 1898-1946, independent 1946)
  ["Philippines","se","#26C6DA",[[1565,0.5],[1600,1],[1700,1],[1750,1.5],[1800,2.5],[1850,4],[1898,7],[1920,11],[1940,16],[1946,19],[1960,27],[1970,37],[1980,48],[1990,62],[2000,77]]],

  // ─── AMERICAS ───
  // Norte Chico/Caral (~3000-1800 BC, earliest known Americas civilization)
  ["Norte Chico","am","#76FF03",[[-3000,0.01],[-2500,0.03],[-2000,0.05],[-1800,0.03]]],
  // Olmec (~1500-400 BC)
  ["Olmec","am","#B2FF59",[[-1500,0.1],[-1000,0.3],[-600,0.3],[-400,0.1]]],
  ["Maya","am","#27AE60",[[-1000,0.3],[-500,0.5],[0,1],[250,2],[600,4],[800,5],[900,3],[1000,2],[1200,3],[1450,3],[1520,2]]],
  // Moche (~100-700 AD, N. Peru coast)
  ["Moche","am","#00E676",[[100,0.2],[300,0.5],[500,0.8],[600,0.5],[700,0.2]]],
  // Tiwanaku (~300-1000 AD, Altiplano)
  ["Tiwanaku","am","#69F0AE",[[300,0.2],[500,0.5],[700,1],[800,1.5],[900,1],[1000,0.3]]],
  // Wari (~600-1000 AD, Peru highlands)
  ["Wari","am","#B9F6CA",[[600,0.3],[700,0.8],[800,1.2],[900,1],[1000,0.3]]],
  // Toltec (~900-1168, Central Mexico)
  ["Toltec","am","#A5D6A7",[[900,0.5],[1000,1],[1100,1.5],[1168,0.5]]],
  // Mississippian (~800-1500, N. America)
  ["Mississippian","am","#C8E6C9",[[800,0.3],[1000,0.5],[1100,1],[1200,1],[1300,0.8],[1400,0.5],[1500,0.2]]],
  // Chimú (~900-1470, Peru coast)
  ["Chimú","am","#80CBC4",[[900,0.2],[1000,0.5],[1100,1],[1200,1.5],[1300,2],[1400,2],[1470,2]]],
  // Muisca (~600-1541, Colombia highlands)
  ["Muisca","am","#B2DFDB",[[600,0.2],[800,0.3],[1000,0.5],[1200,0.8],[1400,1],[1500,1],[1541,1]]],
  ["Aztec","am","#2ECC71",[[1300,1],[1400,3],[1450,5],[1500,6],[1519,6]]],
  ["Inca","am","#229954",[[1400,3],[1450,6],[1480,9],[1500,10],[1530,12],[1533,10]]],
  ["Spanish Americas","am","#1ABC9C",[[1520,5],[1550,8],[1600,10],[1650,12],[1700,14],[1750,16],[1800,18],[1825,12]]],
  // Mexico (independent 1821)
  ["Mexico","am","#00E676",[[1821,6],[1850,7.5],[1880,10],[1900,14],[1920,14],[1940,20],[1950,28],[1960,35],[1970,50],[1980,67],[1990,83],[2000,100]]],
  ["USA","am","#00BCD4",[[1776,3],[1800,5],[1850,23],[1900,76],[1925,115],[1950,152],[1975,216],[2000,281]]],
  ["Brazil","am","#009688",[[1822,4],[1850,7],[1900,17],[1950,52],[1975,108],[2000,170]]],
  ["Canada","am","#80DEEA",[[1867,3.5],[1900,5],[1920,9],[1950,14],[1975,23],[2000,31]]],
  ["Australia","am","#4DB6AC",[[1901,4],[1920,5],[1950,8],[1975,14],[2000,19]]],

  // ─── AFRICA ───
  ["Egypt (ancient)","af","#FFA726",[[-3000,0.5],[-2700,1],[-2500,1.5],[-2200,2],[-2000,2.5],[-1800,3],[-1500,4],[-1200,4],[-1000,3],[-800,3],[-600,3],[-500,3],[-332,3]]],
  ["Ptolemaic Egypt","af","#FFB74D",[[-332,4],[-250,5],[-200,6],[-100,7],[-30,6]]],
  ["Carthage","af","#FF8F00",[[-814,0.2],[-500,0.5],[-300,1],[-250,2],[-146,1]]],
  // Kingdom of Kush / Meroe (~1070 BC - 350 AD)
  ["Kush/Meroe","af","#FFC107",[[-1070,0.5],[-800,1],[-500,1.5],[-300,2],[0,2],[200,1.5],[350,0.5]]],
  // Aksum (~100-940 AD)
  ["Aksum","af","#FFD54F",[[100,1],[300,2],[400,3],[500,3],[600,2.5],[700,2],[940,1]]],
  // Ghana Empire (~300-1200)
  ["Ghana Empire","af","#A5D6A7",[[300,0.5],[500,1],[700,2],[900,3],[1000,4],[1100,4],[1200,2]]],
  // Kanem-Bornu (~700-1900)
  ["Kanem-Bornu","af","#81C784",[[700,0.5],[900,1],[1100,2],[1250,3],[1400,3],[1550,4],[1700,3],[1800,3],[1900,4]]],
  ["Mali","af","#66BB6A",[[1235,5],[1300,10],[1400,20],[1450,15],[1500,12],[1600,5]]],
  ["Songhai","af","#4CAF50",[[1464,3],[1500,5],[1550,8],[1591,5]]],
  // Great Zimbabwe / Mutapa (~1220-1629)
  ["Gt. Zimbabwe","af","#AED581",[[1220,0.5],[1300,1],[1400,2],[1500,2],[1600,1.5],[1629,1]]],
  // Kingdom of Benin (~1180-1897)
  ["Benin","af","#C5E1A5",[[1180,0.5],[1300,1],[1400,1.5],[1500,2],[1600,2],[1700,2],[1800,2],[1897,2]]],
  ["Ethiopia","af","#8BC34A",[[1270,2],[1400,3],[1500,4],[1600,4],[1700,3],[1800,3],[1900,5],[1950,18],[2000,63]]],
  // Nigeria (independent 1960, but colonial population tracked from 1900)
  ["Nigeria","af","#CDDC39",[[1900,16],[1920,19],[1940,25],[1950,33],[1960,45],[1970,56],[1980,73],[1990,96],[2000,122]]],
  // Modern Egypt (from Muhammad Ali's autonomous rule, then independent)
  ["Egypt (modern)","af","#FFD54F",[[1805,4],[1850,5],[1882,7],[1900,10],[1922,13],[1940,17],[1952,21],[1960,27],[1970,34],[1980,44],[1990,57],[2000,68]]],
  // Vietnam (French Indochina ends 1954, then Vietnam)
  ["Vietnam","se","#00897B",[[1945,22],[1954,25],[1960,33],[1970,42],[1980,54],[1990,66],[2000,78]]],
];

const EMPIRE_NAMES = EMPIRES.map(e => e[0]);
const EMPIRE_COLORS = {};
EMPIRES.forEach(e => { EMPIRE_COLORS[e[0]] = e[2]; });
const CATCHALL_COLOR = "#c0c0cc";


function interpPop(pts, year) {
  if (year < pts[0][0] || year > pts[pts.length - 1][0]) return 0;
  for (let i = 0; i < pts.length - 1; i++) {
    if (year >= pts[i][0] && year <= pts[i + 1][0]) {
      const t = (year - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return pts[i][1] + t * (pts[i + 1][1] - pts[i][1]);
    }
  }
  return 0;
}
// A polity's final year is exclusive, so a successor starting that same year
// isn't counted on top of it. Polities still extant at the end of the data keep it.
function interpPolity(pts, year) {
  const last = pts[pts.length - 1][0];
  if (last < 2000 && year >= last) return 0;
  return interpPop(pts, year);
}
function interpWorldPop(year) { return interpPop(WORLD_POP, year) || 14; }

const REGION_ORDER = { ea: 0, sa: 1, se: 2, me: 3, eu: 4, co: 5, am: 6, af: 7 };
const REGION_LABELS = { ea: "East Asia", sa: "South Asia", se: "SE Asia", me: "Middle East", eu: "Europe", co: "Colonial", am: "Americas", af: "Africa" };

const empireKeys = [...EMPIRE_NAMES].sort((a, b) => {
  const ai = EMPIRES.findIndex(e => e[0] === a);
  const bi = EMPIRES.findIndex(e => e[0] === b);
  return (REGION_ORDER[EMPIRES[ai][1]] || 0) - (REGION_ORDER[EMPIRES[bi][1]] || 0);
});

// ── Build time series ──
const YEARS = [];
for (let y = -3000; y <= 2000; y += 10) YEARS.push(y);

const CK_TOP = "__ct";
const CK_BOT = "__cb";

// ── Precompute centered layout ──
// Empires centered at y=0, catchall split top/bottom
const ROWS = YEARS.map(y => {
  const vals = {};
  let total = 0;
  empireKeys.forEach(name => {
    const idx = EMPIRES.findIndex(e => e[0] === name);
    const v = interpPolity(EMPIRES[idx][3], y);
    vals[name] = v;
    total += v;
  });
  const wp = interpWorldPop(y);
  const catchall = Math.max(0, wp - total);
  return { year: y, vals, totalEmpires: total, catchall, worldPop: wp };
});

// Build layer arrays: each layer[i] = { year, y0, y1, val }
const LAYERS = {};
empireKeys.forEach(k => { LAYERS[k] = []; });
LAYERS[CK_TOP] = [];
LAYERS[CK_BOT] = [];

ROWS.forEach(r => {
  const half = r.totalEmpires / 2;
  let cursor = -half;
  empireKeys.forEach(k => {
    const v = r.vals[k];
    LAYERS[k].push({ year: r.year, y0: cursor, y1: cursor + v, val: v });
    cursor += v;
  });
  const ch = r.catchall / 2;
  LAYERS[CK_TOP].push({ year: r.year, y0: half, y1: half + ch, val: ch });
  LAYERS[CK_BOT].push({ year: r.year, y0: -half - ch, y1: -half, val: ch });
});

const ALL_KEYS = [CK_BOT, ...empireKeys, CK_TOP];

// ── Precompute PERCENT layers (100% stacked, centered) ──
const PCT_LAYERS = {};
empireKeys.forEach(k => { PCT_LAYERS[k] = []; });
PCT_LAYERS[CK_TOP] = [];
PCT_LAYERS[CK_BOT] = [];

ROWS.forEach(r => {
  const wp = r.worldPop || 1;
  const empPct = r.totalEmpires / wp * 100;
  const catchPct = r.catchall / wp * 100;
  const halfEmp = empPct / 2;
  let cursor = -halfEmp;
  empireKeys.forEach(k => {
    const pct = (r.vals[k] / wp) * 100;
    PCT_LAYERS[k].push({ year: r.year, y0: cursor, y1: cursor + pct, val: pct });
    cursor += pct;
  });
  const chPct = catchPct / 2;
  PCT_LAYERS[CK_TOP].push({ year: r.year, y0: halfEmp, y1: halfEmp + chPct, val: chPct });
  PCT_LAYERS[CK_BOT].push({ year: r.year, y0: -halfEmp - chPct, y1: -halfEmp, val: chPct });
});

function fmtYear(y) {
  if (y < 0) return `${Math.abs(y)} BC`;
  if (y === 0) return "1 AD";
  return `${y} AD`;
}
// Axis labels: keep the tick's exact value (e.g. 2.5M, 1.5B), no rounding
function fmtTick(m) {
  const trim = (v) => String(+v.toFixed(3));
  if (m >= 1000) return `${trim(m / 1000)}B`;
  if (m >= 1) return `${trim(m)}M`;
  return `${trim(m * 1000)}K`;
}
function fmtPop(m) {
  if (m >= 1000) return `${(m / 1000).toFixed(1)}B`;
  if (m >= 1) return `${Math.round(m)}M`;
  return `${Math.round(m * 1000)}K`;
}
function isCatchall(k) { return k === CK_TOP || k === CK_BOT; }

// The catch-all band's name depends on the era of each point along it
const CATCHALL_ERAS = [
  { from: -Infinity, to: 400, name: "Tribal & Unorganized" },
  { from: 400, to: 1750, name: "Smaller States & Peoples" },
  { from: 1750, to: Infinity, name: "Independent States" },
];
function catchallNameForYear(y) {
  return CATCHALL_ERAS.find(e => y >= e.from && y < e.to).name;
}

// ── Component ──
export default function WorldHistoryStreamgraph() {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 1200, h: 700 });
  const [xDomain, setXDomain] = useState([-3000, 2000]);
  const [yMode, setYMode] = useState("linear"); // "linear" | "percent"
  const [hovered, setHovered] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const dragStart = useRef(null);
  const dragDomainStart = useRef(null);
  const sliderDrag = useRef(null);

  const margin = { top: 44, right: 30, bottom: 96, left: 72 };
  const innerW = dims.w - margin.left - margin.right;
  const innerH = dims.h - margin.top - margin.bottom;

  const activeLayers = yMode === "percent" ? PCT_LAYERS : LAYERS;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setDims({ w: Math.max(600, width), h: Math.max(400, height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Y extent: symmetric, auto-scale to visible x range
  const yExtent = useMemo(() => {
    if (yMode === "percent") return 50 * 1.08; // always ±50%
    let mx = 0;
    ROWS.forEach(r => {
      if (r.year >= xDomain[0] && r.year <= xDomain[1]) {
        const e = r.worldPop / 2;
        if (e > mx) mx = e;
      }
    });
    return mx * 1.08;
  }, [xDomain, yMode]);

  const xScale = useMemo(() => d3.scaleLinear().domain(xDomain).range([0, innerW]), [xDomain, innerW]);
  const yScale = useMemo(() => d3.scaleLinear().domain([-yExtent, yExtent]).range([innerH, 0]), [yExtent, innerH]);

  const areaGen = useMemo(() =>
    d3.area()
      .x(d => xScale(d.year))
      .y0(d => yScale(d.y0))
      .y1(d => yScale(d.y1))
      .curve(d3.curveBasis),
    [xScale, yScale]);

  // ── Wheel zoom (native for preventDefault) ──
  const xDomainRef = useRef(xDomain);
  xDomainRef.current = xDomain;
  const innerWRef = useRef(innerW);
  innerWRef.current = innerW;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const h = (e) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left - 72; // margin.left
      const frac = Math.max(0, Math.min(1, mx / innerWRef.current));
      const [x0, x1] = xDomainRef.current;
      const range = x1 - x0;
      const factor = e.deltaY > 0 ? 1.15 : 1 / 1.15;
      const nr = Math.max(50, Math.min(5000, range * factor));
      const pivot = x0 + frac * range;
      let n0 = pivot - frac * nr;
      let n1 = pivot + (1 - frac) * nr;
      if (n0 < -3000) { n0 = -3000; n1 = n0 + nr; }
      if (n1 > 2000) { n1 = 2000; n0 = n1 - nr; }
      setXDomain([n0, n1]);
    };
    svg.addEventListener("wheel", h, { passive: false });
    return () => svg.removeEventListener("wheel", h);
  }, []);

  // ── Drag pan ──
  const handleMouseDown = useCallback((e) => {
    isDragging.current = true;
    dragStart.current = e.clientX;
    dragDomainStart.current = [...xDomain];
  }, [xDomain]);

  const handleMouseMove = useCallback((e) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect) setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current;
    const [x0, x1] = dragDomainStart.current;
    const range = x1 - x0;
    const yDx = -(dx / innerW) * range;
    let n0 = x0 + yDx, n1 = x1 + yDx;
    if (n0 < -3000) { n0 = -3000; n1 = n0 + range; }
    if (n1 > 2000) { n1 = 2000; n0 = n1 - range; }
    setXDomain([n0, n1]);
  }, [innerW]);

  const handleMouseUp = useCallback(() => { isDragging.current = false; sliderDrag.current = null; }, []);
  useEffect(() => {
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  // ── Range slider logic ──
  const GLOBAL_MIN = -3000, GLOBAL_MAX = 2000;
  const sliderLeft = margin.left;
  const sliderW = dims.w - margin.left - margin.right;
  const yearToPx = (y) => (y - GLOBAL_MIN) / (GLOBAL_MAX - GLOBAL_MIN) * sliderW;
  const pxToYear = (px) => px / sliderW * (GLOBAL_MAX - GLOBAL_MIN) + GLOBAL_MIN;

  useEffect(() => {
    const onMove = (e) => {
      const sd = sliderDrag.current;
      if (!sd) return;
      const sw = dims.w - margin.left - margin.right;
      const dx = e.clientX - sd.startX;
      const dyear = dx / sw * (GLOBAL_MAX - GLOBAL_MIN);
      const [d0, d1] = sd.startDomain;
      if (sd.type === "left") {
        let n0 = Math.max(GLOBAL_MIN, Math.min(d1 - 50, d0 + dyear));
        setXDomain([n0, d1]);
      } else if (sd.type === "right") {
        let n1 = Math.min(GLOBAL_MAX, Math.max(d0 + 50, d1 + dyear));
        setXDomain([d0, n1]);
      } else {
        const range = d1 - d0;
        let n0 = d0 + dyear, n1 = d1 + dyear;
        if (n0 < GLOBAL_MIN) { n0 = GLOBAL_MIN; n1 = GLOBAL_MIN + range; }
        if (n1 > GLOBAL_MAX) { n1 = GLOBAL_MAX; n0 = GLOBAL_MAX - range; }
        setXDomain([n0, n1]);
      }
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [dims.w]);

  const sliderHandleDown = (type) => (e) => {
    e.stopPropagation();
    sliderDrag.current = { type, startX: e.clientX, startDomain: [...xDomainRef.current] };
  };

  // ── Ticks ──
  const xTicks = useMemo(() => {
    const [x0, x1] = xDomain;
    const range = x1 - x0;
    let step = 500;
    if (range < 200) step = 10;
    else if (range < 500) step = 25;
    else if (range < 1000) step = 50;
    else if (range < 2000) step = 100;
    else if (range < 3500) step = 250;
    const ticks = [];
    const s = Math.ceil(x0 / step) * step;
    for (let t = s; t <= x1; t += step) ticks.push(t);
    return ticks;
  }, [xDomain]);

  const yTicks = useMemo(() => {
    if (yMode === "percent") {
      return [10, 20, 30, 40, 50];
    }
    // Nice 1/2/5 steps sized to the visible extent, ~4 ticks per half
    return d3.scaleLinear().domain([0, yExtent]).ticks(4).filter(v => v > 0);
  }, [yExtent, yMode]);

  // ── Tooltip ──
  const tooltipInfo = useMemo(() => {
    const mx = mousePos.x - margin.left;
    const my = mousePos.y - margin.top;
    if (mx < 0 || mx > innerW || my < 0 || my > innerH) return null;
    const year = Math.round(xScale.invert(mx));
    let idx = ROWS.findIndex(r => r.year >= year);
    if (idx < 0) idx = ROWS.length - 1;
    const r = ROWS[idx];
    const yVal = yScale.invert(my);
    let hit = null;
    for (const key of ALL_KEYS) {
      const pt = activeLayers[key][idx];
      if (yVal >= pt.y0 && yVal <= pt.y1 && (pt.y1 - pt.y0) > (yMode === "percent" ? 0.01 : 0.1)) { hit = key; break; }
    }
    return { year, worldPop: r.worldPop, hoveredLayer: hit, row: r };
  }, [mousePos, xScale, yScale, innerW, innerH, margin, yMode]);

  // ── CENTER-SEEKING LABELS ──
  const labels = useMemo(() => {
    const [x0, x1] = xDomain;
    const centerYear = (x0 + x1) / 2;
    const padYears = (x1 - x0) * 0.04;
    const result = [];

    empireKeys.forEach(key => {
      const pts = activeLayers[key];
      const vis = [];
      const minVal = yMode === "percent" ? 0.05 : 0.5;
      pts.forEach((p, i) => { if (p.year >= x0 && p.year <= x1 && p.val > minVal) vis.push(i); });
      if (vis.length < 2) return;

      const firstY = pts[vis[0]].year;
      const lastY = pts[vis[vis.length - 1]].year;
      const targetYear = Math.max(firstY + padYears, Math.min(lastY - padYears, centerYear));

      let bestI = vis[0], bestD = Infinity;
      vis.forEach(i => { const d = Math.abs(pts[i].year - targetYear); if (d < bestD) { bestD = d; bestI = i; } });

      const pt = pts[bestI];
      const cx = xScale(pt.year);
      const cy = yScale((pt.y0 + pt.y1) / 2);
      const bandH = Math.abs(yScale(pt.y0) - yScale(pt.y1));
      if (bandH < 7) return;

      let maxBH = 0;
      vis.forEach(i => { const bh = Math.abs(yScale(pts[i].y0) - yScale(pts[i].y1)); if (bh > maxBH) maxBH = bh; });

      result.push({ key, x: Math.max(4, Math.min(innerW - 4, cx)), y: cy, bandH, maxBH });
    });
    return result;
  }, [xDomain, xScale, yScale, innerW, yMode]);

  const fontSize = (bh, mbh) => {
    const r = Math.max(bh, mbh * 0.5);
    if (r > 55) return 12;
    if (r > 35) return 10;
    if (r > 20) return 8;
    return 7;
  };

  const getDisplayName = (k, year) => isCatchall(k) ? catchallNameForYear(year) : k;
  const getColor = (k) => isCatchall(k) ? CATCHALL_COLOR : (EMPIRE_COLORS[k] || "#444");

  // Catch-all labels: one per era visible in the viewport, centred on that
  // era's visible span, in both the top and bottom bands
  const catchallLabelNodes = useMemo(() => {
    const [x0, x1] = xDomain;
    const nodes = [];
    CATCHALL_ERAS.forEach((era, ei) => {
      const s = Math.max(x0, era.from), e = Math.min(x1, era.to);
      if (e <= s) return;
      // Skip if the era's visible span is too narrow for its text (~6.5px/char at 10px)
      if (xScale(e) - xScale(s) < era.name.length * 6.5 + 16) return;
      const midYear = (s + e) / 2;
      let ri = ROWS.findIndex(r => r.year >= midYear);
      if (ri < 0) ri = ROWS.length - 1;
      const cx = xScale(ROWS[ri].year);
      [CK_TOP, CK_BOT].forEach(k => {
        const p = activeLayers[k][ri];
        if (Math.abs(yScale(p.y0) - yScale(p.y1)) > 16) {
          nodes.push({ id: `${k}-${ei}`, x: cx, y: yScale((p.y0 + p.y1) / 2), name: era.name });
        }
      });
    });
    return nodes;
  }, [xDomain, xScale, yScale, innerW, yMode]);

  return (
    <div ref={containerRef} style={{
      width: "100%", height: "100vh", background: "#fff",
      fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace",
      color: "#333", overflow: "hidden", position: "relative",
      cursor: isDragging.current ? "grabbing" : "grab",
      userSelect: "none", WebkitUserSelect: "none", MozUserSelect: "none",
    }}>
      <div style={{ position: "absolute", top: 8, left: 16, zIndex: 10, fontSize: 13, fontWeight: 700, color: "#222", letterSpacing: 0.5, textTransform: "uppercase" }}>
        World Population by Empire · {fmtYear(Math.round(xDomain[0]))} – {fmtYear(Math.round(xDomain[1]))}
      </div>
      <div style={{ position: "absolute", top: 26, left: 16, zIndex: 10, fontSize: 10, color: "#999", letterSpacing: 0.3 }}>
        Scroll to zoom · Drag to pan · {yMode === "percent" ? "Height = % of world population" : "Height = estimated population"}
      </div>

      {/* Y-axis mode buttons */}
      <div style={{
        position: "absolute", top: 8, right: 16, zIndex: 10,
        display: "flex", gap: 2, background: "rgba(255,255,255,0.85)",
        borderRadius: 6, padding: 2, border: "1px solid #ddd",
        backdropFilter: "blur(8px)"
      }}>
        {[
          { key: "linear", label: "Linear" },
          { key: "percent", label: "100%" },
        ].map(m => (
          <button key={m.key} onClick={() => setYMode(m.key)} style={{
            background: yMode === m.key ? "#e8e8f0" : "transparent",
            color: yMode === m.key ? "#333" : "#999",
            border: "none", borderRadius: 4, padding: "4px 10px",
            fontSize: 10, fontWeight: 600, cursor: "pointer",
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: 0.3,
            transition: "all 0.15s",
          }}>{m.label}</button>
        ))}
      </div>

      <svg ref={svgRef} width={dims.w} height={dims.h}
        onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}
        style={{ display: "block" }}>
        <defs>
          <clipPath id="cc"><rect x={0} y={0} width={innerW} height={innerH} /></clipPath>
        </defs>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {/* Grid */}
          {xTicks.map(t => <line key={`xg${t}`} x1={xScale(t)} x2={xScale(t)} y1={0} y2={innerH} stroke="#f0f0f0" />)}
          <line x1={0} x2={innerW} y1={yScale(0)} y2={yScale(0)} stroke="#e0e0e8" strokeWidth={1} />
          {yTicks.map(t => (
            <g key={`yg${t}`}>
              <line x1={0} x2={innerW} y1={yScale(t)} y2={yScale(t)} stroke="#f0f0f0" />
              <line x1={0} x2={innerW} y1={yScale(-t)} y2={yScale(-t)} stroke="#f0f0f0" />
            </g>
          ))}

          {/* Layers */}
          <g clipPath="url(#cc)">
            {ALL_KEYS.map(key => {
              const ic = isCatchall(key);
              const hk = tooltipInfo?.hoveredLayer;
              const isHov = hovered === key || hk === key || (ic && (isCatchall(hovered) || isCatchall(hk)));
              return (
                <path key={key} d={areaGen(activeLayers[key])}
                  fill={getColor(key)}
                  fillOpacity={ic ? 0.22 : 1}
                  stroke={isHov ? "#000" : "none"} strokeWidth={isHov ? 1.2 : 0}
                  onMouseEnter={() => setHovered(key)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
          </g>

          {/* Empire labels */}
          <g clipPath="url(#cc)" style={{ pointerEvents: "none" }}>
            {labels.map(l => (
              <text key={l.key} x={l.x} y={l.y}
                textAnchor="middle" dominantBaseline="central"
                fill="#fff" fontSize={fontSize(l.bandH, l.maxBH)} fontWeight={700}
                fontFamily="'JetBrains Mono', monospace"
                style={{ textShadow: "0 0 3px rgba(0,0,0,0.8), 0 0 6px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.9)", letterSpacing: -0.3 }}
              >{l.key}</text>
            ))}
            {/* Catchall labels */}
            {catchallLabelNodes.map(n => (
              <text key={n.id} x={n.x} y={n.y}
                textAnchor="middle" dominantBaseline="central"
                fill="#888" fontSize={10} fontWeight={500}
                fontFamily="'JetBrains Mono', monospace"
                style={{ fontStyle: "italic", letterSpacing: 0.5 }}
              >{n.name}</text>
            ))}
          </g>

          {/* X axis */}
          <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="#ccc" />
          {xTicks.map(t => (
            <g key={`xt${t}`} transform={`translate(${xScale(t)},${innerH})`}>
              <line y2={5} stroke="#bbb" />
              <text y={18} textAnchor="middle" fill="#999" fontSize={10} fontFamily="'JetBrains Mono', monospace">{fmtYear(t)}</text>
            </g>
          ))}

          {/* Y axis */}
          <line x1={0} x2={0} y1={0} y2={innerH} stroke="#ccc" />
          {yTicks.map(t => (
            <g key={`yt${t}`}>
              <g transform={`translate(0,${yScale(t)})`}>
                <line x2={-5} stroke="#bbb" />
                <text x={-8} textAnchor="end" dominantBaseline="central" fill="#999" fontSize={8} fontFamily="'JetBrains Mono', monospace">
                  {yMode === "percent" ? `${t}%` : fmtTick(t)}
                </text>
              </g>
              <g transform={`translate(0,${yScale(-t)})`}>
                <line x2={-5} stroke="#bbb" />
                <text x={-8} textAnchor="end" dominantBaseline="central" fill="#999" fontSize={8} fontFamily="'JetBrains Mono', monospace">
                  {yMode === "percent" ? `${t}%` : fmtTick(t)}
                </text>
              </g>
            </g>
          ))}
          <text transform={`translate(-58,${innerH / 2}) rotate(-90)`} textAnchor="middle" fill="#bbb" fontSize={10} fontFamily="'JetBrains Mono', monospace">
            {yMode === "percent" ? "← Share of World Pop (%) →" : "← Population (est.) →"}
          </text>

          {/* Crosshair */}
          {tooltipInfo && tooltipInfo.hoveredLayer && (() => {
            const cx = mousePos.x - margin.left;
            return (
              <g>
                <line x1={cx} x2={cx} y1={0} y2={innerH} stroke="#000" strokeOpacity={0.25} strokeWidth={1} />
                <text x={cx} y={innerH + 16} textAnchor="middle" fill="#555" fontSize={10} fontWeight={600}
                  fontFamily="'JetBrains Mono', monospace">{fmtYear(tooltipInfo.year)}</text>
              </g>
            );
          })()}
        </g>
      </svg>

      {/* Tooltip */}
      {tooltipInfo && tooltipInfo.hoveredLayer && (() => {
        const layerKey = tooltipInfo.hoveredLayer;
        const rawVal = isCatchall(layerKey) ? tooltipInfo.row.catchall : (tooltipInfo.row.vals[layerKey] || 0);
        const pct = tooltipInfo.worldPop > 0 ? (rawVal / tooltipInfo.worldPop * 100).toFixed(1) : 0;
        return (
        <div style={{
          position: "absolute", left: Math.min(mousePos.x + 12, dims.w - 200), top: mousePos.y - 36,
          background: "rgba(255,255,255,0.75)", borderRadius: 4, padding: "3px 8px",
          fontSize: 10, pointerEvents: "none", zIndex: 20, backdropFilter: "blur(6px)",
          whiteSpace: "nowrap", lineHeight: 1.5, display: "flex", alignItems: "center", gap: 5,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: 2, flexShrink: 0, background: getColor(layerKey) }} />
          <span style={{ fontWeight: 700, color: "#333" }}>{getDisplayName(layerKey, tooltipInfo.year)}</span>
          <span style={{ color: "#888" }}>~{fmtPop(rawVal)} ({pct}%)</span>
        </div>
        );
      })()}

      {/* Range slider */}
      {(() => {
        const lx = yearToPx(xDomain[0]);
        const rx = yearToPx(xDomain[1]);
        const sy = dims.h - 46;
        const spanYears = Math.round(xDomain[1] - xDomain[0]);
        const rangeW = rx - lx;
        const showSpan = rangeW > 80;
        // Tick marks — major every 1000yr
        const tickStep = 500;
        const ticks = [];
        for (let t = Math.ceil(GLOBAL_MIN / tickStep) * tickStep; t <= GLOBAL_MAX; t += tickStep) ticks.push(t);
        // Min px distance from a handle label before we hide a tick label
        const hideThresh = 36;
        return (
        <div style={{ position: "absolute", left: sliderLeft, top: sy, width: sliderW, height: 38, zIndex: 10 }}>
          {/* Track */}
          <div style={{ position: "absolute", top: 10, left: 0, right: 0, height: 2, background: "#ddd", borderRadius: 1 }} />
          {/* Tick marks + labels */}
          {ticks.map(t => {
            const tx = yearToPx(t);
            const isMajor = t % 1000 === 0;
            const nearLeft = Math.abs(tx - lx) < hideThresh;
            const nearRight = Math.abs(tx - rx) < hideThresh;
            const showLabel = isMajor && !nearLeft && !nearRight;
            return (
              <div key={t}>
                <div style={{ position: "absolute", left: tx, top: isMajor ? 6 : 8, width: 1, height: isMajor ? 10 : 6, background: "#ccc" }} />
                {showLabel && (
                  <div style={{
                    position: "absolute", top: 20, left: tx, transform: "translateX(-50%)",
                    fontSize: 8, color: "#ccc", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap",
                  }}>{fmtYear(t)}</div>
                )}
              </div>
            );
          })}
          {/* Active range bar */}
          <div
            onMouseDown={sliderHandleDown("range")}
            style={{ position: "absolute", top: 8, left: lx, width: Math.max(4, rangeW), height: 6, background: "#aab", borderRadius: 3, cursor: "grab" }}
          />
          {/* Left handle */}
          <div
            onMouseDown={sliderHandleDown("left")}
            style={{ position: "absolute", top: 4, left: lx - 6, width: 12, height: 14, background: "#fff", border: "1.5px solid #999", borderRadius: 3, cursor: "ew-resize" }}
          />
          {/* Right handle */}
          <div
            onMouseDown={sliderHandleDown("right")}
            style={{ position: "absolute", top: 4, left: rx - 6, width: 12, height: 14, background: "#fff", border: "1.5px solid #999", borderRadius: 3, cursor: "ew-resize" }}
          />
          {/* Left year label */}
          <div style={{
            position: "absolute", top: 20, left: lx, transform: "translateX(-50%)",
            fontSize: 9, color: "#777", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap",
          }}>{fmtYear(Math.round(xDomain[0]))}</div>
          {/* Right year label */}
          <div style={{
            position: "absolute", top: 20, left: rx, transform: "translateX(-50%)",
            fontSize: 9, color: "#777", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap",
          }}>{fmtYear(Math.round(xDomain[1]))}</div>
          {/* Span label */}
          {showSpan && (
            <div style={{
              position: "absolute", top: -2, left: lx + rangeW / 2, transform: "translateX(-50%)",
              fontSize: 8, color: "#bbb", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap",
            }}>{spanYears.toLocaleString()} yrs</div>
          )}
        </div>
        );
      })()}
    </div>
  );
}
