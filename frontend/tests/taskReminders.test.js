import { test } from 'node:test'
import assert from 'node:assert/strict'
import { api } from '../src/api/client.js'

test('api client has task reminder methods defined', () => {
  assert.equal(typeof api.setTaskReminder, 'function')
  assert.equal(typeof api.getTaskReminders, 'function')
  assert.equal(typeof api.dismissTaskReminder, 'function')
})
