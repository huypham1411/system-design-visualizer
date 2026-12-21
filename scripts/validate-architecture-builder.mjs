import assert from 'node:assert/strict';
import { BUILDER_PRESETS, validateUserArchitecture } from '../src/utils/architectureValidator.js';

// 1. Valid Cisco LAN -> NAT -> Internet preset
const lanRes = validateUserArchitecture(BUILDER_PRESETS[0].nodes, BUILDER_PRESETS[0].links);
assert.equal(lanRes.valid, true, 'Cisco LAN preset should be valid');
assert.equal(lanRes.errors.length, 0);
assert.equal(lanRes.simulationHops.length, 4);

// 2. Valid LLM Inference preset
const llmRes = validateUserArchitecture(BUILDER_PRESETS[1].nodes, BUILDER_PRESETS[1].links);
assert.equal(llmRes.valid, true, 'LLM Inference preset should be valid');
assert.equal(llmRes.errors.length, 0);
assert.equal(llmRes.simulationHops.length, 6);

// 3. Intentionally broken demo preset (Prompt -> Transformer, Transformer -> Prompt, Orphan DB)
const badRes = validateUserArchitecture(BUILDER_PRESETS[2].nodes, BUILDER_PRESETS[2].links);
assert.equal(badRes.valid, false, 'Bad demo preset should fail validation');
const codes = badRes.errors.map(e => e.code);
assert.ok(codes.includes('PROMPT_SKIP_TOKENIZER'), 'Should catch PROMPT_SKIP_TOKENIZER');
assert.ok(codes.includes('TRANSFORMER_WRONG_OUTPUT'), 'Should catch TRANSFORMER_WRONG_OUTPUT');
assert.ok(codes.includes('ORPHAN_NODE'), 'Should catch ORPHAN_NODE');

// 4. Client -> DB direct violation
const dbBad = validateUserArchitecture(
  [
    { id: 'c', name: 'Web Client', type: 'client', roleTag: 'entry' },
    { id: 'd', name: 'PostgreSQL DB', type: 'db', roleTag: 'db' }
  ],
  [{ id: 'l1', from: 'c', to: 'd', label: 'Direct SQL' }]
);
assert.equal(dbBad.valid, false);
assert.ok(dbBad.errors.some(e => e.code === 'CLIENT_TO_DB_DIRECT'));

// 5. PC -> Internet without NAT
const natBad = validateUserArchitecture(
  [
    { id: 'p', name: 'PC Host', type: 'client', roleTag: 'pc' },
    { id: 'i', name: 'Internet Server', type: 'app', roleTag: 'internet' }
  ],
  [{ id: 'l1', from: 'p', to: 'i', label: 'Direct' }]
);
assert.equal(natBad.valid, false);
assert.ok(natBad.errors.some(e => e.code === 'PC_TO_INTERNET_NO_NAT'));

console.log('Architecture Builder Validator Unit Tests: 5/5 PASS');
