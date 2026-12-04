import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'badge-custom',
  templateUrl: './badge-custom.html',
  styleUrl: './badge-custom.scss'
})
export class BadgeCustom {
  value = input.required<boolean>();

  trueText  = input<string | null>(null);
  falseText = input<string | null>(null);

  trueColor  = input<string>('var(--color-success)');
  falseColor = input<string>('var(--color-error)');

  color = computed(() => this.value() ? this.trueColor() : this.falseColor());
  text  = computed(() => this.value() ? this.trueText() : this.falseText());
}
