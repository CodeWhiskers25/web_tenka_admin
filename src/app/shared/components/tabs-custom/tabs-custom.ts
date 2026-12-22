import { Component, input, output } from '@angular/core';
import { SelectOption } from '../../interfaces/select-option.interface';

@Component({
  selector: 'tabs-custom',
  templateUrl: './tabs-custom.html',
  styleUrl: './tabs-custom.scss',
})
export class TabsCustom {
  tabs = input.required<SelectOption[]>();
  activeValue = input.required<string | number>();
  tabChange = output<string | number>();
}
