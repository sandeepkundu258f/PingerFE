import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SignalRService } from '../services/signalr.service';

/** Blocks access to routes when the user is not authenticated. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const signalr = inject(SignalRService);

  if (auth.isAuthenticated()) {
    // Ensure the hub connection is live so this session receives
    // UpdateDeviceList pushes (e.g. when another session is terminated).
    void signalr.start();
    return true;
  }
  return router.createUrlTree(['/login']);
};