import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { WorkforcePage } from "./workforce.service";

export interface WorkforceUnit {
  id_unidad: string;
  codigo: string;
  nombre: string;
  activa: boolean;
  id_unidad_padre: string | null;
  nombre_unidad_padre?: string | null;
}

export interface AssignmentMember {
  id_personal: string;
  numero_personal: string;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  estatus_laboral: string;
  id_adscripcion: string | null;
  id_unidad: string | null;
  nombre_unidad: string | null;
  codigo_unidad: string | null;
  vigente_desde: string | null;
}

export interface AssignmentRecord {
  id_adscripcion: string;
  id_personal: string;
  id_unidad: string;
  id_adscripcion_anterior: string | null;
  tipo_movimiento: "ADSCRIPCION_INICIAL" | "TRASLADO";
  motivo: string | null;
  vigente_desde: string;
  vigente_hasta?: string | null;
  creado_por_usuario_id: number;
  nombre_unidad?: string;
  codigo_unidad?: string;
}

export interface UnitInput {
  codigo: string;
  nombre: string;
  id_unidad_padre: string | null;
}

export interface AssignmentInput {
  id_unidad: string;
  id_adscripcion_anterior: string | null;
  motivo: string | null;
}

@Injectable({ providedIn: "root" })
export class WorkforceAssignmentsService {
  private readonly http = inject(HttpClient);

  private readonly api = "/api/estado-fuerza";

  private params(search: string, page: number): HttpParams {
    let params = new HttpParams().set("page", page);

    if (search.trim()) {
      params = params.set("buscar", search.trim());
    }

    return params;
  }

  units(
    search: string,
    page: number
  ): Observable<WorkforcePage<WorkforceUnit>> {
    return this.http.get<WorkforcePage<WorkforceUnit>>(
      `${this.api}/unidades`,
      { params: this.params(search, page) }
    );
  }

  createUnit(
    input: UnitInput
  ): Observable<{ data: WorkforceUnit }> {
    return this.http.post<{ data: WorkforceUnit }>(
      `${this.api}/unidades`,
      input
    );
  }

  members(
    search: string,
    page: number
  ): Observable<WorkforcePage<AssignmentMember>> {
    return this.http.get<WorkforcePage<AssignmentMember>>(
      `${this.api}/adscripciones`,
      { params: this.params(search, page) }
    );
  }

  assign(
    id: string,
    input: AssignmentInput
  ): Observable<{ data: AssignmentRecord }> {
    return this.http.post<{ data: AssignmentRecord }>(
      `${this.api}/adscripciones/${encodeURIComponent(id)}`,
      input
    );
  }

  kardex(
    id: string,
    page: number
  ): Observable<WorkforcePage<AssignmentRecord>> {
    return this.http.get<WorkforcePage<AssignmentRecord>>(
      `${this.api}/adscripciones/${encodeURIComponent(id)}/kardex`,
      { params: new HttpParams().set("page", page) }
    );
  }
}
