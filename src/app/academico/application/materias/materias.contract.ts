import { InjectionToken } from "@angular/core";
import type { Observable } from "rxjs";

export interface MateriaInstitucional {
  id_materia_horario: string;
  codigo_materia: string | null;
  nombre_materia: string;
  horas_semanales: number | string;
  id_horario: string;
  id_grupo: string;
  id_cohorte: string;
  codigo_grupo: string;
  tipo_generacion: string;
  numero_generacion: number;
  anio_generacion: number;
  nombre_programa: string;
  version: number;
  estado: string;
  vigente_desde: string;
  vigente_hasta: string;
}
export interface ConsultaMaterias {
  q: string;
  estado: string;
  page: number;
}
export interface MateriasResponse {
  data: MateriaInstitucional[];
  meta: {
    total: number;
    current_page: number;
    last_page: number;
    per_page: number;
  };
}

export interface MateriasContract {
  listar(consulta: ConsultaMaterias): Observable<MateriasResponse>;
  reautenticar(password: string): Observable<void>;
  corregirCodigo(materia: MateriaInstitucional, codigo: string): Observable<{ data: { id_horario: string; id_materia_horario: string; codigo_materia: string; }; }>;
}

export const MATERIAS_CONTRACT =
  new InjectionToken<MateriasContract>(
    "SIGA_MATERIAS_CONTRACT",
  );
