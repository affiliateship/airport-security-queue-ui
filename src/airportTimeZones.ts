const airportTimeZones: Record<string, string> = {
  AMS: "Europe/Amsterdam",
  ATL: "America/New_York",
  CDG: "Europe/Paris",
  DEN: "America/Denver",
  DFW: "America/Chicago",
  DXB: "Asia/Dubai",
  HND: "Asia/Tokyo",
  JFK: "America/New_York",
  LAX: "America/Los_Angeles",
  LHR: "Europe/London",
  MIA: "America/New_York",
  ORD: "America/Chicago",
  RDU: "America/New_York",
  SFO: "America/Los_Angeles",
  SIN: "Asia/Singapore",
  SYD: "Australia/Sydney"
};

export function getAirportTimeZone(airportCode: string) {
  return airportTimeZones[airportCode] ?? "UTC";
}

export function getHourInTimeZone(timestamp: number, timeZone: string) {
  const hour = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone
  })
    .formatToParts(timestamp)
    .find((part) => part.type === "hour")?.value;

  return Number(hour ?? 0);
}

export function formatAirportLocalTime(timestamp: number, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short"
  }).format(timestamp);
}
