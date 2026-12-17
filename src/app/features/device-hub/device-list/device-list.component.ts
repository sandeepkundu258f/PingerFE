import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { utcToLocalDate } from '../../../shared/utils/date.utils';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { HttpErrorResponse } from '@angular/common/http';
import { SignalRService } from '../../../core/services/signalr.service';
import { DeviceService } from '../../../core/services/device.service';
import { DeviceListResponseDto } from '../../../shared/models/api.models';

@Component({
  selector: 'app-device-list',
  imports: [
    DatePipe,
    MatTableModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatTooltipModule,
    MatCardModule,
    MatSnackBarModule,
  ],
  templateUrl: './device-list.component.html',
  styleUrl: './device-list.component.scss',
})
export class DeviceListComponent implements OnInit {
  readonly signalr = inject(SignalRService);
  private readonly deviceService = inject(DeviceService);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = ['deviceName', 'ipAddress', 'isOnline', 'lastActiveAt', 'actions'];

  /** Converts a UTC date string from the API to a local Date for display. */
  localDate(value?: string | null): Date | null {
    return utcToLocalDate(value);
  }

  /** True when the row belongs to the device this browser is connected from. */
  isThisDevice(device: DeviceListResponseDto): boolean {
    const current = this.signalr.currentSessionId();
    return !!current && device.sessionId === current;
  }
  readonly devices = signal<DeviceListResponseDto[]>([]);
  readonly error = signal<string | null>(null);

  constructor() {
    // Mirror hub pushes into the local signal.
    effect(() => this.devices.set(this.signalr.devices()));
  }

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.error.set(null);
    this.deviceService.getDeviceList().subscribe({
      next: (devices) => this.devices.set(devices ?? []),
      error: (err: HttpErrorResponse) =>
        this.error.set(err.error?.message ?? 'Failed to load device list.'),
    });
  }

  terminate(device: DeviceListResponseDto): void {
    if (!device.sessionId) return;
    this.deviceService.terminateSession(device.sessionId).subscribe({
      next: (res) => {
        this.snackBar.open(res.message ?? 'Session terminated.', undefined, {
          duration: 3000,
        });
        this.refresh();
      },
      error: () =>
        this.snackBar.open('Failed to terminate session.', undefined, {
          duration: 3000,
        }),
    });
  }
}
