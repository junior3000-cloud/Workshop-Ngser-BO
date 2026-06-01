import { Component, inject, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ProgrammeNotifyService } from '../../core/services/programme-notify.service';
import { AuthService } from '../../moduleadmin/auth/_service/auth.service';

const TITLES: Record<string, string> = {
  dashboard: 'Tableau de bord Live',
  invitations: 'Invitations & confirmations',
  participants: 'Participants',
  programme: 'Programme & Agenda',
  questionnaires: 'Questionnaires',
  edit: 'Éditeur questionnaire',
  analytics: 'Analytics & Audit',
};

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private router = inject(Router);
  private notify = inject(ProgrammeNotifyService);
  private auth = inject(AuthService);

  globalSearch = signal('');
  readonly user = this.auth.currentUser;
  readonly notificationCount = signal(3);

  readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.resolveTitle())
    ),
    { initialValue: this.resolveTitle() }
  );

  readonly sseNotification = this.notify.lastNotification;

  private resolveTitle(): string {
    const parts = this.router.url.split('/').filter(Boolean);
    const last = parts[parts.length - 1]?.split('?')[0] ?? 'dashboard';
    if (!isNaN(Number(last)) && parts.length > 1) {
      return TITLES[parts[parts.length - 2]] ?? 'Administration';
    }
    return TITLES[last] ?? 'Administration';
  }

  initials(): string {
    const u = this.user();
    if (!u) return 'AD';
    return `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase();
  }
}
