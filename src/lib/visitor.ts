import { cookies, headers } from "next/headers";
import { sql } from "./db";
import { VISITOR_COOKIE, VISITOR_HEADER, isVisitorId } from "./visitor-id";

export { VISITOR_COOKIE, VISITOR_HEADER, isVisitorId };

export async function getVisitorId(): Promise<string | null> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(VISITOR_COOKIE)?.value;
  if (isVisitorId(fromCookie)) return fromCookie;
  const fromHeader = (await headers()).get(VISITOR_HEADER);
  if (isVisitorId(fromHeader)) return fromHeader;
  return null;
}

export async function requireVisitorId(): Promise<string> {
  const visitorId = await getVisitorId();
  if (!visitorId) {
    throw new Error("Missing visitor cookie");
  }
  await sql(
    `insert into visitors (id) values ($1)
     on conflict (id) do nothing`,
    [visitorId],
  );
  return visitorId;
}
