import type { Airport } from "./data";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api/v1").replace(/\/$/, "");
const reporterStorageKey = "airport-security-reporter-id";

export type QueueType = "GENERAL" | "TSA_PRECHECK";

export type WaitReport = {
  id: string;
  airportCode: string;
  terminal: string;
  queueType: QueueType;
  minutes: number;
  createdAt: string;
  expiresAt: string;
};

export type EstimateResponse = {
  airportCode: string;
  terminal: string;
  queueType: QueueType;
  localHour: number;
  calculatedAt: string;
  historical: {
    minutes: number;
    low: number;
    high: number;
    confidence: number;
  };
  traveler: {
    minutes: number;
    low: number;
    high: number;
    reportCount: number;
  } | null;
  activeReports: WaitReport[];
};

type ProblemDetail = {
  detail?: string;
  retryAfterSeconds?: number;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds?: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, init);
  const body = (await response.json().catch(() => null)) as T | ProblemDetail | null;

  if (!response.ok) {
    const problem = body as ProblemDetail | null;
    throw new ApiError(
      problem?.detail ?? "The airport service could not complete the request.",
      response.status,
      problem?.retryAfterSeconds
    );
  }

  return body as T;
}

export function listAirports(signal?: AbortSignal) {
  return request<Airport[]>("/airports", { signal });
}

export function getEstimate(
  airportCode: string,
  terminal: string,
  queueType: QueueType,
  localHour: number,
  signal?: AbortSignal
) {
  const params = new URLSearchParams({ terminal, queueType, localHour: String(localHour) });
  return request<EstimateResponse>(`/airports/${encodeURIComponent(airportCode)}/estimate?${params}`, { signal });
}

export function createWaitReport(
  report: { airportCode: string; terminal: string; queueType: QueueType; minutes: number },
  reporterId: string
) {
  return request<WaitReport>("/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Reporter-Id": reporterId
    },
    body: JSON.stringify(report)
  });
}

export function getReporterId() {
  try {
    const existing = window.localStorage.getItem(reporterStorageKey);
    if (existing) return existing;

    const reporterId = crypto.randomUUID();
    window.localStorage.setItem(reporterStorageKey, reporterId);
    return reporterId;
  } catch {
    return crypto.randomUUID();
  }
}
