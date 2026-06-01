import { Injectable, inject, PLATFORM_ID, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, Subject, interval, Subscription } from 'rxjs';
import { CheckInEvent } from '../models/workshop.models';
import { WorkshopDataService } from './workshop-data.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class LiveStreamService implements OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private data = inject(WorkshopDataService);
  private mockSub?: Subscription;
  private eventSource?: EventSource;

  private readonly mockNames = [
    { nom: 'Yao', prenom: 'Christelle', badgeId: 'BDG-1501' },
    { nom: 'Sanogo', prenom: 'Youssouf', badgeId: 'BDG-1502' },
    { nom: 'N\'Guessan', prenom: 'Élodie', badgeId: 'BDG-1503' },
    { nom: 'Touré', prenom: 'Abdoulaye', badgeId: 'BDG-1504' },
    { nom: 'Camara', prenom: 'Mariam', badgeId: 'BDG-1505' },
  ];
  private nameIndex = 0;

  connectCheckInStream(): Observable<CheckInEvent> {
    const subject = new Subject<CheckInEvent>();

    if (!isPlatformBrowser(this.platformId)) {
      return subject.asObservable();
    }

    if (!environment.useMockFallback) {
      try {
        this.eventSource = new EventSource(environment.sseCheckInsUrl);
        this.eventSource.onmessage = (ev) => {
          const event = JSON.parse(ev.data) as CheckInEvent;
          this.data.pushCheckIn(event);
          this.data.incrementStatsOnCheckIn();
          subject.next(event);
        };
        this.eventSource.onerror = () => {
          this.eventSource?.close();
          this.startMockStream(subject);
        };
        return subject.asObservable();
      } catch {
        this.startMockStream(subject);
        return subject.asObservable();
      }
    }

    this.startMockStream(subject);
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

  notifyProgrammeUpdate(sessionTitle: string): Observable<string> {
    const subject = new Subject<string>();
    const msg = `[SSE] Mise à jour diffusée : « ${sessionTitle} »`;

    if (!environment.useMockFallback && isPlatformBrowser(this.platformId)) {
      try {
        const es = new EventSource(environment.sseProgrammeUrl);
        es.onmessage = () => {
          subject.next(msg);
          es.close();
        };
        es.onerror = () => {
          es.close();
          subject.next(msg);
        };
        return subject.asObservable();
      } catch {
        subject.next(msg);
        return subject.asObservable();
      }
    }

    subject.next(msg);
    return subject.asObservable();
  }

  disconnect(): void {
    this.mockSub?.unsubscribe();
    this.mockSub = undefined;
    this.eventSource?.close();
    this.eventSource = undefined;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
