import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rules Structural & Dirty-Dozen Invariant Verification Suite
 * Verifies that firestore.rules enforces every Phase 0 security_spec.md gate
 * and matches all blueprint validation constraints.
 */

const rulesPath = fs.existsSync(path.resolve('firestore.rules'))
  ? path.resolve('firestore.rules')
  : path.resolve('DRAFT_firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));

test('rules use rules_version 2 and start with default-deny safety net', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('all blueprint collections have explicit match blocks', () => {
  const collections = Object.keys(blueprint.firestore);
  for (const colPath of collections) {
    const cleanPath = colPath.replace(/^\//, '');
    assert.ok(
      rulesText.includes(`match /${cleanPath}`),
      `Missing match block for blueprint path: ${colPath}`
    );
  }
});

test('Dirty Dozen #1 & #2: strict hasOnly validation and email_verified admin gate', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(\[/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /20781a05g8raj@gmail\.com/);
});

test('Dirty Dozen #3, #4, #5: customer product update restricted strictly to stock decrement >= 0', () => {
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['stock', 'updatedAt'\]\)/);
  assert.match(rulesText, /incoming\(\)\.stock < existing\(\)\.stock/);
  assert.match(rulesText, /incoming\(\)\.stock >= 0/);
});

test('Dirty Dozen #6 & #9: PII orders restrict reads to owner/admin and orderTracking forbids list', () => {
  assert.match(rulesText, /resource\.data\.userId == request\.auth\.uid \|\| isAdmin\(\)/);
  assert.match(rulesText, /match \/orderTracking\/\{trackingCode\}[\s\S]*allow list: if false;/);
});

test('Dirty Dozen #7, #8, #10, #11, #12: ownership, atomic existsAfter, terminal state lock, ID guard, request.time', () => {
  assert.match(rulesText, /incoming\(\)\.userId == request\.auth\.uid/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/orderTracking\/\$\(incoming\(\)\.trackingCode\)\)/);
  assert.match(rulesText, /!\(existing\(\)\.status in \['delivered', 'cancelled'\]\)/);
  assert.match(rulesText, /isValidId\(/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});
