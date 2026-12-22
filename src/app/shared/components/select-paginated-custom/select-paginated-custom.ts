import { Component, DestroyRef, ElementRef, inject, HostListener, input, model, OnInit, output, signal, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SelectDropdownPosition } from '../../interfaces/select-dropdown-position.interface';
import { calculateDropdownPosition } from '../../utils/calculate-dropdown-position.util';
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
  @ViewChild('triggerRef') triggerRef!: ElementRef<HTMLDivElement>;

  isOpen       = signal(false);
  selectedLabel = signal<string>('');
  dropdownPosition = signal<SelectDropdownPosition>({ left: 0, width: 0 });

  ngOnInit() {
    const val = this.controlForm()?.value;
    if (val) {
      const found = this.options().find(o => String(o.value) === String(val));
      if (found) this.selectedLabel.set(found.label);
    }
  }

  toggle() {
    if (!this.isOpen()) this.updatePosition();
    this.isOpen.update(v => !v);
  }

  private updatePosition() {
    const rect = this.triggerRef.nativeElement.getBoundingClientRect();
    this.dropdownPosition.set(calculateDropdownPosition(rect, window.innerHeight));
  }

  @HostListener('window:resize')
  onResize() {
    this.isOpen.set(false);
  }

  private closeOnOuterScroll = (event: Event) => {
    if (this.isOpen() && !this.listRef.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  };

  constructor() {
    document.addEventListener('scroll', this.closeOnOuterScroll, true);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('scroll', this.closeOnOuterScroll, true));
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
