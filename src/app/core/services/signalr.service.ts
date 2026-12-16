import { Injectable, signal, inject, computed } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { DeviceService } from './device.service';
import { DeviceListResponseDto } from '../../shared/models/api.models';

/** Manages the SignalR connection to the device hub. */
@Injectable({ providedIn: 'root' })
export class SignalRService {
  private hub?: HubConnection;

  /** Latest device list pushed from the hub; components react to changes. */
  readonly devices = signal<DeviceListResponseDto[]>([]);
  readonly connected = signal(false);

  /** SessionId of the current connection; used to highlight "this device" in the list. */
  readonly currentSessionId = computed(() => this.auth.currentSessionId());

  private readonly auth = inject(AuthService);
  private readonly deviceService = inject(DeviceService);

  async start(): Promise<void> {
    if (this.hub && this.hub.state !== HubConnectionState.Disconnected) return;
    if (!this.auth.isAuthenticated()) return;

    this.hub = new HubConnectionBuilder()
      .withUrl(environment.hubUrl, {
        accessTokenFactory: () => this.auth.token() ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    // The backend sends UpdateDeviceList as a no-arg notification; re-fetch on push.
    this.hub.on('UpdateDeviceList', () => {
      this.deviceService.getDeviceList().subscribe({
        next: (devices) => this.devices.set(devices ?? []),
        error: () => this.devices.set([]),
      });
    });

    // The backend aborts this connection when another device terminates our session.
    this.hub.onclose((error) => {
      this.connected.set(false);
      if (error) {
        console.warn('SignalR connection closed by server:', error.message);
      }
      // A close while still authenticated means our session is gone
      // (server abort, expired token, or 401 on reconnect) — force logout.
      if (this.auth.isAuthenticated()) {
        this.auth.logout();
      }
    });
    this.hub.onreconnected(() => this.connected.set(true));

    try {
      await this.hub.start();
      this.connected.set(true);
    } catch (err) {
      console.error('SignalR connection failed', err);
      this.connected.set(false);
    }
  }

  async stop(): Promise<void> {
    if (this.hub) {
      await this.hub.stop();
      this.connected.set(false);
      this.devices.set([]);
    }
  }
}