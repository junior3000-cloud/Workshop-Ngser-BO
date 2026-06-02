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

  email = 'superadmin@ngser.com';
  password = 'SuperAdmin@2026';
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
        this.error.set(
          'Connexion impossible (API sur :8080 + ng serve avec proxy). Utilisez le mode démo ci-dessous.'
        );
      },
    });
  }

  loginDemo(): void {
    const demoUser: UserProfile = {
      id: 'demo-admin',
      nom: 'Admin',
      prenom: 'Workshop',
      email: 'admin.ngser@workshop.ci',
      roles: ['ADMIN', 'SUPER_ADMIN'],
    };
    this.auth.startDemoSession(demoUser);
    this.router.navigate(['/admin/dashboard']);
  }
}
