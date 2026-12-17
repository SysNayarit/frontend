import { HttpClient, HttpParams, HttpResponse } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { WorkforcePage } from "./workforce.service";

export interface MonitoringUnit {
  id_unidad: string;
  codigo: string;
  nombre: string;
  activa: boolean;
}

export type MonitoringAssetType =
  "VEHICULO_INSTITUCIONAL" | "EQUIPO_INSTITUCIONAL";

export type MonitoringDeviceType =
  "GPS_INSTITUCIONAL" | "DISPOSITIVO_INSTITUCIONAL";

export type MonitoringPurpose =
  "OPERACION_LOGISTICA" | "RESGUARDO_ACTIVOS" | "MANTENIMIENTO";

export interface MonitoringAssetInput {
  id_unidad: string;
  codigo: string;
  nombre: string;
  tipo: MonitoringAssetType;
}

export interface MonitoringAsset extends MonitoringAssetInput {
  id_activo: string;
  created_at: string;
}

export interface MonitoringDeviceInput {
  codigo: string;
  tipo: MonitoringDeviceType;
}

export interface MonitoringDevice extends MonitoringDeviceInput {
  id_dispositivo: string;
  id_activo: string;
  created_at: string;
}

export interface MonitoringAuthorizationInput {
  finalidad: MonitoringPurpose;
  referencia_autorizacion: string;
  aviso_confirmado: boolean;
  duracion_minutos: number;
  retencion_dias: number;
}

export interface MonitoringAuthorization {
  id_autorizacion: string;
  id_dispositivo: string;
  finalidad: MonitoringPurpose;
  referencia_autorizacion: string;
  aviso_confirmado: boolean;
  vigente_desde: string;
  vigente_hasta: string;
  retencion_dias: number;
  revocada_en?: string | null;
  estado?: "VIGENTE" | "VENCIDA" | "REVOCADA" | "NO_VIGENTE";
}

export interface MonitoringRevocation {
  id_autorizacion: string;
  motivo: string;
  created_at: string;
}

@Injectable({ providedIn: "root" })
export class WorkforceMonitoringService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/estado-fuerza/monitoreo";

  private params(page: number): HttpParams {
    return new HttpParams().set("page", page);
  }

  units(page: number): Observable<WorkforcePage<MonitoringUnit>> {
    return this.http.get<WorkforcePage<MonitoringUnit>>(
      `${this.endpoint}/unidades`,
      { params: this.params(page) }
    );
  }

  assets(unit: string, page: number): Observable<WorkforcePage<MonitoringAsset>> {
    return this.http.get<WorkforcePage<MonitoringAsset>>(
      `${this.endpoint}/activos`,
      { params: this.params(page).set("id_unidad", unit) }
    );
  }

  devices(asset: string, page: number): Observable<WorkforcePage<MonitoringDevice>> {
    return this.http.get<WorkforcePage<MonitoringDevice>>(
      `${this.endpoint}/activos/${encodeURIComponent(asset)}/dispositivos`,
      { params: this.params(page) }
    );
  }

  authorizations(device: string, page: number):
    Observable<WorkforcePage<MonitoringAuthorization>> {
    return this.http.get<WorkforcePage<MonitoringAuthorization>>(
      `${this.endpoint}/dispositivos/${encodeURIComponent(device)}/autorizaciones`,
      { params: this.params(page) }
    );
  }

  createAsset(input: MonitoringAssetInput):
    Observable<HttpResponse<{ data: MonitoringAsset }>> {
    return this.http.post<{ data: MonitoringAsset }>(
      `${this.endpoint}/activos`,
      input,
      { observe: "response" }
    );
  }

  createDevice(asset: string, input: MonitoringDeviceInput):
    Observable<HttpResponse<{ data: MonitoringDevice }>> {
    return this.http.post<{ data: MonitoringDevice }>(
      `${this.endpoint}/activos/${encodeURIComponent(asset)}/dispositivos`,
      input,
      { observe: "response" }
    );
  }

  authorize(device: string, input: MonitoringAuthorizationInput):
    Observable<HttpResponse<{ data: MonitoringAuthorization }>> {
    return this.http.post<{ data: MonitoringAuthorization }>(
      `${this.endpoint}/dispositivos/${encodeURIComponent(device)}/autorizaciones`,
      input,
      { observe: "response" }
    );
  }

  revoke(authorization: string, reason: string):
    Observable<HttpResponse<{ data: MonitoringRevocation }>> {
    return this.http.post<{ data: MonitoringRevocation }>(
      `${this.endpoint}/autorizaciones/${encodeURIComponent(authorization)}/revocaciones`,
      { motivo: reason },
      { observe: "response" }
    );
  }
}