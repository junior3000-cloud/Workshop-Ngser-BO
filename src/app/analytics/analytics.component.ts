import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { WorkshopDataService } from '../core/services/workshop-data.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './analytics.component.html',
})
export class AnalyticsComponent implements OnInit {
  private data = inject(WorkshopDataService);

  readonly analytics = this.data.analytics;
  readonly auditLogs = this.data.auditLogs;
  exportMessage = signal<string | null>(null);

  readonly pieSegments = computed(() => {
    const chart = this.analytics()?.satisfactionCharts.find((c) => c.chartType === 'stars');
    if (!chart?.data.length) return [];
    const total = chart.data.reduce((s, d) => s + d.value, 0);
    const colors = ['#14b8a6', '#d8b4fe', '#14b8a6', '#d8b4fe', '#14b8a6'];
    let offset = 0;
    return chart.data.map((d, i) => {
      const pct = (d.value / total) * 100;
      const seg = { ...d, pct, offset, color: colors[i % colors.length] };
      offset += pct;
      return seg;
    });
  });

  ngOnInit(): void {
    this.data.loadAnalytics().subscribe();
    this.data.loadAuditLogs().subscribe();
  }

  maxBar(chartIndex: number): number {
    const charts = this.analytics()?.satisfactionCharts.filter((c) => c.chartType === 'bar') ?? [];
    const chart = charts[chartIndex];
    if (!chart) return 1;
    return Math.max(...chart.data.map((d) => d.value), 1);
  }

  barCharts() {
    return this.analytics()?.satisfactionCharts.filter((c) => c.chartType === 'bar') ?? [];
  }

  exportPdf(): void {
    this.data.exportSatisfactionPdf();
    this.exportMessage.set('Rapport HTML/PDF téléchargé (ouvrir et imprimer en PDF).');
    setTimeout(() => this.exportMessage.set(null), 3500);
  }

  exportExcel(): void {
    this.data.exportSatisfactionExcel();
    this.exportMessage.set('Export Excel (CSV) téléchargé.');
    setTimeout(() => this.exportMessage.set(null), 3500);
  }

  exportPresences(): void {
    this.data.loadParticipants().subscribe(() => {
      this.data.exportPresencesCsv();
      this.exportMessage.set('Liste des présences exportée.');
      setTimeout(() => this.exportMessage.set(null), 3500);
    });
  }

  pieGradient(): string {
    const segs = this.pieSegments();
    if (!segs.length) return 'conic-gradient(#e4e4e7 0% 100%)';
    const gap = 1.2;
    const parts: string[] = [];
    segs.forEach((s, i) => {
      const start = s.offset + (i === 0 ? 0 : gap / 2);
      const end = s.offset + s.pct - gap / 2;
      parts.push(`${s.color} ${start}% ${end}%`);
      if (i < segs.length - 1) {
        parts.push(`#ffffff ${end}% ${end + gap}%`);
      }
    });
    return `conic-gradient(${parts.join(', ')})`;
  }
}
