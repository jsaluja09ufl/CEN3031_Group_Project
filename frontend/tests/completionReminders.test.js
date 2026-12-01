import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCompletionReminders } from '../src/utils/completionReminders.js';

const now = new Date('2026-11-29T12:00:00Z');

const task = {
  event_id: 1,
  title: 'Test Task',
  end_time: '2026-11-27T12:00:00Z',
  completed: true,
  difficulty: 'Medium',
  completion_time_minutes: 45,
  completion_notes: null
};

test('does not remind users about future tasks', () => {
  const event = {
    ...task,
    end_time: '2026-11-30T12:00:00Z',
    completed: false
  };

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('does not remind users before 24 hours have passed', () => {
  const event = {
    ...task,
    end_time: '2026-11-28T13:00:00Z',
    completed: false
  };

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('reminds users exactly 24 hours after a task ends', () => {
  const event = {
    ...task,
    end_time: '2026-11-28T12:00:00Z',
    completed: false
  };

  assert.equal(getCompletionReminders([event], now).length, 1);
});

test('reminds users about overdue incomplete tasks', () => {
  const event = { ...task, completed: false };

  assert.equal(getCompletionReminders([event], now).length, 1);
});

test('reminds users when difficulty is missing', () => {
  const event = { ...task, difficulty: null };

  assert.equal(getCompletionReminders([event], now).length, 1);
});

test('reminds users when time spent is missing', () => {
  const event = { ...task, completion_time_minutes: null };

  assert.equal(getCompletionReminders([event], now).length, 1);
});

test('does not require optional completion notes', () => {
  assert.equal(getCompletionReminders([task], now).length, 0);
});

test('accepts zero minutes as recorded time', () => {
  const event = { ...task, completion_time_minutes: 0 };

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('removes reminders once completion details are entered', () => {
  const event = { ...task, completion_time_minutes: null };

  assert.equal(getCompletionReminders([event], now).length, 1);

  event.completion_time_minutes = 45;

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('ignores invalid ending dates', () => {
  const event = { ...task, end_time: 'invalid', completed: false };

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('ignores missing ending dates', () => {
  const event = { ...task, end_time: null, completed: false };

  assert.equal(getCompletionReminders([event], now).length, 0);
});

test('handles an empty schedule', () => {
  assert.deepEqual(getCompletionReminders([], now), []);
});

test('excludes group events from personal completion reminders', () => {
  const event = {
    ...task,
    group_id: 1,
    completed: false
  };

  assert.equal(getCompletionReminders([event], now).length, 0);
});