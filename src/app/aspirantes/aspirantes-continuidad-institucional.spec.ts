import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  AspirantesRecepcionLotesComponent,
  validarRecepcion,
} from './presentation/components/aspirantes-recepcion-lotes.component';
import { ASPIRANTES_API_PROVIDERS } from './infrastructure/aspirantes-api.providers';

const proceso = '22222222-2222-4222-8222-222222222222';
const intento = '11111111-1111-4111-8111-111111111111';

const vacio = {
  estado: 'SIN_ENTREGA',
  registrada: false,
  es_aceptacion: false,
  puede_aceptar: false,
  proceso_operable: false,
  resumen_aceptacion: null,
  limite_http_pdf: 10485760,
  revisiones: [],
};

const entrega = {
  ...vacio,
  estado: 'RECIBIENDO',
  id: intento,
  proceso,
  esperados: 1,
  recibidos: 0,
  numero_revision: 1,
  codigos: [],
};

describe('Continuidad institucional de Aspirantes', () => {
  let fixture: ComponentFixture<AspirantesRecepcionLotesComponent>;
  let component: AspirantesRecepcionLotesComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AspirantesRecepcionLotesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ...ASPIRANTES_API_PROVIDERS,
      ],
    });

    fixture = TestBed.createComponent(
      AspirantesRecepcionLotesComponent
    );

    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.componentRef.setInput('proceso', '');
    fixture.detectChanges();
  });

  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  function presentar(respuesta: unknown): void {
    component.estado.set(validarRecepcion(respuesta));
    fixture.detectChanges();
  }

  function boton(texto: string): HTMLButtonElement | undefined {
    const root = fixture.nativeElement as HTMLElement;

    return Array.from(root.querySelectorAll('button'))
      .find(b => b.textContent?.trim() === texto);
  }

  it('rechaza respuestas sin indicador institucional', () => {
    expect(() => validarRecepcion({
      ...entrega,
      proceso_operable: undefined,
    })).toThrow();
  });

  it('rechaza una aceptacion habilitada fuera de alcance', () => {
    expect(() => validarRecepcion({
      ...entrega,
      puede_aceptar: true,
    })).toThrow();
  });

  it('permite consultar recepcion sin iniciar otra sin proceso', () => {
    presentar(vacio);

    expect(boton('Preparar recepción')?.disabled).toBe(false);
    expect(boton('Iniciar recepción')).toBeUndefined();
  });

  it('bloquea nuevas cargas y permite descarte temporal', async () => {
    presentar(entrega);

    expect(boton('Enviar lote de PDF')).toBeUndefined();

    expect(
      boton('Comprobar correspondencia y cerrar recepción')
    ).toBeUndefined();

    expect(
      boton('Descartar entrega temporal')?.disabled
    ).toBe(false);

    await component.cerrar();

    http.expectNone('/sanctum/csrf-cookie');
  });

  it('protege una entrega ya registrada fuera de alcance', () => {
    presentar({
      ...entrega,
      estado: 'PENDIENTE_CONCILIACION',
      recibidos: 1,
      registrada: true,
    });

    expect(boton('Descartar entrega temporal')).toBeUndefined();

    expect(
      boton('Aceptar integralmente aspirantes')
    ).toBeUndefined();

    expect(
      boton('Rechazar entrega y conservar auditoría')
    ).toBeUndefined();
  });

  it('permite concluir una limpieza de rechazo previa', () => {
    presentar({
      ...entrega,
      estado: 'RECHAZO_PENDIENTE',
      registrada: true,
      recibidos: 1,
    });

    expect(
      boton('Concluir limpieza pendiente')?.disabled
    ).toBe(false);
  });

  it('permite concluir una recepcion aceptada', () => {
    presentar({
      ...entrega,
      estado: 'PENDIENTE_CONCILIACION',
      recibidos: 1,
      registrada: true,
      es_aceptacion: true,
      resumen_aceptacion: {
        personas: 1,
        personas_nuevas: 1,
        personas_vinculadas: 0,
        participaciones: 1,
        contactos: 4,
        contactos_actualizados: 0,
        contactos_conservados: 0,
        documentos: 1,
        filas: 1,
      },
    });

    expect(
      boton('Recibir nueva entrega')?.disabled
    ).toBe(false);
  });

  it('bloquea una nueva entrega ante perdida extraordinaria del estado', async () => {
    fixture.componentRef.setInput('proceso', proceso);
    fixture.detectChanges();

    http.expectOne('/api/aspirantes/aceptados/capacidades')
      .flush({
        consulta: true,
        documentos: true,
        descarga: true,
      });

    presentar(vacio);

    expect(boton('Iniciar recepción')).toBeDefined();

    component.recuperacionPendiente.set(true);

    const consulta = component.consultar();

    http.expectOne('/api/aspirantes/recepcion-lotes')
      .flush(
        {
          codigo_error: 'RECUPERACION_PENDIENTE',
          es_aceptacion: false,
        },
        {
          status: 409,
          statusText: 'Conflict',
        },
      );

    await consulta;

    fixture.detectChanges();

    expect(component.estado()).toBeNull();
    expect(component.recuperacionPendiente()).toBe(false);
    expect(component.ocupado()).toBe(false);
    expect(component.mensaje()).toContain('recuperación autorizada');

    expect(boton('Iniciar recepción')).toBeUndefined();
    expect(boton('Recuperar entrega incompleta')).toBeUndefined();
  });

  it('reconoce la contingencia durante una consulta posterior a un error', async () => {
    presentar(vacio);

    const consulta = component.consultar();

    http.expectOne('/api/aspirantes/recepcion-lotes')
      .flush(
        { codigo_error: 'RECEPCION_NO_DISPONIBLE' },
        { status: 503, statusText: 'Unavailable' },
      );

    const reconsulta = await vi.waitFor(
      () => http.expectOne('/api/aspirantes/recepcion-lotes'),
      {
        timeout: 2000,
        interval: 10,
      },
    );

    reconsulta.flush(
        { codigo_error: 'RECUPERACION_PENDIENTE' },
        { status: 409, statusText: 'Conflict' },
      );

    await consulta;

    expect(component.estado()).toBeNull();
    expect(component.recuperacionPendiente()).toBe(false);
    expect(component.mensaje()).toContain('recuperación autorizada');
  });

  it('conserva las operaciones ordinarias autorizadas', () => {
    fixture.componentRef.setInput('proceso', proceso);
    fixture.detectChanges();

    http.expectOne('/api/aspirantes/aceptados/capacidades')
      .flush({
        consulta: true,
        documentos: true,
        descarga: true,
      });

    presentar({
      ...entrega,
      proceso_operable: true,
    });

    expect(component.operable(component.estado())).toBe(true);

    expect(
      boton('Enviar lote de PDF')?.disabled
    ).toBe(false);
  });
});
