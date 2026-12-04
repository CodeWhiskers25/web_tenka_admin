import { Component, ElementRef, HostListener, input, model, OnInit, output, signal, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SelectOption } from '../../interfaces/select-option.interface';

export type { SelectOption } from '../../interfaces/select-option.interface';

@Component({
  selector: 'select-paginated-custom',
  imports: [ReactiveFormsModule],
  templateUrl: './select-paginated-custom.html',
  styleUrl: './select-paginated-custom.scss'
})
export class SelectPaginatedCustom implements OnInit {
  controlForm  = input<FormControl | null>(null);
  placeholder  = input<string>('Seleccionar...');
  pageSize     = input<number>(5);

  options      = input<SelectOption[]>([]);
  hasMore      = input<boolean>(false);
  isLoading    = input<boolean>(false);

  loadMore     = output<void>();
  valueChange  = output<string | number>();

  @ViewChild('listRef') listRef!: ElementRef<HTMLDivElement>;

  isOpen       = signal(false);
  selectedLabel = signal<string>('');

  ngOnInit() {
    const val = this.controlForm()?.value;
    if (val) {
      const found = this.options().find(o => String(o.value) === String(val));
      if (found) this.selectedLabel.set(found.label);
    }
  }

  toggle() {
    this.isOpen.update(v => !v);
  }

  select(option: SelectOption) {
    this.selectedLabel.set(option.label);
    this.controlForm()?.setValue(option.value);
    this.valueChange.emit(option.value);
    this.isOpen.set(false);
  }

  onScroll(event: Event) {
    const el = event.target as HTMLDivElement;
    const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    if (nearBottom && this.hasMore() && !this.isLoading()) {
      this.loadMore.emit();
    }
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('select-paginated-custom')) {
      this.isOpen.set(false);
    }
  }

  toString(val: unknown): string {
    return String(val ?? '');
  }
}
