import { Component, input, output } from '@angular/core';
import { ButtonCustom } from '../button-custom/button-custom';

@Component({
  selector: 'chip-custom',
  imports: [ButtonCustom],
  templateUrl: './chip-custom.html',
  styleUrl: './chip-custom.scss',
  host: {
    '[class.chip-disabled]': 'isDisabled()'
  }
})
export class ChipCustom {
  text = input.required<string>();
  selected = input<boolean>(false);
  isDisabled = input<boolean>(false);

  chipClick = output<void>();
}
