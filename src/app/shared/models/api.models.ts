/** Mirrors the swagger.json schemas for the Pinger API. */

export interface UserRoleResponseDto {
  roleId?: number;
  roleName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserDetailResponseDto {
  userId?: number;
  username: string;
  fullName?: string | null;
  createdAt?: string;
  updatedAt?: string;
  isDeleted?: boolean;
  userRoles?: UserRoleResponseDto[] | null;
}

export interface AllUserDetailResponseDto {
  userDetails?: UserDetailResponseDto[] | null;
}

export interface DeviceListResponseDto {
  sessionId?: string;
  deviceName?: string | null;
  deviceIdentifier?: string;
  ipAddress?: string | null;
  isOnline?: boolean;
  lastActiveAt?: string;
}

export interface StandardResponseDto {
  message?: string | null;
}

export interface ProblemDetails {
  type?: string | null;
  title?: string | null;
  status?: number | null;
  detail?: string | null;
  instance?: string | null;
}

export interface RegisterRequestDto {
  username?: string | null;
  fullName?: string | null;
  password?: string | null;
  roleIds?: number[] | null;
}

export interface LoginRequestDto {
  Username: string;
  Password: string;
  DeviceIdentifier?: string;
}

export interface AuthResultDto {
  token?: string;
  message?: string | null;
}