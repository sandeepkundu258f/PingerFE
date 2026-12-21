import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { utcToLocalDate } from '../../../shared/utils/date.utils';
import { compareValues } from '../../../shared/utils/sort.utils';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { HttpErrorResponse } from '@angular/common/http';
import { SignalRService } from '../../../core/services/signalr.service';
import { DeviceService } from '../../../core/services/device.service';
import { DeviceListResponseDto } from '../../../shared/models/api.models';

@Component({
  selector: 'app-device-list',
  imports: [
    DatePipe,
    MatSortModule,
    MatTableModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatTooltipModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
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
  readonly search = signal('');
  readonly sort = signal<Sort>({ active: '', direction: '' });

  /** Converts a UTC date string from the API to a local Date for display. */
  localDate(value?: string | null): Date | null {
    return utcToLocalDate(value);
  }

  /** True when the row belongs to the device this browser is connected from. */
  isThisDevice(device: DeviceListResponseDto): boolean {
    const current = this.signalr.currentSessionId();
    return !!current && device.sessionId === current;
  }

  /** Extracts the comparable value for a sortable column. */
  private valueForSort(
    device: DeviceListResponseDto,
    column: string,
  ): string | number | boolean | null {
    switch (column) {
      case 'deviceName':
        return device.deviceName ?? '';
      case 'ipAddress':
        return device.ipAddress ?? '';
      case 'isOnline':
        return device.isOnline ?? false;
      case 'lastActiveAt':
        return device.lastActiveAt ?? '';
      default:
        return null;
    }
  }
  readonly devices = signal<DeviceListResponseDto[]>([]);
  readonly error = signal<string | null>(null);

  /** Rows filtered by device name, IP address, or status, then sorted by the active column. */
  readonly visibleDevices = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    const { active, direction } = this.sort();
    const filtered = this.devices().filter((device) => {
      if (!query) return true;
      const status = device.isOnline ? 'online' : 'offline';
      return [device.deviceName, device.ipAddress, status].some((value) =>
        String(value ?? '')
          .toLocaleLowerCase()
          .includes(query),
      );
    });

    if (!active || !direction) return filtered;
    return [...filtered].sort((a, b) =>
      compareValues(this.valueForSort(a, active), this.valueForSort(b, active), direction),
    );
  });

  onSortChange(sort: Sort): void {
    this.sort.set(sort);
  }

  clearSearch(input: HTMLInputElement): void {
    input.value = '';
    this.search.set('');
  }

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
