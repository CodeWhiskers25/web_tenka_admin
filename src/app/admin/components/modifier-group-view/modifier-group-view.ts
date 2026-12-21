import { Component, input } from '@angular/core';
import { ProductModifier } from '../../interfaces/product-modifier.interface';
import { PricedModifierOption } from '../../interfaces/priced-modifier-option.interface';
import { MODIFIER_GROUPS_VIEW_TEXTS } from '../../constants/modifier-groups-view-texts.constant';
import { formatPrice } from '../../../shared/utils/format-price.util';
import { isSelectionRequired } from '../../../shared/utils/is-selection-required.util';

@Component({
  selector: 'app-modifier-groups-view',
  templateUrl: './modifier-group-view.html',
  styleUrl: './modifier-group-view.scss'
})
export class ModifierGroupsView {
  modifiers = input<ProductModifier<PricedModifierOption>[]>([]);

  readonly texts = MODIFIER_GROUPS_VIEW_TEXTS;
  readonly formatPrice = formatPrice;
  readonly isSelectionRequired = isSelectionRequired;
}
