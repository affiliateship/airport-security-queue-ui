import {
  CalendarDays,
  Clock3,
  Database,
  ExternalLink,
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
import { type FormEvent, type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  createWaitReport,
  getEstimate,
  getReporterId,
  listAirports,
  type EstimateResponse,
  type QueueType
} from "./api";
import { formatAirportLocalTime, getAirportTimeZone, getHourInTimeZone } from "./airportTimeZones";
import type { Airport } from "./data";

const submissionCooldownMs = 1000 * 60;
const worldRankingSourceUrl =
  "https://en.wikipedia.org/wiki/List_of_busiest_airports_by_passenger_traffic#2024_statistics";
const tsaPreCheckUrl = "https://www.tsa.gov/precheck";

type EstimateView = "precheck" | "general";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function toTimestamp(timestamp: string | number) {
  return typeof timestamp === "number" ? timestamp : Date.parse(timestamp);
}

function formatReportTimestamp(timestamp: string | number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit"
  }).format(toTimestamp(timestamp));
}

function getReportExpiresIn(expiresAt: string | number) {
  const remainingMinutes = Math.max(0, Math.ceil((toTimestamp(expiresAt) - Date.now()) / 60000));
  if (remainingMinutes >= 60) {
    const hours = Math.floor(remainingMinutes / 60);
    const minutes = remainingMinutes % 60;
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${remainingMinutes}m`;
}

function formatElapsedTime(timestamp: string | number, now: number) {
  const elapsedMinutes = Math.max(0, Math.floor((now - toTimestamp(timestamp)) / 60000));
  if (elapsedMinutes < 1) return "just now";
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  return `${elapsedHours}h ago`;
}

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function App() {
  const [now, setNow] = useState(() => Date.now());
  const [airportCatalog, setAirportCatalog] = useState<Airport[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [estimateResponse, setEstimateResponse] = useState<EstimateResponse | null>(null);
  const [estimateError, setEstimateError] = useState("");
  const [estimateRefreshVersion, setEstimateRefreshVersion] = useState(0);
  const [query, setQuery] = useState("");
  const [airportCode, setAirportCode] = useState("JFK");
  const [selectedTerminal, setSelectedTerminal] = useState("T1");
  const [isAirportPickerOpen, setIsAirportPickerOpen] = useState(false);
  const [isTerminalPickerOpen, setIsTerminalPickerOpen] = useState(false);
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [terminalQuery, setTerminalQuery] = useState("");
  const [reportMinutes, setReportMinutes] = useState("");
  const [reportError, setReportError] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportCooldown, setReportCooldown] = useState<{ scope: string; until: number } | null>(null);
  const [reportQueueType, setReportQueueType] = useState<QueueType>("GENERAL");
  const [estimateView, setEstimateView] = useState<EstimateView>("general");
  const estimateRefreshMinute = Math.floor(now / 60000);

  const selectedAirport = airportCatalog.find((airport) => airport.code === airportCode) ?? airportCatalog[0];
  const airportTimeZone = selectedAirport?.timeZoneId ?? getAirportTimeZone(selectedAirport?.code ?? airportCode);
  const arrivalHour = getHourInTimeZone(now, airportTimeZone);
  const airportLocalTime = formatAirportLocalTime(now, airportTimeZone);
  const activeQueueType: QueueType = estimateView === "precheck" ? "TSA_PRECHECK" : "GENERAL";

  const filteredAirports = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return airportCatalog;
    return airportCatalog.filter((airport) =>
      [airport.code, airport.name, airport.city, airport.country].join(" ").toLowerCase().includes(normalized)
    );
  }, [airportCatalog, query]);

  const filteredTerminals = useMemo(() => {
    const normalized = terminalQuery.trim().toLowerCase();
    const terminals = selectedAirport?.terminals ?? [];
    if (!normalized) return terminals;
    return terminals.filter((terminal) => terminal.toLowerCase().includes(normalized));
  }, [selectedAirport, terminalQuery]);

  const activeEstimateResponse = estimateResponse?.queueType === activeQueueType ? estimateResponse : null;
  const userEstimate = activeEstimateResponse?.traveler ?? null;
  const matchingUserReports = activeEstimateResponse?.activeReports ?? [];
  const hasTsaPreCheck = selectedAirport?.tsaPrecheckAvailable ?? false;
  const reportScope = `${airportCode}:${selectedTerminal}:${reportQueueType}`;
  const cooldownUntil = reportCooldown?.scope === reportScope ? reportCooldown.until : 0;
  const submissionCooldownRemaining = Math.max(0, cooldownUntil - now);
  const submissionCooldownCountdown = formatCountdown(submissionCooldownRemaining);
  const clockIntervalMs = submissionCooldownRemaining > 0 ? 1000 : 30000;

  const activeEstimateView = estimateView;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), clockIntervalMs);
    return () => window.clearInterval(timer);
  }, [clockIntervalMs]);

  useEffect(() => {
    const controller = new AbortController();

    listAirports(controller.signal)
      .then((catalog) => {
        if (catalog.length === 0) {
          setCatalogError("The airport API returned an empty airport catalog.");
          return;
        }

        setAirportCatalog(catalog);
        setCatalogError("");

        const initialAirport = catalog.find((airport) => airport.code === airportCode) ?? catalog[0];
        if (initialAirport && initialAirport.code !== airportCode) {
          setAirportCode(initialAirport.code);
          setSelectedTerminal(initialAirport.terminals[0] ?? "");
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCatalogError(error instanceof Error ? error.message : "Could not load the airport catalog.");
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedAirport || !selectedTerminal) return;

    const controller = new AbortController();
    setEstimateResponse(null);
    setEstimateError("");

    if (activeQueueType === "TSA_PRECHECK" && !hasTsaPreCheck) {
      return () => controller.abort();
    }

    getEstimate(selectedAirport.code, selectedTerminal, activeQueueType, arrivalHour, controller.signal)
      .then((response) => {
        setEstimateResponse(response);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setEstimateResponse(null);
        setEstimateError(error instanceof Error ? error.message : "Could not load the wait estimate.");
      });

    return () => controller.abort();
  }, [activeQueueType, arrivalHour, estimateRefreshMinute, estimateRefreshVersion, hasTsaPreCheck, selectedAirport, selectedTerminal]);

  useEffect(() => {
    if (!isAirportPickerOpen && !isTerminalPickerOpen && !isReportsModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsAirportPickerOpen(false);
        setIsTerminalPickerOpen(false);
        setIsReportsModalOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAirportPickerOpen, isReportsModalOpen, isTerminalPickerOpen]);

  function selectAirport(code: string) {
    const nextAirport = airportCatalog.find((airport) => airport.code === code);
    setAirportCode(code);
    setSelectedTerminal(nextAirport?.terminals[0] ?? "");
    setQuery("");
    setTerminalQuery("");
    setReportError("");
    setReportQueueType("GENERAL");
    setIsAirportPickerOpen(false);
    setIsTerminalPickerOpen(false);
  }

  async function submitUserReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAirport) return;

    if (reportQueueType === "TSA_PRECHECK" && !hasTsaPreCheck) {
      setReportError(`TSA PreCheck is not available at ${selectedAirport.code}.`);
      return;
    }

    if (submissionCooldownRemaining > 0) {
      setReportError(`Wait ${submissionCooldownCountdown} before submitting again.`);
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

    setIsSubmittingReport(true);
    try {
      const created = await createWaitReport(
        {
          airportCode: selectedAirport.code,
          terminal: selectedTerminal,
          queueType: reportQueueType,
          minutes
        },
        getReporterId()
      );

      setReportCooldown({ scope: reportScope, until: Date.parse(created.createdAt) + submissionCooldownMs });
      setNow(Date.now());
      setReportMinutes("");
      setReportError("");
      setEstimateView(reportQueueType === "TSA_PRECHECK" ? "precheck" : "general");
      setEstimateRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429 && error.retryAfterSeconds) {
        setReportCooldown({ scope: reportScope, until: Date.now() + error.retryAfterSeconds * 1000 });
        setNow(Date.now());
      }
      setReportError(error instanceof Error ? error.message : "The wait report could not be submitted.");
    } finally {
      setIsSubmittingReport(false);
    }
  }

  function adjustReportMinutes(delta: number) {
    const currentMinutes = Number(reportMinutes) || 0;
    setReportMinutes(String(Math.round(clamp(currentMinutes + delta, 1, 120))));
    setReportError("");
  }

  function handleEstimateKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    setIsReportsModalOpen(true);
  }

  if (!selectedAirport) {
    return (
      <main className="app-shell">
        <section className="intro">
          <div className="eyebrow">
            <ShieldCheck size={18} />
            Airport security wait time estimator ✈️
          </div>
          <h1>Check before you join the line</h1>
          <p>{catalogError || "Loading airports…"}</p>
        </section>
      </main>
    );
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
            aria-selected={activeEstimateView === "general"}
            onClick={() => setEstimateView("general")}
          >
            General
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeEstimateView === "precheck"}
            onClick={() => setEstimateView("precheck")}
          >
            TSA PreCheck
          </button>
        </div>

        <div className="estimate-grid" aria-live="polite">
          {activeEstimateView === "precheck" ? (
            <div
              className={`estimate-panel precheck-estimate${hasTsaPreCheck ? "" : " is-unavailable"}`}
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              aria-label="View active TSA PreCheck reports"
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a")) return;
                setIsReportsModalOpen(true);
              }}
              onKeyDown={handleEstimateKeyDown}
            >
              <span className="estimate-precheck" aria-hidden="true">
                <ShieldCheck size={38} />
              </span>
              <strong className={hasTsaPreCheck ? undefined : "precheck-status"}>
                {hasTsaPreCheck ? (userEstimate ? `${userEstimate.minutes} min` : "--") : "Not offered"}
              </strong>
              <span className="estimate-location">
                {selectedAirport.code} · Terminal {selectedTerminal} · TSA PreCheck®
              </span>
              <span className="estimate-range">
                {!hasTsaPreCheck
                  ? "This airport does not offer TSA PreCheck®"
                  : userEstimate
                    ? `${userEstimate.low}-${userEstimate.high} min range · ${userEstimate.reportCount} recent report${
                        userEstimate.reportCount === 1 ? "" : "s"
                      }`
                    : estimateError || "No recent TSA PreCheck reports"
                }
              </span>
              <p className="estimate-note">
                {hasTsaPreCheck
                  ? "Based on TSA PreCheck traveler reports from the last 4 hours. Lane hours may vary."
                  : "This airport does not offer TSA PreCheck®"}
              </p>
              {hasTsaPreCheck ? (
                <span className="estimate-age" aria-live="off">
                  <Clock3 size={15} />
                  {matchingUserReports[0]
                    ? `Latest report ${formatElapsedTime(matchingUserReports[0].createdAt, now)}`
                    : "Waiting for a current TSA PreCheck report"}
                </span>
              ) : (
                <a className="estimate-age" href={tsaPreCheckUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={15} />
                  View participating TSA PreCheck airports
                </a>
              )}
            </div>
          ) : (
            <div
              className="estimate-panel user-estimate"
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              aria-label="View active General reports"
              onClick={() => setIsReportsModalOpen(true)}
              onKeyDown={handleEstimateKeyDown}
            >
              <span className="estimate-hourglass" aria-hidden="true">
                <Hourglass size={34} />
                <span className="hourglass-sand">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <strong>{userEstimate ? `${userEstimate.minutes} min` : "--"}</strong>
              <span className="estimate-location">
                {selectedAirport.code} · Terminal {selectedTerminal} · General
              </span>
              <span className="estimate-range">
                {userEstimate
                  ? `${userEstimate.low}-${userEstimate.high} min range · ${userEstimate.reportCount} recent report${
                      userEstimate.reportCount === 1 ? "" : "s"
                    }`
                  : estimateError || "No recent General reports"}
              </span>
              <p className="estimate-note">Based on General-line traveler reports from the last 4 hours.</p>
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
          <div className="report-fields">
            <span>Report current wait</span>
            <div className="report-queue-switch" role="group" aria-label="Security line reported">
              <button
                className={reportQueueType === "GENERAL" ? "selected" : undefined}
                type="button"
                aria-pressed={reportQueueType === "GENERAL"}
                onClick={() => {
                  setReportQueueType("GENERAL");
                  setReportError("");
                }}
              >
                General
              </button>
              <button
                className={reportQueueType === "TSA_PRECHECK" ? "selected" : undefined}
                type="button"
                aria-pressed={reportQueueType === "TSA_PRECHECK"}
                disabled={!hasTsaPreCheck}
                onClick={() => {
                  setReportQueueType("TSA_PRECHECK");
                  setReportError("");
                }}
              >
                TSA PreCheck
              </button>
            </div>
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
                Another {reportQueueType === "TSA_PRECHECK" ? "TSA PreCheck" : "General"} report for this terminal can
                be submitted in {submissionCooldownCountdown}.
              </span>
            )}
          </div>
          <button type="submit" disabled={submissionCooldownRemaining > 0 || isSubmittingReport}>
            {isSubmittingReport
              ? "Submitting…"
              : submissionCooldownRemaining > 0
                ? `Submit in ${submissionCooldownCountdown}`
                : "Add Wait Time"}
          </button>
        </form>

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
                Airport local time
              </span>
              <strong>{airportLocalTime}</strong>
            </div>
          </div>

        </div>
      </section>

      {isReportsModalOpen && (
        <div
          className="picker-backdrop reports-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsReportsModalOpen(false);
          }}
        >
          <section className="picker-modal reports-modal" role="dialog" aria-modal="true" aria-labelledby="reports-modal-title">
            <header className="picker-header">
              <div>
                <span>
                  {selectedAirport.code} · Terminal {selectedTerminal}
                </span>
                <h2 id="reports-modal-title">
                  Active {activeQueueType === "TSA_PRECHECK" ? "TSA PreCheck" : "General"} reports
                </h2>
              </div>
              <button type="button" onClick={() => setIsReportsModalOpen(false)} aria-label="Close active reports">
                <X size={20} />
              </button>
            </header>

            <div className="report-list modal-report-list" aria-label="Active user reports">
              <div className="report-list-heading">
                <small>Reports expire after 4 hours.</small>
              </div>
              {matchingUserReports.length > 0 ? (
                <div className="report-list-items">
                  {matchingUserReports.map((report) => (
                    <div className="report-row" key={report.id}>
                      <strong>{report.minutes} min</strong>
                      <span>
                        Reported {formatReportTimestamp(report.createdAt)} · expires in {getReportExpiresIn(report.expiresAt)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="picker-empty">
                  No active {activeQueueType === "TSA_PRECHECK" ? "TSA PreCheck" : "General"} reports yet.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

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
