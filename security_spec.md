# Especificação de Segurança Firestore — JM DRUMS 360°

## 1. Invariantes de Dados
1. Nenhum usuário não-administrador pode auto-atribuir `role: 'administrador'` ou `'funcionario'` em `/users/{userId}` ou criar registros em `/roles/{userId}`.
2. Todos os IDs de documento (`{userId}`, `{productId}`, `{orderId}`, `{quoteId}`, etc.) seguem `^[a-zA-Z0-9_-]+$` com tamanho máximo de 128 caracteres.
3. Documentos com PII (`users`, `quotes`, `service_orders`, `orders`) só podem ser lidos pelo próprio titular (`userId == request.auth.uid`) ou por equipe autorizada (`isStaff()`).
4. Timestamps (`createdAt`, `updatedAt`) em criação/atualização exigem `request.time`.
5. `audit_logs` é estritamente imutável (`allow update, delete: if false`).
6. Estados terminais (`Entregue`, `Cancelado`) em ordens de serviço bloqueiam alterações por clientes.
7. Toda coleção utiliza helper `isValid[Entity](incoming())` em `create` e `update`, verificando campos obrigatórios (`hasAll`) e proibindo campos fantasma (`hasOnly`).

## 2. Dirty Dozen Payloads (Cenários Adversariais)
1. **Escalada de Privilégio em Registro**: Cliente envia `{ uid, displayName, email, role: "administrador", active: true, ... }` em `/users/{uid}` -> `PERMISSION_DENIED`.
2. **Escalada de Privilégio em Update**: Cliente autenticado envia `{ role: "administrador" }` em `/users/{uid}` -> `PERMISSION_DENIED`.
3. **Injeção de Campo Fantasma (Shadow Update)**: Usuário envia `{ ...validQuote, isApprovedByAdmin: true }` em `/quotes/{id}` -> `PERMISSION_DENIED`.
4. **Falsificação de Identidade (Owner Spoofing)**: Usuário A tenta criar orçamento em `/quotes/{id}` com `userId: "user_B"` -> `PERMISSION_DENIED`.
5. **Leitura de PII de Terceiro**: Usuário A tenta `get` ou `list` em `/service_orders` pertencente ao Usuário B -> `PERMISSION_DENIED`.
6. **Email Spoofing sem Verificação**: Usuário com `email == admin` mas `email_verified == false` tenta acessar `/audit_logs` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Atacante tenta gravar documento com ID contendo `../` ou > 128 chars -> `PERMISSION_DENIED`.
8. **Product Tampering por Cliente**: Cliente autenticado tenta criar ou editar documento em `/products` -> `PERMISSION_DENIED`.
9. **Alteração de Log de Auditoria**: Administrador ou funcionário tenta `update` ou `delete` em `/audit_logs/{id}` -> `PERMISSION_DENIED`.
10. **Timestamp Spoofing**: Cliente tenta gravar `createdAt` retroativo diferente de `request.time` -> `PERMISSION_DENIED`.
11. **Orphan Service Image**: Usuário tenta criar `/service_images/{id}` apontando para `serviceOrderId` inexistente -> `PERMISSION_DENIED`.
12. **State Shortcutting em Ordem de Serviço**: Cliente tenta mudar ordem de serviço diretamente de `Solicitação recebida` para `Entregue` -> `PERMISSION_DENIED`.
