import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

export interface Persona { id_persona:string; num_expediente:string; nombres:string; apellido_paterno:string; apellido_materno:string|null; }
export interface Participacion { id_participacion:string; folio_reclutamiento:string; proceso:string; estado_administrativo:string; fecha_aceptacion:string; }
export interface Contacto { tipo_contacto:string; valor_capturado:string; vigente_desde:string; vigente_hasta:string|null; estado_verificacion:string; }
export interface Documento { id_participacion:string; id_documento:string; folio_normalizado:string; }
export interface Ficha { persona:Persona; participaciones:Participacion[]; contactos:Contacto[]; documentos:Documento[]; puede_consultar:boolean; puede_descargar:boolean; }
export interface Capacidades { consulta:boolean; documentos:boolean; descarga:boolean; }

export interface AspirantesAceptadosPort {
  capacidades(): Observable<Capacidades>;
  csrf(): Observable<void>;
  buscar(consulta: string): Observable<{resultados: Persona[]; hay_mas: boolean}>;
  ficha(id: string): Observable<Ficha>;
  documento(id: string, descargar: boolean): Observable<Blob>;
}

export const ASPIRANTES_ACEPTADOS = new InjectionToken<AspirantesAceptadosPort>('SIGA_ASPIRANTES_ACEPTADOS');
