import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { AspirantesAceptadosPort, Capacidades, Ficha, Persona } from '../application/aspirantes-aceptados.port';

const BASE = '/api/aspirantes/aceptados';

@Injectable({ providedIn: 'root' })
export class AspirantesAceptadosApiService implements AspirantesAceptadosPort {
  private readonly http = inject(HttpClient);
  capacidades() { return this.http.get<Capacidades>(`${BASE}/capacidades`); }
  csrf() { return this.http.get<void>('/sanctum/csrf-cookie'); }
  buscar(consulta: string) { return this.http.post<{resultados: Persona[]; hay_mas: boolean}>(`${BASE}/buscar`, {consulta}); }
  ficha(id: string) { return this.http.get<Ficha>(`${BASE}/${id}`); }
  documento(id: string, descargar: boolean) {
    return this.http.get(`${BASE}/documentos/${id}/${descargar ? 'descargar' : 'consultar'}`, {responseType: 'blob'});
  }
}
