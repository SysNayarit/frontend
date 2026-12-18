import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap, throwError, timeout } from 'rxjs';

export const CATEGORIAS_IDENTIDAD = ['RC-01', 'RC-02', 'RC-03', 'RC-04', 'RC-05', 'SIN_CATEGORIA'] as const;
export type CategoriaIdentidad = typeof CATEGORIAS_IDENTIDAD[number];
export interface ContextoPreliminar {
  readonly folio: string | null;
  readonly estatus: string | null;
  readonly contactos: Readonly<Record<string, string>>;
  readonly incidencias: readonly string[];
  readonly contexto_favorable: boolean;
  readonly es_aceptacion: false;
}
export interface ProcesoPrueba { readonly id_proceso: string; readonly descripcion: string; }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export type ConciliacionPreliminar =
  | { readonly estado: 'NO_EVALUADA' | 'NO_DISPONIBLE'; readonly es_aceptacion: false }
  | { readonly estado: 'COMPLETADA'; readonly es_aceptacion: false;
      readonly resumen: Readonly<Record<CategoriaIdentidad, number>>;
      readonly favorables: number; readonly pendientes: number;
      readonly filas: readonly { readonly fila: number; readonly categoria: CategoriaIdentidad;
        readonly casos: readonly string[]; readonly incidencias: readonly string[]; readonly contexto?: ContextoPreliminar }[] };

export interface ResultadoServidor {
  readonly tipo: 'INSPECCION_PRELIMINAR_EXCEL';
  readonly estado: 'SIN_OBSERVACIONES_PRELIMINARES' | 'OBSERVADA';
  readonly es_aceptacion: false;
  readonly conciliacion?: ConciliacionPreliminar;
  readonly resumen: { readonly filas_excel: number; readonly observaciones_excel: number; readonly observaciones_mostradas: number };
  readonly hay_mas_observaciones: boolean;
  readonly observaciones: readonly { readonly fila: number; readonly campo: string; readonly codigo: string }[];
}

function objeto(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function entero(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}
function validarContexto(v: unknown, categoria: CategoriaIdentidad): ContextoPreliminar {
  const fallo = (): never => { throw new Error('RESPUESTA_INVALIDA'); };
  if (!objeto(v) || v['es_aceptacion'] !== false || typeof v['contexto_favorable'] !== 'boolean' ||
      !(v['folio'] === null || (typeof v['folio'] === 'string' && /^RFP-0[1-5]$/.test(v['folio']))) ||
      !(v['estatus'] === null || (typeof v['estatus'] === 'string' && /^REI-0[1-5]$/.test(v['estatus']))) ||
      !Array.isArray(v['incidencias']) || v['incidencias'].length > 10 || !v['incidencias'].every(c => typeof c === 'string' && /^(FUENTE_INCOMPLETA|CFOL-0[1-4]|F0[1-4]|D02|IDENTIDAD_NO_CONCILIADA)$/.test(c))) return fallo();
  // PHP serializa un array vacío como []; solo se acepta ese caso.
  const contactos: Record<string,string> = {};
  const c = v['contactos'];
  const tipos = ['TELEFONO_LOCAL','TELEFONO_CELULAR','CORREO_PERSONAL','TELEFONO_ALTERNO'];
  const favorableIdentidad = categoria === 'RC-01' || categoria === 'RC-02';
  if (favorableIdentidad) {
    if (!objeto(c) || Object.keys(c).length !== 4) return fallo();
    for (const t of tipos) {
      const valor = c[t];
      if (typeof valor !== 'string' || !/^RCT-0[1-5]$/.test(valor)) return fallo();
      contactos[t] = valor;
    }
    if (v['folio'] === null || v['estatus'] === null) return fallo();
  } else if (!Array.isArray(c) || c.length !== 0 || v['estatus'] !== null) return fallo();
  const favorable = favorableIdentidad && (v['folio'] === 'RFP-01' || v['folio'] === 'RFP-02') &&
    (v['estatus'] === 'REI-01' || v['estatus'] === 'REI-05') && !Object.values(contactos).includes('RCT-05');
  if (v['contexto_favorable'] !== favorable) return fallo();
  return { folio:v['folio'], estatus:v['estatus'], contactos, incidencias:[...v['incidencias']] as string[], contexto_favorable:favorable, es_aceptacion:false };
}
function validarConciliacion(v: unknown, filas: number, observaciones: number): ConciliacionPreliminar {
  const invalida = (): never => { throw new Error('RESPUESTA_INVALIDA'); };
  if (!objeto(v) || v['es_aceptacion'] !== false) return invalida();
  if (v['estado'] === 'NO_EVALUADA' && observaciones > 0) return { estado: 'NO_EVALUADA', es_aceptacion: false };
  if (v['estado'] === 'NO_DISPONIBLE' && observaciones === 0) return { estado: 'NO_DISPONIBLE', es_aceptacion: false };
  if (v['estado'] !== 'COMPLETADA' || observaciones !== 0 || filas === 0 || !objeto(v['resumen']) ||
      !Array.isArray(v['filas']) || v['filas'].length !== filas) return invalida();
  const resumen = Object.fromEntries(CATEGORIAS_IDENTIDAD.map(c => [c, 0])) as Record<CategoriaIdentidad, number>;
  const categorias = v['resumen'];
  const vistos = new Set<number>();
  const codigos = (valor: unknown, patron: RegExp): string[] => {
    if (!Array.isArray(valor) || valor.length > 20 || !valor.every(c => typeof c === 'string' && patron.test(c))) return invalida();
    return [...valor] as string[];
  };
  const detalle = v['filas'].map((f: unknown) => {
    if (!objeto(f) || !entero(f['fila']) || f['fila'] < 2 || f['fila'] > 1048576 || vistos.has(f['fila']) ||
        !CATEGORIAS_IDENTIDAD.includes(f['categoria'] as CategoriaIdentidad)) return invalida();
    const categoria = f['categoria'] as CategoriaIdentidad;
    vistos.add(f['fila']);
    resumen[categoria]++;
    return { fila: f['fila'], categoria, casos: codigos(f['casos'], /^C0[1-7]$/),
      incidencias: codigos(f['incidencias'], /^(CM-0[1-6]|CANDIDATO_INCONSISTENTE|BUSQUEDA_INCOMPLETA)$/),
      ...(f['contexto'] === undefined ? {} : { contexto: validarContexto(f['contexto'], categoria) }) };
  });
  const favorables = resumen['RC-01'] + resumen['RC-02'];
  const pendientes = filas - favorables;
  if (CATEGORIAS_IDENTIDAD.some(c => categorias[c] !== resumen[c]) ||
      v['favorables'] !== favorables || v['pendientes'] !== pendientes) return invalida();
  return { estado: 'COMPLETADA', es_aceptacion: false, resumen, favorables, pendientes, filas: detalle };
}

export function validarRespuestaExcel(v: unknown): ResultadoServidor {
  if (!objeto(v) || v['tipo'] !== 'INSPECCION_PRELIMINAR_EXCEL' || v['es_aceptacion'] !== false ||
      (v['estado'] !== 'SIN_OBSERVACIONES_PRELIMINARES' && v['estado'] !== 'OBSERVADA') ||
      !objeto(v['resumen']) || !Array.isArray(v['observaciones']) || typeof v['hay_mas_observaciones'] !== 'boolean') {
    throw new Error('RESPUESTA_INVALIDA');
  }
  const r = v['resumen'];
  const filas = r['filas_excel'], total = r['observaciones_excel'], mostradas = r['observaciones_mostradas'];
  if (!entero(filas) || filas > 1000 || !entero(total) || !entero(mostradas) || mostradas !== Math.min(total, 100) ||
      v['observaciones'].length !== mostradas || v['hay_mas_observaciones'] !== (total > mostradas) ||
      (v['estado'] === 'SIN_OBSERVACIONES_PRELIMINARES') !== (total === 0)) throw new Error('RESPUESTA_INVALIDA');
  const observaciones = v['observaciones'].map((o: unknown) => {
    if (!objeto(o) || !entero(o['fila']) || o['fila'] > 1048576 || typeof o['campo'] !== 'string' ||
        typeof o['codigo'] !== 'string' || !/^[A-Z][A-Z0-9_]{0,79}$/.test(o['codigo']) || o['campo'].length > 100) throw new Error('RESPUESTA_INVALIDA');
    return { fila: o['fila'], campo: o['campo'], codigo: o['codigo'] };
  });
  const conciliacion = v['conciliacion'] === undefined ? undefined : validarConciliacion(v['conciliacion'], filas, total);
  return { tipo: 'INSPECCION_PRELIMINAR_EXCEL', estado: v['estado'], es_aceptacion: false,
    ...(conciliacion === undefined ? {} : { conciliacion }),
    resumen: { filas_excel: filas, observaciones_excel: total, observaciones_mostradas: mostradas },
    hay_mas_observaciones: v['hay_mas_observaciones'], observaciones };
}

@Injectable({ providedIn: 'root' })
export class AspirantesExcelApiService {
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
