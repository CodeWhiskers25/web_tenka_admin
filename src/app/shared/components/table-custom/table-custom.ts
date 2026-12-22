import { AfterContentInit, Component, computed, ContentChild, ContentChildren, input, model, output, QueryList, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TableCellDef } from './table-cell-def.directive';
import { PageEvent } from '../../interfaces/page-event.interface';
import { SentenceCasePipe } from '../../pipes/sentence-case.pipe';

export type { PageEvent } from '../../interfaces/page-event.interface';

@Component({
  selector: 'table-custom',
  imports: [SentenceCasePipe, NgTemplateOutlet],
  templateUrl: './table-custom.html',
  styleUrl: './table-custom.scss',
  host: {
    '[class.fill-height]': 'fillHeight()'
  }
})
export class TableCustom<T extends Record<string, any>> implements AfterContentInit {
  data = input.required<T[]>();
  columns = input.required<{ key: string; label: string; expand?: boolean; sentenceCase?: boolean }[]>();

  paginate = input<boolean>(false);
  fillHeight = input<boolean>(false);
  pageSize = model<number>(10);
  page = model<number>(1);
  pageSizeOptions = input<number[]>([5, 10, 25, 50]);
  total = input<number>(0);

  pageEvent = output<PageEvent>();

  @ContentChild('actions')     actionsTemplate?: TemplateRef<any>;
  @ContentChild('expandedRow') expandedRowTemplate?: TemplateRef<any>;
  @ContentChildren(TableCellDef) cellDefs!: QueryList<TableCellDef>;

  actionsPosition = input<'start' | 'end'>('end');

  private expandedRows = signal<Set<number>>(new Set());

  isExpanded(index: number): boolean {
    return this.expandedRows().has(index);
  }

  toggleRow(index: number) {
    this.expandedRows.update(set => {
      const next = new Set(set);
      next.has(index) ? next.delete(index) : next.add(index);
      return next;
    });
  }

  totalCols = computed(() =>
    this.columns().length +
    (this.actionsTemplate ? 1 : 0) +
    (this.expandedRowTemplate ? 1 : 0)
  );

  expandWidth = computed(() => {
    const count = this.columns().filter(c => c.expand).length;
    if (count === 0) return null;
    return `${Math.floor(100 / count)}%`;
  });

  getColWidth(col: { expand?: boolean }): string | null {
    return col.expand ? this.expandWidth() : null;
  }

  private cellTemplateMap = new Map<string, TemplateRef<any>>();

  ngAfterContentInit() {
    this.cellDefs.forEach(def => {
      this.cellTemplateMap.set(def.cellDef(), def.templateRef);
    });
  }

  getCellTemplate(key: string): TemplateRef<any> | undefined {
    return this.cellTemplateMap.get(key);
  }

  totalPages = computed(() => Math.ceil(this.total() / this.pageSize()) || 1);

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.page();
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(1, current - delta); i <= Math.min(total, current + delta); i++) {
      range.push(i);
    }
    return range;
  });

  startItem = computed(() => (this.page() - 1) * this.pageSize() + 1);
  endItem = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  onPageChange(p: number) {
    if (p < 1 || p > this.totalPages()) return;
    this.page.set(p);
    this.pageEvent.emit({ page: p, pageSize: this.pageSize() });
  }

  onPageSizeChange(event: Event) {
    const size = Number((event.target as HTMLSelectElement).value);
    this.pageSize.set(size);
    this.page.set(1);
    this.pageEvent.emit({ page: 1, pageSize: size });
  }
}
