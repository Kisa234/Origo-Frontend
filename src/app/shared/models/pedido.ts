import { Lote } from "./lote";
import { Molienda } from "./molienda";

export interface Pedido {
  id_pedido: string;
  fecha_registro: Date;
  tipo_pedido: string;
  cantidad: number;
  facturado?: boolean;
  estado_pedido: string;

  owned_by_store: boolean;
  id_user?: string;
  usuario_nombre?: string;

  id_lote?: string;
  eliminado: boolean;

  id_nuevoLote?: string;
  id_nuevoLote_tostado?: string;
  id_lote_destino?: string;
  comentario?: string;
  pesos?: number[];

  id_almacen?: string;

  fecha_tueste?: Date | string;
  tostadora?: string;

  id_lote_tostado?: string;
  gramaje?: number;
  molienda?: Molienda;
  id_producto?: string;

  creado_por_id?: string;
  completado_por_id?: string;
  fecha_completado?: Date;

  // Separado físico (solo Venta Verde / Tostado Verde). null = nunca se marcó.
  separado?: boolean | null;
  fecha_separado?: Date | null;
  separado_por_id?: string | null;

  // Monto total del pedido. Opcional, >= 0. En update, null lo borra.
  precio_venta?: number | null;
}

export interface PedidoConLote extends Pedido {
  lote?: Lote | null;
}