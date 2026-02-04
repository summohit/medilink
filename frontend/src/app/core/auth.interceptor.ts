import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const userId = localStorage.getItem('userId');
  const userRole = localStorage.getItem('userRole');

  if (userId && userRole) {
    const authReq = req.clone({
      setHeaders: {
        'x-user-id': userId,
        'x-user-role': userRole
      }
    });
    return next(authReq);
  }

  return next(req);
};
