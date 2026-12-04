import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

@Component({
  selector: 'spinner-custom',
  imports: [],
  templateUrl: './spinner-custom.html',
  styleUrl: './spinner-custom.scss'
})
export class SpinnerCustom {
  color=input<string>("#000000")
}
