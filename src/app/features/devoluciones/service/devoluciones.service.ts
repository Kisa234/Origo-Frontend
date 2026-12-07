import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  Devolucion,
  DevolucionConDetalle,
  DevolucionLoteTostadoResultado,
  DevolverLoteTostado,
  DevolverYReponerLoteTostado,
  FiltrosDevolucion,
} from '../../../shared/models/devolucion';

@Injectable({ providedIn: 'root' })
export class DevolucionesService {
  private readonly baseUrl = `${environment.apiUrl}/devolucion`;
  // El backend monta las rutas de lote tostado en /loteTostado
  private readonly loteTostadoUrl = `${environment.apiUrl}/loteTostado`;

  constructor(private http: HttpClient) { }

  // ---- Consulta ----

  /** Más recientes primero. Todos los filtros son opcionales. */
  getDevoluciones(filtros: FiltrosDevolucion = {}): Observable<Devolucion[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filtros)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<Devolucion[]>(this.baseUrl, { params });
  }

  /** Detalle con sus historiales y movimientos. 404 si no existe. */
  getDevolucionById(id: string): Observable<DevolucionConDetalle> {
    return this.http.get<DevolucionConDetalle>(`${this.baseUrl}/${id}`);
  }

  // ---- Registro (lote tostado) ----

  /** Devolución sin reposición: el tostado pasa a la tienda. */
  devolverLoteTostado(idLoteTostado: string, body: DevolverLoteTostado): Observable<DevolucionLoteTostadoResultado> {
    return this.http.post<DevolucionLoteTostadoResultado>(
      `${this.loteTostadoUrl}/${idLoteTostado}/devolucion`,
      body
    );
  }

  /** Devolución con reposición de verde al cliente. */
  devolverYReponerLoteTostado(
    idLoteTostado: string,
    body: DevolverYReponerLoteTostado
  ): Observable<DevolucionLoteTostadoResultado> {
    return this.http.post<DevolucionLoteTostadoResultado>(
      `${this.loteTostadoUrl}/${idLoteTostado}/devolucion-reposicion`,
      body
    );
  }
}
