import firebaseConfig from '../../firebase-applet-config.json';

export interface GmailSummary {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string;
  htmlLink?: string;
}

export interface ChatSpaceItem {
  name: string;
  displayName: string;
  spaceType?: string;
}

export interface ChatMessageItem {
  name: string;
  text: string;
  createTime: string;
  senderName: string;
}

export const CHAT_CONFIG_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

export async function listRecentGmailMessages(accessToken: string, maxResults = 8): Promise<GmailSummary[]> {
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) {
    const errBody = await listRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Gmail request failed (${listRes.status})`);
  }
  const listData = await listRes.json();
  const messages: Array<{ id: string; threadId: string }> = listData.messages || [];

  const detailed = await Promise.all(
    messages.slice(0, maxResults).map(async (m) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!msgRes.ok) return null;
      const msgJson = await msgRes.json();
      const headers: Array<{ name: string; value: string }> = msgJson.payload?.headers || [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: msgJson.id,
        threadId: msgJson.threadId,
        from: getHeader('From') || 'Unknown sender',
        subject: getHeader('Subject') || '(No subject)',
        snippet: msgJson.snippet || '',
        date: getHeader('Date') || '',
      } as GmailSummary;
    })
  );

  return detailed.filter((item): item is GmailSummary => item !== null);
}

export async function sendGmailMessage(
  accessToken: string,
  to: string,
  subject: string,
  body: string
): Promise<void> {
  const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim();
  const safeTo = to.replace(/[\r\n]+/g, '').trim();
  const mime = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    body,
  ].join('\r\n');

  const encoded = btoa(unescape(encodeURIComponent(mime)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encoded }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to send email (${res.status})`);
  }
}

export async function listUpcomingCalendarEvents(
  accessToken: string,
  maxResults = 10
): Promise<CalendarEventItem[]> {
  const timeMin = encodeURIComponent(new Date().toISOString());
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&singleEvents=true&orderBy=startTime&maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Calendar request failed (${res.status})`);
  }
  const data = await res.json();
  const items: any[] = data.items || [];
  return items.map((ev) => ({
    id: ev.id,
    summary: ev.summary || 'Untitled event',
    start: ev.start?.dateTime || ev.start?.date || '',
    end: ev.end?.dateTime || ev.end?.date || '',
    location: ev.location || '',
    htmlLink: ev.htmlLink,
  }));
}

export async function createCalendarEvent(
  accessToken: string,
  payload: {
    summary: string;
    description?: string;
    startIso: string;
    endIso: string;
    attendeeEmail?: string;
  }
): Promise<CalendarEventItem> {
  const body: any = {
    summary: payload.summary,
    description: payload.description || '',
    start: { dateTime: payload.startIso, timeZone: 'Asia/Kolkata' },
    end: { dateTime: payload.endIso, timeZone: 'Asia/Kolkata' },
  };
  if (payload.attendeeEmail) {
    body.attendees = [{ email: payload.attendeeEmail }];
  }

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to schedule calendar event (${res.status})`);
  }
  const created = await res.json();
  return {
    id: created.id,
    summary: created.summary,
    start: created.start?.dateTime || created.start?.date || '',
    end: created.end?.dateTime || created.end?.date || '',
    htmlLink: created.htmlLink,
  };
}

export async function listGoogleChatSpaces(accessToken: string): Promise<ChatSpaceItem[]> {
  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=20', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `Google Chat request failed (${res.status})`;
    if (res.status === 404 || msg.toLowerCase().includes('chat app not found')) {
      throw new Error(
        `Google Chat app not found. Requires a Business/Enterprise Google Workspace account and one-time Chat app configuration in Google Cloud Console: ${CHAT_CONFIG_CONSOLE_URL}`
      );
    }
    throw new Error(msg);
  }
  const data = await res.json();
  return (data.spaces || []).map((s: any) => ({
    name: s.name,
    displayName: s.displayName || s.name,
    spaceType: s.spaceType,
  }));
}

export async function listSpaceMessages(
  accessToken: string,
  spaceName: string
): Promise<ChatMessageItem[]> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=20`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to load chat messages (${res.status})`);
  }
  const data = await res.json();
  return (data.messages || []).map((m: any) => ({
    name: m.name,
    text: m.text || '',
    createTime: m.createTime || '',
    senderName: m.sender?.displayName || m.sender?.name || 'Member',
  }));
}

export async function sendGoogleChatMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<void> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to send chat message (${res.status})`);
  }
}
