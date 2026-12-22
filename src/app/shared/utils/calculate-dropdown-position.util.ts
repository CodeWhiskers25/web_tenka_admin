import { SelectDropdownPosition } from '../interfaces/select-dropdown-position.interface';

const DROPDOWN_MAX_HEIGHT = 200;
const DROPDOWN_GAP = 4;

export function calculateDropdownPosition(trigger: DOMRect, viewportHeight: number): SelectDropdownPosition {
  const spaceBelow = viewportHeight - trigger.bottom;
  const opensUpwards = spaceBelow < DROPDOWN_MAX_HEIGHT && trigger.top > spaceBelow;
  const horizontal = { left: trigger.left, width: trigger.width };
  return opensUpwards
    ? { ...horizontal, bottom: viewportHeight - trigger.top + DROPDOWN_GAP }
    : { ...horizontal, top: trigger.bottom + DROPDOWN_GAP };
}
