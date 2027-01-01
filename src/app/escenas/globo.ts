import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, viewChild } from '@angular/core';
import { geoOrthographic, geoPath } from 'd3-geo';
import type { FeatureCollection } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import mapa from 'world-atlas/land-110m.json';
import { fotogramas, pocoMovimiento } from '../modelo';

const topo = mapa as unknown as Topology<{ land: GeometryCollection }>;
const TIERRA = feature(topo, topo.objects.land) as FeatureCollection;
// Manchas de calor repartidas por el mundo: [longitud, latitud, radio, color]
const CALOR: [number, number, number, string][] = [
  [-3, 40, 9, '#ee4b4b'], [25, 50, 20, '#ee4b4b'], [8, 24, 24, '#39d0c6'], [22, 0, 22, '#8d7cff'], [100, 60, 32, '#39d0c6'], [80, 25, 20, '#ee4b4b'], [105, 30, 20, '#8d7cff'],
  [135, -25, 20, '#39d0c6'], [-100, 45, 28, '#8d7cff'], [-60, -10, 24, '#ee4b4b'], [-90, 62, 22, '#39d0c6'], [15, 63, 14, '#8d7cff'], [-65, -35, 16, '#39d0c6'], [45, 28, 16, '#b3f3ff'],
];

@Component({
  selector: 'app-globo', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #c aria-hidden="true" [style.width.px]="lado()" [style.height.px]="lado()"></canvas>`,
  styles: ':host{display:block;line-height:0}',
})
export class Globo {
  readonly lado = input(300);
  /** Punto al que acercarse; si no se da, el globo solo gira. */
  readonly destino = input<{ lon: number; lat: number; espera: number } | null>(null);
  private readonly c = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  private readonly proy = geoOrthographic().clipAngle(90).precision(0.6);

  constructor() {
    let ctx: CanvasRenderingContext2D | null = null;
    afterNextRender(() => {
      const c = this.c().nativeElement, r = Math.min(devicePixelRatio, 2);
      c.width = c.height = this.lado() * r;
      ctx = c.getContext('2d');
      ctx?.scale(r, r);
    });
    fotogramas((s) => { if (ctx) this.pinta(ctx, s); });
  }

  private pinta(ctx: CanvasRenderingContext2D, s: number): void {
    const L = this.lado(), d = this.destino();
    let giro = -20 - s * 16, incl = -14, radio = L / 2 - 3, cerca = 0;
    if (d) {
      const x = pocoMovimiento() ? 1 : Math.min(1, Math.max(0, (s - d.espera) / 2.6));
      cerca = x * x * (3 - 2 * x);
      const desde = 100 - Math.min(s, d.espera) * 14;
      giro = -desde * (1 - cerca) - d.lon * cerca;
      incl = -22 * (1 - cerca) - (d.lat + 3) * cerca;
      radio *= 1 + 2.1 * cerca;
    }
    this.proy.rotate([giro, incl]).translate([L / 2, L / 2]).scale(radio);
    const camino = geoPath(this.proy, ctx);
    ctx.clearRect(0, 0, L, L);
    ctx.save();
    ctx.beginPath(); ctx.arc(L / 2, L / 2, Math.min(radio, L / 2 - 1), 0, 7); ctx.fillStyle = '#1a1a1a'; ctx.fill(); ctx.clip();
    ctx.save();
    ctx.beginPath(); camino(TIERRA); ctx.fillStyle = '#5f9420'; ctx.fill(); ctx.clip();
    for (const [lon, lat, tam, color] of CALOR) {
      const p = this.proy([lon, lat]);
      const visible = Math.sin((lat * Math.PI) / 180) * Math.sin((-incl * Math.PI) / 180) + Math.cos((lat * Math.PI) / 180) * Math.cos((incl * Math.PI) / 180) * Math.cos(((lon + giro) * Math.PI) / 180);
      if (!p || visible < -0.1) continue;
      const rr = Math.max(2, (tam / 57) * radio * 1.25);
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr);
      g.addColorStop(0, color); g.addColorStop(0.55, color + 'cc'); g.addColorStop(1, color + '00');
      ctx.fillStyle = g; ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2);
    }
    ctx.restore();
    ctx.beginPath(); camino(TIERRA); ctx.strokeStyle = '#f5a08c'; ctx.lineWidth = 1.1; ctx.stroke();
    if (d && cerca > 0.85) {
      const p = this.proy([d.lon, d.lat])!, a = (cerca - 0.85) / 0.15, o = (s * 0.7) % 1;
      ctx.globalAlpha = a * (1 - o); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 5 + o * 20, 0, 7); ctx.stroke();
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 5.5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
