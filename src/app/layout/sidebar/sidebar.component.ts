import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../moduleadmin/auth/_service/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly navItems: NavItem[] = [
    { label: 'Tableau de bord', path: '/admin/dashboard', icon: '📊' },
    { label: 'Invitations', path: '/admin/invitations', icon: '✉️' },
    { label: 'Participants', path: '/admin/participants', icon: '👥' },
    { label: 'Programme', path: '/admin/programme', icon: '📅' },
    { label: 'Questionnaires', path: '/admin/questionnaires', icon: '📝' },
    { label: 'Analytics', path: '/admin/analytics', icon: '📈' },
  ];

  readonly user = this.auth.currentUser;

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
