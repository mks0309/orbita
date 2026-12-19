import { Trip, TransportMode } from '../types';
import { findCityByName } from './cities';

function makeStop(
  tripKey: string,
  idx: number,
  cityName: string,
  date: string,
  mode: TransportMode,
  caption: string,
) {
  const city = findCityByName(cityName);
  if (!city) {
    throw new Error(`Demo city not found: ${cityName}`);
  }
  return {
    id: `${tripKey}-stop-${idx}`,
    cityId: city.id,
    name: city.name,
    country: city.country,
    iso2: city.iso2,
    continent: city.continent,
    iata: city.iata,
    lat: city.lat,
    lng: city.lng,
    date,
    mode,
    caption,
  };
}

export const DEMO_TRIPS: Trip[] = [
  {
    id: 'demo-grand-odyssey-2026',
    name: 'Grand World Odyssey 2026',
    subtitle: '5 Continents · Transoceanic & Alpine Rail',
    createdAt: 1767225600000,
    stops: [
      makeStop('odyssey', 0, 'New York', '2026-04-02', 'flight', 'Midnight departure over Manhattan'),
      makeStop('odyssey', 1, 'London', '2026-04-03', 'flight', 'Golden hour along the Thames'),
      makeStop('odyssey', 2, 'Paris', '2026-04-07', 'train', 'Eurostar sprint to Gare du Nord'),
      makeStop('odyssey', 3, 'Zurich', '2026-04-11', 'train', 'Alpine panoramas by rail'),
      makeStop('odyssey', 4, 'Rome', '2026-04-15', 'train', 'Espresso & sunset over Trastevere'),
      makeStop('odyssey', 5, 'Dubai', '2026-04-20', 'flight', 'Desert dunes & skyline lights'),
      makeStop('odyssey', 6, 'New Delhi', '2026-04-24', 'flight', 'Monuments, spice markets & warmth'),
      makeStop('odyssey', 7, 'Tokyo', '2026-05-01', 'flight', 'Neon rain in Shibuya & Shinjuku'),
      makeStop('odyssey', 8, 'Sydney', '2026-05-09', 'flight', 'Harbour sails at twilight'),
      makeStop('odyssey', 9, 'San Francisco', '2026-05-16', 'flight', 'Pacific crossing home under the fog'),
    ],
  },
  {
    id: 'demo-european-summer-rail',
    name: 'European Summer Rail',
    subtitle: '10 Iconic Cities · High-Speed Rail & Sea',
    createdAt: 1769904000000,
    stops: [
      makeStop('eurorail', 0, 'London', '2026-07-01', 'train', 'St. Pancras morning coffee'),
      makeStop('eurorail', 1, 'Paris', '2026-07-03', 'train', 'Midnight walks along the Seine'),
      makeStop('eurorail', 2, 'Amsterdam', '2026-07-06', 'train', 'Canal cycling at dusk'),
      makeStop('eurorail', 3, 'Berlin', '2026-07-10', 'train', 'Galleries & rooftop sunsets'),
      makeStop('eurorail', 4, 'Prague', '2026-07-14', 'train', 'Cobblestones & Charles Bridge dawn'),
      makeStop('eurorail', 5, 'Vienna', '2026-07-17', 'train', 'Classical concerts & grand cafes'),
      makeStop('eurorail', 6, 'Venice', '2026-07-21', 'train', 'Overnight sleeper into the lagoon'),
      makeStop('eurorail', 7, 'Florence', '2026-07-24', 'road', 'Tuscan cypress hills drive'),
      makeStop('eurorail', 8, 'Rome', '2026-07-27', 'train', 'Eternal City summer nights'),
      makeStop('eurorail', 9, 'Barcelona', '2026-07-31', 'sea', 'Overnight Mediterranean ferry'),
    ],
  },
  {
    id: 'demo-pacific-nordic-circuit',
    name: 'Pacific & Nordic Circuit',
    subtitle: 'Arctic Light to Southern Fjords',
    createdAt: 1772323200000,
    stops: [
      makeStop('pacnord', 0, 'Reykjavik', '2026-09-04', 'flight', 'Aurora ribbons over basalt shores'),
      makeStop('pacnord', 1, 'Oslo', '2026-09-08', 'flight', 'Fjord saunas & Nordic design'),
      makeStop('pacnord', 2, 'Stockholm', '2026-09-12', 'train', 'Archipelago ferry hopping'),
      makeStop('pacnord', 3, 'Singapore', '2026-09-17', 'flight', 'Cloud Forest & hawker midnight feast'),
      makeStop('pacnord', 4, 'Kyoto', '2026-09-22', 'flight', 'Cedar shrines & autumn lanterns'),
      makeStop('pacnord', 5, 'Tokyo', '2026-09-26', 'train', 'Shinkansen past Mount Fuji'),
      makeStop('pacnord', 6, 'Auckland', '2026-10-01', 'flight', 'Harbour bridges & volcanic cones'),
      makeStop('pacnord', 7, 'Queenstown', '2026-10-05', 'road', 'Southern Alps lakeside highway'),
      makeStop('pacnord', 8, 'Honolulu', '2026-10-10', 'flight', 'Trade winds & Waikiki surf'),
      makeStop('pacnord', 9, 'Vancouver', '2026-10-15', 'flight', 'Pacific mist & cedar trails'),
    ],
  },
  {
    id: 'demo-antarctica-expedition',
    name: 'Antarctica Polar Expedition',
    subtitle: 'Drake Passage Sea Voyage & South Pole Flight',
    createdAt: 1774915200000,
    stops: [
      makeStop('antarctica', 0, 'Buenos Aires', '2026-12-01', 'flight', 'Tango & final polar gear check'),
      makeStop('antarctica', 1, 'Ushuaia', '2026-12-03', 'flight', 'End of the World — boarding the expedition vessel'),
      makeStop('antarctica', 2, 'King George Island', '2026-12-05', 'sea', 'Crossing the legendary Drake Passage'),
      makeStop('antarctica', 3, 'Deception Island', '2026-12-07', 'sea', 'Sailing into a flooded volcanic caldera'),
      makeStop('antarctica', 4, 'Port Lockroy', '2026-12-09', 'sea', 'Postcards from the Penguin Post Office'),
      makeStop('antarctica', 5, 'Antarctic Peninsula', '2026-12-11', 'sea', 'Zodiac landings among towering icebergs & whales'),
      makeStop('antarctica', 6, 'Union Glacier', '2026-12-14', 'flight', 'Blue-ice runway deep in the Ellsworth Mountains'),
      makeStop('antarctica', 7, 'South Pole', '2026-12-16', 'flight', 'Standing at 90° South — ceremonial pole'),
      makeStop('antarctica', 8, 'Punta Arenas', '2026-12-18', 'flight', 'Return flight across the Southern Ocean to Patagonia'),
    ],
  },
];
