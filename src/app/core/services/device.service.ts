import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DeviceListResponseDto,
  StandardResponseDto,
} from '../../shared/models/api.models';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/DeviceHub`;

  getDeviceList(): Observable<DeviceListResponseDto[]> {
    return this.http.get<DeviceListResponseDto[]>(`${this.base}/DeviceList`);
  }

  terminateSession(sessionId: string): Observable<StandardResponseDto> {
    return this.http.delete<StandardResponseDto>(
      `${this.base}/${sessionId}/TerminateSession`,
    );
  }
}