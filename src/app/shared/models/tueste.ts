export interface Tueste {
   id_tueste                 :string,
   num_batch                 :number,
   id_lote                   :string,
   owned_by_store            :boolean,
   id_cliente?               :string,
   tostadora                 :string,
   id_pedido                 :string,
   densidad                  :number,
   humedad                   :number,
   peso_entrada              :number,
   fecha_tueste              :Date,
   estado_tueste             :string,
   temperatura_entrada       :number,
   llama_inicial             :number,
   aire_inicial              :number,
   punto_no_retorno          :number,
   tiempo_despues_crack      :number,
   temperatura_crack         :number,
   temperatura_salida        :number,
   tiempo_total              :number,
   porcentaje_caramelizacion :number,
   desarrollo                :number,
   grados_desarrollo         :number,
   peso_salida               :number,
   merma                     :number,
   agtrom_comercial          :number,
   agtrom_gourmet            :number,
   id_analisis_rapido        :number,
   id_lote_tostado           :number,
   eliminado                 :number,

   // Fases: completar (tostador) y finalizar (ayudante). Fechas y responsables los pone el servidor.
   fecha_registro?           :Date,
   fecha_completado?         :Date | null,
   completado_por_id?        :string | null,
   fecha_finalizado?         :Date | null,
   finalizado_por_id?        :string | null,
}

/** Body de PUT /tueste/completar/:id (fase 1). Al menos un campo. */
export type TuesteValoresTostado = Partial<Pick<Tueste,
   'temperatura_entrada' | 'llama_inicial' | 'aire_inicial' | 'punto_no_retorno' |
   'tiempo_despues_crack' | 'temperatura_crack' | 'temperatura_salida' | 'tiempo_total' |
   'porcentaje_caramelizacion' | 'desarrollo' | 'grados_desarrollo'>>;

/** Valores de PUT /tueste/finalizar/:id (fase 2). Los cuatro obligatorios. */
export type TuesteValoresSalida = Pick<Tueste,
   'peso_salida' | 'merma' | 'agtrom_comercial' | 'agtrom_gourmet'>;