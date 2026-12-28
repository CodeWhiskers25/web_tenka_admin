export const PAYMENT_METHOD_PAGE_MESSAGES = {
  loadError: 'No se pudieron cargar los métodos de pago.',
  empty: 'No hay métodos de pago registrados.',
  saveError: 'No se pudo guardar el método de pago.',
  toggleError: 'No se pudo cambiar el estado del método de pago.',
  deleteError: 'No se pudo eliminar el método de pago.',
  globalDeactivated: 'Este método de pago global se desactivó solo para la empresa activa.',
  confirmDelete: (name: string) => `¿Seguro que deseas eliminar el método de pago '${name}'?`,
};
