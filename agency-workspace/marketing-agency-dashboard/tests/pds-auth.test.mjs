import test from 'node:test';
import assert from 'node:assert/strict';
import { pdsRoleForRequest, pdsRoleAllowed } from '../pds-auth.mjs';

const env = {
  PDS_ADMIN_USER: 'admin-test',
  PDS_ADMIN_PASSWORD: 'admin-secret-test',
  PDS_ANALYST_USER: 'analyst-test',
  PDS_ANALYST_PASSWORD: 'analyst-secret-test'
};
const request = (user, pass) => ({
  headers: { authorization: 'Basic ' + Buffer.from(user + ':' + pass).toString('base64') }
});

test('recognises the admin role', () => {
  assert.equal(pdsRoleForRequest(request('admin-test', 'admin-secret-test'), env), 'admin');
});
test('recognises the analyst role', () => {
  assert.equal(pdsRoleForRequest(request('analyst-test', 'analyst-secret-test'), env), 'analyst');
});
test('rejects invalid credentials and missing authorization', () => {
  assert.equal(pdsRoleForRequest(request('admin-test', 'wrong'), env), null);
  assert.equal(pdsRoleForRequest({ headers: {} }, env), null);
});
test('enforces route role allow-lists', () => {
  assert.equal(pdsRoleAllowed(request('analyst-test', 'analyst-secret-test'), ['analyst'], env), true);
  assert.equal(pdsRoleAllowed(request('analyst-test', 'analyst-secret-test'), ['admin'], env), false);
});
