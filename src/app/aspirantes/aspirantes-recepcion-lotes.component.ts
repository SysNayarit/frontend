import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AspirantesAceptadosComponent } from './aspirantes-aceptados.component';

interface ResumenAceptacion {personas:number;personas_nuevas:number;personas_vinculadas:number;participaciones:number;contactos:number;contactos_actualizados:number;contactos_conservados:number;documentos:number;filas:number;}
interface Historial {proceso:string;fecha:string;filas:number;}
interface RevisionEntrega { estado:'FAVORABLE'|'OBSERVADA'|'REENVIO_ACEPTADO'; total:number; favorables:number; pendientes:number; filas:{fila:number;codigos:string[]}[]; }
export function validarRevisionEntrega(v:unknown,n:number):RevisionEntrega {
  if(typeof v!=='object'||v===null||Array.isArray(v))throw new Error('RESPUESTA_INVALIDA');
  const x=v as Record<string,unknown>,e=x['estado'],f=x['favorables'],p=x['pendientes'];
  if(!Number.isInteger(n)||n<1||n>1000||x['total']!==n||typeof f!=='number'||!Number.isInteger(f)||f<0||typeof p!=='number'||!Number.isInteger(p)||p<0||!Array.isArray(x['filas']))throw new Error('RESPUESTA_INVALIDA');
  if(e==='REENVIO_ACEPTADO'){if(f!==0||p!==0||x['filas'].length!==0)throw new Error('RESPUESTA_INVALIDA');}
  else if((e!=='FAVORABLE'&&e!=='OBSERVADA')||f+p!==n||x['filas'].length!==p||(e==='FAVORABLE')!==(p===0))throw new Error('RESPUESTA_INVALIDA');
  const vistos=new Set<number>();
  const filas=x['filas'].map((a:unknown)=>{if(typeof a!=='object'||a===null||Array.isArray(a))throw new Error('RESPUESTA_INVALIDA');const r=a as Record<string,unknown>,i=r['fila'],c=r['codigos'];if(typeof i!=='number'||!Number.isInteger(i)||i<2||i>1048576||vistos.has(i)||!Array.isArray(c)||c.length<1||c.length>40||!c.every(z=>typeof z==='string'&&/^(RC-0[1-5]|SIN_CATEGORIA|C0[1-7]|CM-0[1-6]|CANDIDATO_INCONSISTENTE|BUSQUEDA_INCOMPLETA|FUENTE_INCOMPLETA|IDENTIDAD_NO_CONCILIADA|CFOL-0[1-4]|F0[1-4]|D02|RFP-0[1-5]|REI-0[1-5]|RCT-0[1-5])$/.test(z)))throw new Error('RESPUESTA_INVALIDA');vistos.add(i);return {fila:i,codigos:[...c] as string[]};});
  return {estado:e,total:n,favorables:f,pendientes:p,filas};
}
interface Antecedente {id:string;entrega:string;proceso:string;numero:number;fecha:string;}
interface Entrega {
  revisiones?:Antecedente[]; numero_revision?:number;
  proceso_operable: boolean;
  estado: 'SIN_ENTREGA'|'RECIBIENDO'|'PENDIENTE_CONCILIACION'|'RECHAZADA'|'RECHAZO_PENDIENTE'|'ERROR_TECNICO';
  revision?:RevisionEntrega; id?: string; proceso?: string; esperados?: number; recibidos?: number; codigos?: string[];
  es_aceptacion: boolean; limite_http_pdf: number; registrada: boolean; puede_aceptar:boolean; resumen_aceptacion: ResumenAceptacion|null;
}
const BASE='/api/aspirantes/recepcion-lotes';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function validarRecepcion(v: unknown): Entrega {
  if (typeof v!=='object'||v===null||Array.isArray(v)) throw new Error('RESPUESTA_INVALIDA');
  const x=v as Record<string,unknown>;
  const limite=x['limite_http_pdf'];
  const operable=x['proceso_operable'];

  if (typeof operable!=='boolean') {
    throw new Error('RESPUESTA_INVALIDA');
  }
  if (typeof x['registrada']!=='boolean'||typeof x['es_aceptacion']!=='boolean'||typeof x['puede_aceptar']!=='boolean'||typeof limite!=='number'||!Number.isInteger(limite)||limite<0||limite>10*1024*1024) throw new Error('RESPUESTA_INVALIDA');
  const aceptada=x['es_aceptacion'];const permite=x['puede_aceptar'];const resumen=x['resumen_aceptacion'];
  let resultado:ResumenAceptacion|null=null;
  if (aceptada) {
    if (x['registrada']!==true||x['estado']!=='PENDIENTE_CONCILIACION'||typeof resumen!=='object'||resumen===null||Array.isArray(resumen)) throw new Error('RESPUESTA_INVALIDA');
    const a=resumen as Record<string,unknown>;
    const n=x['esperados'];
    const campos=['personas','personas_nuevas','personas_vinculadas','participaciones','contactos','contactos_actualizados','contactos_conservados','documentos','filas'] as const;
    if(typeof n!=='number'||!Number.isInteger(n)||n<1||n>1000||x['recibidos']!==n||campos.some(k=>typeof a[k]!=='number'||!Number.isInteger(a[k])||Number(a[k])<0||Number(a[k])>4000)||a['personas']!==n||a['participaciones']!==n||a['documentos']!==n||a['filas']!==n||Number(a['personas_nuevas'])+Number(a['personas_vinculadas'])!==n||Number(a['contactos'])+Number(a['contactos_conservados'])!==4*n||Number(a['contactos_actualizados'])>Number(a['contactos'])) throw new Error('RESPUESTA_INVALIDA');
    resultado=Object.fromEntries(campos.map(k=>[k,a[k]])) as unknown as ResumenAceptacion;
  } else if (resumen!==null) throw new Error('RESPUESTA_INVALIDA');
  if (x['estado']==='SIN_ENTREGA' && x['registrada']===false&&!aceptada) {
    const raw=x['revisiones'];if(!Array.isArray(raw)||raw.length>100)throw new Error('RESPUESTA_INVALIDA');
    const revisiones:Antecedente[]=raw.map((z:unknown)=>{if(typeof z!=='object'||z===null||Array.isArray(z))throw new Error('RESPUESTA_INVALIDA');const t=z as Record<string,unknown>,id=t['id'],entrega=t['entrega'],proceso=t['proceso'],numero=t['numero'],fecha=t['fecha'];if(typeof id!=='string'||!UUID.test(id)||typeof entrega!=='string'||!UUID.test(entrega)||typeof proceso!=='string'||!UUID.test(proceso)||typeof numero!=='number'||!Number.isInteger(numero)||numero<1||numero>=2147483647||typeof fecha!=='string'||fecha.length>80)throw new Error('RESPUESTA_INVALIDA');return {id,entrega,proceso,numero,fecha};});
    return {estado:'SIN_ENTREGA',proceso_operable:false,es_aceptacion:false,limite_http_pdf:limite,registrada:false,puede_aceptar:permite,resumen_aceptacion:null,revisiones};
  }
  const e=x['estado']; const id=x['id']; const p=x['proceso']; const a=x['esperados']; const b=x['recibidos']; const c=x['codigos'];
  if ((e!=='RECIBIENDO'&&e!=='PENDIENTE_CONCILIACION'&&e!=='RECHAZADA'&&e!=='RECHAZO_PENDIENTE'&&e!=='ERROR_TECNICO')||typeof id!=='string'||!UUID.test(id)||typeof p!=='string'||!UUID.test(p)||typeof a!=='number'||!Number.isInteger(a)||a<0||a>1000||typeof b!=='number'||!Number.isInteger(b)||b<0||b>a||!Array.isArray(c)||c.length>100||!c.every(y=>typeof y==='string'&&/^[A-Z_0-9]{1,80}$/.test(y))||(e==='PENDIENTE_CONCILIACION'&&(a===0||a!==b))) throw new Error('RESPUESTA_INVALIDA');
  if(x['revision']!==undefined&&(e!=='PENDIENTE_CONCILIACION'||aceptada||!operable))throw new Error('RESPUESTA_INVALIDA');
  if(!operable&&permite)throw new Error('RESPUESTA_INVALIDA');
  const numero=x['numero_revision'];if(typeof numero!=='number'||!Number.isInteger(numero)||numero<1||numero>2147483647||(e==='RECHAZO_PENDIENTE'&&x['registrada']!==true))throw new Error('RESPUESTA_INVALIDA');
  return {estado:e,id,proceso:p,proceso_operable:operable,numero_revision:numero,esperados:a,recibidos:b,codigos:[...c],...(x['revision']===undefined?{}:{revision:validarRevisionEntrega(x['revision'],a)}),es_aceptacion:aceptada,limite_http_pdf:limite,registrada:x['registrada'] as boolean,puede_aceptar:permite,resumen_aceptacion:resultado};
}
@Component({selector:'app-aspirantes-recepcion-lotes',standalone:true,imports:[AspirantesAceptadosComponent],changeDetection:ChangeDetectionStrategy.OnPush,template:`
@if (proceso()) {
  <app-aspirantes-aceptados />
}
<section class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/10 space-y-4" aria-labelledby="recepcion-lotes-titulo">
  <h3 id="recepcion-lotes-titulo" class="text-xl font-bold text-[#611232]">5. Recepción documental por lotes</h3>
  <p class="text-sm">Recepción documental de expedientes de aspirantes. Cada PDF debe llamarse FOLIO.pdf (mayúsculas en el Folio, extensión minúscula). Hasta 10 MiB por PDF. Los documentos se transfieren individualmente, aunque selecciones varios juntos.</p>
  <button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="consultar()">Preparar recepción</button>
  @if (recuperacionPendiente()) { <div class="rounded-lg border border-amber-300 p-3"><p role="status">Existe una entrega incompleta. Para continuar con ella, utiliza la recuperación de contingencia.</p><button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="recuperar()">Recuperar entrega incompleta</button></div> }
  <button type="button" class="rounded-lg border px-4 py-2 ml-2" [disabled]="ocupado()" (click)="consultarHistorial()">Consultar últimas entregas aceptadas</button>
  @if (historial(); as h) { <div class="space-y-2"><p class="font-semibold">Últimas 20 entregas aceptadas de este usuario</p>@for (e of h; track $index) { <p class="text-sm">{{ e.proceso }} · {{ e.fecha }} · {{ e.filas }} aspirantes</p> } @empty { <p>Sin entregas aceptadas.</p> }</div> }
  @if (mensaje()) { <p role="status" class="text-sm text-[#611232]">{{ mensaje() }}</p> }
  @if (estado(); as s) {
    @if (s.limite_http_pdf < 10485760) { <p role="status" class="text-sm text-amber-800">El límite de carga del servidor es inferior a 10 MiB por documento. Los archivos deben ajustarse al tamaño permitido.</p> }
    @if (s.estado==='SIN_ENTREGA' && !proceso()) {
      <p role="status">Selecciona un proceso de Reclutamiento autorizado para iniciar una nueva entrega.</p>
    } @else if (s.estado==='SIN_ENTREGA') {
      <label class="block font-semibold" for="revision-anterior">Tipo de recepción</label>
      <select id="revision-anterior" #revisionAnterior class="block w-full rounded-lg border p-3" [disabled]="ocupado()">
        <option value="">Nueva entrega</option>
        @for (a of s.revisiones ?? []; track a.id) { @if (a.proceso===proceso()) { <option [value]="a.id">Corrección de entrega {{ a.entrega }} · Revisión {{ a.numero + 1 }} · {{ a.fecha }}</option> } }
      </select>
      <label class="block font-semibold" for="recepcion-xlsx">Excel de la entrega</label>
      <input id="recepcion-xlsx" #xlsx type="file" accept=".xlsx" [disabled]="ocupado()" class="block w-full rounded-lg border p-3" />
      <button type="button" class="rounded-lg bg-[#611232] px-4 py-2 text-white disabled:opacity-50" [disabled]="ocupado() || !proceso()" (click)="iniciar(xlsx,revisionAnterior.value)">Iniciar recepción</button>
    } @else {
      <p class="font-semibold">{{ s.es_aceptacion?'Entrega aceptada · custodia privada definitiva':etiqueta(s.estado) }}</p>
      <p>Revisión {{ s.numero_revision }} · Intento {{ s.id }}</p>
      <p>PDF recibidos: <strong>{{ s.recibidos }} / {{ s.esperados }}</strong></p>
      @if (!s.proceso_operable) {
        <p role="status" class="rounded-lg border border-amber-300 p-3 text-amber-800">
          Este proceso no está disponible para nuevas operaciones.
          Los registros y documentos existentes permanecen protegidos.
          Solo se permiten las acciones de conclusión correspondientes.
        </p>
      } @else if (s.proceso!==proceso()) {
        <p>Esta entrega pertenece a otro proceso. Selecciona el proceso correspondiente para continuar.</p>
      }
      @if (s.estado==='RECIBIENDO' && operable(s)) {
        <label class="block font-semibold" for="recepcion-pdfs">Seleccionar uno o varios PDF</label>
        <input id="recepcion-pdfs" #pdfs type="file" multiple accept=".pdf" [disabled]="ocupado()" class="block w-full rounded-lg border p-3" />
        <button type="button" class="rounded-lg bg-[#611232] px-4 py-2 text-white disabled:opacity-50" [disabled]="ocupado()" (click)="enviar(pdfs)">Enviar lote de PDF</button>
        <button type="button" class="rounded-lg border border-[#611232] px-4 py-2 disabled:opacity-50" [disabled]="ocupado() || s.recibidos!==s.esperados || !s.esperados" (click)="cerrar()">Comprobar correspondencia y cerrar recepción</button>
      }
      @if (s.codigos?.length) { <p class="text-sm">Incidencias: {{ s.codigos?.join(', ') }}</p> }
      @if (!s.es_aceptacion && s.estado==='PENDIENTE_CONCILIACION' && operable(s)) {
        <div class="rounded-xl border border-[#611232]/25 p-4 space-y-3" aria-label="Revisión institucional">
          <h4 class="font-bold text-[#611232]">Revisión institucional de la entrega</h4>
          <button type="button" class="rounded-lg border border-[#611232] px-4 py-2 disabled:opacity-50" [disabled]="ocupado()" (click)="revisar()">{{ s.revision ? 'Volver a conciliar' : 'Revisar identidades, folios y reenvíos' }}</button>
          @if (s.revision; as rev) {
            @if (rev.estado==='REENVIO_ACEPTADO') {
              <p role="status" class="font-bold text-emerald-800">Esta entrega ya fue aceptada en este proceso. Excel y PDF idénticos; custodia previa comprobada. No se volverá a registrar ni aceptar.</p>
              @if (!s.registrada) { <p class="text-sm">Descarta únicamente esta copia temporal para concluir la recepción.</p> }
            } @else {
              <p role="status" class="font-semibold">{{ rev.total }} aspirantes · {{ rev.favorables }} favorables · {{ rev.pendientes }} requieren revisión</p>
              @if (rev.estado==='OBSERVADA') {
                <p class="text-sm text-amber-800">Aceptación bloqueada. Corrige los errores de origen mediante Reclutamiento o revisa las inconsistencias institucionales por los procedimientos autorizados. Después vuelve a conciliar.</p>
                <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr><th scope="col" class="p-2">Fila Excel</th><th scope="col" class="p-2">Resultado de revisión</th></tr></thead><tbody>
                  @for (fila of rev.filas; track fila.fila) { <tr class="border-t"><td class="p-2">{{ fila.fila }}</td><td class="p-2">{{ descripcion(fila.codigos) }}<span class="block text-xs text-gray-600">{{ fila.codigos.join(' · ') }}</span></td></tr> }
                </tbody></table></div>
                <button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="reporte()">Descargar reporte de observaciones</button>
              } @else { <p class="text-sm text-emerald-800">Conciliación preliminar favorable. La aceptación requiere una nueva comprobación integral del servidor.</p> }
            }
          } @else { <p class="text-sm">Consulta la conciliación actual antes de confirmar la aceptación.</p> }
        </div>
      }
      @if (s.resumen_aceptacion; as r) {
        <p class="font-bold text-emerald-800" role="status">Aceptación integral confirmada en SIGA</p>
        <p>Personas nuevas: {{ r.personas_nuevas }} · Existentes vinculadas: {{ r.personas_vinculadas }} · Participaciones: {{ r.participaciones }} · Documentos: {{ r.documentos }}</p>
        <p>Contactos incorporados: {{ r.contactos }} ({{ r.contactos_actualizados }} actualizaciones) · Conservados: {{ r.contactos_conservados }}</p>
        <p class="text-sm">Se conservan los Folios y los expedientes generados por SIGA. No se han creado cuentas de Usuario ni incorporaciones académicas.</p>
        <button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="archivar()">Recibir nueva entrega</button>
      } @else if (s.estado==='RECHAZO_PENDIENTE') {
        <p class="font-semibold text-amber-800">Rechazo iniciado. La limpieza debe concluir antes de recibir otra entrega.</p>
        <button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="rechazar()">Concluir limpieza pendiente</button>
      } @else if (s.registrada) {
        <p class="font-semibold text-emerald-800" role="status">Entrega registrada en SIGA · En revisión institucional</p>
        <p class="text-sm">Archivos privados protegidos. Pendiente de aceptación integral; el descarte directo está bloqueado.</p>
        @if (operable(s) && (s.revision?.estado==='OBSERVADA' || s.revision?.estado==='REENVIO_ACEPTADO')) {
          <button type="button" class="rounded-lg border border-red-800 px-4 py-2 text-red-800" [disabled]="ocupado()" (click)="rechazar()">Rechazar entrega y conservar auditoría</button>
        }
        @if (s.puede_aceptar && operable(s) && s.estado==='PENDIENTE_CONCILIACION') {
          <button type="button" class="rounded-lg bg-[#611232] px-4 py-2 text-white disabled:opacity-50" [disabled]="ocupado() || s.revision?.estado!=='FAVORABLE'" (click)="aceptar()">Aceptar integralmente aspirantes</button>
          <p class="text-xs">Si existe una incidencia que impida la aceptación, se bloqueará toda la entrega.</p>
        }
      } @else {
        @if (s.estado==='PENDIENTE_CONCILIACION' && operable(s)) {
          <button type="button" class="rounded-lg bg-[#611232] px-4 py-2 text-white disabled:opacity-50" [disabled]="ocupado() || !s.revision || s.revision.estado==='REENVIO_ACEPTADO'" (click)="persistir()">Registrar entrega para revisión institucional</button>
        }
        <button type="button" class="rounded-lg border px-4 py-2" [disabled]="ocupado()" (click)="descartar()">Descartar entrega temporal</button>
      }
    }
  }
  <p class="text-xs">La revisión PDF es preliminar (nombre, MIME, cabecera, fin de archivo e integridad de copia). No verifica la autenticidad documental. La aceptación requiere autorización específica y revalidación integral. No verifica autenticidad documental ni implica incorporación como cadete.</p>
</section>`})
export class AspirantesRecepcionLotesComponent {
  readonly proceso=input.required<string>();
  private readonly http=inject(HttpClient); private readonly destroy=inject(DestroyRef);
  readonly historial=signal<Historial[]|null>(null);
  readonly recuperacionPendiente=signal(false);
  readonly estado=signal<Entrega|null>(null); readonly ocupado=signal(false); readonly mensaje=signal('');
  etiqueta(e:Entrega['estado']):string { return ({SIN_ENTREGA:'Sin entrega',RECIBIENDO:'Recepción en curso',PENDIENTE_CONCILIACION:'Correspondencia documental correcta · custodia temporal',RECHAZADA:'Entrega rechazada',RECHAZO_PENDIENTE:'Limpieza de rechazo pendiente',ERROR_TECNICO:'Error técnico · entrega bloqueada'})[e]; }
  operable(s: Entrega | null): boolean {
    return s?.proceso_operable===true
      && !!this.proceso()
      && s.proceso===this.proceso();
  }

  private async get():Promise<Entrega>{return validarRecepcion(await firstValueFrom(this.http.get<unknown>(BASE).pipe(timeout(15000),takeUntilDestroyed(this.destroy))));}
  private async csrf():Promise<void>{await firstValueFrom(this.http.get<void>('/sanctum/csrf-cookie').pipe(timeout(15000),takeUntilDestroyed(this.destroy)));}
  private async post(url:string,body:FormData|null):Promise<Entrega>{return validarRecepcion(await firstValueFrom(this.http.post<unknown>(url,body).pipe(timeout(180000),takeUntilDestroyed(this.destroy))));}
  private bloquearRecuperacionExtraordinaria():void {
    this.estado.set(null);
    this.recuperacionPendiente.set(false);
    this.mensaje.set('Existe una inconsistencia en la recepción documental. No inicies otra entrega. Solicita una recuperación autorizada al responsable del SIGA.');
  }

  private async tarea(fn:()=>Promise<void>):Promise<void>{
    if(this.ocupado())return;this.ocupado.set(true);this.mensaje.set('');
    try{await fn();}catch(e){
      const code=e instanceof HttpErrorResponse&&typeof e.error?.codigo_error==='string'&&/^[A-Z_0-9]{1,80}$/.test(e.error.codigo_error)?e.error.codigo_error:null;
      if(!this.destroy.destroyed&&code==='RECUPERACION_PENDIENTE'){
        this.bloquearRecuperacionExtraordinaria();
        return;
      }
      if(!this.destroy.destroyed){this.mensaje.set(code??(e instanceof HttpErrorResponse&&e.status===413?'El servidor rechazó el tamaño de la carga.':'No se completó la operación. Consulta la entrega antes de reintentar.'));try{const s=await this.get();if(s.estado==='SIN_ENTREGA'||s.es_aceptacion||this.estado()?.id===s.id){this.estado.set(s);this.recuperacionPendiente.set(false);}else{this.estado.set(null);this.recuperacionPendiente.set(true);}}catch(errorConsulta){
        this.estado.set(null);
        if(errorConsulta instanceof HttpErrorResponse&&errorConsulta.error?.codigo_error==='RECUPERACION_PENDIENTE'){
          this.bloquearRecuperacionExtraordinaria();
        }
      }}
    }finally{this.ocupado.set(false);}
  }
  consultar():Promise<void>{return this.tarea(async()=>{const s=await this.get();if(s.estado==='SIN_ENTREGA'||s.es_aceptacion||this.estado()?.id===s.id){this.estado.set(s);this.recuperacionPendiente.set(false);}else{this.estado.set(null);this.recuperacionPendiente.set(true);}});}
  recuperar():Promise<void>{return this.tarea(async()=>{if(!this.recuperacionPendiente())return;this.estado.set(await this.get());this.recuperacionPendiente.set(false);});}
  iniciar(input:HTMLInputElement,anterior:string):Promise<void>{return this.tarea(async()=>{
    const f=input.files?.[0];if(!f||!f.name.toLowerCase().endsWith('.xlsx')||f.size<1||f.size>5*1024*1024){this.mensaje.set('Selecciona un XLSX de hasta 5 MiB.');return;}
    const s=this.estado();if(s?.estado!=='SIN_ENTREGA'||!UUID.test(this.proceso())||(anterior!==''&&!s.revisiones?.some(a=>a.id===anterior&&a.proceso===this.proceso())))return;
    await this.csrf();const d=new FormData();d.append('archivo',f,'archivo.xlsx');const url=`${BASE}/procesos/${this.proceso()}`+(anterior?`/revision/${anterior}`:'');this.estado.set(await this.post(url,d));input.value='';
  });}
  enviar(input:HTMLInputElement):Promise<void>{return this.tarea(async()=>{
    const s=this.estado();const fs=Array.from(input.files??[]);if(!s?.id||!this.operable(s)||s.estado!=='RECIBIENDO'||!fs.length||fs.length>1000){this.mensaje.set('Selecciona los PDF de la entrega.');return;}
    if(fs.some(f=>!/^([A-Z0-9]{1,100})\.pdf$/.test(f.name)||f.size<1||f.size>Math.min(10*1024*1024,s.limite_http_pdf))){this.mensaje.set('Hay nombres o tamaños de PDF no permitidos.');return;}
    await this.csrf();for(const f of fs){const d=new FormData();d.append('archivo',f,f.name);this.estado.set(await this.post(`${BASE}/${s.id}/pdf`,d));}input.value='';this.mensaje.set('Lote recibido.');
  });}
  cerrar():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||!this.operable(s)||s.estado!=='RECIBIENDO'||s.esperados!==s.recibidos||!s.esperados)return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/cerrar`,null));});}
  revisar():Promise<void>{return this.tarea(async()=>{
    const s=this.estado();if(!s?.id||s.es_aceptacion||s.estado!=='PENDIENTE_CONCILIACION'||!this.operable(s))return;
    const v=validarRecepcion(await firstValueFrom(this.http.get<unknown>(BASE,{params:{revision:s.id}}).pipe(timeout(60000),takeUntilDestroyed(this.destroy))));
    if(v.id!==s.id||v.proceso!==s.proceso||!v.revision)throw new Error('RESPUESTA_INVALIDA');this.estado.set(v);
  });}
  descripcion(c:readonly string[]):string {
    const t:string[]=[];
    if(c.includes('RC-03'))t.push('Identidad requiere revisión');
    if(c.includes('RC-04'))t.push('Conflicto de identidad bloqueante');
    if(c.includes('RC-05'))t.push('Anomalía de integridad');
    if(c.includes('SIN_CATEGORIA'))t.push('Identidad no determinada');
    if(c.includes('D02'))t.push('Participación ya registrada en este proceso');
    if(c.some(x=>['RFP-03','RFP-04','RFP-05','F02','F03','CFOL-02','CFOL-03'].includes(x)))t.push('Folio requiere revisión');
    if(c.some(x=>['REI-02','REI-03','REI-04'].includes(x)))t.push('Estatus institucional requiere atención');
    if(c.includes('RCT-05'))t.push('Inconsistencia de contactos');
    return t.join(' · ')||'Revisión institucional pendiente';
  }
  reporte():void {
    const s=this.estado(),r=s?.revision;if(!r||r.estado!=='OBSERVADA'||!this.operable(s))return;
    const lineas=['SIGA - Observaciones de revisión preliminar','No constituye aceptación.','Fila Excel | Resultado | Códigos',...r.filas.map(f=>`${f.fila} | ${this.descripcion(f.codigos)} | ${f.codigos.join(' ')}`)];
    const url=URL.createObjectURL(new Blob([lineas.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    try{const a=document.createElement('a');a.href=url;a.download='observaciones-recepcion.txt';a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }
  persistir():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||s.registrada||s.estado!=='PENDIENTE_CONCILIACION'||!this.operable(s)||!s.revision||s.revision.estado==='REENVIO_ACEPTADO')return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/persistir`,null));});}
  aceptar():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||!s.registrada||s.es_aceptacion||!s.puede_aceptar||s.revision?.estado!=='FAVORABLE'||!this.operable(s)||!confirm('¿Autorizar la aceptación integral de los aspirantes de esta entrega? SIGA volverá a verificar la entrega antes de registrar.'))return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/aceptar`,null));});}
  archivar():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||!s.es_aceptacion||!confirm('¿Recibir una nueva entrega? Los documentos y registros de la entrega aceptada se conservarán.'))return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/archivar`,null));this.historial.set(null);});}
  consultarHistorial():Promise<void>{return this.tarea(async()=>{const v=await firstValueFrom(this.http.get<unknown>(`${BASE}/historial`).pipe(timeout(15000),takeUntilDestroyed(this.destroy)));if(typeof v!=='object'||v===null||!('entregas' in v)||!Array.isArray(v.entregas)||v.entregas.length>20)throw new Error('RESPUESTA_INVALIDA');const h:Historial[]=v.entregas.map((x:unknown)=>{if(typeof x!=='object'||x===null)throw new Error('RESPUESTA_INVALIDA');const a=x as Record<string,unknown>;if(typeof a['proceso']!=='string'||a['proceso'].length>200||typeof a['fecha']!=='string'||a['fecha'].length>80||typeof a['filas']!=='number'||!Number.isInteger(a['filas'])||a['filas']<1||a['filas']>1000)throw new Error('RESPUESTA_INVALIDA');return {proceso:a['proceso'],fecha:a['fecha'],filas:a['filas']};});this.historial.set(h);});}
  rechazar():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||!s.registrada||s.es_aceptacion||(s.estado!=='RECHAZO_PENDIENTE'&&!this.operable(s))||(s.estado!=='RECHAZO_PENDIENTE'&&s.revision?.estado!=='OBSERVADA'&&s.revision?.estado!=='REENVIO_ACEPTADO'))return;if(!confirm('¿Concluir el rechazo? Se eliminarán los documentos temporales y se conservará únicamente la trazabilidad mínima.'))return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/rechazar`,null));this.mensaje.set('Rechazo concluido. Selecciona la entrega rechazada para recibir una revisión corregida.');});}
  descartar():Promise<void>{return this.tarea(async()=>{const s=this.estado();if(!s?.id||s.registrada||!confirm('¿Descartar los archivos temporales de esta entrega?'))return;await this.csrf();this.estado.set(await this.post(`${BASE}/${s.id}/descartar`,null));});}
}
