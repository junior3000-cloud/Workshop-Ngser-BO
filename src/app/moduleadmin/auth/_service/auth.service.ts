import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap, catchError, of, map } from 'rxjs';
import { UserProfile } from '../../model';
import { WorkshopApiService } from '../../../core/api/workshop-api.service';
import { mapUserProfile } from '../../../core/api/api.mappers';

const DEMO_TOKEN = 'demo-jwt-workshop';
const STORAGE_USER = 'user_profile';
const STORAGE_DEMO = 'demo_session';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private api = inject(WorkshopApiService);
  private platformId = inject(PLATFORM_ID);

  isAuthenticated = signal<boolean>(this.hasSession());
  currentUser = signal<UserProfile | null>(this.getUserFromStorage());

  login(credentials: { email: string; password: string }): Observable<UserProfile> {
    return this.api.login(credentials).pipe(
      map((user) => mapUserProfile(user)),
      tap((profile) => this.applySession(profile, null))
    );
  }

  restoreSession(): Observable<UserProfile | null> {
    if (!isPlatformBrowser(this.platformId)) {
      return of(null);
    }
    if (this.isDemoSession()) {
      const user = this.getUserFromStorage();
      if (user) {
        this.isAuthenticated.set(true);
        this.currentUser.set(user);
      }
      return of(user);
    }
    return this.api.me().pipe(
      map((u) => mapUserProfile(u)),
      tap((profile) => this.applySession(profile, null)),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  refreshToken(): Observable<UserProfile | null> {
    if (!isPlatformBrowser(this.platformId) || this.isDemoSession()) {
      return of(this.currentUser());
    }
    return this.api.refresh().pipe(
      map((u) => mapUserProfile(u)),
      tap((profile) => this.applySession(profile, null)),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  logout(): void {
    if (!this.isDemoSession() && isPlatformBrowser(this.platformId)) {
      this.api.logout().subscribe({ error: () => undefined });
    }
    this.clearSession();
  }

  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    if (this.isDemoSession()) {
      return localStorage.getItem('token');
    }
    return null;
  }

  isDemoSession(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    return localStorage.getItem(STORAGE_DEMO) === 'true';
  }

  startDemoSession(user: UserProfile): void {
    if (!isPlatformBrowser(this.platformId)) return;
    localStorage.setItem(STORAGE_DEMO, 'true');
    localStorage.setItem('token', DEMO_TOKEN);
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
    this.isAuthenticated.set(true);
    this.currentUser.set(user);
  }

  hasRole(role: string): boolean {
    const user = this.currentUser();
    return user ? user.roles.includes(role) : false;
  }

  private applySession(user: UserProfile, token: string | null): void {
    if (!isPlatformBrowser(this.platformId)) return;
    localStorage.removeItem(STORAGE_DEMO);
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
    this.isAuthenticated.set(true);
    this.currentUser.set(user);
  }

  private clearSession(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem(STORAGE_USER);
      localStorage.removeItem(STORAGE_DEMO);
    }
    this.isAuthenticated.set(false);
    this.currentUser.set(null);
  }

  private hasSession(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    return !!localStorage.getItem(STORAGE_USER);
  }

  private getUserFromStorage(): UserProfile | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const userJson = localStorage.getItem(STORAGE_USER);
    try {
      return userJson ? JSON.parse(userJson) : null;
    } catch {
      return null;
    }
  }
}
