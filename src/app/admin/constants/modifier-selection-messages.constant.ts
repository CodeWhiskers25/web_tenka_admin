export const MODIFIER_SELECTION_MESSAGES = {
  min: (name: string, min: number) => `${name}: debe elegir al menos ${min}`,
  max: (name: string, max: number) => `${name}: puede elegir como máximo ${max}`,
  duplicated: (optionId: number) => `La opción ${optionId} se eligió más de una vez`,
  unknown: (optionId: number) => `La opción ${optionId} no pertenece a un grupo activo del ítem`,
};
