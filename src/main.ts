import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideInstitutionalAccess } from './app/auth/infrastructure/public-access.providers';
import { provideInstitutionalDirectory } from './app/shared/infrastructure/institutional-directory-http.providers';

import { sessionRevocationInterceptor } from './app/auth/session-revocation.interceptor';

import { App } from './app/app';
import { routes } from './app/app.routes';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptors([sessionRevocationInterceptor])),
    provideRouter(routes),
    ...provideInstitutionalAccess(),
    ...provideInstitutionalDirectory(),
  ],
}).catch((error: unknown) => console.error(error));
