import { Injectable, inject } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from './_service/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  // Injection moderne avec la fonction inject() sans constructeur
  private authService = inject(AuthService);
  private router = inject(Router);

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // 1. Récupération du jeton JWT dans le LocalStorage via notre service
    const token = this.authService.getToken();

    // 2. Formalisme des en-têtes : Si le token existe, on clone la requête pour y injecter le Bearer
    let clonedRequest = req;
    if (token) {
      clonedRequest = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    // 3. On laisse filer la requête et on écoute les erreurs globales (ex: Token expiré)
    return next.handle(clonedRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        // Si le backend renvoie 401 (Non autorisé) ou 403 (Interdit), c'est que le token est invalide ou expiré
        if (error.status === 401 || error.status === 403) {
          console.warn("Session expirée ou accès non autorisé. Redirection...");
          
          // Déconnexion locale (nettoyage du localStorage et reset des Signals)
          this.authService.logout();
          
          // Redirection immédiate vers l'écran de login
          this.router.navigate(['/login']);
        }
        
        // On propage l'erreur pour que le composant qui a fait l'appel puisse aussi la gérer si besoin
        return throwError(() => error);
      })
    );
  }
}