import { CommonModule } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { SpinnerCustom } from '../spinner-custom/spinner-custom';
import { ButtonType } from './type/button-type';

@Component({
  selector: 'button-custom',
  imports: [SpinnerCustom],
  templateUrl: './button-custom.html',
  styleUrl: './button-custom.scss'
})
export class ButtonCustom {
  
  text = input<string>('');
  typeButton = input<ButtonType>('submit')
  addClass = input<string>('');

  textColor = input<string>("#ffffff")
  bgColor = input<string | null>(null)
  spinnerColor = input<string>("var(--color-primary)")

  isLoading = input<boolean>(false);
  isDisabled = input<boolean>(false);

  isIconRight = input<boolean>(false);
  icon = input<string | null>(null);
  iconColor = input<string | null>(null);
  iconSize = input<string>('32px');

  buttonClick = output<void>();

  onSubmit(): void {
    if(!this.isDisabled() && !this.isLoading()){
      this.buttonClick.emit();
    }
  }
}
