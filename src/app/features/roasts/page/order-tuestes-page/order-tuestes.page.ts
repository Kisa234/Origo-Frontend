import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Edit, Check } from 'lucide-angular';

import { RoastsService } from '../../service/roasts.service';
import { PedidoService } from '../../../orders/service/orders.service';
import { UserNamePipe } from '../../../../shared/pipes/user-name-pipe.pipe';
import { EditRoastComponent } from '../../components/edit-roast/edit-roast.component';
import { CompleteRoastComponent } from '../../components/complete-roast/complete-roast.component';

import { Tueste } from '../../../../shared/models/tueste';
import { Pedido } from '../../../../shared/models/pedido';

@Component({
  selector: 'app-order-tuestes-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DatePipe,
    LucideAngularModule,
    UserNamePipe,
    EditRoastComponent,
    CompleteRoastComponent,
  ],
  templateUrl: './order-tuestes.page.html'
})
export class OrderTuestesPage implements OnInit {
  readonly ArrowLeft = ArrowLeft;
  readonly Edit = Edit;
  readonly Check = Check;

  idPedido = '';
  pedido: Pedido | null = null;
  roasts: Tueste[] = [];
  isLoading = false;

  showEdit = false;
  showComplete = false;
  selectedId = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private roastsSvc: RoastsService,
    private pedidoSvc: PedidoService,
  ) { }

  ngOnInit(): void {
    this.idPedido = this.route.snapshot.paramMap.get('id_pedido') || '';
    if (!this.idPedido) return;

    this.pedidoSvc.getPedidoById(this.idPedido).subscribe(p => this.pedido = p);
    this.loadRoasts();
  }

  loadRoasts(): void {
    this.isLoading = true;
    this.roastsSvc.getTuestesByPedido(this.idPedido).subscribe({
      next: (list) => {
        this.roasts = [...list].sort((a, b) => (Number(a.num_batch) || 0) - (Number(b.num_batch) || 0));
        this.isLoading = false;
      },
      error: () => {
        this.roasts = [];
        this.isLoading = false;
      }
    });
  }

  /**
   * Fase del batch:
   * - pendiente: falta la fase 1 (completar, tostador).
   * - tostado: fase 1 hecha, falta la fase 2 (finalizar, ayudante).
   * - finalizado: estado_tueste "Completado".
   */
  fase(r: Tueste): 'pendiente' | 'tostado' | 'finalizado' {
    if (r.estado_tueste === 'Completado' || r.fecha_finalizado) return 'finalizado';
    if (r.fecha_completado) return 'tostado';
    return 'pendiente';
  }

  faseLabel(r: Tueste): string {
    switch (this.fase(r)) {
      case 'finalizado': return 'Completado';
      case 'tostado': return 'Tostado';
      default: return 'Pendiente';
    }
  }

  faseClass(r: Tueste): string {
    switch (this.fase(r)) {
      case 'finalizado': return 'bg-green-100 text-green-700';
      case 'tostado': return 'bg-blue-100 text-blue-700';
      default: return 'bg-yellow-100 text-yellow-700';
    }
  }

  openEdit(id: string): void {
    this.selectedId = id;
    this.showEdit = true;
  }

  onRoasterUpdated(): void {
    this.showEdit = false;
    this.loadRoasts();
  }

  openComplete(id: string): void {
    this.selectedId = id;
    this.showComplete = true;
  }

  onCompleted(): void {
    this.showComplete = false;
    this.loadRoasts();
  }

  goBack(): void {
    this.router.navigate(['/roasts']);
  }
}