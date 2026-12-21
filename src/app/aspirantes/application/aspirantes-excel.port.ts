import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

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
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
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

export function objeto(v: unknown): v is Record<string, unknown> {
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

export interface AspirantesExcelPort {
  procesos(): Observable<readonly ProcesoPrueba[]>;
  inspeccionar(archivo: File, proceso?: string): Observable<ResultadoServidor>;
  mensajeError(error: unknown): string;
}

export const ASPIRANTES_EXCEL = new InjectionToken<AspirantesExcelPort>('SIGA_ASPIRANTES_EXCEL');
