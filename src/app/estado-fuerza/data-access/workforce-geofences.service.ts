import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { WorkforcePage } from "./workforce.service";

export type Position = [number, number];
export type LinearRing = Position[];
export type Polygon = LinearRing[];

export interface GeofenceGeometry {
  type: "MultiPolygon";
  coordinates: Polygon[];
}

export type GeofenceMovement =
  "CREACION" | "MODIFICACION" | "DESACTIVACION" | "REACTIVACION";

export type GeofenceState = "TODAS" | "ACTIVA" | "INACTIVA";

export interface GeofenceSummary {
  id_geocerca: string;
  codigo: string;
  id_version: string;
  id_version_anterior: string | null;
  numero_version: number;
  id_unidad: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
  tipo_movimiento: GeofenceMovement;
  motivo: string | null;
  vigente_desde: string;
  creado_por_usuario_id: number;
}

export interface GeofenceRecord extends GeofenceSummary {
  geometria: GeofenceGeometry;
  vigente_hasta?: string | null;
}

export interface GeofenceInput {
  codigo: string;
  id_unidad: string;
  nombre: string;
  descripcion: string | null;
  geometria: GeofenceGeometry;
}

export type GeofenceVersionInput =
  | {
      id_version_anterior: string;
      tipo_movimiento: "MODIFICACION";
      motivo: string;
      id_unidad: string;
      nombre: string;
      descripcion: string | null;
      geometria: GeofenceGeometry;
    }
  | {
      id_version_anterior: string;
      tipo_movimiento: "DESACTIVACION" | "REACTIVACION";
      motivo: string;
    };

@Injectable({ providedIn: "root" })
export class WorkforceGeofencesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/estado-fuerza/geocercas";

  list(
    search: string,
    state: GeofenceState,
    page: number,
    unit = ""
  ): Observable<WorkforcePage<GeofenceSummary>> {
    let params = new HttpParams()
      .set("page", page)
      .set("estado", state);

    if (search.trim()) {
      params = params.set("buscar", search.trim());
    }

    if (unit) {
      params = params.set("id_unidad", unit);
    }

    return this.http.get<WorkforcePage<GeofenceSummary>>(
      this.endpoint,
      { params }
    );
  }

  detail(id: string): Observable<{ data: GeofenceRecord }> {
    return this.http.get<{ data: GeofenceRecord }>(
      `${this.endpoint}/${encodeURIComponent(id)}`
    );
  }

  history(
    id: string,
    page: number
  ): Observable<WorkforcePage<GeofenceRecord>> {
    return this.http.get<WorkforcePage<GeofenceRecord>>(
      `${this.endpoint}/${encodeURIComponent(id)}/historial`,
      { params: new HttpParams().set("page", page) }
    );
  }

  create(input: GeofenceInput): Observable<{ data: GeofenceRecord }> {
    return this.http.post<{ data: GeofenceRecord }>(
      this.endpoint,
      input
    );
  }

  version(
    id: string,
    input: GeofenceVersionInput
  ): Observable<{ data: GeofenceRecord }> {
    return this.http.post<{ data: GeofenceRecord }>(
      `${this.endpoint}/${encodeURIComponent(id)}/versiones`,
      input
    );
  }
}
