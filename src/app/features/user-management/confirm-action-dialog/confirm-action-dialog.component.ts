import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface ConfirmActionData {
  message: string;
  action: string;
}

@Component({
  selector: 'app-confirm-action-dialog',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './confirm-action-dialog.component.html',
  styleUrl: './confirm-action-dialog.component.scss',
})
export class ConfirmActionDialogComponent {
  readonly data = inject<ConfirmActionData>(MAT_DIALOG_DATA);
}
