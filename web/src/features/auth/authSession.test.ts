import assert from 'node:assert/strict'
import test from 'node:test'
import {
  shouldKeepProfileOnLoadError,
  shouldLoadProfile,
} from './authSession.ts'

// Regression: navigating from the dashboard appeared to log the user
// out. TOKEN_REFRESHED (hourly / tab refocus) reloaded the profile and
// a transient error wiped it, sending RoleRoute to /acces-refuse.

test('token refresh for same user with loaded profile does not reload', () => {
  assert.equal(shouldLoadProfile('TOKEN_REFRESHED', 'u1', 'u1'), false)
})

test('user updated for same user with loaded profile does not reload', () => {
  assert.equal(shouldLoadProfile('USER_UPDATED', 'u1', 'u1'), false)
})

test('initial session without profile loads it', () => {
  assert.equal(shouldLoadProfile('INITIAL_SESSION', 'u1', null), true)
})

test('sign in of a different user loads the new profile', () => {
  assert.equal(shouldLoadProfile('SIGNED_IN', 'u2', 'u1'), true)
})

test('signed out never loads a profile', () => {
  assert.equal(shouldLoadProfile('SIGNED_OUT', null, 'u1'), false)
  assert.equal(shouldLoadProfile('SIGNED_OUT', 'u1', null), false)
})

test('transient load error keeps the already loaded profile', () => {
  assert.equal(shouldKeepProfileOnLoadError('u1', 'u1'), true)
  assert.equal(shouldKeepProfileOnLoadError(null, 'u1'), false)
  assert.equal(shouldKeepProfileOnLoadError('u2', 'u1'), false)
})
