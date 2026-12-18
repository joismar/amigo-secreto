export type LoginCandidate = {
  id: string;
  event_id: string;
  pass: string;
  admin: boolean;
}

/**
 * Decide which registrations a login may open, given every registration that
 * shares the typed email.
 *
 * The password is accepted if it matches any of those registrations, so a
 * person who used different passwords in different years still sees all of
 * their events. When one event holds several registrations with the same email
 * (e.g. someone signing up a relative), only the one whose password was typed
 * is returned, so nobody opens another person's draw.
 *
 * Returns null when the password matches none of them.
 */
export function pickParticipantsForLogin<T extends LoginCandidate>(rows: T[], pass: string): T[] | null {
  if (!rows.some((p) => p.pass === pass)) return null;

  const byEvent = new Map<string, T[]>();
  for (const row of rows) {
    const list = byEvent.get(row.event_id) ?? [];
    list.push(row);
    byEvent.set(row.event_id, list);
  }

  const picked: T[] = [];
  byEvent.forEach((candidates) => {
    const chosen = candidates.length === 1
      ? candidates[0]
      : candidates.find((p) => p.pass === pass);
    if (chosen) picked.push(chosen);
  });

  return picked;
}
