import {
  HttpClient,
  HttpParams,
  HttpResponse,
} from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";

export type WorkforceStatus = "ACTIVO" | "BAJA";

export interface AvailablePerson {
  id_persona: string;
  num_expediente: string;
  nombres: string;
  apellido_paterno: string | null;
  apellido_materno: string | null;
}

export interface WorkforceMember extends AvailablePerson {
  id_personal: string;
  numero_personal: string;
  fecha_incorporacion: string;
  fecha_baja: string | null;
  estatus_laboral: WorkforceStatus;
  estatus_persona: string;
  created_at: string;
}

export interface WorkforcePage<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface WorkforceFilters {
  buscar: string;
  estatus_laboral: WorkforceStatus | "";
}

export interface WorkforceRegistration {
  id_persona: string;
  numero_personal: string;
  fecha_incorporacion: string;
}

@Injectable({ providedIn: "root" })
export class WorkforceService {
  private readonly http = inject(HttpClient);
  private readonly api = "/api/estado-fuerza/personal";

  list(
    filters: WorkforceFilters,
    page: number
  ): Observable<WorkforcePage<WorkforceMember>> {
    let params = new HttpParams().set("page", page);

    if (filters.buscar) {
      params = params.set("buscar", filters.buscar);
    }

    if (filters.estatus_laboral) {
      params = params.set(
        "estatus_laboral",
        filters.estatus_laboral
      );
    }

    return this.http.get<WorkforcePage<WorkforceMember>>(
      this.api,
      { params }
    );
  }

  available(
    search: string,
    page: number
  ): Observable<WorkforcePage<AvailablePerson>> {
    const params = new HttpParams()
      .set("buscar", search)
      .set("page", page);

    return this.http.get<WorkforcePage<AvailablePerson>>(
      `${this.api}/personas-disponibles`,
      { params }
    );
  }

  detail(id: string): Observable<{ data: WorkforceMember }> {
    return this.http.get<{ data: WorkforceMember }>(
      `${this.api}/${encodeURIComponent(id)}`
    );
  }

  register(
    input: WorkforceRegistration
  ): Observable<HttpResponse<{ data: WorkforceMember }>> {
    return this.http.post<{ data: WorkforceMember }>(
      this.api,
      input,
      { observe: "response" }
    );
  }
}
