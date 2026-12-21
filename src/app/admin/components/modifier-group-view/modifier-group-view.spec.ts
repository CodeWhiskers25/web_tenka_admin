import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as fc from 'fast-check';
import { ModifierGroupsView } from './modifier-group-view';
import { ProductModifier } from '../../interfaces/product-modifier.interface';
import { PricedModifierOption } from '../../interfaces/priced-modifier-option.interface';

describe('ModifierGroupsView', () => {
  const buildGroup = (min: number, max: number, options: PricedModifierOption[] = []): ProductModifier<PricedModifierOption> => ({
    assignmentId: 1,
    groupId: 1,
    groupName: 'Salsas',
    minSelection: min,
    maxSelection: max,
    isRequired: min > 0,
    options,
  });

  const render = (modifiers: ProductModifier<PricedModifierOption>[]): HTMLElement => {
    const fixture: ComponentFixture<ModifierGroupsView> = TestBed.createComponent(ModifierGroupsView);
    fixture.componentRef.setInput('modifiers', modifiers);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [ModifierGroupsView] }));

  it('omits the section when the list is empty', () => {
    expect(render([]).querySelector('.modifier-groups')).toBeNull();
  });

  it('shows name, limits and extraPrice when present', () => {
    const el = render([buildGroup(1, 2, [{ id: 1, productId: 1, name: 'Picante', extraPrice: 1.5 }, { id: 2, productId: 2, name: 'Suave' }])]);
    expect(el.textContent).toContain('Salsas');
    expect(el.textContent).toContain('Mínimo: 1');
    expect(el.textContent).toContain('Máximo: 2');
    expect(el.querySelectorAll('.modifier-option-price').length).toBe(1);
    expect(el.querySelector('.modifier-option-price')?.textContent).toContain('1.50');
  });

  it('marks as required exactly when minSelection > 0', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), min => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [ModifierGroupsView] });
        const badge = render([buildGroup(min, 10)]).querySelector('.modifier-group-badge');
        expect(badge?.classList.contains('modifier-group-badge-required')).toBe(min > 0);
      }),
      { numRuns: 30 },
    );
  });
});
