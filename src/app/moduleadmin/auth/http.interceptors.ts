import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './_service/auth.service';
import { environment } from '../../../environments/environment';

/** Cookies JWT (login) + Bearer si token stocké (mode démo). */
export const authInterceptorFn: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isApi =
    req.url.startsWith(environment.apiUrl) || req.url.startsWith('/api/');

  let headers = req.headers;
  const token = auth.getToken();
  if (token && isApi) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  const cloned = req.clone({
    headers,
    withCredentials: isApi ? true : req.withCredentials,
  });

  return next(cloned).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isApi && (error.status === 401 || error.status === 403)) {
        const isAuthRoute =
          req.url.includes('/auth/login') || req.url.includes('/auth/refresh');
        if (!isAuthRoute && !auth.isDemoSession()) {
          auth.logout();
          router.navigate(['/login']);
        }
      }
      return throwError(() => error);
    })
  );
};
