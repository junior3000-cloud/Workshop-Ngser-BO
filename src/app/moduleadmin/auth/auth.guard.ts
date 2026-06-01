import { Injectable, inject } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, GuardResult } from '@angular/router';
import { AuthService } from './_service/auth.service';

@Injectable({
  providedIn: 'root'
})

export class AuthGuardService implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): GuardResult {
    
    // 1. Vérifier si l'utilisateur est connecté (via notre Signal)
    if (this.authService.isAuthenticated()) {
      
      // 2. Sécurité RBAC : Vérifier si l'utilisateur possède l'un des rôles requis pour l'admin
      if (this.authService.hasRole('ADMIN') || this.authService.hasRole('SUPER_ADMIN')) {
        return true; // Accès accordé, la route s'affiche
      }

      // Si connecté mais pas les droits d'administration, redirection vers le login
      this.router.navigate(['/login']);
      return false;
    }

    // 3. Si non connecté, redirection forcée vers le login en mémorisant l'URL cible
    this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}