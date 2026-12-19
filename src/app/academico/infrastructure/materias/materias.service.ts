import { MATERIAS_CONTRACT, type MateriasContract } from "../../application/materias/materias.contract";
import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { AUTHENTICATION_CONTRACT } from "../../../auth/application/public-api/access-contracts";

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

@Injectable({ providedIn: "root" })
export class MateriasService implements MateriasContract {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AUTHENTICATION_CONTRACT);

  listar(consulta: ConsultaMaterias) {
    let params = new HttpParams()
      .set("page", consulta.page)
      .set("per_page", 25);

    if (consulta.q.trim()) {
      params = params.set("q", consulta.q.trim());
    }

    if (consulta.estado) {
      params = params.set("estado", consulta.estado);
    }

    return this.http.get<MateriasResponse>(
      "/api/academico/materias",
      { params },
    );
  }

  reautenticar(password: string) {
    return this.auth.reauthenticate(password);
  }

  corregirCodigo(
    materia: MateriaInstitucional,
    codigo: string,
  ) {
    const horario = encodeURIComponent(materia.id_horario);
    const subject = encodeURIComponent(materia.id_materia_horario);

    return this.http.patch<{
      data: {
        id_horario: string;
        id_materia_horario: string;
        codigo_materia: string;
      };
    }>(
      `/api/academico/horarios/${horario}/materias/${subject}/codigo`,
      { codigo },
    );
  }
}

export const MATERIAS_CONTRACT_PROVIDER = {
  provide: MATERIAS_CONTRACT,
  useClass: MateriasService,
};
