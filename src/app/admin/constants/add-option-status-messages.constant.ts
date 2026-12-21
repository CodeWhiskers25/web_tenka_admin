import { MODIFIER_OPTION_TEXTS } from './modifier-option-texts.constant';
export const ADD_OPTION_STATUS_MESSAGES: Partial<Record<number, string>> = {
  409: MODIFIER_OPTION_TEXTS.duplicateOption,
  422: MODIFIER_OPTION_TEXTS.invalidCategory,
};
