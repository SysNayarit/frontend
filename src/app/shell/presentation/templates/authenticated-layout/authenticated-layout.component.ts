import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";

import { AuthContextService } from "../../../../auth/auth-context.service";
import { AuthService } from "../../../../auth/auth.service";
import { ProfileContextComponent } from "../../../../profiles/presentation/organisms/profile-context/profile-context.component";
import { AuthenticatedUserSummaryComponent } from "../../molecules/authenticated-user-summary/authenticated-user-summary.component";
import { MainNavigationComponent } from "../../organisms/main-navigation/main-navigation.component";

@Component({
  selector: "app-authenticated-layout",
  standalone: true,
  imports: [
    AuthenticatedUserSummaryComponent,
    MainNavigationComponent,
    ProfileContextComponent,
    RouterOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="siga-texture flex min-h-screen flex-col bg-[#f7f7f5] text-[#161a1d]"
      [class.siga-density-compact]="visualProfile() === 'compacto'"
[class.siga-menu-horizontal]="menuPosition() === 'superior'"
    >
      <header
        class="w-full overflow-hidden border-b border-[#a57f2c]/30 bg-white shadow-sm"
      >
        <img
          src="/branding/sesnsp-2026-banner.jpg"
          alt="Identidad institucional de la Secretaría de Seguridad y del Secretariado Ejecutivo del Sistema Nacional de Seguridad Pública"
          class="block h-auto w-full"
        />
      </header>

      <section
        class="border-b border-[#a57f2c]/20 bg-[#611232] text-white shadow-md"
      >
        <div
          class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8"
        >
          <div>
            <p
              class="text-xs font-semibold uppercase tracking-[0.18em] text-[#e6d194]"
            >
              Plataforma Integral
            </p>

            <h1
              class="siga-title mt-1 text-2xl font-bold tracking-tight sm:text-3xl"
            >
              SIGA
            </h1>

            <p class="mt-3 text-sm text-white/75">
              Sistema Integral de Gestión Académica
            </p>
          </div>

          <div class="flex w-full max-w-2xl flex-col gap-4 lg:items-end">
            <app-authenticated-user-summary
              [user]="user()"
              (logoutRequested)="logout()"
            />

            <div
              class="w-full rounded-xl bg-white p-4 text-[#161a1d] shadow-sm lg:max-w-xl"
            >
              <div class="space-y-3" aria-label="Configuración de trabajo">
  <!-- SIGA_UI_CTX_O01_R07 -->

  <label class="block">
    <span class="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
      Contexto de trabajo
    </span>

    <select
      #workspaceControl
      [value]="workspace()"
      (change)="selectWorkspaceFromControl(workspaceControl.value)"
      class="siga-focus w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-[#611232]"
    >
      @for (item of availableWorkspaces(); track item.id) {
        <option
          [value]="item.id"
          [selected]="workspace() === item.id"
        >
          {{ item.label }}
        </option>
      }
    </select>
  </label>

  <details class="rounded-lg border border-gray-200">
    <summary class="cursor-pointer px-3 py-2 text-sm font-semibold text-[#611232]">
      Apariencia de la interfaz
    </summary>

    <div class="space-y-4 border-t p-3">
      <section>
        <p class="mb-2 text-xs font-semibold text-gray-600">
          Distribución
        </p>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="visualProfile() === 'comodo'"
            (click)="setVisualProfile('comodo')"
          >Cómoda</button>

          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="visualProfile() === 'compacto'"
            (click)="setVisualProfile('compacto')"
          >Compacta</button>
        </div>
      </section>

      <section>
        <p class="mb-2 text-xs font-semibold text-gray-600">
          Tamaño de texto
        </p>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="fontScale() === 'normal'"
            (click)="setFontScale('normal')"
          >Normal</button>

          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="fontScale() === 'ampliado'"
            (click)="setFontScale('ampliado')"
          >Ampliado</button>
        </div>
      </section>

      <section>
        <p class="mb-2 text-xs font-semibold text-gray-600">
          Posición del menú
        </p>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="menuPosition() === 'lateral'"
            (click)="setMenuPosition('lateral')"
          >Lateral</button>

          <button
            type="button"
            class="siga-workspace-button"
            [attr.aria-pressed]="menuPosition() === 'superior'"
            (click)="setMenuPosition('superior')"
          >Superior</button>
        </div>
      </section>

      <button
        type="button"
        class="siga-workspace-button"
        (click)="
          setVisualProfile('comodo');
          setFontScale('normal');
          setMenuPosition('lateral')
        "
      >
        Restablecer apariencia
      </button>

      <p class="text-xs text-gray-600">
        Estas preferencias no modifican tus permisos.
      </p>
    </div>
  </details>

  <details class="rounded-lg border border-gray-200">
    <summary class="cursor-pointer px-3 py-2 text-xs font-semibold text-gray-700">
      Perfiles institucionales asignados
    </summary>

    <div class="border-t p-3">
      <app-profile-context />
    </div>
  </details>
</div>
            </div>
          </div>
        </div>
      </section>

      <main
        class="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
      >
        @if (
          passwordReminderVisible() &&
          user()?.email?.endsWith("@institucion.mx")
        ) {
          <div
            role="status"
            data-testid="siga-password-reminder"
            class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#a57f2c]/40 bg-white p-4 text-sm shadow-sm"
          >
            <p>
              Por seguridad, recuerda modificar tu contraseña
              institucional cuando te sea posible.
              Puedes continuar utilizando SIGA sin cambiarla ahora.
            </p>

            <button
              type="button"
              (click)="passwordReminderVisible.set(false)"
              class="rounded-lg border px-3 py-2 font-semibold"
            >
              Entendido
            </button>
          </div>
        }

        <div class="siga-workspace-layout grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside>
            <app-main-navigation
              [permissions]="user()?.permissions ?? []"
              [workspace]="workspace()"
            />
          </aside>

          <section class="siga-workspace min-w-0">
            <router-outlet />
          </section>
        </div>
      </main>

      <footer class="border-t border-[#a57f2c]/20 bg-white/90">
        <div class="mx-auto max-w-7xl px-4 py-5 text-center sm:px-6 lg:px-8">
          <p
            class="text-xs font-semibold uppercase tracking-[0.14em] text-[#98989a]"
          >
            Gobierno de México · Seguridad · SESNSP
          </p>
        </div>
      </footer>
    </div>
  `,
})
export class AuthenticatedLayoutComponent implements OnInit {
  private readonly context = inject(AuthContextService);

  private readonly auth = inject(AuthService);

  private readonly router = inject(Router);

  readonly user = this.context.user;

  // SIGA_UI_CTX_O01_R01
  private readonly destroyRef = inject(DestroyRef);

  private readonly currentUrl = signal(this.router.url);

  readonly visualProfile = signal<"comodo" | "compacto">(
    this.readVisualProfile()
  );

  readonly availableWorkspaces = computed(() => {
    const permissions = this.user()?.permissions ?? [];

    const options: Array<{
      id: "general" | "admin" | "cadete" | "docente";
      label: string;
    }> = [{ id: "general", label: "General" }];

    if (
      permissions.includes("academico.organizacion.ver") &&
      permissions.includes("academico.formadores.ver")
    ) {
      options.push({
        id: "admin",
        label: "Administración académica",
      });
    }

    if (permissions.includes("academico.cadete.contexto.ver")) {
      options.push({ id: "cadete", label: "Cadete" });
    }

    if (permissions.includes("academico.formador.contexto.ver")) {
      options.push({ id: "docente", label: "Docente / Instructor" });
    }

    return options;
  });

  readonly workspace = computed<
    "general" | "admin" | "cadete" | "docente"
  >(() => {
    const url = this.currentUrl().split(/[?#]/)[0];

    const available = this.availableWorkspaces();

    if (url === "/inicio") {
      const requested =
        this.router.parseUrl(this.currentUrl())
          .queryParams["contexto"];

      const selected = available.find(
        item => item.id === requested
      );

      if (selected) {
        return selected.id;
      }
    }

    if (
      url.startsWith("/academico/mi-contexto") &&
      available.some(item => item.id === "cadete")
    ) {
      return "cadete";
    }

    if (
      url.startsWith("/academico/mis-evaluaciones-docente") &&
      available.some(item => item.id === "docente")
    ) {
      return "docente";
    }

    if (
      (
        url.startsWith("/academico/organizacion") ||
        url.startsWith("/academico/formadores") ||
        url === "/academico/materias" ||
        url.startsWith("/academico/materias/") ||
        url.startsWith("/academico/importaciones") ||
        url.startsWith("/academico/evaluacion-docente/preparacion")
      ) &&
      available.some(item => item.id === "admin")
    ) {
      return "admin";
    }

    return "general";
  });

  selectWorkspaceFromControl(value: string): void {
    const selected = this.availableWorkspaces().find(
      item => item.id === value
    );

    if (selected) {
      this.selectWorkspace(selected.id);
    }
  }

  selectWorkspace(
    workspace: "general" | "admin" | "cadete" | "docente"
  ): void {
    if (!this.availableWorkspaces().some(
      item => item.id === workspace
    )) {
      return;
    }

    const destinations = {
      general: "/inicio",
      admin: "/inicio?contexto=admin",
      cadete: "/inicio?contexto=cadete",
      docente: "/inicio?contexto=docente",
    };

    void this.router.navigateByUrl(destinations[workspace]);
  }

  // SIGA_UI_CTX_O01_R02_R06
  readonly fontScale = signal<"normal" | "ampliado">(
    this.readPreference("siga:font-scale") === "ampliado"
      ? "ampliado"
      : "normal"
  );

  readonly menuPosition = signal<"lateral" | "superior">(
    this.readPreference("siga:menu-position") === "superior"
      ? "superior"
      : "lateral"
  );

  private readPreference(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private savePreference(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // La preferencia permanece activa durante la sesión.
    }
  }

  private applyFontScale(): void {
    document.documentElement.classList.toggle(
      "siga-font-large",
      this.fontScale() === "ampliado"
    );
  }

  setFontScale(value: "normal" | "ampliado"): void {
    this.fontScale.set(value);
    this.savePreference("siga:font-scale", value);
    this.applyFontScale();
  }

  setMenuPosition(value: "lateral" | "superior"): void {
    this.menuPosition.set(value);
    this.savePreference("siga:menu-position", value);
  }

  private readVisualProfile(): "comodo" | "compacto" {
    try {
      return localStorage.getItem("siga:visual-density") === "compacto"
        ? "compacto"
        : "comodo";
    } catch {
      return "comodo";
    }
  }

  setVisualProfile(value: "comodo" | "compacto"): void {
    this.visualProfile.set(value);

    try {
      localStorage.setItem("siga:visual-density", value);
    } catch {
      // La preferencia sigue funcionando durante la sesión.
    }
  }

  // SIGA_C1_RECORDATORIO_PASSWORD_V1
  readonly passwordReminderVisible = signal(true);

  ngOnInit(): void {
    this.applyFontScale();

    this.destroyRef.onDestroy(() => {
      document.documentElement.classList.remove(
        "siga-font-large"
      );
    });
    this.currentUrl.set(this.router.url);

    this.router.events.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.currentUrl.set(event.urlAfterRedirects);
      }
    });
    this.context.ensureCurrent().subscribe({
      error: () => {
        void this.router.navigateByUrl("/acceso");
      },
    });
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => {
        this.context.clear();
        this.context.notifyOtherTabs("logout");

        void this.router.navigateByUrl("/acceso");
      },
    });
  }
}
