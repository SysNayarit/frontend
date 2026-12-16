import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { WorkforcePage } from "./workforce.service";

export type Position = [number, number];

export interface RouteGeometry {
  type: "LineString";
  coordinates: Position[];
}

export type RouteMovement =
  "CREACION" | "MODIFICACION" | "DESACTIVACION" | "REACTIVACION";

export type RouteState = "TODAS" | "ACTIVA" | "INACTIVA";

export interface RouteSummary {
  id_ruta: string;
  codigo: string;
  id_version: string;
  id_version_anterior: string | null;
  numero_version: number;
  id_unidad: string;
  nombre: string;
  descripcion: string | null;
  longitud_metros: number;
  activa: boolean;
  tipo_movimiento: RouteMovement;
  motivo: string | null;
  vigente_desde: string;
  creado_por_usuario_id: number;
}

export interface RouteRecord extends RouteSummary {
  geometria: RouteGeometry;
  vigente_hasta?: string | null;
}

export interface RouteInput {
  codigo: string;
  id_unidad: string;
  nombre: string;
  descripcion: string | null;
  geometria: RouteGeometry;
}

export type RouteVersionInput =
  | {
      id_version_anterior: string;
      tipo_movimiento: "MODIFICACION";
      motivo: string;
      id_unidad: string;
      nombre: string;
      descripcion: string | null;
      geometria: RouteGeometry;
    }
  | {
      id_version_anterior: string;
      tipo_movimiento: "DESACTIVACION" | "REACTIVACION";
      motivo: string;
    };

@Injectable({ providedIn: "root" })
export class WorkforceRoutesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/estado-fuerza/rutas";

  list(
    search: string,
    state: RouteState,
    page: number,
    unit = ""
  ): Observable<WorkforcePage<RouteSummary>> {
    let params = new HttpParams()
      .set("page", page)
      .set("estado", state);

    if (search.trim()) {
      params = params.set("buscar", search.trim());
    }

    if (unit) {
      params = params.set("id_unidad", unit);
    }

    return this.http.get<WorkforcePage<RouteSummary>>(
      this.endpoint,
      { params }
    );
  }

  detail(id: string): Observable<{ data: RouteRecord }> {
    return this.http.get<{ data: RouteRecord }>(
      `${this.endpoint}/${encodeURIComponent(id)}`
    );
  }

  history(
    id: string,
    page: number
  ): Observable<WorkforcePage<RouteRecord>> {
    return this.http.get<WorkforcePage<RouteRecord>>(
      `${this.endpoint}/${encodeURIComponent(id)}/historial`,
      { params: new HttpParams().set("page", page) }
    );
  }

  create(input: RouteInput): Observable<{ data: RouteRecord }> {
    return this.http.post<{ data: RouteRecord }>(
      this.endpoint,
      input
    );
  }

  version(
    id: string,
    input: RouteVersionInput
  ): Observable<{ data: RouteRecord }> {
    return this.http.post<{ data: RouteRecord }>(
      `${this.endpoint}/${encodeURIComponent(id)}/versiones`,
      input
    );
  }
}
