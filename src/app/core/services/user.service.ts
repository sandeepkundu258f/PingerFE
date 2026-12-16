import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AllUserDetailResponseDto,
  StandardResponseDto,
  UserDetailResponseDto,
} from '../../shared/models/api.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/User`;

  fetchAll(): Observable<AllUserDetailResponseDto> {
    return this.http.get<AllUserDetailResponseDto>(`${this.base}/FetchAll`);
  }

  fetch(id: number): Observable<AllUserDetailResponseDto> {
    return this.http.get<AllUserDetailResponseDto>(`${this.base}/${id}/Fetch`);
  }

  deactivate(id: number): Observable<StandardResponseDto> {
    return this.http.patch<StandardResponseDto>(`${this.base}/${id}/Deactivate`, {});
  }

  reactivate(id: number): Observable<StandardResponseDto> {
    return this.http.patch<StandardResponseDto>(`${this.base}/${id}/Reactivate`, {});
  }

  remove(id: number): Observable<StandardResponseDto> {
    return this.http.delete<StandardResponseDto>(`${this.base}/${id}/Remove`);
  }
}