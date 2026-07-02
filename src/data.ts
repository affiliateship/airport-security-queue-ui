export type Airport = {
  code: string;
  name: string;
  city: string;
  country: string;
  region: "United States" | "International";
  timeZoneId?: string;
  tsaPrecheckAvailable?: boolean;
  terminals: string[];
  baselineWait: number;
  annualPassengers: number;
  worldPassengerRank: number | null;
  dataYear: number;
  dataSourceName: string;
  dataSourceUrl: string;
  trafficProfile: "Regional" | "Large" | "Major hub" | "Mega hub";
};

export const airports: Airport[] = [
  {
    code: "ATL",
    name: "Hartsfield-Jackson Atlanta International",
    city: "Atlanta",
    country: "United States",
    region: "United States",
    terminals: ["Domestic North", "Domestic South", "International"],
    baselineWait: 23,
    annualPassengers: 108067766,
    worldPassengerRank: 1,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Mega hub"
  },
  {
    code: "LAX",
    name: "Los Angeles International",
    city: "Los Angeles",
    country: "United States",
    region: "United States",
    terminals: ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "TBIT"],
    baselineWait: 22,
    annualPassengers: 76588028,
    worldPassengerRank: 11,
    dataYear: 2024,
    dataSourceName: "Los Angeles World Airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/Los_Angeles_International_Airport#Traffic_and_statistics",
    trafficProfile: "Major hub"
  },
  {
    code: "JFK",
    name: "John F. Kennedy International",
    city: "New York",
    country: "United States",
    region: "United States",
    terminals: ["T1", "T4", "T5", "T7", "T8"],
    baselineWait: 24,
    annualPassengers: 63265984,
    worldPassengerRank: 19,
    dataYear: 2024,
    dataSourceName: "Port Authority statistics",
    dataSourceUrl: "https://www.panynj.gov/airports/en/statistics-general-info.html",
    trafficProfile: "Major hub"
  },
  {
    code: "ORD",
    name: "Chicago O'Hare International",
    city: "Chicago",
    country: "United States",
    region: "United States",
    terminals: ["T1", "T2", "T3", "T5"],
    baselineWait: 22,
    annualPassengers: 80043050,
    worldPassengerRank: 8,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Major hub"
  },
  {
    code: "DFW",
    name: "Dallas Fort Worth International",
    city: "Dallas-Fort Worth",
    country: "United States",
    region: "United States",
    terminals: ["A", "B", "C", "D", "E"],
    baselineWait: 20,
    annualPassengers: 87817864,
    worldPassengerRank: 3,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Mega hub"
  },
  {
    code: "DEN",
    name: "Denver International",
    city: "Denver",
    country: "United States",
    region: "United States",
    terminals: ["North", "South", "Bridge"],
    baselineWait: 21,
    annualPassengers: 82358744,
    worldPassengerRank: 6,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Major hub"
  },
  {
    code: "SFO",
    name: "San Francisco International",
    city: "San Francisco",
    country: "United States",
    region: "United States",
    terminals: ["T1", "T2", "T3", "International"],
    baselineWait: 18,
    annualPassengers: 52197000,
    worldPassengerRank: 36,
    dataYear: 2024,
    dataSourceName: "SFO traffic statistics",
    dataSourceUrl: "https://www.flysfo.com/about/media/facts-statistics/air-traffic-statistics",
    trafficProfile: "Large"
  },
  {
    code: "MIA",
    name: "Miami International",
    city: "Miami",
    country: "United States",
    region: "United States",
    terminals: ["North", "Central", "South"],
    baselineWait: 23,
    annualPassengers: 55926566,
    worldPassengerRank: 27,
    dataYear: 2024,
    dataSourceName: "MIA airport statistics",
    dataSourceUrl: "https://en.wikipedia.org/wiki/Miami_International_Airport#Statistics",
    trafficProfile: "Large"
  },
  {
    code: "RDU",
    name: "Raleigh-Durham International",
    city: "Raleigh-Durham",
    country: "United States",
    region: "United States",
    terminals: ["Terminal 1", "Terminal 2"],
    baselineWait: 14,
    annualPassengers: 15500000,
    worldPassengerRank: null,
    dataYear: 2024,
    dataSourceName: "RDU Airport Authority",
    dataSourceUrl: "https://www.rdu.com/rdu-ends-2024-with-record-passenger-traffic/",
    trafficProfile: "Regional"
  },
  {
    code: "LHR",
    name: "Heathrow",
    city: "London",
    country: "United Kingdom",
    region: "International",
    terminals: ["T2", "T3", "T4", "T5"],
    baselineWait: 25,
    annualPassengers: 83884572,
    worldPassengerRank: 5,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Mega hub"
  },
  {
    code: "CDG",
    name: "Charles de Gaulle",
    city: "Paris",
    country: "France",
    region: "International",
    terminals: ["T1", "T2", "T3"],
    baselineWait: 24,
    annualPassengers: 70290260,
    worldPassengerRank: 14,
    dataYear: 2024,
    dataSourceName: "ACI 2024 international traffic",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_international_passenger_traffic#2024_statistics",
    trafficProfile: "Major hub"
  },
  {
    code: "DXB",
    name: "Dubai International",
    city: "Dubai",
    country: "United Arab Emirates",
    region: "International",
    terminals: ["T1", "T2", "T3"],
    baselineWait: 20,
    annualPassengers: 92331506,
    worldPassengerRank: 2,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Mega hub"
  },
  {
    code: "HND",
    name: "Tokyo Haneda",
    city: "Tokyo",
    country: "Japan",
    region: "International",
    terminals: ["T1", "T2", "T3"],
    baselineWait: 17,
    annualPassengers: 85900167,
    worldPassengerRank: 4,
    dataYear: 2024,
    dataSourceName: "ACI 2024 busiest airports",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics",
    trafficProfile: "Mega hub"
  },
  {
    code: "SIN",
    name: "Singapore Changi",
    city: "Singapore",
    country: "Singapore",
    region: "International",
    terminals: ["T1", "T2", "T3", "T4"],
    baselineWait: 15,
    annualPassengers: 67650000,
    worldPassengerRank: 15,
    dataYear: 2024,
    dataSourceName: "Changi Airport Group",
    dataSourceUrl: "https://en.wikipedia.org/wiki/Changi_Airport#Operations",
    trafficProfile: "Major hub"
  },
  {
    code: "AMS",
    name: "Amsterdam Schiphol",
    city: "Amsterdam",
    country: "Netherlands",
    region: "International",
    terminals: ["Departures 1", "Departures 2", "Departures 3"],
    baselineWait: 24,
    annualPassengers: 66828759,
    worldPassengerRank: 17,
    dataYear: 2024,
    dataSourceName: "ACI 2024 international traffic",
    dataSourceUrl: "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_international_passenger_traffic#2024_statistics",
    trafficProfile: "Major hub"
  },
  {
    code: "SYD",
    name: "Sydney Kingsford Smith",
    city: "Sydney",
    country: "Australia",
    region: "International",
    terminals: ["T1", "T2", "T3"],
    baselineWait: 17,
    annualPassengers: 41390000,
    worldPassengerRank: null,
    dataYear: 2024,
    dataSourceName: "Sydney Airport traffic data",
    dataSourceUrl: "https://en.wikipedia.org/wiki/Sydney_Airport#Traffic_and_statistics",
    trafficProfile: "Large"
  }
];
