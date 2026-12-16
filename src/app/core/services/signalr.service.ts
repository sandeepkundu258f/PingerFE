import { Injectable, signal, inject } from '@angular/core';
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

  private readonly auth = inject(AuthService);
  private readonly deviceService = inject(DeviceService);

  async start(): Promise<void> {
    if (this.hub && this.hub.state !== HubConnectionState.Disconnected) return;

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

    this.hub.onreconnected(() => this.connected.set(true));
    this.hub.onclose(() => this.connected.set(false));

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