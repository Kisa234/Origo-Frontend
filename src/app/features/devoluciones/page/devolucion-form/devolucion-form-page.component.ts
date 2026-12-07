import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Check, LucideAngularModule } from 'lucide-angular';

import { DevolucionesService } from '../../service/devoluciones.service';
import { LoteTostadoService } from '../../../inventory/lotes-tostados/service/lote-tostado.service';
import { LoteService } from '../../../inventory/lotes-verdes/service/lote.service';
import { AlmacenService } from '../../../inventory/almacenes/service/almacen.service';
import { UserService } from '../../../users/service/users-service.service';
import { UiService } from '../../../../shared/services/ui.service';
import { SelectSearchComponent } from '../../../../shared/components/select-search/select-search.component';

import { User } from '../../../../shared/models/user';
import { Almacen } from '../../../../shared/models/almacen';
import { LoteTostadoConInventario } from '../../../../shared/models/lote-tostado';
import { LoteVerdeConInventario } from '../../../../shared/models/lote';
import {
  DevolucionLoteTostadoResultado,
  DevolverLoteTostado,
  DevolverYReponerLoteTostado
} from '../../../../shared/models/devolucion';

// Registrar la devolución de un lote tostado de cliente a la tienda,
// con reposición opcional de café verde.
@Component({
  selector: 'app-devolucion-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule, SelectSearchComponent],
  templateUrl: './devolucion-form-page.component.html'
})
export class DevolucionFormPage implements OnInit {
  readonly Check = Check;

  // Catálogos
  clientes: User[] = [];
  lotesTostadosCliente: LoteTostadoConInventario[] = [];
  almacenes: Almacen[] = [];
  lotesVerdesTienda: LoteVerdeConInventario[] = [];

  // Opciones según la selección
  lotesDelCliente: LoteTostadoConInventario[] = [];
  almacenesConStock: { id_almacen: string; nombre: string; cantidad_kg: number }[] = [];
  almacenesVerde: { id_almacen: string; nombre: string; cantidad_kg?: number }[] = [];

  // Formulario
  id_user = '';
  id_lote_tostado = '';
  id_almacen = '';
  id_almacen_tienda = '';
  cantidad_tostado_kg: number | null = null;
  motivo = '';

  reponer = false;
  id_lote_origen = '';
  id_almacen_verde = '';
  cantidad_verde_kg: number | null = null;
  /** Equivalente en tostado del verde a reponer; solo para calcular, no se envía */
  tostado_reposicion_kg: number | null = null;

  loading = false;
  saving = false;

  constructor(
    private router: Router,
    private devolucionSvc: DevolucionesService,
    private loteTostadoSvc: LoteTostadoService,
    private loteSvc: LoteService,
    private almacenSvc: AlmacenService,
    private userSvc: UserService,
    private uiSvc: UiService
  ) { }

  ngOnInit() {
    this.loading = true;
    forkJoin({
      users: this.userSvc.getUsers(),
      lotesTostados: this.loteTostadoSvc.getLotesTostadosConInventario(),
      almacenes: this.almacenSvc.getAlmacenesActivos(),
      lotesVerdes: this.loteSvc.getLotesVerdesConInventario()
    }).subscribe({
      next: ({ users, lotesTostados, almacenes, lotesVerdes }) => {
        this.almacenes = almacenes;

        // Solo lotes tostados de clientes, vigentes y con stock
        this.lotesTostadosCliente = lotesTostados.filter(l =>
          !l.owned_by_store && !l.eliminado && this.getStockTotal(l) > 0
        );

        // Solo clientes que tienen algún lote tostado para devolver
        const idsConLotes = new Set(this.lotesTostadosCliente.map(l => l.id_user));
        this.clientes = users.filter(u => u.rol === 'cliente' && idsConLotes.has(u.id_user));

        // Lotes verdes de la tienda con stock, para la reposición
        this.lotesVerdesTienda = lotesVerdes.filter(l =>
          l.owned_by_store && !l.eliminado &&
          l.inventarioLotes.some(i => (i.cantidad_kg || 0) > 0)
        );

        this.actualizarAlmacenesVerde();
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || 'No se pudieron cargar los datos.';
        this.uiSvc.alert('error', 'Error', msg);
      }
    });
  }

  // ---------- Selección ----------

  onClienteChange() {
    this.lotesDelCliente = this.lotesTostadosCliente.filter(l => l.id_user === this.id_user);
    this.id_lote_tostado = '';
    this.onLoteChange();
  }

  onLoteChange() {
    const lote = this.loteSeleccionado;
    this.id_almacen = '';

    this.almacenesConStock = lote
      ? lote.inventarioLotesTostados
        .filter(i => (i.cantidad_kg || 0) > 0)
        .map(i => ({
          id_almacen: i.id_almacen,
          nombre: i.almacen?.nombre || this.getAlmacenNombre(i.id_almacen),
          cantidad_kg: i.cantidad_kg
        }))
      : [];

    // Si solo hay un almacén con stock, se selecciona solo
    if (this.almacenesConStock.length === 1) {
      this.id_almacen = this.almacenesConStock[0].id_almacen;
    }

  }


  onLoteOrigenChange() {
    this.id_almacen_verde = '';
    this.actualizarAlmacenesVerde();
  }

  /** Almacenes donde el lote verde elegido tiene stock */
  private actualizarAlmacenesVerde() {
    const lote = this.lotesVerdesTienda.find(l => l.id_lote === this.id_lote_origen);
    this.almacenesVerde = lote
      ? lote.inventarioLotes
        .filter(i => (i.cantidad_kg || 0) > 0)
        .map(i => ({
          id_almacen: i.id_almacen,
          nombre: i.almacen?.nombre || this.getAlmacenNombre(i.id_almacen),
          cantidad_kg: i.cantidad_kg
        }))
      : [];

    if (this.almacenesVerde.length === 1) {
      this.id_almacen_verde = this.almacenesVerde[0].id_almacen;
    }
  }

  // ---------- Derivados ----------

  get loteSeleccionado(): LoteTostadoConInventario | undefined {
    return this.lotesDelCliente.find(l => l.id_lote_tostado === this.id_lote_tostado);
  }

  /** Stock del lote tostado en el almacén elegido */
  get disponibleTostado(): number {
    return this.almacenesConStock.find(a => a.id_almacen === this.id_almacen)?.cantidad_kg ?? 0;
  }

  /** Stock del lote verde elegido en el almacén de verde (null si falta elegir) */
  get disponibleVerde(): number | null {
    if (!this.id_lote_origen || !this.id_almacen_verde) return null;
    return this.almacenesVerde.find(a => a.id_almacen === this.id_almacen_verde)?.cantidad_kg ?? 0;
  }

  // Verde y tostado enlazados, con los mismos factores que la orden de tueste
  onVerdeReposicionChange() {
    this.tostado_reposicion_kg = Math.round((this.cantidad_verde_kg || 0) * 0.85);
  }

  onTostadoReposicionChange() {
    this.cantidad_verde_kg = Math.round((this.tostado_reposicion_kg || 0) * 1.15);
  }

  getStockTotal(lote: LoteTostadoConInventario): number {
    return (lote.inventarioLotesTostados || []).reduce((t, i) => t + (i.cantidad_kg || 0), 0);
  }

  getAlmacenNombre(id: string): string {
    return this.almacenes.find(a => a.id_almacen === id)?.nombre || id;
  }

  // ---------- Guardar / cancelar ----------

  onCancel() {
    this.router.navigate(['/devoluciones']);
  }

  private validar(): string | null {
    if (!this.id_user) return 'Debes seleccionar el cliente.';
    if (!this.id_lote_tostado) return 'Debes seleccionar el lote tostado.';
    if (!this.id_almacen) return 'Debes seleccionar el almacén del lote tostado.';
    if (!this.cantidad_tostado_kg || this.cantidad_tostado_kg <= 0)
      return 'La cantidad devuelta debe ser mayor a 0.';
    if (this.cantidad_tostado_kg > this.disponibleTostado)
      return `La cantidad devuelta excede el stock del almacén. Disponible: ${this.disponibleTostado} gr.`;
    if (!this.id_almacen_tienda) return 'Debes seleccionar el almacén de la tienda.';
    if (!this.motivo.trim()) return 'Debes ingresar el motivo de la devolución.';

    if (this.reponer) {
      if (!this.cantidad_verde_kg || this.cantidad_verde_kg <= 0)
        return 'La cantidad de verde a reponer debe ser mayor a 0.';
      if (!this.id_lote_origen) return 'Debes seleccionar el lote verde de origen.';
      if (!this.id_almacen_verde) return 'Debes seleccionar el almacén del verde.';
      const disponible = this.disponibleVerde;
      if (disponible !== null && this.cantidad_verde_kg > disponible)
        return `La cantidad de verde excede el stock del almacén. Disponible: ${disponible} gr.`;
    }
    return null;
  }

  async onSave() {
    const error = this.validar();
    if (error) {
      this.uiSvc.alert('warning', 'Revisa el formulario', error);
      return;
    }

    const ok = await this.uiSvc.confirm({
      title: 'Registrar Devolución',
      message: this.reponer
        ? `Se devolverán ${this.cantidad_tostado_kg} kg del lote ${this.id_lote_tostado} a la tienda y se repondrán ${this.cantidad_verde_kg} gr de verde al cliente. ¿Continuar?`
        : `Se devolverán ${this.cantidad_tostado_kg} kg del lote ${this.id_lote_tostado} a la tienda. ¿Continuar?`,
      confirmText: 'Registrar',
      cancelText: 'Cancelar'
    });
    if (!ok) return;

    const base: DevolverLoteTostado = {
      cantidad_tostado_kg: this.cantidad_tostado_kg!,
      id_almacen: this.id_almacen,
      id_almacen_tienda: this.id_almacen_tienda,
      motivo: this.motivo.trim()
    };

    const request$ = this.reponer
      ? this.devolucionSvc.devolverYReponerLoteTostado(this.id_lote_tostado, {
        ...base,
        cantidad_verde_kg: this.cantidad_verde_kg!,
        id_almacen_verde: this.id_almacen_verde,
        id_lote_origen: this.id_lote_origen
      } as DevolverYReponerLoteTostado)
      : this.devolucionSvc.devolverLoteTostado(this.id_lote_tostado, base);

    this.saving = true;
    request$.subscribe({
      next: (res: DevolucionLoteTostadoResultado) => {
        this.uiSvc.alert('success', 'Devolución registrada', 'La devolución se registró correctamente.');
        // Llevar al registro de la devolución recién creada
        this.router.navigate(['/devoluciones', res.id_devolucion]);
      },
      error: (err) => {
        this.saving = false;
        const msg = err?.error?.error || 'No se pudo registrar la devolución.';
        this.uiSvc.alert('error', 'Error', msg);
      }
    });
  }
}
