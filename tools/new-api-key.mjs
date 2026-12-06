// Gera uma chave da API da ZoraS e imprime o comando que a regista no KV "API_KEYS".
// Uso: node tools/new-api-key.mjs "Nome do cliente" [pedidos por minuto]
// A chave em claro só aparece aqui, uma vez; no KV fica apenas o hash (mesmo cálculo de functions/_lib/guard.js).
import { randomBytes, createHash } from "node:crypto";

const name = (process.argv[2] || "").trim();
const rpm = Math.min(Math.max(parseInt(process.argv[3], 10) || 60, 1), 600);
if (!name) { console.error('Uso: node tools/new-api-key.mjs "Nome do cliente" [pedidos por minuto]'); process.exit(1); }

const key = "zs_" + randomBytes(24).toString("base64url");
const id = createHash("sha256").update(key).digest("hex").slice(0, 32);
const value = JSON.stringify({ name, rpm, created: new Date().toISOString().slice(0, 10) });

console.log("Chave (entrega ao cliente, não volta a aparecer):\n  " + key + "\n");
console.log("Registar (KV com o binding API_KEYS):");
console.log(`  npx wrangler kv key put --binding=API_KEYS "${id}" '${value}'`);
console.log('\nRevogar: volta a escrever o mesmo valor com "revoked":true.');
