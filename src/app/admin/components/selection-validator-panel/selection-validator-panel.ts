import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { buildSelectionBody } from '../../../shared/utils/build-selection-body.util';
import { formatPrice } from '../../../shared/utils/format-price.util';
import { validateClientSelection } from '../../../shared/utils/validate-client-selection.util';
import { SELECTION_VALIDATOR_TEXTS } from '../../constants/selection-validator-texts.constant';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { SelectionResult } from '../../interfaces/selection-result.interface';
import { ModifierService } from '../../services/modifier-service';
import { resolveSelectionErrorMessage } from '../../utils/resolve-selection-error-message.util';
import { SentenceCasePipe } from '../../../shared/pipes/sentence-case.pipe';

const NOT_FOUND_STATUS = 404;

@Component({
  selector: 'app-selection-validator-panel',
  imports: [SentenceCasePipe, AlertCustom, ButtonCustom],
  templateUrl: './selection-validator-panel.html',
  styleUrl: './selection-validator-panel.scss'
})
export class SelectionValidatorPanel {
  private modifierService = inject(ModifierService);

  companyId = input.required<number>();
  item = input.required<MenuItem>();
  closed = output<string | null>();

  readonly texts = SELECTION_VALIDATOR_TEXTS;
  readonly formatPrice = formatPrice;

  selectedOptionIds = signal<number[]>([]);
  groupErrors = signal<Record<number, string>>({});
  generalError = signal<string | null>(null);
  result = signal<SelectionResult | null>(null);
  isValidating = signal(false);

  isSelected(optionId: number): boolean {
    return this.selectedOptionIds().includes(optionId);
  }

  toggleOption(optionId: number, checked: boolean): void {
    this.selectedOptionIds.update((ids) =>
      checked ? [...ids.filter((id) => id !== optionId), optionId] : ids.filter((id) => id !== optionId),
    );
    this.result.set(null);
  }

  validate(): void {
    const errors = validateClientSelection(this.item().modifiers, this.selectedOptionIds());
    this.groupErrors.set(errors);
    this.generalError.set(null);
    this.result.set(null);
    if (Object.keys(errors).length > 0) return;
    this.isValidating.set(true);
    this.modifierService
      .validateSelection(this.companyId(), this.item().id, buildSelectionBody(this.selectedOptionIds()))
      .pipe(finalize(() => this.isValidating.set(false)))
      .subscribe({
        next: (result) => this.result.set(result),
        error: (error: unknown) => this.handleError(error),
      });
  }

  close(): void {
    this.closed.emit(null);
  }

  private handleError(error: unknown): void {
    const message = resolveSelectionErrorMessage(error);
    if (error instanceof HttpErrorResponse && error.status === NOT_FOUND_STATUS) {
      this.closed.emit(message);
      return;
    }
    this.generalError.set(message);
  }
}
