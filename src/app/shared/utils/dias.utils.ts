/** Días calendario entre dos fechas (ignora la hora). Nunca negativo. */
export function diasCalendarioEntre(desde: string | Date, hasta: string | Date): number {
  const inicio = new Date(desde);
  const fin = new Date(hasta);
  const inicioDia = Date.UTC(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
  const finDia = Date.UTC(fin.getFullYear(), fin.getMonth(), fin.getDate());
  return Math.max(0, Math.round((finDia - inicioDia) / 86_400_000));
}

/** Texto para el tiempo que tomó completar algo, p. ej. "Tomó 3 días en completarse". */
export function textoDiasCompletado(desde: string | Date, hasta: string | Date | null | undefined): string {
  if (!hasta) return '';
  const dias = diasCalendarioEntre(desde, hasta);
  if (dias === 0) return 'Se completó el mismo día de ingreso';
  return `Tomó ${dias} ${dias === 1 ? 'día' : 'días'} en completarse`;
}
