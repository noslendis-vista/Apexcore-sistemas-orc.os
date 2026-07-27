# Security Specification & Threat Model (TDD)

## 1. Data Invariants

1. **CompanySettings (`/settings/company`)**:
   - Access to settings of the company can only be performed by authenticated users.
   - Any write must have a valid payload containing at least `nomeFantasia` (max length 100) and `cnpj` (valida format/length).
   - Keys must be strictly validated to prevent adding arbitrary fields.

2. **Cliente (`/clientes/{clienteId}`)**:
   - Document ID MUST match the `id` field inside the document payload.
   - Every client document must specify a valid alphanumeric name and a unique document ID.
   - Must be fully authenticated to read, write, or delete client records.

3. **Produto (`/produtos/{produtoId}`)**:
   - Document ID MUST match the `id` field in the payload.
   - Condicao must be one of: "Novo", "Seminovo", "Usado", "Recondicionado".
   - Must be fully authenticated to read, create, update, or delete.

4. **Orcamento (`/orcamentos/{orcamentoId}`)**:
   - Document ID MUST match the `id` field in the payload.
   - Items cannot be empty and each item must adhere strictly to item properties with standard limit.
   - Value fields like `valorTotal` must be numeric and not negative.
   - Must be fully authenticated.

---

## 2. The "Dirty Dozen" Payloads (Exploit Scenarios)

These payloads are designed to bypass system validation. Our Firestore rules must reject them all (returning `PERMISSION_DENIED`).

### Scenario 1: Identity Spoofing (Client writes as other user or unauthenticated)
- **Path**: `/clientes/compromised-client-id`
- **Payload**: `{ "id": "compromised-client-id", "nome": "Hacker Client", "cpfCnpj": "00000000000000" }` without being authenticated.

### Scenario 2: Path-Variable ID Mismatch Poisoning (Clientes)
- **Path**: `/clientes/legit-client-id`
- **Payload**: `{ "id": "mismatched-ghost-id", "nome": "Impostor Name", "cpfCnpj": "123456789" }` (Document ID does not match internal ID attribute).

### Scenario 3: Ghost Field Injection (Company Settings)
- **Path**: `/settings/company`
- **Payload**: `{ "nomeFantasia": "Vixe Drones", "cnpj": "12.345.678/0001-90", "ghostField": "malicious_payload_or_injection" }` (Shadow fields added).

### Scenario 4: Path-Variable ID Mismatch Poisoning (Produtos)
- **Path**: `/produtos/prod-999`
- **Payload**: `{ "id": "prod-111", "nome": "Invalid Product Structure", "marca": "Tech", "modelo": "X", "condicao": "Novo", "ncm": "123" }`

### Scenario 5: Invalid Enum Setting (Produtos)
- **Path**: `/produtos/prod-invalid-enum`
- **Payload**: `{ "id": "prod-invalid-enum", "nome": "Broken Enum", "marca": "Tech", "modelo": "X", "condicao": "BrokenCondicao", "ncm": "123" }`

### Scenario 6: Negative Pricing Injection (Orcamento Items)
- **Path**: `/orcamentos/orc-neg-price`
- **Payload**: `{ "id": "orc-neg-price", "numero": "1001", "clienteId": "cli-123", "clienteNome": "Alice", "items": [{ "id": "item-1", "produtoId": "prod-1", "nome": "Free Item", "quantidade": 5, "precoUnitario": -1000.00 }], "valorTotal": -5000.00 }` (Injecting negative prices).

### Scenario 7: Overflow / Large ID Resource Poisoning
- **Path**: `/clientes/extremely-long-id-constructed-to-exhaust-firestore-resources-and-cause-denial-of-wallet-attacks-abcdefghijklmnopqrstuvwxyz`
- **Payload**: `{ "id": "long-id...", "nome": "Attack Name" }` (Exceeding max character limit 128).

### Scenario 8: Blanket Unauthorized Reads Attempt
- Any `list` query from an unauthenticated caller or without strict criteria targeting resources.

### Scenario 9: Mismatched Budget ValorTotal
- **Path**: `/orcamentos/orc-invalid-total`
- **Payload**: `{ "id": "orc-invalid-total", "numero": "1002", "clienteId": "cli-123", "clienteNome": "Bob", "items": [{ "id": "item-1", "nome": "Drone service", "quantidade": 1, "precoUnitario": 500.00 }], "valorTotal": 99999.00 }` (Mismatching calculation values).

### Scenario 10: Injecting Malicious Non-String Types (Company)
- **Path**: `/settings/company`
- **Payload**: `{ "nomeFantasia": 1234567, "cnpj": true }`

### Scenario 11: Deleting records without being authenticated
- Non-authenticated requests attempting to delete entries from `/orcamentos/` or `/clientes/`.

### Scenario 12: Empty required field attributes
- **Path**: `/clientes/cli-empty`
- **Payload**: `{ "id": "cli-empty" }` (Omit required fields like `nome` and `cpfCnpj`).

---

## 3. Test Configuration Reference (firestore.rules.test.ts)

A TypeScript test suite validating that all above malicious payloads fail with a PERMISSION_DENIED, and valid requests perform successfully.
