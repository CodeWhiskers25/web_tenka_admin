export const ORDER_PAGE_MESSAGES = {
  loadError: 'No se pudieron cargar las órdenes.',
  empty: 'No hay órdenes registradas.',
  voidError: 'No se pudo anular la orden.',
  confirmVoid: (orderNumber: string) => `¿Seguro que deseas anular la orden ${orderNumber}? Esta acción no se puede deshacer.`,
};
