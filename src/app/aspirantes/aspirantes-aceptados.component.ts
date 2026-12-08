import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

interface Persona { id_persona:string; num_expediente:string; nombres:string; apellido_paterno:string; apellido_materno:string|null; }
interface Participacion { id_participacion:string; folio_reclutamiento:string; proceso:string; estado_administrativo:string; fecha_aceptacion:string; }
interface Contacto { tipo_contacto:string; valor_capturado:string; vigente_desde:string; vigente_hasta:string|null; estado_verificacion:string; }
interface Documento { id_participacion:string; id_documento:string; folio_normalizado:string; }
interface Ficha { persona:Persona; participaciones:Participacion[]; contactos:Contacto[]; documentos:Documento[]; puede_consultar:boolean; puede_descargar:boolean; }
interface Capacidades { consulta:boolean; documentos:boolean; descarga:boolean; }
const BASE='/api/aspirantes/aceptados';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FOLIO=/^[A-Z0-9]{1,100}$/;

@Component({selector:'app-aspirantes-aceptados',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,template:`
@if (cap()?.consulta) {
<section class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/10 space-y-4" aria-labelledby="aceptados-titulo">
  <h3 id="aceptados-titulo" class="text-xl font-bold text-[#611232]">Consulta de aspirantes aceptados</h3>
  <p class="text-sm">Consulta independiente de la recepción actual, limitada a los procesos autorizados y a los permisos institucionales.</p>
  <form class="flex flex-wrap gap-2 items-end" (submit)="$event.preventDefault(); buscar(termino.value)">
    <label class="flex-1 min-w-48 font-semibold">Nombre, Folio o expediente
      <input #termino type="search" required minlength="2" maxlength="100" autocomplete="off" class="block w-full border rounded-lg p-2 font-normal" />
    </label>
    <button type="submit" [disabled]="ocupado()" class="rounded-lg bg-[#611232] px-4 py-2 text-white disabled:opacity-50">Buscar</button>
    <button type="button" [disabled]="ocupado()" class="rounded-lg border px-4 py-2" (click)="termino.value=''; limpiar()">Limpiar</button>
  </form>
  @if (mensaje()) { <p role="status" class="text-sm text-[#611232]">{{mensaje()}}</p> }
  @if (resultados(); as rows) {
    <p class="font-semibold">Resultados: {{rows.length}} @if (hayMas()) { (refina la búsqueda para ver más) }</p>
    <div class="space-y-2">
      @for (p of rows; track p.id_persona) {
        <button type="button" [disabled]="ocupado()" (click)="abrir(p.id_persona)" class="block w-full text-left rounded-lg border p-3 hover:bg-gray-50">
          <strong>{{nombre(p)}}</strong> · Expediente {{p.num_expediente}}
        </button>
      } @empty { <p>No se encontraron aspirantes aceptados.</p> }
    </div>
  }
  @if (ficha(); as f) {
    <article class="rounded-xl border p-4 space-y-4">
      <div class="flex flex-wrap justify-between gap-2"><div><h4 class="font-bold text-lg text-[#611232]">{{nombre(f.persona)}}</h4><p>Expediente: {{f.persona.num_expediente}}</p></div><button type="button" class="border rounded-lg px-3 py-1" [disabled]="ocupado()" (click)="cerrarFicha()">Cerrar ficha</button></div>
      <h5 class="font-semibold">Participaciones</h5>
      @for (p of f.participaciones; track p.id_participacion) {
        <div class="rounded-lg bg-gray-50 p-3"><strong>{{p.proceso}}</strong><p>Folio: {{p.folio_reclutamiento}} · {{p.estado_administrativo}}</p><p class="text-sm">Aceptación: {{p.fecha_aceptacion}}</p>
          @for (d of documentos(p.id_participacion); track d.id_documento) {
            <div class="flex flex-wrap gap-2 items-center mt-2"><span>{{d.folio_normalizado}}.pdf</span>
              @if (f.puede_consultar) { <button type="button" class="rounded border px-3 py-1" [disabled]="ocupado()" (click)="archivo(d,false)">Consultar PDF</button> }
              @if (f.puede_descargar) { <button type="button" class="rounded border px-3 py-1" [disabled]="ocupado()" (click)="archivo(d,true)">Descargar PDF</button> }
            </div>
          }
        </div>
      }
      @if (pdf(); as v) {
        <div class="rounded-lg border p-3 flex flex-wrap gap-3 items-center">
          <a class="underline text-[#611232]" [href]="v.url" target="_blank" rel="noopener noreferrer">Abrir {{v.nombre}} en el visor del navegador</a>
          <button type="button" class="border rounded px-2 py-1" (click)="cerrarPdf()">Cerrar acceso al visor</button>
        </div>
      }
      <h5 class="font-semibold">Contactos vigentes</h5>
      @for (c of vigentes(); track $index) { <p><strong>{{etiqueta(c.tipo_contacto)}}:</strong> {{c.valor_capturado}} <span class="text-xs">· {{c.estado_verificacion}} · Desde {{c.vigente_desde}}</span></p> } @empty { <p>Sin contactos vigentes.</p> }
      <details class="border rounded-lg p-3"><summary class="font-semibold cursor-pointer">Historial de contactos ({{historicos().length}})</summary>
        @for (c of historicos(); track $index) { <p class="mt-2"><strong>{{etiqueta(c.tipo_contacto)}}:</strong> {{c.valor_capturado}} <span class="text-xs">· {{c.vigente_desde}} a {{c.vigente_hasta}}</span></p> } @empty { <p>Sin contactos históricos.</p> }
      </details>
      <p class="text-xs">La consulta no altera expedientes, contactos ni participaciones.</p>
    </article>
  }
</section>
}
`})
export class AspirantesAceptadosComponent {
  private readonly http=inject(HttpClient); private readonly destroy=inject(DestroyRef);
  readonly cap=signal<Capacidades|null>(null); readonly resultados=signal<Persona[]|null>(null);
  readonly ficha=signal<Ficha|null>(null); readonly hayMas=signal(false); readonly ocupado=signal(false); readonly mensaje=signal('');
  readonly pdf=signal<{url:string;nombre:string}|null>(null);
  constructor(){ this.destroy.onDestroy(()=>this.cerrarPdf()); void this.cargarCapacidades(); }
  private async cargarCapacidades():Promise<void>{try{const c=await firstValueFrom(this.http.get<Capacidades>(`${BASE}/capacidades`).pipe(timeout(15000),takeUntilDestroyed(this.destroy)));if(c?.consulta===true)this.cap.set(c);}catch{this.cap.set(null);}}
  nombre(p:Persona):string{return [p.nombres,p.apellido_paterno,p.apellido_materno].filter(Boolean).join(' ');}
  etiqueta(tipo:string):string{return ({TELEFONO_LOCAL:'Teléfono local',TELEFONO_CELULAR:'Celular',CORREO_PERSONAL:'Correo personal',TELEFONO_ALTERNO:'Teléfono alternativo'} as Record<string,string>)[tipo]??tipo;}
  documentos(id:string):Documento[]{return this.ficha()?.documentos.filter(d=>d.id_participacion===id)??[];}
  vigentes():Contacto[]{return this.ficha()?.contactos.filter(c=>c.vigente_hasta===null)??[];}
  historicos():Contacto[]{return this.ficha()?.contactos.filter(c=>c.vigente_hasta!==null)??[];}
  cerrarPdf():void{const p=this.pdf();if(p)URL.revokeObjectURL(p.url);this.pdf.set(null);}
  cerrarFicha():void{this.cerrarPdf();this.ficha.set(null);}
  limpiar():void{this.cerrarFicha();this.resultados.set(null);this.hayMas.set(false);this.mensaje.set('');}
  private async tarea(fn:()=>Promise<void>):Promise<void>{if(this.ocupado()||!this.cap()?.consulta)return;this.ocupado.set(true);this.mensaje.set('');try{await fn();}catch(e){if(!this.destroy.destroyed){this.mensaje.set(e instanceof HttpErrorResponse&&e.status===403?'No tienes autorización para esta operación.':e instanceof HttpErrorResponse&&e.status===404?'Registro o documento no disponible.':'No fue posible completar la consulta.');if(e instanceof HttpErrorResponse&&(e.status===401||e.status===403)){this.cerrarFicha();this.resultados.set(null);}}}finally{this.ocupado.set(false);}}
  buscar(texto:string):Promise<void>{return this.tarea(async()=>{this.limpiar();const consulta=texto.trim();if(consulta.length<2||consulta.length>100){this.mensaje.set('Escribe entre 2 y 100 caracteres.');return;}await firstValueFrom(this.http.get<void>('/sanctum/csrf-cookie').pipe(timeout(15000),takeUntilDestroyed(this.destroy)));const r=await firstValueFrom(this.http.post<{resultados:Persona[];hay_mas:boolean}>(`${BASE}/buscar`,{consulta}).pipe(timeout(15000),takeUntilDestroyed(this.destroy)));if(!Array.isArray(r.resultados)||r.resultados.length>50||!r.resultados.every(p=>UUID.test(p.id_persona)))throw new Error('RESPUESTA_INVALIDA');this.resultados.set(r.resultados);this.hayMas.set(r.hay_mas===true);});}
  abrir(id:string):Promise<void>{return this.tarea(async()=>{this.cerrarFicha();if(!UUID.test(id))throw new Error('ID');const f=await firstValueFrom(this.http.get<Ficha>(`${BASE}/${id}`).pipe(timeout(15000),takeUntilDestroyed(this.destroy)));if(f.persona?.id_persona!==id||!Array.isArray(f.participaciones)||!Array.isArray(f.contactos)||!Array.isArray(f.documentos)||!f.documentos.every(d=>UUID.test(d.id_documento)&&FOLIO.test(d.folio_normalizado)))throw new Error('RESPUESTA_INVALIDA');this.ficha.set(f);});}
  archivo(d:Documento,descargar:boolean):Promise<void>{return this.tarea(async()=>{this.cerrarPdf();const f=this.ficha();if(!f||!f.documentos.some(x=>x.id_documento===d.id_documento)||!UUID.test(d.id_documento)||!FOLIO.test(d.folio_normalizado)||(descargar?!f.puede_descargar:!f.puede_consultar))throw new Error('ID');const blob=await firstValueFrom(this.http.get(`${BASE}/documentos/${d.id_documento}/${descargar?'descargar':'consultar'}`,{responseType:'blob'}).pipe(timeout(30000),takeUntilDestroyed(this.destroy)));if(blob.type!=='application/pdf'||blob.size<1||blob.size>10*1024*1024)throw new Error('PDF');const url=URL.createObjectURL(blob);const nombre=d.folio_normalizado+'.pdf';if(descargar){const a=document.createElement('a');a.href=url;a.download=nombre;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}}else{this.pdf.set({url,nombre});}});}
}
