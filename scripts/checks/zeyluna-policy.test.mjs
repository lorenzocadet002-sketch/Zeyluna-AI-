/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('politique locale',()=>{assert.equal(fs.existsSync('apps/www'),false);assert.equal(fs.existsSync('railway.json'),false);const r=fs.readFileSync('README.md','utf8');assert.match(r,/Votre infrastructure/);assert.match(r,/docs\/screenshots\/zeyluna\/01-conversation/);const c=JSON.parse(fs.readFileSync('apps/cli/package.json','utf8'));assert.ok(c.bin.zeyluna);assert.equal(c.bin.rakazo,undefined)});
test('abonnements OAuth/CLI verrouillés, clés API et Usage RPM documentés',()=>{
 const routes=fs.readFileSync('apps/api/src/routes/models.ts','utf8');
 assert.match(routes,/beginOAuth[\s\S]{0,200}assertZeylunaApiKeyOnly/);
 const catalog=fs.readFileSync('packages/adapters/src/runtime/pi/models/pi-models.ts','utf8');
 assert.match(catalog,/zeylunaProviderBlocked\(provider\.id\)/);
 assert.match(catalog,/const oauth = false/);
 const docs=fs.readFileSync('docs/model-subscriptions.md','utf8');
 assert.match(docs,/aucun abonnement IA personnel/);assert.match(docs,/NVIDIA/);assert.match(docs,/côté fournisseur/);
});
