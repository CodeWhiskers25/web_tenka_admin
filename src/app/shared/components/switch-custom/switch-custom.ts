import { Component, input, model } from '@angular/core';

@Component({
  selector: 'switch-custom',
  imports: [],
  templateUrl: './switch-custom.html',
  styleUrl: './switch-custom.scss',
})
export class SwitchCustom {
  label = input<string>('');
  isDisabled = input<boolean>(false);
  checked = model<boolean>(false);

  toggle(): void {
    if (this.isDisabled()) return;
    this.checked.update((value) => !value);
  }
}
