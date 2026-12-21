import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { AccionRecepcion, AspirantesRecepcionPort } from '../application/aspirantes-recepcion.port';

const BASE = '/api/aspirantes/recepcion-lotes';

@Injectable({ providedIn: 'root' })
export class AspirantesRecepcionApiService implements AspirantesRecepcionPort {
  private readonly http = inject(HttpClient);
  consultar() { return this.http.get<unknown>(BASE); }
  csrf() { return this.http.get<void>('/sanctum/csrf-cookie'); }
  iniciar(proceso: string, anterior: string, body: FormData) {
    const url = `${BASE}/procesos/${proceso}` + (anterior ? `/revision/${anterior}` : '');
    return this.http.post<unknown>(url, body);
  }
  enviarPdf(id: string, body: FormData) { return this.http.post<unknown>(`${BASE}/${id}/pdf`, body); }
  operar(id: string, accion: AccionRecepcion) { return this.http.post<unknown>(`${BASE}/${id}/${accion}`, null); }
  revision(id: string) { return this.http.get<unknown>(BASE, {params: {revision: id}}); }
  historial() { return this.http.get<unknown>(`${BASE}/historial`); }
}
