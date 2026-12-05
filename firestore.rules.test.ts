/**
 * Especificação de Testes TDD de Regras de Segurança (Fase 0 - Dirty Dozen)
 * Execute contra o Firebase Rules Emulator (@firebase/rules-unit-testing) quando disponível.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Escalada de privilégio na criação de /users',
    collection: 'users',
    operation: 'create',
    payload: {
      uid: 'attacker_uid',
      displayName: 'Atacante',
      email: 'attacker@example.com',
      role: 'administrador',
      active: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Escalada de privilégio na atualização de /users',
    collection: 'users',
    operation: 'update',
    payload: { role: 'administrador' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow Update em /quotes com campo fantasma',
    collection: 'quotes',
    operation: 'create',
    payload: {
      id: 'q_shadow',
      userId: 'user_a',
      isApprovedByAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Owner spoofing em /quotes',
    collection: 'quotes',
    operation: 'create',
    payload: { id: 'q_spoof', userId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Leitura de PII de terceiro em /service_orders',
    collection: 'service_orders',
    operation: 'get',
    docId: 'order_of_user_b',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Spoofing de e-mail admin sem email_verified',
    collection: 'audit_logs',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Path ID Poisoning (>128 chars ou caracteres inválidos)',
    collection: 'quotes',
    operation: 'create',
    docId: '../invalid_id_$$$',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Alteração não autorizada em /products por cliente',
    collection: 'products',
    operation: 'create',
    payload: { id: 'fake_prod', name: 'Produto Falso', price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Mutação em /audit_logs (imutável)',
    collection: 'audit_logs',
    operation: 'delete',
    docId: 'log_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Timestamp spoofing em /service_orders',
    collection: 'service_orders',
    operation: 'create',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Orphan /service_images sem service_order pai',
    collection: 'service_images',
    operation: 'create',
    payload: { id: 'img_orphan', serviceOrderId: 'non_existent_os' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. State shortcutting pelo cliente em /service_orders',
    collection: 'service_orders',
    operation: 'update',
    payload: { status: 'Entregue' },
    expected: 'PERMISSION_DENIED',
  },
];
