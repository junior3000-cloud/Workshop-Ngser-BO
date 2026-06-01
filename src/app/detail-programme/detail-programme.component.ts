import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { take } from 'rxjs/operators';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { ProgrammeNotifyService } from '../core/services/programme-notify.service';
import { LiveStreamService } from '../core/services/live-stream.service';
import { ProgrammeSession, SessionType } from '../core/models/workshop.models';

@Component({
  selector: 'app-detail-programme',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './detail-programme.component.html',
  styleUrl: './detail-programme.component.css',
})
export class DetailProgrammeComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private data = inject(WorkshopDataService);
  private notify = inject(ProgrammeNotifyService);
  private live = inject(LiveStreamService);

  session = signal<ProgrammeSession | null>(null);
  pushSent = signal(false);
  readonly types: SessionType[] = ['KEYNOTE', 'CONFERENCE', 'ATELIER', 'PAUSE'];

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.data.loadProgramme().subscribe(() => {
        const s = this.data.getSessionById(id);
        this.session.set(s ? { ...s } : null);
      });
    });
  }

  saveAndNotify(): void {
    const s = this.session();
    if (!s) return;

    this.data.updateSession(s);
    this.live
      .notifyProgrammeUpdate(s.titre)
      .pipe(take(1))
      .subscribe((msg) => {
        this.notify.push(msg);
        this.pushSent.set(true);
        setTimeout(() => this.pushSent.set(false), 4000);
      });
  }
}
