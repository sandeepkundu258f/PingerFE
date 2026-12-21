import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment.js';
import { LoginRequestDto } from '../../shared/models/api.models';

const TOKEN_KEY = 'pinger_token';
const DEVICE_ID_KEY = 'pinger_device_id';
const SESSION_ID_KEY = 'pinger_session_id';

/**
 * Stable per-browser device identifier (a GUID), persisted in localStorage.
 * The backend keys UserSession rows on (UserId, DeviceIdentifier), so this
 * must survive reloads and logouts — otherwise every login creates a new
 * session row that never matches the connected hub session.
 */
function getOrCreateDeviceIdentifier(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateUuid();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

/**
 * crypto.randomUUID() is only available in secure contexts (HTTPS or
 * localhost). When the app is served over plain HTTP from a LAN IP it is
 * undefined, so fall back to getRandomValues (available in all contexts).
 */
function generateUuid(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // RFC 4122 version 4 UUID layout
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Decodes the payload of a JWT without verifying it (client-side only). */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _token = signal<string | null>(this.readStoredToken());

  /** True when a token exists and is not expired. */
  readonly isAuthenticated = computed(() => {
    const token = this._token();
    if (!token) return false;
    const payload = decodeJwtPayload(token);
    const exp = payload?.['exp'];
    if (typeof exp === 'number' && exp * 1000 <= Date.now()) return false;
    return true;
  });

  readonly username = computed(() => {
    const token = this._token();
    if (!token) return null;
    const payload = decodeJwtPayload(token);
    const name = payload?.['unique_name'] ?? payload?.['sub'] ?? payload?.['name'];
    return typeof name === 'string' ? name : null;
  });

  /** User id claim ("nameid" / nameidentifier) of the current token, for self-service lookups. */
  readonly userId = computed(() => {
    const token = this._token();
    if (!token) return null;
    const payload = decodeJwtPayload(token);
    const id =
      payload?.['nameid'] ??
      payload?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
    const num = typeof id === 'string' ? Number(id) : NaN;
    return Number.isFinite(num) ? num : null;
  });

  readonly token = this._token.asReadonly();

  /** SessionId claim of the current token; identifies "this device" in the device list. */
  readonly currentSessionId = computed(() => {
    const token = this._token();
    if (!token) return null;
    const payload = decodeJwtPayload(token);
    const sessionId = payload?.['SessionId'] ?? payload?.['sessionId'];
    return typeof sessionId === 'string' ? sessionId : null;
  });

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  login(credentials: LoginRequestDto): Observable<unknown> {
    // The API expects multipart/form-data for login.
    const form = new FormData();
    form.append('Username', credentials.Username);
    form.append('Password', credentials.Password);
    form.append('DeviceIdentifier', getOrCreateDeviceIdentifier());
    return this.http.post(`${environment.apiUrl}/Auth/Login`, form).pipe(
      tap((response) => this.storeToken(response)),
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_ID_KEY);
    this._token.set(null);
    this.router.navigate(['/login']);
  }

  /**
   * Full name of the logged-in user, fetched from the self Fetch endpoint.
   * Falls back to null (callers should then show the username) when the
   * lookup fails or the field is not set.
   */
  readonly fullName = signal<string | null>(null);

  /** Loads the current user's details so the header can show the full name. */
  loadFullName(): void {
    const id = this.userId();
    if (id == null) {
      this.fullName.set(null);
      return;
    }
    this.http
      .get<{ fullName?: string | null }>(`${environment.apiUrl}/User/${id}/Fetch`)
      .pipe(
        catchError(() => of(null)),
        tap((res) => this.fullName.set(res?.fullName?.trim() || null)),
      )
      .subscribe();
  }

  private storeToken(response: unknown): void {
    const body = response as Record<string, unknown> | null;
    const token =
      (body?.['access_token'] as string | undefined) ??
      (body?.['token'] as string | undefined) ??
      (body?.['Token'] as string | undefined) ??
      (typeof response === 'string' ? response : undefined);
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      this._token.set(token);
      const sessionId = this.currentSessionId();
      if (sessionId) {
        localStorage.setItem(SESSION_ID_KEY, sessionId);
      }
    }
  }

  private readStoredToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }
}