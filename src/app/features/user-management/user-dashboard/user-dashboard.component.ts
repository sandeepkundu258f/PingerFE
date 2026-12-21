import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { UserDetailResponseDto } from '../../../shared/models/api.models';
import { ConfirmActionDialogComponent } from '../confirm-action-dialog/confirm-action-dialog.component';
import { roleChipClass } from '../../../shared/models/role-styles';

@Component({
  selector: 'app-user-dashboard',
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
    MatDialogModule,
    MatSnackBarModule,
  ],
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.scss',
})
export class UserDashboardComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = [
    'userId',
    'username',
    'fullName',
    'roles',
    'isDeleted',
    'createdAt',
    'actions',
  ];
  readonly search = signal('');
  readonly sort = signal<Sort>({ active: '', direction: '' });

  /** Maps a role name to its chip color modifier class (see role-styles.ts). */
  readonly roleChipClass = roleChipClass;

  /** Extracts the comparable value for a sortable column. */
  private valueForSort(
    user: UserDetailResponseDto,
    column: string,
  ): string | number | boolean | null {
    switch (column) {
      case 'userId':
        return user.userId ?? null;
      case 'username':
        return user.username ?? '';
      case 'fullName':
        return user.fullName ?? '';
      case 'roles':
        return (user.userRoles ?? []).map((r) => r.roleName).join(', ');
      case 'isDeleted':
        return user.isDeleted ?? false;
      case 'createdAt':
        return user.createdAt ?? '';
      default:
        return null;
    }
  }

  /** Converts a UTC date string from the API to a local Date for display. */
  localDate(value?: string | null): Date | null {
    return utcToLocalDate(value);
  }

  readonly users = signal<UserDetailResponseDto[]>([]);
  readonly error = signal<string | null>(null);

  /** Rows filtered by user details, then sorted by the active column. */
  readonly visibleUsers = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    const { active, direction } = this.sort();
    const filtered = this.users().filter((user) => {
      if (!query) return true;
      const status = user.isDeleted ? 'deactivated' : 'active';
      const roles = (user.userRoles ?? []).map((role) => role.roleName).join(' ');
      return [user.userId, user.username, user.fullName, roles, status].some((value) =>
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

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set(null);
    this.userService.fetchAll().subscribe({
      next: (res) => this.users.set(res.userDetails ?? []),
      error: (err: HttpErrorResponse) =>
        this.error.set(err.error?.detail ?? err.error?.title ?? 'Failed to load users.'),
    });
  }

  deactivate(user: UserDetailResponseDto): void {
    this.confirm(`Deactivate "${user.username}"?`, 'Deactivate').then((ok) => {
      if (!ok || user.userId == null) return;
      this.userService.deactivate(user.userId!).subscribe({
        next: () => this.load(),
        error: () => this.notifyError(),
      });
    });
  }

  reactivate(user: UserDetailResponseDto): void {
    if (user.userId == null) return;
    this.userService.reactivate(user.userId).subscribe({
      next: () => this.load(),
      error: () => this.notifyError(),
    });
  }

  remove(user: UserDetailResponseDto): void {
    this.confirm(`Permanently remove "${user.username}"? This cannot be undone.`, 'Remove').then(
      (ok) => {
        if (!ok || user.userId == null) return;
        this.userService.remove(user.userId!).subscribe({
          next: () => this.load(),
          error: () => this.notifyError(),
        });
      },
    );
  }

  private confirm(message: string, action: string): Promise<boolean> {
    const ref = this.dialog.open(ConfirmActionDialogComponent, {
      data: { message, action },
      width: '380px',
    });
    return firstValueFrom(ref.afterClosed()).then((result) => result === true);
  }

  private notifyError(): void {
    this.snackBar.open('Action failed. Check your permissions.', undefined, { duration: 3000 });
  }
}
