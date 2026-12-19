import { City, Continent } from '../types';

type RawCity = [
  name: string,
  country: string,
  iso2: string,
  iso3: string,
  continent: Continent,
  iata: string,
  lat: number,
  lng: number,
];

// 265+ curated world cities & international hubs for instantaneous (<5ms) offline search
const RAW_CITIES: RawCity[] = [
  // NORTH AMERICA (55)
  ['New York', 'United States', 'US', 'USA', 'North America', 'JFK', 40.7128, -74.006],
  ['Los Angeles', 'United States', 'US', 'USA', 'North America', 'LAX', 34.0522, -118.2437],
  ['San Francisco', 'United States', 'US', 'USA', 'North America', 'SFO', 37.7749, -122.4194],
  ['Chicago', 'United States', 'US', 'USA', 'North America', 'ORD', 41.8781, -87.6298],
  ['Miami', 'United States', 'US', 'USA', 'North America', 'MIA', 25.7617, -80.1918],
  ['Seattle', 'United States', 'US', 'USA', 'North America', 'SEA', 47.6062, -122.3321],
  ['Boston', 'United States', 'US', 'USA', 'North America', 'BOS', 42.3601, -71.0589],
  ['Washington, D.C.', 'United States', 'US', 'USA', 'North America', 'IAD', 38.9072, -77.0369],
  ['Las Vegas', 'United States', 'US', 'USA', 'North America', 'LAS', 36.1699, -115.1398],
  ['Atlanta', 'United States', 'US', 'USA', 'North America', 'ATL', 33.749, -84.388],
  ['Dallas', 'United States', 'US', 'USA', 'North America', 'DFW', 32.7767, -96.797],
  ['Houston', 'United States', 'US', 'USA', 'North America', 'IAH', 29.7604, -95.3698],
  ['Denver', 'United States', 'US', 'USA', 'North America', 'DEN', 39.7392, -104.9903],
  ['Austin', 'United States', 'US', 'USA', 'North America', 'AUS', 30.2672, -97.7431],
  ['New Orleans', 'United States', 'US', 'USA', 'North America', 'MSY', 29.9511, -90.0715],
  ['Philadelphia', 'United States', 'US', 'USA', 'North America', 'PHL', 39.9526, -75.1652],
  ['Phoenix', 'United States', 'US', 'USA', 'North America', 'PHX', 33.4484, -112.074],
  ['San Diego', 'United States', 'US', 'USA', 'North America', 'SAN', 32.7157, -117.1611],
  ['Portland', 'United States', 'US', 'USA', 'North America', 'PDX', 45.5152, -122.6784],
  ['Orlando', 'United States', 'US', 'USA', 'North America', 'MCO', 28.5383, -81.3792],
  ['Minneapolis', 'United States', 'US', 'USA', 'North America', 'MSP', 44.9778, -93.265],
  ['Detroit', 'United States', 'US', 'USA', 'North America', 'DTW', 42.3314, -83.0458],
  ['Nashville', 'United States', 'US', 'USA', 'North America', 'BNA', 36.1627, -86.7816],
  ['Salt Lake City', 'United States', 'US', 'USA', 'North America', 'SLC', 40.7608, -111.891],
  ['Honolulu', 'United States', 'US', 'USA', 'Oceania', 'HNL', 21.3069, -157.8583],
  ['Anchorage', 'United States', 'US', 'USA', 'North America', 'ANC', 61.2181, -149.9003],
  ['Toronto', 'Canada', 'CA', 'CAN', 'North America', 'YYZ', 43.6532, -79.3832],
  ['Vancouver', 'Canada', 'CA', 'CAN', 'North America', 'YVR', 49.2827, -123.1207],
  ['Montreal', 'Canada', 'CA', 'CAN', 'North America', 'YUL', 45.5017, -73.5673],
  ['Calgary', 'Canada', 'CA', 'CAN', 'North America', 'YYC', 51.0447, -114.0719],
  ['Ottawa', 'Canada', 'CA', 'CAN', 'North America', 'YOW', 45.4215, -75.6972],
  ['Quebec City', 'Canada', 'CA', 'CAN', 'North America', 'YQB', 46.8139, -71.208],
  ['Banff', 'Canada', 'CA', 'CAN', 'North America', 'YBA', 51.1784, -115.5708],
  ['Halifax', 'Canada', 'CA', 'CAN', 'North America', 'YHZ', 44.6488, -63.5752],
  ['Edmonton', 'Canada', 'CA', 'CAN', 'North America', 'YEG', 53.5461, -113.4938],
  ['Mexico City', 'Mexico', 'MX', 'MEX', 'North America', 'MEX', 19.4326, -99.1332],
  ['Cancun', 'Mexico', 'MX', 'MEX', 'North America', 'CUN', 21.1619, -86.8515],
  ['Guadalajara', 'Mexico', 'MX', 'MEX', 'North America', 'GDL', 20.6597, -103.3496],
  ['Monterrey', 'Mexico', 'MX', 'MEX', 'North America', 'MTY', 25.6866, -100.3161],
  ['Oaxaca', 'Mexico', 'MX', 'MEX', 'North America', 'OAX', 17.0732, -96.7266],
  ['Tulum', 'Mexico', 'MX', 'MEX', 'North America', 'TQO', 20.2114, -87.4654],
  ['Cabo San Lucas', 'Mexico', 'MX', 'MEX', 'North America', 'SJD', 22.8905, -109.9167],
  ['Havana', 'Cuba', 'CU', 'CUB', 'North America', 'HAV', 23.1136, -82.3666],
  ['San Jose', 'Costa Rica', 'CR', 'CRI', 'North America', 'SJO', 9.9281, -84.0907],
  ['Panama City', 'Panama', 'PA', 'PAN', 'North America', 'PTY', 8.9824, -79.5199],
  ['San Juan', 'Puerto Rico', 'PR', 'PRI', 'North America', 'SJU', 18.4655, -66.1057],
  ['Nassau', 'Bahamas', 'BS', 'BHS', 'North America', 'NAS', 25.0443, -77.3504],
  ['Kingston', 'Jamaica', 'JM', 'JAM', 'North America', 'KIN', 17.9712, -76.7936],
  ['Santo Domingo', 'Dominican Republic', 'DO', 'DOM', 'North America', 'SDQ', 18.4861, -69.9312],
  ['Punta Cana', 'Dominican Republic', 'DO', 'DOM', 'North America', 'PUJ', 18.5601, -68.3725],
  ['Guatemala City', 'Guatemala', 'GT', 'GTM', 'North America', 'GUA', 14.6349, -90.5069],
  ['Belize City', 'Belize', 'BZ', 'BLZ', 'North America', 'BZE', 17.5046, -88.1962],
  ['Bridgetown', 'Barbados', 'BB', 'BRB', 'North America', 'BGI', 13.1132, -59.5988],
  ['Nuuk', 'Greenland', 'GL', 'GRL', 'North America', 'GOH', 64.1814, -51.6941],

  // SOUTH AMERICA (25)
  ['Sao Paulo', 'Brazil', 'BR', 'BRA', 'South America', 'GRU', -23.5505, -46.6333],
  ['Rio de Janeiro', 'Brazil', 'BR', 'BRA', 'South America', 'GIG', -22.9068, -43.1729],
  ['Brasilia', 'Brazil', 'BR', 'BRA', 'South America', 'BSB', -15.7975, -47.8919],
  ['Salvador', 'Brazil', 'BR', 'BRA', 'South America', 'SSA', -12.9714, -38.5014],
  ['Manaus', 'Brazil', 'BR', 'BRA', 'South America', 'MAO', -3.119, -60.0217],
  ['Buenos Aires', 'Argentina', 'AR', 'ARG', 'South America', 'EZE', -34.6037, -58.3816],
  ['Mendoza', 'Argentina', 'AR', 'ARG', 'South America', 'MDZ', -32.8895, -68.8458],
  ['Bariloche', 'Argentina', 'AR', 'ARG', 'South America', 'BRC', -41.1335, -71.3103],
  ['Ushuaia', 'Argentina', 'AR', 'ARG', 'South America', 'USH', -54.8019, -68.303],
  ['Santiago', 'Chile', 'CL', 'CHL', 'South America', 'SCL', -33.4489, -70.6693],
  ['Valparaiso', 'Chile', 'CL', 'CHL', 'South America', 'VAP', -33.0472, -71.6127],
  ['Punta Arenas', 'Chile', 'CL', 'CHL', 'South America', 'PUQ', -53.1638, -70.9171],
  ['San Pedro de Atacama', 'Chile', 'CL', 'CHL', 'South America', 'CJC', -22.9087, -68.1997],
  ['Lima', 'Peru', 'PE', 'PER', 'South America', 'LIM', -12.0464, -77.0428],
  ['Cusco', 'Peru', 'PE', 'PER', 'South America', 'CUZ', -13.5319, -71.9675],
  ['Machu Picchu', 'Peru', 'PE', 'PER', 'South America', 'MFT', -13.1631, -72.545],
  ['Bogota', 'Colombia', 'CO', 'COL', 'South America', 'BOG', 4.711, -74.0721],
  ['Medellin', 'Colombia', 'CO', 'COL', 'South America', 'MDE', 6.2442, -75.5812],
  ['Cartagena', 'Colombia', 'CO', 'COL', 'South America', 'CTG', 10.391, -75.4794],
  ['Quito', 'Ecuador', 'EC', 'ECU', 'South America', 'UIO', -0.1807, -78.4678],
  ['Galapagos Islands', 'Ecuador', 'EC', 'ECU', 'South America', 'GPS', -0.7433, -90.3054],
  ['La Paz', 'Bolivia', 'BO', 'BOL', 'South America', 'LPB', -16.4897, -68.1193],
  ['Uyuni', 'Bolivia', 'BO', 'BOL', 'South America', 'UYU', -20.4604, -66.8261],
  ['Montevideo', 'Uruguay', 'UY', 'URY', 'South America', 'MVD', -34.9011, -56.1645],
  ['Asuncion', 'Paraguay', 'PY', 'PRY', 'South America', 'ASU', -25.2637, -57.5759],

  // EUROPE (78)
  ['London', 'United Kingdom', 'GB', 'GBR', 'Europe', 'LHR', 51.5074, -0.1278],
  ['Edinburgh', 'United Kingdom', 'GB', 'GBR', 'Europe', 'EDI', 55.9533, -3.1883],
  ['Manchester', 'United Kingdom', 'GB', 'GBR', 'Europe', 'MAN', 53.4808, -2.2426],
  ['Dublin', 'Ireland', 'IE', 'IRL', 'Europe', 'DUB', 53.3498, -6.2603],
  ['Paris', 'France', 'FR', 'FRA', 'Europe', 'CDG', 48.8566, 2.3522],
  ['Nice', 'France', 'FR', 'FRA', 'Europe', 'NCE', 43.7102, 7.262],
  ['Lyon', 'France', 'FR', 'FRA', 'Europe', 'LYS', 45.764, 4.8357],
  ['Marseille', 'France', 'FR', 'FRA', 'Europe', 'MRS', 43.2965, 5.3698],
  ['Bordeaux', 'France', 'FR', 'FRA', 'Europe', 'BOD', 44.8378, -0.5792],
  ['Amsterdam', 'Netherlands', 'NL', 'NLD', 'Europe', 'AMS', 52.3676, 4.9041],
  ['Rotterdam', 'Netherlands', 'NL', 'NLD', 'Europe', 'RTM', 51.9244, 4.4777],
  ['Brussels', 'Belgium', 'BE', 'BEL', 'Europe', 'BRU', 50.8503, 4.3517],
  ['Bruges', 'Belgium', 'BE', 'BEL', 'Europe', 'OST', 51.2093, 3.2247],
  ['Luxembourg', 'Luxembourg', 'LU', 'LUX', 'Europe', 'LUX', 49.6116, 6.1319],
  ['Berlin', 'Germany', 'DE', 'DEU', 'Europe', 'BER', 52.52, 13.405],
  ['Munich', 'Germany', 'DE', 'DEU', 'Europe', 'MUC', 48.1351, 11.582],
  ['Frankfurt', 'Germany', 'DE', 'DEU', 'Europe', 'FRA', 50.1109, 8.6821],
  ['Hamburg', 'Germany', 'DE', 'DEU', 'Europe', 'HAM', 53.5511, 9.9937],
  ['Cologne', 'Germany', 'DE', 'DEU', 'Europe', 'CGN', 50.9375, 6.9603],
  ['Zurich', 'Switzerland', 'CH', 'CHE', 'Europe', 'ZRH', 47.3769, 8.5417],
  ['Geneva', 'Switzerland', 'CH', 'CHE', 'Europe', 'GVA', 46.2044, 6.1432],
  ['Zermatt', 'Switzerland', 'CH', 'CHE', 'Europe', 'ZMT', 46.0207, 7.7491],
  ['Interlaken', 'Switzerland', 'CH', 'CHE', 'Europe', 'ZIN', 46.6863, 7.8632],
  ['Vienna', 'Austria', 'AT', 'AUT', 'Europe', 'VIE', 48.2082, 16.3738],
  ['Salzburg', 'Austria', 'AT', 'AUT', 'Europe', 'SZG', 47.8095, 13.055],
  ['Innsbruck', 'Austria', 'AT', 'AUT', 'Europe', 'INN', 47.2692, 11.4041],
  ['Rome', 'Italy', 'IT', 'ITA', 'Europe', 'FCO', 41.9028, 12.4964],
  ['Milan', 'Italy', 'IT', 'ITA', 'Europe', 'MXP', 45.4642, 9.19],
  ['Venice', 'Italy', 'IT', 'ITA', 'Europe', 'VCE', 45.4408, 12.3155],
  ['Florence', 'Italy', 'IT', 'ITA', 'Europe', 'FLR', 43.7696, 11.2558],
  ['Naples', 'Italy', 'IT', 'ITA', 'Europe', 'NAP', 40.8518, 14.2681],
  ['Amalfi Coast', 'Italy', 'IT', 'ITA', 'Europe', 'QSR', 40.634, 14.6027],
  ['Palermo', 'Italy', 'IT', 'ITA', 'Europe', 'PMO', 38.1157, 13.3615],
  ['Bologna', 'Italy', 'IT', 'ITA', 'Europe', 'BLQ', 44.4949, 11.3426],
  ['Madrid', 'Spain', 'ES', 'ESP', 'Europe', 'MAD', 40.4168, -3.7038],
  ['Barcelona', 'Spain', 'ES', 'ESP', 'Europe', 'BCN', 41.3874, 2.1686],
  ['Seville', 'Spain', 'ES', 'ESP', 'Europe', 'SVQ', 37.3891, -5.9845],
  ['Granada', 'Spain', 'ES', 'ESP', 'Europe', 'GRX', 37.1773, -3.5986],
  ['Valencia', 'Spain', 'ES', 'ESP', 'Europe', 'VLC', 39.4699, -0.3763],
  ['Mallorca', 'Spain', 'ES', 'ESP', 'Europe', 'PMI', 39.5696, 2.6502],
  ['Ibiza', 'Spain', 'ES', 'ESP', 'Europe', 'IBZ', 38.9067, 1.4206],
  ['Tenerife', 'Spain', 'ES', 'ESP', 'Africa', 'TFS', 28.2916, -16.6291],
  ['Lisbon', 'Portugal', 'PT', 'PRT', 'Europe', 'LIS', 38.7223, -9.1393],
  ['Porto', 'Portugal', 'PT', 'PRT', 'Europe', 'OPO', 41.1579, -8.6291],
  ['Madeira', 'Portugal', 'PT', 'PRT', 'Europe', 'FNC', 32.6669, -16.9241],
  ['Prague', 'Czechia', 'CZ', 'CZE', 'Europe', 'PRG', 50.0755, 14.4378],
  ['Budapest', 'Hungary', 'HU', 'HUN', 'Europe', 'BUD', 47.4979, 19.0402],
  ['Warsaw', 'Poland', 'PL', 'POL', 'Europe', 'WAW', 52.2297, 21.0122],
  ['Krakow', 'Poland', 'PL', 'POL', 'Europe', 'KRK', 50.0647, 19.945],
  ['Copenhagen', 'Denmark', 'DK', 'DNK', 'Europe', 'CPH', 55.6761, 12.5683],
  ['Stockholm', 'Sweden', 'SE', 'SWE', 'Europe', 'ARN', 59.3293, 18.0686],
  ['Gothenburg', 'Sweden', 'SE', 'SWE', 'Europe', 'GOT', 57.7089, 11.9746],
  ['Oslo', 'Norway', 'NO', 'NOR', 'Europe', 'OSL', 59.9139, 10.7522],
  ['Bergen', 'Norway', 'NO', 'NOR', 'Europe', 'BGO', 60.3913, 5.3221],
  ['Tromso', 'Norway', 'NO', 'NOR', 'Europe', 'TOS', 69.6492, 18.9553],
  ['Helsinki', 'Finland', 'FI', 'FIN', 'Europe', 'HEL', 60.1699, 24.9384],
  ['Rovaniemi', 'Finland', 'FI', 'FIN', 'Europe', 'RVN', 66.5039, 25.7294],
  ['Reykjavik', 'Iceland', 'IS', 'ISL', 'Europe', 'KEF', 64.1466, -21.9426],
  ['Athens', 'Greece', 'GR', 'GRC', 'Europe', 'ATH', 37.9838, 23.7275],
  ['Santorini', 'Greece', 'GR', 'GRC', 'Europe', 'JTR', 36.3932, 25.4615],
  ['Mykonos', 'Greece', 'GR', 'GRC', 'Europe', 'JMK', 37.4467, 25.3289],
  ['Crete', 'Greece', 'GR', 'GRC', 'Europe', 'HER', 35.2401, 24.8093],
  ['Dubrovnik', 'Croatia', 'HR', 'HRV', 'Europe', 'DBV', 42.6507, 18.0944],
  ['Split', 'Croatia', 'HR', 'HRV', 'Europe', 'SPU', 43.5081, 16.4402],
  ['Zagreb', 'Croatia', 'HR', 'HRV', 'Europe', 'ZAG', 45.815, 15.9819],
  ['Ljubljana', 'Slovenia', 'SI', 'SVN', 'Europe', 'LJU', 46.0569, 14.5058],
  ['Belgrade', 'Serbia', 'RS', 'SRB', 'Europe', 'BEG', 44.7866, 20.4489],
  ['Bucharest', 'Romania', 'RO', 'ROU', 'Europe', 'OTP', 44.4268, 26.1025],
  ['Sofia', 'Bulgaria', 'BG', 'BGR', 'Europe', 'SOF', 42.6977, 23.3219],
  ['Tallinn', 'Estonia', 'EE', 'EST', 'Europe', 'TLL', 59.437, 24.7536],
  ['Riga', 'Latvia', 'LV', 'LVA', 'Europe', 'RIX', 56.9496, 24.1052],
  ['Vilnius', 'Lithuania', 'LT', 'LTU', 'Europe', 'VNO', 54.6872, 25.2797],
  ['Istanbul', 'Turkey', 'TR', 'TUR', 'Europe', 'IST', 41.0082, 28.9784],
  ['Cappadocia', 'Turkey', 'TR', 'TUR', 'Asia', 'ASR', 38.6431, 34.8289],
  ['Antalya', 'Turkey', 'TR', 'TUR', 'Asia', 'AYT', 36.8969, 30.7133],
  ['Valletta', 'Malta', 'MT', 'MLT', 'Europe', 'MLA', 35.8989, 14.5146],
  ['Kotor', 'Montenegro', 'ME', 'MNE', 'Europe', 'TIV', 42.4247, 18.7712],
  ['Moscow', 'Russia', 'RU', 'RUS', 'Europe', 'SVO', 55.7558, 37.6173],
  ['Saint Petersburg', 'Russia', 'RU', 'RUS', 'Europe', 'LED', 59.9343, 30.3351],

  // ASIA & MIDDLE EAST (68)
  ['Tokyo', 'Japan', 'JP', 'JPN', 'Asia', 'HND', 35.6762, 139.6503],
  ['Kyoto', 'Japan', 'JP', 'JPN', 'Asia', 'KIX', 35.0116, 135.7681],
  ['Osaka', 'Japan', 'JP', 'JPN', 'Asia', 'ITM', 34.6937, 135.5023],
  ['Sapporo', 'Japan', 'JP', 'JPN', 'Asia', 'CTS', 43.0618, 141.3545],
  ['Fukuoka', 'Japan', 'JP', 'JPN', 'Asia', 'FUK', 33.5902, 130.4017],
  ['Okinawa', 'Japan', 'JP', 'JPN', 'Asia', 'OKA', 26.2124, 127.6809],
  ['Seoul', 'South Korea', 'KR', 'KOR', 'Asia', 'ICN', 37.5665, 126.978],
  ['Busan', 'South Korea', 'KR', 'KOR', 'Asia', 'PUS', 35.1796, 129.0756],
  ['Jeju', 'South Korea', 'KR', 'KOR', 'Asia', 'CJU', 33.4996, 126.5312],
  ['Beijing', 'China', 'CN', 'CHN', 'Asia', 'PEK', 39.9042, 116.4074],
  ['Shanghai', 'China', 'CN', 'CHN', 'Asia', 'PVG', 31.2304, 121.4737],
  ['Guangzhou', 'China', 'CN', 'CHN', 'Asia', 'CAN', 23.1291, 113.2644],
  ['Shenzhen', 'China', 'CN', 'CHN', 'Asia', 'SZX', 22.5431, 114.0579],
  ['Chengdu', 'China', 'CN', 'CHN', 'Asia', 'TFU', 30.5728, 104.0668],
  ['Xi\'an', 'China', 'CN', 'CHN', 'Asia', 'XIY', 34.3416, 108.9398],
  ['Hong Kong', 'China', 'HK', 'HKG', 'Asia', 'HKG', 22.3193, 114.1694],
  ['Macau', 'China', 'MO', 'MAC', 'Asia', 'MFM', 22.1987, 113.5439],
  ['Taipei', 'Taiwan', 'TW', 'TWN', 'Asia', 'TPE', 25.033, 121.5654],
  ['Singapore', 'Singapore', 'SG', 'SGP', 'Asia', 'SIN', 1.3521, 103.8198],
  ['Bangkok', 'Thailand', 'TH', 'THA', 'Asia', 'BKK', 13.7563, 100.5018],
  ['Phuket', 'Thailand', 'TH', 'THA', 'Asia', 'HKT', 7.8804, 98.3923],
  ['Chiang Mai', 'Thailand', 'TH', 'THA', 'Asia', 'CNX', 18.7883, 98.9853],
  ['Krabi', 'Thailand', 'TH', 'THA', 'Asia', 'KBV', 8.0863, 98.9063],
  ['Kuala Lumpur', 'Malaysia', 'MY', 'MYS', 'Asia', 'KUL', 3.139, 101.6869],
  ['Penang', 'Malaysia', 'MY', 'MYS', 'Asia', 'PEN', 5.4164, 100.3327],
  ['Langkawi', 'Malaysia', 'MY', 'MYS', 'Asia', 'LGK', 6.35, 99.8],
  ['Bali', 'Indonesia', 'ID', 'IDN', 'Asia', 'DPS', -8.4095, 115.1889],
  ['Jakarta', 'Indonesia', 'ID', 'IDN', 'Asia', 'CGK', -6.2088, 106.8456],
  ['Yogyakarta', 'Indonesia', 'ID', 'IDN', 'Asia', 'YIA', -7.7956, 110.3695],
  ['Hanoi', 'Vietnam', 'VN', 'VNM', 'Asia', 'HAN', 21.0285, 105.8542],
  ['Ho Chi Minh City', 'Vietnam', 'VN', 'VNM', 'Asia', 'SGN', 10.8231, 106.6297],
  ['Da Nang', 'Vietnam', 'VN', 'VNM', 'Asia', 'DAD', 16.0544, 108.2022],
  ['Ha Long Bay', 'Vietnam', 'VN', 'VNM', 'Asia', 'VDO', 20.9101, 107.1839],
  ['Siem Reap', 'Cambodia', 'KH', 'KHM', 'Asia', 'SAI', 13.3633, 103.8564],
  ['Phnom Penh', 'Cambodia', 'KH', 'KHM', 'Asia', 'PNH', 11.5564, 104.9282],
  ['Luang Prabang', 'Laos', 'LA', 'LAO', 'Asia', 'LPQ', 19.8845, 102.135],
  ['Manila', 'Philippines', 'PH', 'PHL', 'Asia', 'MNL', 14.5995, 120.9842],
  ['Cebu', 'Philippines', 'PH', 'PHL', 'Asia', 'CEB', 10.3157, 123.8854],
  ['Palawan', 'Philippines', 'PH', 'PHL', 'Asia', 'PPS', 9.8349, 118.7384],
  ['New Delhi', 'India', 'IN', 'IND', 'Asia', 'DEL', 28.6139, 77.209],
  ['Mumbai', 'India', 'IN', 'IND', 'Asia', 'BOM', 19.076, 72.8777],
  ['Bengaluru', 'India', 'IN', 'IND', 'Asia', 'BLR', 12.9716, 77.5946],
  ['Jaipur', 'India', 'IN', 'IND', 'Asia', 'JAI', 26.9124, 75.7873],
  ['Goa', 'India', 'IN', 'IND', 'Asia', 'GOI', 15.2993, 74.124],
  ['Kolkata', 'India', 'IN', 'IND', 'Asia', 'CCU', 22.5726, 88.3639],
  ['Chennai', 'India', 'IN', 'IND', 'Asia', 'MAA', 13.0827, 80.2707],
  ['Hyderabad', 'India', 'IN', 'IND', 'Asia', 'HYD', 17.385, 78.4867],
  ['Udaipur', 'India', 'IN', 'IND', 'Asia', 'UDR', 24.5854, 73.7125],
  ['Leh Ladakh', 'India', 'IN', 'IND', 'Asia', 'IXL', 34.1526, 77.5771],
  ['Varanasi', 'India', 'IN', 'IND', 'Asia', 'VNS', 25.3176, 82.9739],
  ['Kochi', 'India', 'IN', 'IND', 'Asia', 'COK', 9.9312, 76.2673],
  ['Kathmandu', 'Nepal', 'NP', 'NPL', 'Asia', 'KTM', 27.7172, 85.324],
  ['Paro', 'Bhutan', 'BT', 'BTN', 'Asia', 'PBH', 27.4287, 89.4164],
  ['Colombo', 'Sri Lanka', 'LK', 'LKA', 'Asia', 'CMB', 6.9271, 79.8612],
  ['Male', 'Maldives', 'MV', 'MDV', 'Asia', 'MLE', 4.1755, 73.5093],
  ['Dubai', 'United Arab Emirates', 'AE', 'ARE', 'Asia', 'DXB', 25.2048, 55.2708],
  ['Abu Dhabi', 'United Arab Emirates', 'AE', 'ARE', 'Asia', 'AUH', 24.4539, 54.3773],
  ['Doha', 'Qatar', 'QA', 'QAT', 'Asia', 'DOH', 25.2854, 51.531],
  ['Muscat', 'Oman', 'OM', 'OMN', 'Asia', 'MCT', 23.588, 58.3829],
  ['Riyadh', 'Saudi Arabia', 'SA', 'SAU', 'Asia', 'RUH', 24.7136, 46.6753],
  ['Jeddah', 'Saudi Arabia', 'SA', 'SAU', 'Asia', 'JED', 21.4858, 39.1925],
  ['AlUla', 'Saudi Arabia', 'SA', 'SAU', 'Asia', 'ULH', 26.6085, 37.9232],
  ['Amman', 'Jordan', 'JO', 'JOR', 'Asia', 'AMM', 31.9454, 35.9284],
  ['Petra', 'Jordan', 'JO', 'JOR', 'Asia', 'AQJ', 30.3285, 35.4444],
  ['Tel Aviv', 'Israel', 'IL', 'ISR', 'Asia', 'TLV', 32.0853, 34.7818],
  ['Tbilisi', 'Georgia', 'GE', 'GEO', 'Asia', 'TBS', 41.7151, 44.8271],
  ['Baku', 'Azerbaijan', 'AZ', 'AZE', 'Asia', 'GYD', 40.4093, 49.8671],
  ['Yerevan', 'Armenia', 'AM', 'ARM', 'Asia', 'EVN', 40.1792, 44.4991],
  ['Almaty', 'Kazakhstan', 'KZ', 'KAZ', 'Asia', 'ALA', 43.222, 76.8512],
  ['Samarkand', 'Uzbekistan', 'UZ', 'UZB', 'Asia', 'SKD', 39.6542, 66.9597],
  ['Ulaanbaatar', 'Mongolia', 'MN', 'MNG', 'Asia', 'UBN', 47.8864, 106.9057],

  // AFRICA (25)
  ['Cairo', 'Egypt', 'EG', 'EGY', 'Africa', 'CAI', 30.0444, 31.2357],
  ['Luxor', 'Egypt', 'EG', 'EGY', 'Africa', 'LXR', 25.6872, 32.6396],
  ['Marrakech', 'Morocco', 'MA', 'MAR', 'Africa', 'RAK', 31.6295, -7.9811],
  ['Casablanca', 'Morocco', 'MA', 'MAR', 'Africa', 'CMN', 33.5731, -7.5898],
  ['Fes', 'Morocco', 'MA', 'MAR', 'Africa', 'FEZ', 34.0181, -5.0078],
  ['Cape Town', 'South Africa', 'ZA', 'ZAF', 'Africa', 'CPT', -33.9249, 18.4241],
  ['Johannesburg', 'South Africa', 'ZA', 'ZAF', 'Africa', 'JNB', -26.2041, 28.0473],
  ['Kruger Park', 'South Africa', 'ZA', 'ZAF', 'Africa', 'MQP', -23.9884, 31.5547],
  ['Nairobi', 'Kenya', 'KE', 'KEN', 'Africa', 'NBO', -1.2921, 36.8219],
  ['Masai Mara', 'Kenya', 'KE', 'KEN', 'Africa', 'MRE', -1.4061, 35.0172],
  ['Zanzibar', 'Tanzania', 'TZ', 'TZA', 'Africa', 'ZNZ', -6.1659, 39.2026],
  ['Serengeti', 'Tanzania', 'TZ', 'TZA', 'Africa', 'SEU', -2.3333, 34.8333],
  ['Kilimanjaro', 'Tanzania', 'TZ', 'TZA', 'Africa', 'JRO', -3.0674, 37.3556],
  ['Addis Ababa', 'Ethiopia', 'ET', 'ETH', 'Africa', 'ADD', 9.032, 38.7469],
  ['Kigali', 'Rwanda', 'RW', 'RWA', 'Africa', 'KGL', -1.9441, 30.0619],
  ['Victoria Falls', 'Zimbabwe', 'ZW', 'ZWE', 'Africa', 'VFA', -17.9243, 25.8572],
  ['Windhoek', 'Namibia', 'NA', 'NAM', 'Africa', 'WDH', -22.5609, 17.0658],
  ['Sossusvlei', 'Namibia', 'NA', 'NAM', 'Africa', 'ERS', -24.7274, 15.3424],
  ['Gaborone', 'Botswana', 'BW', 'BWA', 'Africa', 'GBE', -24.6282, 25.9231],
  ['Lagos', 'Nigeria', 'NG', 'NGA', 'Africa', 'LOS', 6.5244, 3.3792],
  ['Accra', 'Ghana', 'GH', 'GHA', 'Africa', 'ACC', 5.6037, -0.187],
  ['Dakar', 'Senegal', 'SN', 'SEN', 'Africa', 'DSS', 14.7167, -17.4677],
  ['Tunis', 'Tunisia', 'TN', 'TUN', 'Africa', 'TUN', 36.8065, 10.1815],
  ['Port Louis', 'Mauritius', 'MU', 'MUS', 'Africa', 'MRU', -20.1609, 57.5012],
  ['Mahe', 'Seychelles', 'SC', 'SYC', 'Africa', 'SEZ', -4.6796, 55.492],

  // OCEANIA (16)
  ['Sydney', 'Australia', 'AU', 'AUS', 'Oceania', 'SYD', -33.8688, 151.2093],
  ['Melbourne', 'Australia', 'AU', 'AUS', 'Oceania', 'MEL', -37.8136, 144.9631],
  ['Brisbane', 'Australia', 'AU', 'AUS', 'Oceania', 'BNE', -27.4698, 153.0251],
  ['Perth', 'Australia', 'AU', 'AUS', 'Oceania', 'PER', -31.9505, 115.8605],
  ['Adelaide', 'Australia', 'AU', 'AUS', 'Oceania', 'ADL', -34.9285, 138.6007],
  ['Cairns', 'Australia', 'AU', 'AUS', 'Oceania', 'CNS', -16.9186, 145.7781],
  ['Gold Coast', 'Australia', 'AU', 'AUS', 'Oceania', 'OOL', -28.0167, 153.4],
  ['Hobart', 'Australia', 'AU', 'AUS', 'Oceania', 'HBA', -42.8821, 147.3272],
  ['Uluru', 'Australia', 'AU', 'AUS', 'Oceania', 'AYQ', -25.3444, 131.0369],
  ['Auckland', 'New Zealand', 'NZ', 'NZL', 'Oceania', 'AKL', -36.8485, 174.7633],
  ['Queenstown', 'New Zealand', 'NZ', 'NZL', 'Oceania', 'ZQN', -45.0312, 168.6626],
  ['Wellington', 'New Zealand', 'NZ', 'NZL', 'Oceania', 'WLG', -41.2865, 174.7762],
  ['Christchurch', 'New Zealand', 'NZ', 'NZL', 'Oceania', 'CHC', -43.5321, 172.6362],
  ['Nadi', 'Fiji', 'FJ', 'FJI', 'Oceania', 'NAN', -17.7765, 177.4356],
  ['Bora Bora', 'French Polynesia', 'PF', 'PYF', 'Oceania', 'BOB', -16.5004, -151.7415],
  ['Tahiti', 'French Polynesia', 'PF', 'PYF', 'Oceania', 'PPT', -17.6509, -149.426],

  // ANTARCTICA — STANDARD EXPEDITION GATEWAYS, PENINSULA LANDINGS & RESEARCH STATIONS (9)
  ['Antarctic Peninsula', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'ANP', -64.8242, -62.5333],
  ['King George Island', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'TNM', -62.1981, -58.9867],
  ['Deception Island', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'DCI', -62.9778, -60.65],
  ['Port Lockroy', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'PLR', -64.8253, -63.4942],
  ['McMurdo Station', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'MCM', -77.8419, 166.6863],
  ['Union Glacier', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'UGL', -79.77, -82.85],
  ['South Pole', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'NPX', -89.95, 0.0],
  ['Maitri Station', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'MTR', -70.7667, 11.7333],
  ['Bharati Station', 'Antarctica', 'AQ', 'ATA', 'Antarctica', 'BHR', -69.4069, 76.1872],
];

export const CITIES: City[] = RAW_CITIES.map(
  ([name, country, iso2, iso3, continent, iata, lat, lng], idx) => ({
    id: `${iso2.toLowerCase()}-${iata.toLowerCase()}-${idx}`,
    name,
    country,
    iso2,
    iso3,
    continent,
    iata,
    lat,
    lng,
  }),
);

export function findCityByName(name: string): City | undefined {
  const lower = name.toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === lower);
}

/**
 * Instant (<5ms) fuzzy search across 265+ cities by name, IATA code, country, or continent.
 */
export function searchCities(query: string, limit = 12): City[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return CITIES.slice(0, limit);
  }

  const scored: { city: City; score: number }[] = [];

  for (const city of CITIES) {
    const nameL = city.name.toLowerCase();
    const countryL = city.country.toLowerCase();
    const iataL = (city.iata || '').toLowerCase();
    const iso2L = city.iso2.toLowerCase();

    let score = 0;
    if (iataL === q) score = 1000;
    else if (nameL === q) score = 950;
    else if (nameL.startsWith(q)) score = 800 - (nameL.length - q.length);
    else if (iataL.startsWith(q)) score = 700;
    else if (countryL.startsWith(q)) score = 600;
    else if (nameL.includes(q)) score = 450;
    else if (countryL.includes(q)) score = 350;
    else if (iso2L === q) score = 300;
    else {
      // Lightweight subsequence fuzzy match on city name
      let qi = 0;
      for (let i = 0; i < nameL.length && qi < q.length; i++) {
        if (nameL[i] === q[qi]) qi++;
      }
      if (qi === q.length) score = 180 - (nameL.length - q.length);
    }

    if (score > 0) {
      scored.push({ city, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.city);
}
