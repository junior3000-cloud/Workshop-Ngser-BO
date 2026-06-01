import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { LoginResponse, UserProfile } from '../../model';
// Interface locale pour typer l'utilisateur (à adapter selon ton modèle Spring Boot)


// Interface pour typer la réponse du backend


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  
  // URL de l'API Spring Boot (Port par défaut ou celui configuré pour ton projet)
  private readonly API_URL = 'http://localhost:1802/api/auth'; 

  // 🚦 SIGNALS : Gestion moderne et réactive de l'état dans Angular 18
  isAuthenticated = signal<boolean>(this.hasToken());
  currentUser = signal<UserProfile | null>(this.getUserFromStorage());

  /**
   * Envoie les identifiants au backend Spring Boot pour authentification
   * @param credentials { email, password }
   */
  login(credentials: any): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.API_URL}/login`, credentials).pipe(
      tap({
        next: (response) => {
          if (response && response.token) {
            // Sauvegarde locale sécurisée pour persister la session au rafraîchissement
            localStorage.setItem('token', response.token);
            localStorage.setItem('user_profile', JSON.stringify(response.user));
            
            // Mise à jour des Signals (tous les composants abonnés se mettront à jour graphiquement)
            this.isAuthenticated.set(true);
            this.currentUser.set(response.user);
          }
        },
        error: (err) => {
          console.error("Erreur d'authentification :", err);
        }
      })
    );
  }

  /**
   * Déconnexion complète de l'utilisateur et nettoyage du stockage local
   */
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_profile');
    
    // Réinitialisation des états globaux
    this.isAuthenticated.set(false);
    this.currentUser.set(null);
  }

  /**
   * Récupère le token JWT brut stocké (utilisé par l'intercepteur pour injecter le Bearer)
   */
  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem('token');
  }

  /** Rafraîchit le JWT via Spring Boot /auth/refresh */
  refreshToken(): Observable<LoginResponse | null> {
    if (!isPlatformBrowser(this.platformId)) return of(null);
    const refresh = localStorage.getItem('refresh_token');
    return this.http
      .post<LoginResponse>(`${this.API_URL}/refresh`, { refreshToken: refresh })
      .pipe(
        tap((response) => {
          if (response?.token) {
            localStorage.setItem('token', response.token);
            if (response.user) {
              localStorage.setItem('user_profile', JSON.stringify(response.user));
              this.currentUser.set(response.user);
            }
            this.isAuthenticated.set(true);
          }
        }),
        catchError(() => of(null))
      );
  }

  /**
   * Vérifie si l'utilisateur connecté possède un rôle spécifique (RBAC)
   * @param role Le rôle à vérifier (ex: 'SUPER_ADMIN')
   */
  hasRole(role: string): boolean {
    const user = this.currentUser();
    return user ? user.roles.includes(role) : false;
  }

  /**
   * Vérification initiale de la présence du token dans le stockage local
   */
  private hasToken(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    return !!localStorage.getItem('token');
  }

  /**
   * Récupération initiale du profil utilisateur au démarrage de l'application
   */
  private getUserFromStorage(): UserProfile | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const userJson = localStorage.getItem('user_profile');
    try {
      return userJson ? JSON.parse(userJson) : null;
    } catch (e) {
      console.error("Erreur lors du parsing du profil utilisateur du localStorage", e);
      return null;
    }
  }
}