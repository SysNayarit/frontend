import { inject, Injectable } from "@angular/core";
import type { Observable } from "rxjs";

import {
  INSTITUTIONAL_DIRECTORY_PORT,
  type InstitutionalPage,
  type PersonReference,
  type PersonDetail,
  type PersonUpdateRequest,
} from "../../../shared/application/public-api/institutional-directory-port";

export type {
  InstitutionalPage,
  PersonReference,
  PersonDetail,
  PersonUpdateRequest,
} from "../../../shared/application/public-api/institutional-directory-port";

@Injectable({
  providedIn: "root",
})
export class PersonContract {
  private readonly directory = inject(
    INSTITUTIONAL_DIRECTORY_PORT,
  );

  list(
    page = 1,
  ): Observable<InstitutionalPage<PersonReference>> {
    return this.directory.listPersons(page);
  }

  find(
    idPersona: string,
  ): Observable<PersonDetail> {
    return this.directory.findPerson(idPersona);
  }

  update(
    idPersona: string,
    payload: PersonUpdateRequest,
  ): Observable<PersonDetail> {
    return this.directory.updatePerson(
      idPersona,
      payload,
    );
  }
}