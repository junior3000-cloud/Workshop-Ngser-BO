import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ProgrammeNotifyService {
  readonly lastNotification = signal<string | null>(null);
  readonly notificationCount = signal(0);

  push(message: string): void {
    this.lastNotification.set(message);
    this.notificationCount.update((n) => n + 1);
  }

  clear(): void {
    this.lastNotification.set(null);
  }
}
