import type { HttpHeaders, HttpParams } from "@angular/common/http";
import { InjectionToken } from "@angular/core";
import type { Observable } from "rxjs";

export type QueryOptions = {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?: HttpParams | Record<
    string,
    string | number | boolean |
    ReadonlyArray<string | number | boolean>
  >;
  withCredentials?: boolean;
};

export interface DocentesContract {
  listar<T>(suffix?: string, options?: QueryOptions): Observable<T>;
  detalle<T>(suffix: string, options?: QueryOptions): Observable<T>;
  consultarPersonas<T>(suffix?: string, options?: QueryOptions): Observable<T>;
  consultarUsuarios<T>(suffix?: string, options?: QueryOptions): Observable<T>;
  consultarEvaluacion<T>(suffix?: string, options?: QueryOptions): Observable<T>;
  registrar<T>(payload: unknown, options?: QueryOptions): Observable<T>;
}

export const DOCENTES_CONTRACT =
  new InjectionToken<DocentesContract>(
    "SIGA_DOCENTES_CONTRACT",
  );
