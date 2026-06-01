import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth/_service/auth.service';
import { UserProfile } from '../model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = signal<string | null>(null);
  loading = signal(false);

  onSubmit(): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        if (this.auth.isAuthenticated()) {
          this.router.navigate(['/admin/dashboard']);
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Connexion impossible. Utilisez le mode démo ci-dessous.');
      },
    });
  }

  /** Accès atelier sans backend Spring Boot */
  loginDemo(): void {
    const demoUser: UserProfile = {
      id: 1,
      nom: 'Admin',
      prenom: 'Workshop',
      email: 'admin.ngser@workshop.ci',
      roles: ['ADMIN', 'SUPER_ADMIN'],
    };
    localStorage.setItem('token', 'demo-jwt-workshop');
    localStorage.setItem('refresh_token', 'demo-refresh-workshop');
    localStorage.setItem('user_profile', JSON.stringify(demoUser));
    this.auth.isAuthenticated.set(true);
    this.auth.currentUser.set(demoUser);
    this.router.navigate(['/admin/dashboard']);
  }
}
