import { DOCENTES_CONTRACT, type DocentesContract } from "../../application/docentes/docentes.contract";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

type QueryOptions = {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?: HttpParams | Record<
    string,
    string | number | boolean |
    ReadonlyArray<string | number | boolean>
  >;
  withCredentials?: boolean;
};

@Injectable({ providedIn: "root" })
export class DocentesService implements DocentesContract {
  private readonly http = inject(HttpClient);

  private endpoint(base: string, suffix: string): string {
    if (
      suffix &&
      (!suffix.startsWith("?") && !suffix.startsWith("/"))
    ) {
      throw new Error("Ruta institucional incompatible.");
    }

    if (suffix.startsWith("//")) {
      throw new Error("Ruta institucional incompatible.");
    }

    return base + suffix;
  }

  listar<T>(
    suffix = "",
    options?: QueryOptions
  ): Observable<T> {
    return this.http.get<T>(
      this.endpoint("/api/academico/formadores", suffix),
      options
    );
  }

  detalle<T>(
    suffix: string,
    options?: QueryOptions
  ): Observable<T> {
    return this.http.get<T>(
      this.endpoint("/api/academico/formadores", suffix),
      options
    );
  }

  consultarPersonas<T>(
    suffix = "",
    options?: QueryOptions
  ): Observable<T> {
    return this.http.get<T>(
      this.endpoint("/api/personas", suffix),
      options
    );
  }

  consultarUsuarios<T>(
    suffix = "",
    options?: QueryOptions
  ): Observable<T> {
    return this.http.get<T>(
      this.endpoint("/api/usuarios", suffix),
      options
    );
  }

  consultarEvaluacion<T>(
    suffix = "",
    options?: QueryOptions
  ): Observable<T> {
    return this.http.get<T>(
      this.endpoint("/api/academico/evaluacion-docente", suffix),
      options
    );
  }

  registrar<T>(
    payload: unknown,
    options?: QueryOptions
  ): Observable<T> {
    return this.http.post<T>(
      "/api/academico/formadores",
      payload,
      options
    );
  }
}

export const DOCENTES_CONTRACT_PROVIDER = {
  provide: DOCENTES_CONTRACT,
  useClass: DocentesService,
};
