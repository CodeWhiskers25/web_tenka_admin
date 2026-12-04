import { Component, input } from '@angular/core';
import { AlertType } from '../../modules/types/alert-type';

@Component({
  selector: 'alert-custom',
  imports: [],
  templateUrl: './alert-custom.html',
  styleUrl: './alert-custom.scss'
})
export class AlertCustom {
  typeAlert = input<AlertType>("SUCCESS");
  text = input<string>("")
}
