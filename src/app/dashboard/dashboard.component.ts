import { Component, OnInit, OnDestroy, inject, PLATFORM_ID, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { WorkshopDataService } from '../core/services/workshop-data.service';
import { LiveStreamService } from '../core/services/live-stream.service';
import { ArrivalChartPoint } from '../core/models/workshop.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './dashboard.component.html',
  styles: [],
})
export class DashboardComponent implements OnInit, OnDestroy {
  private data = inject(WorkshopDataService);
  private live = inject(LiveStreamService);
  private platformId = inject(PLATFORM_ID);
  private streamSub?: Subscription;

  readonly stats = this.data.stats;
  readonly checkIns = this.data.checkIns;
  readonly arrivalsChart = this.data.arrivalsChart;
  sseConnected = false;

  readonly chartPath = computed(() => this.buildLinePath(this.arrivalsChart()));
  readonly chartPoints = computed(() => this.buildChartPoints(this.arrivalsChart()));

  readonly confirmationStats = this.data.confirmationStats;

  ngOnInit(): void {
    this.data.loadDashboard().subscribe();
    this.data.loadInitialCheckIns().subscribe();
    this.data.loadArrivalsChart().subscribe();
    this.data.loadParticipants().subscribe(() => this.data.loadInvitations().subscribe());

    if (isPlatformBrowser(this.platformId)) {
      this.sseConnected = true;
      this.streamSub = this.live.connectCheckInStream().subscribe();
    }
  }

  ngOnDestroy(): void {
    this.streamSub?.unsubscribe();
    this.live.disconnect();
  }

  recentCheckIns() {
    return this.checkIns().slice(0, 10);
  }

  private buildLinePath(points: ArrivalChartPoint[]): string {
    return this.buildChartPoints(points)
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`)
      .join(' ');
  }

  private buildChartPoints(points: ArrivalChartPoint[]): { x: number; y: number }[] {
    if (!points.length) return [];
    const max = Math.max(...points.map((p) => p.arrivees), 1);
    const w = 400;
    const h = 120;
    return points.map((p, i) => ({
      x: (i / (points.length - 1 || 1)) * w,
      y: h - (p.arrivees / max) * (h - 10) - 5,
    }));
  }
}
