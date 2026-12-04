import { Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { of, startWith, switchMap } from 'rxjs';
import { SelectOption } from '../../interfaces/select-option.interface';

export type { SelectOption as SelectCustomOption } from '../../interfaces/select-option.interface';

@Component({
  selector: 'select-custom',
  imports: [ReactiveFormsModule],
  templateUrl: './select-custom.html',
  styleUrl: './select-custom.scss',
})
export class SelectCustom {
  controlForm = input<FormControl | null>(null);
  options = input<SelectOption[]>([]);
  placeholder = input<string>('Seleccionar...');
  isDisabled = input<boolean>(false);

  valueChange = output<string | number>();

  isOpen = signal(false);

  private host = inject(ElementRef<HTMLElement>);

  private controlValue = toSignal(
    toObservable(this.controlForm).pipe(
      switchMap((control) =>
        control ? control.valueChanges.pipe(startWith(control.value)) : of(null),
      ),
    ),
    { initialValue: null },
  );

  selectedLabel = computed(() => {
    const value = this.controlValue();
    const found = this.options().find((o) => String(o.value) === String(value));
    return found?.label ?? '';
  });

  toggle(): void {
    if (this.isDisabled() || this.controlForm()?.disabled) return;
    this.isOpen.update((v) => !v);
  }

  select(option: SelectOption): void {
    this.controlForm()?.setValue(option.value);
    this.controlForm()?.markAsDirty();
    this.valueChange.emit(option.value);
    this.isOpen.set(false);
  }

  toString(value: unknown): string {
    return String(value ?? '');
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }
}
