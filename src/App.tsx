import {
  BadgeInfo,
  CalendarDays,
  Clock3,
  Database,
  ExternalLink,
  History,
  Hourglass,
  Minus,
  Plane,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  UsersRound,
  X
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { airports } from "./data";

const profileAdjustments = { Regional: -4, Large: 0, "Major hub": 5, "Mega hub": 8 };
const reportStorageKey = "airport-security-user-wait-reports";
const reportExpirationMs = 1000 * 60 * 60 * 4;
const submissionCooldownMs = 1000 * 60 * 5;
const worldRankingSourceUrl =
  "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics";

type UserWaitReport = {
  airportCode: string;
  terminal: string;
  minutes: number;
  createdAt: number;
};

type EstimateView = "historical" | "user";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getTimeBandMultiplier(hour: number) {
  if ((hour >= 5 && hour <= 8) || (hour >= 16 && hour <= 19)) return 1.25;
  if (hour >= 10 && hour <= 14) return 0.9;
  if (hour >= 22 || hour <= 4) return 0.72;
  return 1;
}

function getActiveReports(reports: UserWaitReport[]) {
  const expirationCutoff = Date.now() - reportExpirationMs;
  return reports.filter((report) => report.createdAt >= expirationCutoff);
}

function formatReportTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit"
  }).format(timestamp);
}

function getReportExpiresIn(timestamp: number) {
  const remainingMinutes = Math.max(0, Math.ceil((timestamp + reportExpirationMs - Date.now()) / 60000));
  if (remainingMinutes >= 60) {
    const hours = Math.floor(remainingMinutes / 60);
    const minutes = remainingMinutes % 60;
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${remainingMinutes}m`;
}

function formatElapsedTime(timestamp: number, now: number) {
  const elapsedMinutes = Math.max(0, Math.floor((now - timestamp) / 60000));
  if (elapsedMinutes < 1) return "just now";
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  return `${elapsedHours}h ago`;
}

export function App() {
  const [now, setNow] = useState(() => Date.now());
  const [estimateUpdatedAt, setEstimateUpdatedAt] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [airportCode, setAirportCode] = useState("JFK");
  const [selectedTerminal, setSelectedTerminal] = useState("T1");
  const [isAirportPickerOpen, setIsAirportPickerOpen] = useState(false);
  const [isTerminalPickerOpen, setIsTerminalPickerOpen] = useState(false);
  const [terminalQuery, setTerminalQuery] = useState("");
  const [reportMinutes, setReportMinutes] = useState("");
  const [reportError, setReportError] = useState("");
  const [estimateView, setEstimateView] = useState<EstimateView>("historical");
  const [userReports, setUserReports] = useState<UserWaitReport[]>(() => {
    try {
      const storedReports = window.localStorage.getItem(reportStorageKey);
      return storedReports ? getActiveReports(JSON.parse(storedReports) as UserWaitReport[]) : [];
    } catch {
      return [];
    }
  });
  const arrivalHour = new Date(now).getHours();

  const selectedAirport = airports.find((airport) => airport.code === airportCode) ?? airports[0];

  const filteredAirports = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return airports;
    return airports.filter((airport) =>
      [airport.code, airport.name, airport.city, airport.country].join(" ").toLowerCase().includes(normalized)
    );
  }, [query]);

  const filteredTerminals = useMemo(() => {
    const normalized = terminalQuery.trim().toLowerCase();
    if (!normalized) return selectedAirport.terminals;
    return selectedAirport.terminals.filter((terminal) => terminal.toLowerCase().includes(normalized));
  }, [selectedAirport.terminals, terminalQuery]);

  const estimate = useMemo(() => {
    const averageDailyPassengers = selectedAirport.annualPassengers / 365;
    const annualTrafficLoad = clamp((averageDailyPassengers / 300000) * 100, 12, 100);
    const passengerPressure = Math.max(0, averageDailyPassengers - 45000) / 23000;
    const terminalIndex = Math.max(0, selectedAirport.terminals.indexOf(selectedTerminal));
    const terminalAdjustment =
      selectedAirport.terminals.length > 1 ? (terminalIndex / (selectedAirport.terminals.length - 1)) * 4 - 2 : 0;
    const raw =
      (selectedAirport.baselineWait +
        annualTrafficLoad * 0.08 +
        passengerPressure +
        profileAdjustments[selectedAirport.trafficProfile] +
        terminalAdjustment) *
      getTimeBandMultiplier(arrivalHour);
    const minutes = Math.round(clamp(raw, 4, 95));
    const confidence = clamp(
      92 -
        Math.abs(annualTrafficLoad - 60) * 0.18 -
        (selectedAirport.trafficProfile === "Mega hub" ? 5 : 0),
      58,
      94
    );

    return {
      minutes,
      low: Math.max(3, minutes - 7),
      high: minutes + 9,
      confidence: Math.round(confidence)
    };
  }, [arrivalHour, selectedAirport, selectedTerminal]);


  const matchingUserReports = useMemo(() => {
    return userReports
      .filter(
        (report) =>
          report.airportCode === selectedAirport.code &&
          report.terminal === selectedTerminal
      )
      .slice(0, 8);
  }, [selectedAirport.code, selectedTerminal, userReports]);

  const latestSubmissionAt = matchingUserReports[0]?.createdAt ?? 0;
  const submissionCooldownRemaining = Math.max(0, latestSubmissionAt + submissionCooldownMs - now);
  const submissionCooldownMinutes = Math.ceil(submissionCooldownRemaining / 60000);

  const userEstimate = useMemo(() => {
    if (matchingUserReports.length === 0) return null;
    const totalMinutes = matchingUserReports.reduce((sum, report) => sum + report.minutes, 0);
    const minutes = Math.round(totalMinutes / matchingUserReports.length);

    return {
      minutes,
      low: Math.max(1, minutes - 5),
      high: minutes + 6,
      count: matchingUserReports.length
    };
  }, [matchingUserReports]);

  useEffect(() => {
    setEstimateView(userEstimate ? "user" : "historical");
  }, [airportCode, selectedTerminal, userEstimate]);

  const activeEstimateView: EstimateView = userEstimate ? estimateView : "historical";

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setEstimateUpdatedAt(Date.now());
  }, [airportCode, arrivalHour, selectedTerminal]);

  useEffect(() => {
    if (!isAirportPickerOpen && !isTerminalPickerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsAirportPickerOpen(false);
        setIsTerminalPickerOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAirportPickerOpen, isTerminalPickerOpen]);

  useEffect(() => {
    const activeReports = getActiveReports(userReports);
    if (activeReports.length !== userReports.length) {
      setUserReports(activeReports);
      return;
    }
    window.localStorage.setItem(reportStorageKey, JSON.stringify(activeReports));
  }, [userReports]);

  function selectAirport(code: string) {
    const nextAirport = airports.find((airport) => airport.code === code);
    setAirportCode(code);
    setSelectedTerminal(nextAirport?.terminals[0] ?? "");
    setQuery("");
    setTerminalQuery("");
    setReportError("");
    setIsAirportPickerOpen(false);
    setIsTerminalPickerOpen(false);
  }

  function submitUserReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const latestMatchingReport = userReports.find(
      (report) => report.airportCode === selectedAirport.code && report.terminal === selectedTerminal
    );
    const cooldownRemaining = latestMatchingReport
      ? latestMatchingReport.createdAt + submissionCooldownMs - Date.now()
      : 0;

    if (cooldownRemaining > 0) {
      setReportError(`Wait ${Math.ceil(cooldownRemaining / 60000)} more minute${cooldownRemaining > 60000 ? "s" : ""} before submitting again.`);
      return;
    }

    const minutes = Number(reportMinutes);
    if (!reportMinutes.trim()) {
      setReportError("Enter the current wait time.");
      return;
    }
    if (!Number.isFinite(minutes) || !Number.isInteger(minutes)) {
      setReportError("Enter a whole number of minutes.");
      return;
    }
    if (minutes < 1 || minutes > 120) {
      setReportError("Wait time must be between 1 and 120 minutes.");
      return;
    }

    setUserReports((reports) => [
      {
        airportCode: selectedAirport.code,
        terminal: selectedTerminal,
        minutes: Math.round(clamp(minutes, 1, 120)),
        createdAt: Date.now()
      },
      ...reports
    ]);
    setReportMinutes("");
    setReportError("");
  }

  function adjustReportMinutes(delta: number) {
    const currentMinutes = Number(reportMinutes) || 0;
    setReportMinutes(String(Math.round(clamp(currentMinutes + delta, 1, 120))));
    setReportError("");
  }

  return (
    <main className="app-shell">
      <section className="intro">
        <div className="eyebrow">
          <ShieldCheck size={18} />
          Airport security wait time estimator ✈️
        </div>
        <h1>Check before you join the line</h1>
        <p>Search an airport to estimate the security wait time from sourced traffic data and user data.</p>
      </section>

      <section className="estimator-flow" aria-label="Airport security wait estimator">
        <div className="search-panel">
          <button
            className="search-field"
            type="button"
            onClick={() => {
              setQuery("");
              setIsTerminalPickerOpen(false);
              setIsAirportPickerOpen(true);
            }}
            aria-haspopup="dialog"
          >
            <Search size={18} />
            <span className="search-field-copy">
              <strong>{selectedAirport.code} · {selectedAirport.name}</strong>
              <small>{selectedAirport.city}, {selectedAirport.country}</small>
            </span>
          </button>
        </div>

        <div className="terminal-tuner">
          <button
            className="terminal-field"
            type="button"
            onClick={() => {
              setTerminalQuery("");
              setIsAirportPickerOpen(false);
              setIsTerminalPickerOpen(true);
            }}
            aria-haspopup="dialog"
          >
            <span className="terminal-label">
              Terminal
            </span>
            <strong>{selectedTerminal}</strong>
          </button>
        </div>

        <div className="estimate-switch" role="tablist" aria-label="Estimate source">
          <button
            type="button"
            role="tab"
            aria-selected={activeEstimateView === "historical"}
            onClick={() => setEstimateView("historical")}
          >
            Historical data
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeEstimateView === "user"}
            disabled={!userEstimate}
            onClick={() => setEstimateView("user")}
          >
            Traveler Reports
          </button>
        </div>

        <div className="estimate-grid" aria-live="polite">
          {activeEstimateView === "historical" ? (
            <div className="estimate-panel historical-estimate" role="tabpanel">
              <span className="estimate-history" aria-hidden="true">
                <History size={38} />
              </span>
              <span className="panel-label">Historical estimate</span>
              <strong>{estimate.minutes} min</strong>
              <span className="estimate-location">
                {selectedAirport.code} · Terminal {selectedTerminal}
              </span>
              <span className="estimate-range">
                {estimate.low}-{estimate.high} min range · {estimate.confidence}% confidence
              </span>
              <p className="estimate-note">Based on historical passenger traffic and airport profile data.</p>
              <span className="estimate-age" aria-live="off">
                <Clock3 size={15} />
                Updated {formatElapsedTime(estimateUpdatedAt, now)}
              </span>
            </div>
          ) : (
            <div className="estimate-panel user-estimate" role="tabpanel">
              <span className="estimate-hourglass" aria-hidden="true">
                <Hourglass size={34} />
                <span className="hourglass-sand">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="panel-label">User data estimate</span>
              <strong>{userEstimate ? `${userEstimate.minutes} min` : "--"}</strong>
              <span className="estimate-location">
                {selectedAirport.code} · Terminal {selectedTerminal}
              </span>
              <span className="estimate-range">
                {userEstimate
                  ? `${userEstimate.low}-${userEstimate.high} min range · ${userEstimate.count} recent report${
                      userEstimate.count === 1 ? "" : "s"
                    }`
                  : "Add a report to calculate this estimate"}
              </span>
              <p className="estimate-note">Based on traveler-submitted wait times from the last 4 hours.</p>
              <span className="estimate-age" aria-live="off">
                <Clock3 size={15} />
                {matchingUserReports[0]
                  ? `Latest report ${formatElapsedTime(matchingUserReports[0].createdAt, now)}`
                  : "Waiting for a current report"}
              </span>
            </div>
          )}
        </div>

        <form className="report-panel" onSubmit={submitUserReport} noValidate>
          <label>
            <span>Report current wait</span>
            <div className="time-stepper">
              <button
                type="button"
                aria-label="Decrease reported wait time"
                onClick={() => adjustReportMinutes(-5)}
              >
                <Minus size={18} />
              </button>
              <div className="time-stepper-value">
                <input
                  type="number"
                  min="1"
                  max="120"
                  inputMode="numeric"
                  value={reportMinutes}
                  onChange={(event) => {
                    setReportMinutes(event.target.value);
                    if (reportError) setReportError("");
                  }}
                  placeholder="0"
                  aria-label="Reported wait time in minutes"
                  aria-invalid={Boolean(reportError)}
                  aria-describedby={
                    reportError
                      ? "report-time-error"
                      : submissionCooldownRemaining > 0
                        ? "report-cooldown"
                        : undefined
                  }
                />
                <small>min</small>
              </div>
              <button
                type="button"
                aria-label="Increase reported wait time"
                onClick={() => adjustReportMinutes(5)}
              >
                <Plus size={18} />
              </button>
            </div>
            {reportError && (
              <span className="field-error" id="report-time-error" role="alert">
                {reportError}
              </span>
            )}
            {!reportError && submissionCooldownRemaining > 0 && (
              <span className="cooldown-note" id="report-cooldown" aria-live="polite">
                Another report for this terminal can be submitted in {submissionCooldownMinutes}m.
              </span>
            )}
          </label>
          <button type="submit" disabled={submissionCooldownRemaining > 0}>
            {submissionCooldownRemaining > 0 ? `Submit in ${submissionCooldownMinutes}m` : "Add Wait Time"}
          </button>
        </form>

        {matchingUserReports.length > 0 && (
          <div className="report-list" aria-label="Active user reports">
            <div className="report-list-heading">
              <span className="report-list-title">Active reports</span>
              <small>Reports expire after 4 hours.</small>
            </div>
            <div className="report-list-items">
              {matchingUserReports.map((report) => (
                <div className="report-row" key={`${report.airportCode}-${report.terminal}-${report.createdAt}`}>
                  <strong>{report.minutes} min</strong>
                  <span>
                    Reported {formatReportTimestamp(report.createdAt)} · expires in {getReportExpiresIn(report.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="details-panel">
          <div className="airport-heading">
            <div>
              <span className="region">{selectedAirport.region}</span>
              <h2>{selectedAirport.name}</h2>
              <p>
                {selectedAirport.city}, {selectedAirport.country}
              </p>
            </div>
            <div className="code-badge">{selectedAirport.code}</div>
          </div>

          <div className="signals-grid" aria-label="Airport data signals">
            <div>
              <Plane size={18} />
              <span>Annual passengers</span>
              <strong>{(selectedAirport.annualPassengers / 1000000).toFixed(1)}M</strong>
            </div>
            <div>
              <UsersRound size={18} />
              <span>Average daily</span>
              <strong>{Math.round(selectedAirport.annualPassengers / 365 / 1000)}k</strong>
            </div>
            <div>
              <Database size={18} />
              <span>Traffic profile</span>
              <strong>{selectedAirport.trafficProfile}</strong>
            </div>
            <div>
              <CalendarDays size={18} />
              <span>Data year</span>
              <strong>{selectedAirport.dataYear}</strong>
            </div>
          </div>

          <div className="sources-grid" aria-label="Estimator sources">
            <a href={selectedAirport.dataSourceUrl} target="_blank" rel="noreferrer">
              <span>
                <ExternalLink size={16} />
                Passenger traffic
              </span>
              <strong>{selectedAirport.dataSourceName}</strong>
            </a>
            <a href={worldRankingSourceUrl} target="_blank" rel="noreferrer">
              <span>
                <Trophy size={16} />
                Busiest airport ranking
              </span>
              <strong>
                {selectedAirport.worldPassengerRank
                  ? `#${selectedAirport.worldPassengerRank}`
                  : "Outside the 2024 global top 50"}
              </strong>
            </a>
            <div>
              <span>
                <CalendarDays size={16} />
                Time profile
              </span>
              <strong>{arrivalHour.toString().padStart(2, "0")}:00 local browser time</strong>
            </div>
          </div>

          <div className="source-note">
            <BadgeInfo size={18} />
            <p>
              Estimate uses sourced passenger traffic and terminal data from{" "}
              <a href={selectedAirport.dataSourceUrl} target="_blank" rel="noreferrer">
                {selectedAirport.dataSourceName}
              </a>
              , terminal coverage, traffic profile, and current time-of-day weighting.
            </p>
          </div>
        </div>
      </section>

      {isAirportPickerOpen && (
        <div
          className="picker-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsAirportPickerOpen(false);
          }}
        >
          <section className="picker-modal" role="dialog" aria-modal="true" aria-labelledby="airport-picker-title">
            <header className="picker-header">
              <div>
                <span>Airport</span>
                <h2 id="airport-picker-title">Choose an airport</h2>
              </div>
              <button type="button" onClick={() => setIsAirportPickerOpen(false)} aria-label="Close airport search">
                <X size={20} />
              </button>
            </header>

            <label className="modal-search">
              <Search size={18} />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search airport, city, or code"
              />
            </label>

            <div className="picker-list" role="listbox" aria-label="Available airports">
              {filteredAirports.map((airport) => (
                <button
                  className={airport.code === airportCode ? "airport-row selected" : "airport-row"}
                  key={airport.code}
                  onClick={() => selectAirport(airport.code)}
                  type="button"
                >
                  <span className="airport-code">{airport.code}</span>
                  <span>
                    <strong>{airport.name}</strong>
                    <small>{airport.city}, {airport.country}</small>
                  </span>
                </button>
              ))}
              {filteredAirports.length === 0 && <p className="picker-empty">No matching airports found.</p>}
            </div>
          </section>
        </div>
      )}

      {isTerminalPickerOpen && (
        <div
          className="picker-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsTerminalPickerOpen(false);
          }}
        >
          <section className="picker-modal" role="dialog" aria-modal="true" aria-labelledby="terminal-picker-title">
            <header className="picker-header">
              <div>
                <span>{selectedAirport.code}</span>
                <h2 id="terminal-picker-title">Choose a terminal</h2>
              </div>
              <button type="button" onClick={() => setIsTerminalPickerOpen(false)} aria-label="Close terminal search">
                <X size={20} />
              </button>
            </header>

            <label className="modal-search">
              <Search size={18} />
              <input
                autoFocus
                type="search"
                value={terminalQuery}
                onChange={(event) => setTerminalQuery(event.target.value)}
                placeholder="Search available terminals"
              />
            </label>

            <div className="picker-list" role="listbox" aria-label="Available terminals">
              {filteredTerminals.map((terminal) => (
                <button
                  className={terminal === selectedTerminal ? "airport-row terminal-row selected" : "airport-row terminal-row"}
                  key={terminal}
                  onClick={() => {
                    setSelectedTerminal(terminal);
                    setTerminalQuery("");
                    setReportError("");
                    setIsTerminalPickerOpen(false);
                  }}
                  type="button"
                >
                  <span className="airport-code">{terminal.slice(0, 2)}</span>
                  <span>
                    <strong>{terminal}</strong>
                    <small>{selectedAirport.name}</small>
                  </span>
                </button>
              ))}
              {filteredTerminals.length === 0 && <p className="picker-empty">No matching terminals found.</p>}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
