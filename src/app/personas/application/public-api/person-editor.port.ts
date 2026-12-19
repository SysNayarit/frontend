import { InjectionToken, type Type } from "@angular/core";
import type { FormControl, FormGroup } from "@angular/forms";
import type { PersonUpdateRequest } from "./person-contract";

export type PersonForm = FormGroup<{
  nombres: FormControl<string>;
  apellido_paterno: FormControl<string>;
  apellido_materno: FormControl<string>;
  fecha_nacimiento: FormControl<string>;
  sexo: FormControl<string>;
  estado_civil: FormControl<string>;
}>;

export interface PersonFormValue {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  fecha_nacimiento: string;
  sexo: string;
  estado_civil: string;
}

export interface PersonFormValidationErrors {
  nombres: string | null;
  apellidos: string | null;
  fechaNacimiento: string | null;
}

export type PersonFormMode = "register" | "edit";


export interface PersonEditorPort {
  createPersonForm(): PersonForm;
  normalizePersonForm(form: PersonForm): PersonFormValue;
  validatePersonForm(value: PersonFormValue, mode: "edit"): PersonFormValidationErrors;
  personUpdateRequest(value: PersonFormValue): PersonUpdateRequest;
  personFormHasErrors(errors: PersonFormValidationErrors): boolean;
  personFormValidationErrorsFromResponse(error: unknown): PersonFormValidationErrors | null;
}
export const PERSON_EDITOR = new InjectionToken<PersonEditorPort>("Person editor");
export const PERSON_EDITOR_VIEW = new InjectionToken<Type<unknown>>("Person editor view");
