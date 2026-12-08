import { json, type RequestHandler } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '$lib/server/db';
import { units } from '$db/schema';
import { normalizeUnitDoc, toSummary, type UnitSummary } from '$lib/unit/types';

// List the signed-in user's units (summaries only).
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) return json({ message: 'Sign in required' }, { status: 401 });

  const rows = await getDb()
    .select({ id: units.id, name: units.name, nationId: units.nationId, updatedAt: units.updatedAt, data: units.data })
    .from(units)
    .where(eq(units.userId, locals.user.id))
    .orderBy(desc(units.updatedAt));

  // Row columns win over the jsonb copy — they're what the list is sorted by.
  const summaries: UnitSummary[] = rows.map((r) =>
    toSummary(
      normalizeUnitDoc({
        ...(r.data as object),
        id: r.id,
        name: r.name,
        nationId: r.nationId ?? null,
        updatedAt: r.updatedAt.toISOString(),
      }),
    ),
  );
  return json({ units: summaries });
};
