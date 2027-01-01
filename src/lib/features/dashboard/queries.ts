import "server-only";
import { and, desc, eq, gt, isNotNull, isNull, sum } from "drizzle-orm";
import { getDb } from "@/db";
import {
  activityLogs,
  comments,
  enquiries,
  properties,
  subscriptions,
} from "@/db/schema";
import { emailsToday } from "@/lib/email/budget";

export async function getOverview() {
  const db = getDb();
  const [
    total,
    active,
    archived,
    pending,
    subscribers,
    enquiryTotal,
    [views],
    [top],
    emails,
    [cron],
  ] = await Promise.all([
    db.$count(properties),
    db.$count(
      properties,
      and(eq(properties.isPublished, true), isNull(properties.archivedAt)),
    ),
    db.$count(properties, isNotNull(properties.archivedAt)),
    db.$count(comments, eq(comments.status, "pending")),
    db.$count(subscriptions, eq(subscriptions.status, "active")),
    db.$count(enquiries),
    db.select({ total: sum(properties.viewCount) }).from(properties),
    db
      .select({ title: properties.title, count: properties.viewCount })
      .from(properties)
      .where(gt(properties.viewCount, 0))
      .orderBy(desc(properties.viewCount))
      .limit(1),
    emailsToday(db),
    db
      .select({ at: activityLogs.createdAt })
      .from(activityLogs)
      .where(eq(activityLogs.action, "cron.completed"))
      .orderBy(desc(activityLogs.createdAt))
      .limit(1),
  ]);

  return {
    cards: [
      ["Total listings", total],
      ["Active listings", active],
      ["Archived listings", archived],
      ["Pending comments", pending],
      ["Subscribers", subscribers],
      ["Total enquiries", enquiryTotal],
      ["Total views", Number(views.total ?? 0)],
      [
        "Most viewed property",
        top ? `${top.title} (${top.count})` : "No views yet",
      ],
      ["Emails used today", `${emails} of 100`],
    ] as const,
    lastCron: cron?.at,
  };
}

export async function getRecent() {
  const db = getDb();
  const [recentEnquiries, recentSubscribers, recentComments, recentListings] =
    await Promise.all([
      db
        .select({
          id: enquiries.id,
          name: enquiries.name,
          detail: enquiries.email,
          status: enquiries.status,
          at: enquiries.createdAt,
        })
        .from(enquiries)
        .orderBy(desc(enquiries.createdAt))
        .limit(5),
      db
        .select({
          id: subscriptions.id,
          name: subscriptions.name,
          detail: subscriptions.email,
          status: subscriptions.status,
          at: subscriptions.createdAt,
        })
        .from(subscriptions)
        .orderBy(desc(subscriptions.createdAt))
        .limit(5),
      db
        .select({
          id: comments.id,
          name: comments.name,
          detail: comments.body,
          status: comments.status,
          at: comments.createdAt,
        })
        .from(comments)
        .orderBy(desc(comments.createdAt))
        .limit(5),
      db
        .select({
          id: properties.id,
          name: properties.title,
          detail: properties.province,
          status: properties.status,
          at: properties.createdAt,
        })
        .from(properties)
        .orderBy(desc(properties.createdAt))
        .limit(5),
    ]);
  return [
    ["Recent enquiries", recentEnquiries],
    ["Recent subscribers", recentSubscribers],
    ["Recent comments", recentComments],
    ["Recent listings", recentListings],
  ] as const;
}
