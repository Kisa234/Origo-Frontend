import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';

import { DevolucionesService } from '../../service/devoluciones.service';
import { AlmacenService } from '../../../inventory/almacenes/service/almacen.service';
import { UiService } from '../../../../shared/services/ui.service';
import { UserNamePipe } from '../../../../shared/pipes/user-name-pipe.pipe';
import { DevolucionConDetalle } from '../../../../shared/models/devolucion';

// Registro de una devolución: datos, reposición, historiales y movimientos enlazados.
@Component({
  selector: 'app-view-devolucion',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule, UserNamePipe],
  templateUrl: './view-devolucion.page.html'
})
export class ViewDevolucionPage implements OnInit {
  readonly ArrowLeft = ArrowLeft;

  devolucion: DevolucionConDetalle | null = null;
  almacenesMap: Record<string, string> = {};
  loading = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private devolucionSvc: DevolucionesService,
    private almacenSvc: AlmacenService,
    private uiSvc: UiService
  ) { }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.goBack();
      return;
    }

    forkJoin({
      devolucion: this.devolucionSvc.getDevolucionById(id),
      almacenes: this.almacenSvc.getAllAlmacenes()
    }).subscribe({
      next: ({ devolucion, almacenes }) => {
        this.devolucion = devolucion;
        this.almacenesMap = Object.fromEntries(almacenes.map(a => [a.id_almacen, a.nombre]));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.status === 404
          ? 'La devolución no existe.'
          : (err?.error?.error || 'No se pudo cargar la devolución.');
        this.uiSvc.alert('error', 'Error', msg);
        this.goBack();
      }
    });
  }

  goBack() {
    this.router.navigate(['/devoluciones']);
  }

  getAlmacenNombre(id?: string | null): string {
    return id ? (this.almacenesMap[id] || id) : '—';
  }

  /**
   * true: el verde se agregó al lote verde existente del cliente (reactivado si estaba eliminado);
   * false: se creó un lote nuevo. El backend lo guarda como detalle.lote_revivido.
   */
  get loteExistente(): boolean | null {
    const v = this.devolucion?.detalle?.lote_revivido;
    return typeof v === 'boolean' ? v : null;
  }

  /** Ruta al histórico de una entidad del historial o movimiento, si tiene página propia */
  historicoLink(entidad: string, id: string): any[] | null {
    switch ((entidad || '').toUpperCase()) {
      case 'LOTE_TOSTADO': return ['/inventory/lotes-tostados/historico', id];
      case 'LOTE': return ['/inventory/lotes-verdes/historico', id];
      default: return null;
    }
  }
}
