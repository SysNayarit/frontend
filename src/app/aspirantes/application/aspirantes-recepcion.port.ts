import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

export type AccionRecepcion = 'cerrar' | 'persistir' | 'aceptar' | 'archivar' | 'rechazar' | 'descartar';

export interface AspirantesRecepcionPort {
  consultar(): Observable<unknown>;
  csrf(): Observable<void>;
  iniciar(proceso: string, anterior: string, body: FormData): Observable<unknown>;
  enviarPdf(id: string, body: FormData): Observable<unknown>;
  operar(id: string, accion: AccionRecepcion): Observable<unknown>;
  revision(id: string): Observable<unknown>;
  historial(): Observable<unknown>;
}

export const ASPIRANTES_RECEPCION = new InjectionToken<AspirantesRecepcionPort>('SIGA_ASPIRANTES_RECEPCION');
