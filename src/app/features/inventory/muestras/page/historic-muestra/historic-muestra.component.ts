import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowLeft, Eye, Truck } from 'lucide-angular';
import { UserNamePipe } from '../../../../../shared/pipes/user-name-pipe.pipe';
import { MuestraConInventario } from '../../../../../shared/models/muestra';
import { Historial } from '../../../../../shared/models/historial';
import { Envio } from '../../../../../shared/models/envio';
import { MuestraService } from '../../service/muestra.service';
import { HistorialService } from '../../../../../shared/services/historial.service';
import { EnviosService } from '../../../../envios/service/envios.service';
import { textoDiasCompletado } from '../../../../../shared/utils/dias.utils';

type TipoFiltro = 'TODOS' | 'MUESTRA' | 'HISTORIAL' | 'ENVIO';

interface RegistroVista {
  /** MUESTRA = eventos armados con los campos de la propia muestra (ingreso, completado). */
  tipo: 'MUESTRA' | 'HISTORIAL' | 'ENVIO';
  accion: string;
  comentario: string;
  usuario: string;
  fecha: string | Date;
  raw: MuestraConInventario | Historial | Envio;
}

@Component({
  selector: 'historic-muestra',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    UserNamePipe,
    LucideAngularModule,
  ],
  templateUrl: './historic-muestra.component.html',
})
export class HistoricMuestraComponent implements OnInit {
  readonly ArrowLeft = ArrowLeft;
  readonly Eye = Eye;
  readonly Truck = Truck;

  muestraId = '';
  muestra: MuestraConInventario | null = null;
  noEncontrada = false;

  historial: Historial[] = [];
  envios: Envio[] = [];
  registros: RegistroVista[] = [];

  filtroTipo: TipoFiltro = 'TODOS';
  page = 1;
  pageSize = 5;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly location: Location,
    private readonly router: Router,
    private readonly muestraSvc: MuestraService,
    private readonly historialSvc: HistorialService,
    private readonly enviosSvc: EnviosService,
  ) { }

  ngOnInit(): void {
    this.muestraId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.muestraId) {
      console.error('No se recibió el id de la muestra');
      return;
    }
    this.loadMuestra();
    this.loadHistorial();
    this.loadEnvios();
  }

  /** No hay endpoint de una sola muestra con inventario: se trae la lista (incluye eliminadas) y se busca por id. */
  loadMuestra(): void {
    this.muestraSvc.getMuestrasConInventario(true).subscribe({
      next: (muestras) => {
        this.muestra = (muestras ?? []).find(m => m.id_muestra === this.muestraId) ?? null;
        this.noEncontrada = !this.muestra;
        this.buildRegistros();
      },
      error: (err) => console.error('Error al cargar la muestra:', err)
    });
  }

  loadHistorial(): void {
    this.historialSvc.getByEntidad(this.muestraId).subscribe({
      next: (historial) => {
        this.historial = historial ?? [];
        this.buildRegistros();
      },
      error: (err) => console.error('Error al cargar historial de la muestra:', err)
    });
  }

  loadEnvios(): void {
    this.enviosSvc.getEnviosPorEntidad('MUESTRA', this.muestraId).subscribe({
      next: (envios) => {
        this.envios = envios ?? [];
        this.buildRegistros();
      },
      error: (err) => console.error('Error al cargar envíos de la muestra:', err)
    });
  }

  private buildRegistros(): void {
    const eventosMuestra: RegistroVista[] = [];
    if (this.muestra) {
      eventosMuestra.push({
        tipo: 'MUESTRA',
        accion: 'Ingreso',
        comentario: `Ingreso de ${this.muestra.peso} gr`,
        usuario: '',
        fecha: this.muestra.fecha_registro,
        raw: this.muestra
      });
      if (this.muestra.completado && this.muestra.fecha_completado) {
        eventosMuestra.push({
          tipo: 'MUESTRA',
          accion: 'Completado',
          comentario: textoDiasCompletado(this.muestra.fecha_registro, this.muestra.fecha_completado),
          usuario: this.muestra.completado_por_id || '',
          fecha: this.muestra.fecha_completado,
          raw: this.muestra
        });
      }
    }

    const historialMapeado: RegistroVista[] = this.historial.map(h => ({
      tipo: 'HISTORIAL',
      accion: h.accion,
      comentario: h.comentario || 'N/A',
      usuario: h.id_user,
      fecha: h.fecha_registro,
      raw: h
    }));

    const enviosMapeados: RegistroVista[] = this.envios.map(e => ({
      tipo: 'ENVIO',
      accion: this.labelEstadoEnvio(e.estado),
      comentario: `${e.numero_correlativo}${e.medio_envio ? ' · ' + e.medio_envio : ''}`,
      usuario: e.registrado_por_id,
      fecha: e.fecha_entrega_real || e.fecha_despacho_real || e.fecha_registro,
      raw: e
    }));

    this.registros = [...eventosMuestra, ...historialMapeado, ...enviosMapeados]
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    this.page = 1;
  }

  labelEstadoEnvio(estado: string): string {
    const labels: Record<string, string> = {
      PENDIENTE: 'Creado',
      PROGRAMADO: 'Programado',
      DESPACHADO: 'Despachado',
      EN_TRANSITO: 'En tránsito',
      ENTREGADO: 'Entregado',
      CANCELADO: 'Cancelado',
      DEVUELTO: 'Devuelto',
    };
    return labels[estado] || estado;
  }

  get diasCompletado(): string {
    if (!this.muestra?.completado) return '';
    return textoDiasCompletado(this.muestra.fecha_registro, this.muestra.fecha_completado);
  }

  get variedades(): string {
    const v = this.muestra?.variedades as unknown;
    if (Array.isArray(v)) return v.join(', ') || '—';
    return (v as string) || '—';
  }

  get pesoTotalInventarios(): number {
    return (this.muestra?.inventarioMuestras ?? []).reduce((total, inv) => total + (inv.peso || 0), 0);
  }

  onFiltroChange(): void {
    this.page = 1;
  }

  get registrosFiltrados(): RegistroVista[] {
    if (this.filtroTipo === 'TODOS') return this.registros;
    return this.registros.filter(r => r.tipo === this.filtroTipo);
  }

  get registrosPaginados(): RegistroVista[] {
    const start = (this.page - 1) * this.pageSize;
    return this.registrosFiltrados.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.registrosFiltrados.length / this.pageSize));
  }

  openRegistroHistorial(r: RegistroVista): void {
    if (r.tipo !== 'HISTORIAL') return;
    this.router.navigate(['/historial', (r.raw as Historial).id_historial]);
  }

  openEnvio(r: RegistroVista): void {
    const envio = r.raw as Envio;
    if (!envio?.id_envio) return;
    this.router.navigate(['/envios', envio.id_envio]);
  }

  prevPage(): void { if (this.page > 1) this.page--; }
  nextPage(): void { if (this.page < this.totalPages) this.page++; }

  goBack(): void {
    this.location.back();
  }
}
