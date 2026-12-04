import { Directive, input, TemplateRef } from '@angular/core';

@Directive({
  selector: '[cellDef]'
})
export class TableCellDef {
  cellDef = input.required<string>();

  constructor(public templateRef: TemplateRef<any>) {}
}
