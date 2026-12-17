import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { WorkforcePage } from "./workforce.service";
import { Position } from "./workforce-routes.service";

export type CheckpointType =
  "INICIO" | "PASO" | "CONTROL" | "DESTINO";

export interface CheckpointInput {
  tipo: CheckpointType;
  nombre: string;
  descripcion: string | null;
  segmento: number;
  fraccion: number;
}

export interface CheckpointPoint extends CheckpointInput {
  orden: number;
  geometria: {
    type: "Point";
    coordinates: Position;
  };
}

export interface CheckpointSummary {
  id_plan: string;
  id_ruta: string;
  id_version_ruta: string;
  id_plan_anterior: string | null;
  numero_revision: number;
  numero_version_ruta: number;
  cantidad_puntos: number;
  motivo: string | null;
  creado_por_usuario_id: number;
  created_at: string;
  vigente: boolean;
}

export interface CheckpointPlan extends CheckpointSummary {
  puntos: CheckpointPoint[];
}

export interface CheckpointState {
  id_ruta: string;
  id_version_ruta: string;
  numero_version_ruta: number;
  activa: boolean;
  plan: CheckpointPlan | null;
}

export interface CheckpointPlanInput {
  id_version_ruta: string;
  id_plan_anterior: string | null;
  motivo: string | null;
  puntos: CheckpointInput[];
}

@Injectable({ providedIn: "root" })
export class WorkforceRouteCheckpointsService {
  private readonly http = inject(HttpClient);

  private url(route: string): string {
    return `/api/estado-fuerza/rutas/${encodeURIComponent(route)}/puntos`;
  }

  current(route: string): Observable<{ data: CheckpointState }> {
    return this.http.get<{ data: CheckpointState }>(this.url(route));
  }

  history(
    route: string, version: string, page: number
  ): Observable<WorkforcePage<CheckpointSummary>> {
    return this.http.get<WorkforcePage<CheckpointSummary>>(
      `${this.url(route)}/historial`,
      {
        params: new HttpParams()
          .set("id_version_ruta", version)
          .set("page", page)
      }
    );
  }

  detail(
    route: string, plan: string
  ): Observable<{ data: CheckpointPlan }> {
    return this.http.get<{ data: CheckpointPlan }>(
      `${this.url(route)}/historial/${encodeURIComponent(plan)}`
    );
  }

  save(
    route: string, input: CheckpointPlanInput
  ): Observable<{ data: CheckpointPlan }> {
    return this.http.post<{ data: CheckpointPlan }>(
      this.url(route), input
    );
  }
}