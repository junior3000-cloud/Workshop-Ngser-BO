import { Routes, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { inject } from '@angular/core';

import { AuthGuardService } from './moduleadmin/auth/auth.guard';
import { LoginComponent } from './moduleadmin/login/login.component';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ParticipantsComponent } from './participants/participants.component';
import { DetailParticipantComponent } from './detail-participant/detail-participant.component';
import { ProgrammeComponent } from './programme/programme.component';
import { QuestionnairesListComponent } from './questionnaires/questionnaires-list.component';
import { QuestionnaireBuilderComponent } from './questionnaire-builder/questionnaire-builder.component';
import { AnalyticsComponent } from './analytics/analytics.component';
import { InvitationsComponent } from './invitations/invitations.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    canActivate: [
      (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) =>
        inject(AuthGuardService).canActivate(route, state),
    ],
    component: AdminLayoutComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'invitations', component: InvitationsComponent },
      { path: 'participants', component: ParticipantsComponent },
      { path: 'participants/:id', component: DetailParticipantComponent },
      { path: 'programme', component: ProgrammeComponent },
      { path: 'programme/:id', component: ProgrammeComponent },
      { path: 'questionnaires', component: QuestionnairesListComponent },
      { path: 'questionnaires/:id/edit', component: QuestionnaireBuilderComponent },
      { path: 'questionnaire-builder', redirectTo: 'questionnaires', pathMatch: 'full' },
      { path: 'analytics', component: AnalyticsComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
