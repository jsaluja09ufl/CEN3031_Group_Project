export function getCompletionReminders(events, now = new Date()) {
  const oneDay = 24 * 60 * 60 * 1000;
  return events.filter((event) => {
    if (event.group_id != null) return false;
    if (!event.end_time) return false;
    const endTime = new Date(event.end_time).getTime();
    if (Number.isNaN(endTime)) return false;
    if (now.getTime() - endTime < oneDay) return false;
    if (!event.completed) return true;
    if (!event.difficulty) return true;
    if (event.completion_time_minutes == null) return true;
    return false;
  });
}