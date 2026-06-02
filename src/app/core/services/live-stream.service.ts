import { Injectable, inject, PLATFORM_ID, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, Subject, interval, Subscription } from 'rxjs';
import { CheckInEvent } from '../models/workshop.models';
import { WorkshopDataService } from './workshop-data.service';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../moduleadmin/auth/_service/auth.service';

@Injectable({ providedIn: 'root' })
export class LiveStreamService implements OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private data = inject(WorkshopDataService);
  private auth = inject(AuthService);
  private mockSub?: Subscription;
  private programmeSource?: EventSource;

  private readonly mockNames = [
    { nom: 'Yao', prenom: 'Christelle', badgeId: 'BDG-1501' },
    { nom: 'Sanogo', prenom: 'Youssouf', badgeId: 'BDG-1502' },
    { nom: 'N\'Guessan', prenom: 'Élodie', badgeId: 'BDG-1503' },
  ];
  private nameIndex = 0;

  connectCheckInStream(): Observable<CheckInEvent> {
    const subject = new Subject<CheckInEvent>();

    if (!isPlatformBrowser(this.platformId)) {
      return subject.asObservable();
    }

    if (!environment.useMockFallback && !this.auth.isDemoSession()) {
      this.startMockStream(subject);
      return subject.asObservable();
    }

    this.startMockStream(subject);
    return subject.asObservable();
  }

  notifyProgrammeUpdate(sessionTitle: string): Observable<string> {
    const subject = new Subject<string>();
    const msg = `[SSE] Mise à jour diffusée : « ${sessionTitle} »`;

    if (
      !environment.useMockFallback &&
      !this.auth.isDemoSession() &&
      isPlatformBrowser(this.platformId)
    ) {
      try {
        this.programmeSource?.close();
        this.programmeSource = new EventSource(environment.sseProgrammeUrl, {
          withCredentials: true,
        });
        this.programmeSource.onmessage = () => {
          subject.next(msg);
        };
        this.programmeSource.onerror = () => {
          subject.next(msg);
        };
        setTimeout(() => subject.next(msg), 500);
        return subject.asObservable();
      } catch {
        subject.next(msg);
        return subject.asObservable();
      }
    }

    subject.next(msg);
    return subject.asObservable();
  }

  private startMockStream(subject: Subject<CheckInEvent>): void {
    this.mockSub?.unsubscribe();
    this.mockSub = interval(8000).subscribe(() => {
      const person = this.mockNames[this.nameIndex % this.mockNames.length];
      this.nameIndex++;
      const now = new Date();
      const event: CheckInEvent = {
        id: `chk-live-${Date.now()}`,
        participantNom: person.nom,
        participantPrenom: person.prenom,
        badgeId: person.badgeId,
        heure: now.toTimeString().slice(0, 8),
        lieu: 'Entrée Principale',
      };
      this.data.pushCheckIn(event);
      this.data.incrementStatsOnCheckIn();
      subject.next(event);
    });
  }

  disconnect(): void {
    this.mockSub?.unsubscribe();
    this.mockSub = undefined;
    this.programmeSource?.close();
    this.programmeSource = undefined;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
