import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap, throwError, timeout } from 'rxjs';
import { validarRespuestaExcel, objeto, UUID, type ProcesoPrueba, type ResultadoServidor, type AspirantesExcelPort } from '../application/aspirantes-excel.port';

@Injectable({ providedIn: 'root' })
export class AspirantesExcelApiService implements AspirantesExcelPort {
  private readonly http = inject(HttpClient);
  procesos(): Observable<readonly ProcesoPrueba[]> {
    return this.http.get<unknown>('/api/aspirantes/procesos-prueba').pipe(timeout(15000), map(v => {
      if (!objeto(v) || v['es_aceptacion'] !== false || !Array.isArray(v['procesos']) || v['procesos'].length > 2) throw new Error('RESPUESTA_INVALIDA');
      return v['procesos'].map((p: unknown) => {
        if (!objeto(p) || typeof p['id_proceso'] !== 'string' || !UUID.test(p['id_proceso']) || typeof p['descripcion'] !== 'string' || p['descripcion'].length > 200) throw new Error('RESPUESTA_INVALIDA');
        return { id_proceso:p['id_proceso'], descripcion:p['descripcion'] };
      });
    }));
  }
  inspeccionar(archivo: File, proceso?: string): Observable<ResultadoServidor> {
    if (!/\.xlsx$/i.test(archivo.name) || archivo.size <= 0 || archivo.size > 5 * 1024 * 1024) {
      return throwError(() => new Error('ARCHIVO_INVALIDO'));
    }
    if (proceso !== undefined && !UUID.test(proceso)) return throwError(() => new Error('PROCESO_INVALIDO'));
    const url = proceso ? `/api/aspirantes/procesos/${proceso}/inspecciones/excel` : '/api/aspirantes/inspecciones/excel';
    const datos = new FormData();
    datos.append('archivo', archivo, 'archivo.xlsx');
    return this.http.get<void>('/sanctum/csrf-cookie').pipe(
      switchMap(() => this.http.post<unknown>(url, datos)),
      timeout(60000), map(validarRespuestaExcel), map(r => {
        if (r.conciliacion?.estado === 'COMPLETADA' && r.conciliacion.filas.some(f => (f.contexto !== undefined) !== (proceso !== undefined))) throw new Error('RESPUESTA_INVALIDA');
        return r;
      }),
    );
  }
  mensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 401: return 'Se requiere una sesión válida en SIGA.';
        case 403: return 'SIGA no autorizó la inspección de Aspirantes.';
        case 413: return 'El archivo excede el tamaño permitido.';
        case 415: return 'Se requiere un archivo XLSX.';
        case 419: return 'La sesión no pudo validarse. Inicia sesión nuevamente.';
        case 422: return 'El servidor rechazó el archivo o excede el límite de filas.';
        case 429: return 'Se alcanzó el límite de inspecciones. Intenta más tarde.';
        default: return 'No se pudo completar la inspección en el servidor.';
      }
    }
    return error instanceof Error && error.message === 'ARCHIVO_INVALIDO'
      ? 'Selecciona un archivo XLSX de hasta 5 MiB.' : 'No se obtuvo un resultado válido del servidor.';
  }
}
