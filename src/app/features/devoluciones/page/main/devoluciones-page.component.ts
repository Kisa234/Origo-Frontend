import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Eye, LucideAngularModule, Plus } from 'lucide-angular';

import { DevolucionesService } from '../../service/devoluciones.service';
import { AlmacenService } from '../../../inventory/almacenes/service/almacen.service';
import { UiService } from '../../../../shared/services/ui.service';
import { Devolucion } from '../../../../shared/models/devolucion';

type FiltroReposicion = '' | 'con' | 'sin';

// Devoluciones de lotes tostados de clientes hacia la tienda,
// con reposición opcional de café verde.
@Component({
  selector: 'app-devoluciones-page',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './devoluciones-page.component.html'
})
export class DevolucionesPage implements OnInit {
  readonly Plus = Plus;
  readonly Eye = Eye;

  devoluciones: Devolucion[] = [];
  filteredDevoluciones: Devolucion[] = [];
  almacenesMap: Record<string, string> = {};
  loading = false;

  // Filtros (en el cliente, sobre la lista completa)
  searchTerm = '';
  desde = '';
  hasta = '';
  filtroReposicion: FiltroReposicion = '';

  currentPage = 1;
  pageSize = 10;

  constructor(
    private devolucionSvc: DevolucionesService,
    private almacenSvc: AlmacenService,
    private uiSvc: UiService,
    private router: Router
  ) { }

  ngOnInit() {
    this.getData();
  }

  getData() {
    this.loading = true;
    forkJoin({
      devoluciones: this.devolucionSvc.getDevoluciones(),
      almacenes: this.almacenSvc.getAllAlmacenes()
    }).subscribe({
      next: ({ devoluciones, almacenes }) => {
        this.devoluciones = devoluciones;
        this.almacenesMap = Object.fromEntries(almacenes.map(a => [a.id_almacen, a.nombre]));
        this.applyFilters();
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || 'No se pudieron cargar las devoluciones.';
        this.uiSvc.alert('error', 'Error', msg);
      }
    });
  }

  // ---------- Navegación ----------

  openAdd() {
    this.router.navigate(['/devoluciones/nueva']);
  }

  view(d: Devolucion) {
    this.router.navigate(['/devoluciones', d.id_devolucion]);
  }

  // ---------- Filtros ----------

  applyFilters() {
    const term = this.searchTerm.trim().toLowerCase();
    const desde = this.desde ? new Date(`${this.desde}T00:00:00`) : null;
    const hasta = this.hasta ? new Date(`${this.hasta}T23:59:59.999`) : null;

    this.filteredDevoluciones = this.devoluciones.filter(d => {
      if (term) {
        const texto = [
          d.id_entidad_devuelta,
          d.id_entidad_destino,
          d.id_reposicion,
          d.id_origen_reposicion,
          d.cliente_nombre,
          d.registrado_por_nombre,
          d.motivo
        ].filter(Boolean).join(' ').toLowerCase();
        if (!texto.includes(term)) return false;
      }

      const fecha = new Date(d.fecha);
      if (desde && fecha < desde) return false;
      if (hasta && fecha > hasta) return false;

      if (this.filtroReposicion === 'con' && !d.con_reposicion) return false;
      if (this.filtroReposicion === 'sin' && d.con_reposicion) return false;

      return true;
    });

    this.currentPage = 1;
  }

  clearFilters() {
    this.searchTerm = '';
    this.desde = '';
    this.hasta = '';
    this.filtroReposicion = '';
    this.applyFilters();
  }

  getAlmacenNombre(id?: string | null): string {
    return id ? (this.almacenesMap[id] || id) : '—';
  }

  // ---------- Paginación ----------

  get totalDevoluciones(): number {
    return this.filteredDevoluciones.length;
  }

  get totalPages(): number {
    return Math.ceil(this.totalDevoluciones / this.pageSize) || 1;
  }

  get paginatedDevoluciones(): Devolucion[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredDevoluciones.slice(start, start + this.pageSize);
  }

  get visiblePages(): number[] {
    const total = this.totalPages;
    const current = this.currentPage;

    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  goToPreviousPage() { if (this.currentPage > 1) this.currentPage--; }
  goToNextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
}
