import { Historial } from './historial';
import { Lote } from './lote';
import { LoteTostado } from './lote-tostado';
import { MovimientoAlmacen } from './movimiento-almacen';

export enum TipoDevolucion {
  LOTE_TOSTADO = 'LOTE_TOSTADO',
}

/** Fila del registro de devoluciones (GET /devolucion). */
export interface Devolucion {
  id_devolucion: string;
  tipo: TipoDevolucion | string;
  fecha: string | Date;
  motivo: string;
  registrado_por_id: string;
  id_user_cliente?: string | null;

  // Lo devuelto: A (cliente) -> A′ (tienda)
  entidad: string;
  id_entidad_devuelta: string;
  cantidad: number;
  id_almacen_origen: string;
  id_entidad_destino?: string | null;
  id_almacen_destino: string;

  // Reposición de verde (solo si con_reposicion)
  con_reposicion: boolean;
  entidad_reposicion?: string | null;
  id_origen_reposicion?: string | null;
  id_reposicion?: string | null;
  cantidad_reposicion?: number | null;
  id_almacen_reposicion?: string | null;

  /** Datos propios del tipo, ej. { lote_revivido: true } */
  detalle?: any;

  registrado_por_nombre?: string | null;
  cliente_nombre?: string | null;
}

/** GET /devolucion/:id */
export interface DevolucionConDetalle extends Devolucion {
  historiales: Historial[];
  movimientos: MovimientoAlmacen[];
}

/** Filtros opcionales de GET /devolucion. Fechas en formato YYYY-MM-DD. */
export interface FiltrosDevolucion {
  tipo?: TipoDevolucion;
  id_user_cliente?: string;
  /** Busca en lo devuelto, el destino, el origen de la reposición y la reposición */
  id_entidad?: string;
  desde?: string;
  hasta?: string;
}

/** Body de POST /lote-tostado/:id/devolucion */
export interface DevolverLoteTostado {
  cantidad_tostado_kg: number;
  /** Almacén donde está el lote tostado del cliente */
  id_almacen: string;
  /** Almacén de la tienda donde queda lo devuelto */
  id_almacen_tienda: string;
  motivo: string;
}

/** Body de POST /lote-tostado/:id/devolucion-reposicion */
export interface DevolverYReponerLoteTostado extends DevolverLoteTostado {
  cantidad_verde_kg: number;
  id_almacen_verde: string;
  /** Opcional: si no viene, sale del lote de tienda del que salió el lote del cliente */
  id_lote_origen?: string;
}

/** Respuesta de ambos POST de devolución */
export interface DevolucionLoteTostadoResultado {
  id_devolucion: string;
  lote_tostado_cliente: LoteTostado;
  lote_tostado_tienda: LoteTostado;
  cantidad_tostado_kg: number;
  lote_reposicion?: Lote;
  id_lote_origen_reposicion?: string;
  cantidad_verde_kg?: number;
  lote_revivido?: boolean;
}
