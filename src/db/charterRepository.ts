import { asc, count, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  categories,
  charterServices,
  serviceDocuments,
  serviceFeeOptions,
} from './schema.ts';
import type {
  CategoryMeta,
  CharterService,
  FeeOption,
  ServiceCategory,
} from '../data/charterServices.ts';

export class DuplicateServiceError extends Error {
  constructor(message = 'A service with that S.N. or slug already exists.') {
    super(message);
    this.name = 'DuplicateServiceError';
  }
}

export interface CharterServiceAdminRecord extends CharterService {
  id: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: number;
  actor: string;
  action: string;
  targetSn: number | null;
  details: string;
  createdAt: string;
}

export interface UpsertServiceInput {
  sn: number;
  slug: string;
  category: ServiceCategory;
  titleNe: string;
  titleEn: string;
  summaryNe: string;
  summaryEn: string;
  documentsNe: string[];
  documentsEn: string[];
  feeNe: string;
  feeEn: string;
  isFree: boolean;
  feeOptions?: FeeOption[];
  valuationRatePerThousand?: boolean;
  timeNe: string;
  timeEn: string;
  officerNe: string;
  officerEn: string;
  onlinePortalUrl?: string;
  keywords: string[];
  friendlyTipNe?: string;
  friendlyTipEn?: string;
  isPublished?: boolean;
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { code?: string; cause?: { code?: string } };
  return errObj.code === '23505' || errObj.cause?.code === '23505';
}

export async function listCategories(): Promise<CategoryMeta[]> {
  try {
    const rows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder));

    return rows.map((r) => ({
      id: r.id as ServiceCategory,
      labelNe: r.labelNe,
      labelEn: r.labelEn,
      descriptionNe: r.descriptionNe,
      descriptionEn: r.descriptionEn,
    }));
  } catch (error) {
    console.error('Failed to list categories:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

async function hydrateServices(
  serviceRows: (typeof charterServices.$inferSelect)[]
): Promise<CharterServiceAdminRecord[]> {
  if (serviceRows.length === 0) return [];

  const [docs, feeOpts] = await Promise.all([
    db
      .select()
      .from(serviceDocuments)
      .orderBy(asc(serviceDocuments.serviceId), asc(serviceDocuments.sortOrder)),
    db
      .select()
      .from(serviceFeeOptions)
      .orderBy(asc(serviceFeeOptions.serviceId), asc(serviceFeeOptions.sortOrder)),
  ]);

  const docsByService = new Map<number, (typeof serviceDocuments.$inferSelect)[]>();
  for (const d of docs) {
    const arr = docsByService.get(d.serviceId) ?? [];
    arr.push(d);
    docsByService.set(d.serviceId, arr);
  }

  const feesByService = new Map<number, FeeOption[]>();
  for (const f of feeOpts) {
    const arr = feesByService.get(f.serviceId) ?? [];
    arr.push({
      labelNe: f.labelNe,
      labelEn: f.labelEn,
      amountNe: f.amountNe,
      amountEn: f.amountEn,
    });
    feesByService.set(f.serviceId, arr);
  }

  return serviceRows.map((row) => {
    const rowDocs = docsByService.get(row.id) ?? [];
    const rowFees = feesByService.get(row.id) ?? [];
    return {
      id: row.id,
      sn: row.sn,
      slug: row.slug,
      category: row.categoryId as ServiceCategory,
      titleNe: row.titleNe,
      titleEn: row.titleEn,
      summaryNe: row.summaryNe,
      summaryEn: row.summaryEn,
      documentsNe: rowDocs.map((d) => d.titleNe),
      documentsEn: rowDocs.map((d) => d.titleEn),
      feeNe: row.feeNe,
      feeEn: row.feeEn,
      isFree: row.isFree,
      feeOptions: rowFees.length > 0 ? rowFees : undefined,
      valuationRatePerThousand: row.valuationRatePerThousand,
      timeNe: row.timeNe,
      timeEn: row.timeEn,
      officerNe: row.officerNe,
      officerEn: row.officerEn,
      onlinePortalUrl: row.onlinePortalUrl || undefined,
      keywords: Array.isArray(row.keywords) ? row.keywords : [],
      friendlyTipNe: row.friendlyTipNe || undefined,
      friendlyTipEn: row.friendlyTipEn || undefined,
      isPublished: row.isPublished,
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

export async function listServices(
  includeUnpublished = false
): Promise<CharterServiceAdminRecord[]> {
  try {
    const rows = includeUnpublished
      ? await db.select().from(charterServices).orderBy(asc(charterServices.sn))
      : await db
          .select()
          .from(charterServices)
          .where(eq(charterServices.isPublished, true))
          .orderBy(asc(charterServices.sn));

    return await hydrateServices(rows);
  } catch (error) {
    console.error('Failed to list services:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getServiceBySN(
  sn: number,
  includeUnpublished = false
): Promise<CharterServiceAdminRecord | null> {
  try {
    const rows = await db
      .select()
      .from(charterServices)
      .where(eq(charterServices.sn, sn))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    if (!includeUnpublished && !row.isPublished) return null;

    const hydrated = await hydrateServices([row]);
    return hydrated[0] ?? null;
  } catch (error) {
    console.error('Failed to fetch service by S.N.:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createService(
  input: UpsertServiceInput,
  actor: string,
  actorUserId?: number | null
): Promise<CharterServiceAdminRecord> {
  try {
    const createdSn = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(charterServices)
        .values({
          sn: input.sn,
          slug: input.slug,
          categoryId: input.category,
          titleNe: input.titleNe,
          titleEn: input.titleEn,
          summaryNe: input.summaryNe,
          summaryEn: input.summaryEn,
          feeNe: input.feeNe,
          feeEn: input.feeEn,
          isFree: input.isFree,
          valuationRatePerThousand: Boolean(input.valuationRatePerThousand),
          timeNe: input.timeNe,
          timeEn: input.timeEn,
          officerNe: input.officerNe,
          officerEn: input.officerEn,
          onlinePortalUrl: input.onlinePortalUrl || null,
          keywords: input.keywords || [],
          friendlyTipNe: input.friendlyTipNe || null,
          friendlyTipEn: input.friendlyTipEn || null,
          isPublished: input.isPublished !== false,
          updatedByUserId: actorUserId ?? null,
        })
        .returning({ id: charterServices.id, sn: charterServices.sn });

      const serviceId = inserted[0].id;

      const docCount = Math.max(input.documentsNe.length, input.documentsEn.length);
      const docRows: {
        serviceId: number;
        sortOrder: number;
        titleNe: string;
        titleEn: string;
      }[] = [];
      for (let i = 0; i < docCount; i++) {
        const ne = (input.documentsNe[i] || input.documentsEn[i] || '').trim();
        const en = (input.documentsEn[i] || input.documentsNe[i] || '').trim();
        if (ne || en) {
          docRows.push({ serviceId, sortOrder: i + 1, titleNe: ne, titleEn: en });
        }
      }
      if (docRows.length > 0) {
        await tx.insert(serviceDocuments).values(docRows);
      }

      if (input.feeOptions && input.feeOptions.length > 0) {
        const feeRows = input.feeOptions
          .filter((o) => o.labelNe.trim() || o.labelEn.trim())
          .map((opt, idx) => ({
            serviceId,
            sortOrder: idx + 1,
            labelNe: opt.labelNe.trim(),
            labelEn: opt.labelEn.trim(),
            amountNe: opt.amountNe.trim(),
            amountEn: opt.amountEn.trim(),
          }));
        if (feeRows.length > 0) {
          await tx.insert(serviceFeeOptions).values(feeRows);
        }
      }

      await tx.insert(auditLogs).values({
        userId: actorUserId ?? null,
        actor,
        action: 'CREATE_SERVICE',
        targetSn: input.sn,
        details: `Created S.N. ${input.sn}: ${input.titleEn}`,
      });

      return inserted[0].sn;
    });

    const created = await getServiceBySN(createdSn, true);
    if (!created) throw new Error('Failed to load created service.');
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateServiceError();
    }
    console.error('Failed to create service:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateServiceBySN(
  originalSn: number,
  input: UpsertServiceInput,
  actor: string,
  actorUserId?: number | null
): Promise<CharterServiceAdminRecord | null> {
  try {
    const existing = await db
      .select({ id: charterServices.id })
      .from(charterServices)
      .where(eq(charterServices.sn, originalSn))
      .limit(1);

    if (!existing[0]) return null;
    const serviceId = existing[0].id;

    await db.transaction(async (tx) => {
      await tx
        .update(charterServices)
        .set({
          sn: input.sn,
          slug: input.slug,
          categoryId: input.category,
          titleNe: input.titleNe,
          titleEn: input.titleEn,
          summaryNe: input.summaryNe,
          summaryEn: input.summaryEn,
          feeNe: input.feeNe,
          feeEn: input.feeEn,
          isFree: input.isFree,
          valuationRatePerThousand: Boolean(input.valuationRatePerThousand),
          timeNe: input.timeNe,
          timeEn: input.timeEn,
          officerNe: input.officerNe,
          officerEn: input.officerEn,
          onlinePortalUrl: input.onlinePortalUrl || null,
          keywords: input.keywords || [],
          friendlyTipNe: input.friendlyTipNe || null,
          friendlyTipEn: input.friendlyTipEn || null,
          isPublished: input.isPublished !== false,
          updatedByUserId: actorUserId ?? null,
          updatedAt: new Date(),
        })
        .where(eq(charterServices.id, serviceId));

      await tx.delete(serviceDocuments).where(eq(serviceDocuments.serviceId, serviceId));
      await tx.delete(serviceFeeOptions).where(eq(serviceFeeOptions.serviceId, serviceId));

      const docCount = Math.max(input.documentsNe.length, input.documentsEn.length);
      const docRows: {
        serviceId: number;
        sortOrder: number;
        titleNe: string;
        titleEn: string;
      }[] = [];
      for (let i = 0; i < docCount; i++) {
        const ne = (input.documentsNe[i] || input.documentsEn[i] || '').trim();
        const en = (input.documentsEn[i] || input.documentsNe[i] || '').trim();
        if (ne || en) {
          docRows.push({ serviceId, sortOrder: i + 1, titleNe: ne, titleEn: en });
        }
      }
      if (docRows.length > 0) {
        await tx.insert(serviceDocuments).values(docRows);
      }

      if (input.feeOptions && input.feeOptions.length > 0) {
        const feeRows = input.feeOptions
          .filter((o) => o.labelNe.trim() || o.labelEn.trim())
          .map((opt, idx) => ({
            serviceId,
            sortOrder: idx + 1,
            labelNe: opt.labelNe.trim(),
            labelEn: opt.labelEn.trim(),
            amountNe: opt.amountNe.trim(),
            amountEn: opt.amountEn.trim(),
          }));
        if (feeRows.length > 0) {
          await tx.insert(serviceFeeOptions).values(feeRows);
        }
      }

      await tx.insert(auditLogs).values({
        userId: actorUserId ?? null,
        actor,
        action: 'UPDATE_SERVICE',
        targetSn: input.sn,
        details: `Updated S.N. ${input.sn}: ${input.titleEn}`,
      });
    });

    return await getServiceBySN(input.sn, true);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateServiceError('Another service already uses that S.N. or slug.');
    }
    console.error('Failed to update service:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteServiceBySN(
  sn: number,
  actor: string,
  actorUserId?: number | null
): Promise<boolean> {
  try {
    const existing = await db
      .select({ id: charterServices.id, titleEn: charterServices.titleEn })
      .from(charterServices)
      .where(eq(charterServices.sn, sn))
      .limit(1);

    if (!existing[0]) return false;

    await db.transaction(async (tx) => {
      await tx.delete(charterServices).where(eq(charterServices.id, existing[0].id));
      await tx.insert(auditLogs).values({
        userId: actorUserId ?? null,
        actor,
        action: 'DELETE_SERVICE',
        targetSn: sn,
        details: `Deleted S.N. ${sn}: ${existing[0].titleEn}`,
      });
    });

    return true;
  } catch (error) {
    console.error('Failed to delete service:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getDatabaseStats() {
  try {
    const [catRows, svcRows, pubRows, docRows, feeRows] = await Promise.all([
      db.select({ value: count() }).from(categories),
      db.select({ value: count() }).from(charterServices),
      db
        .select({ value: count() })
        .from(charterServices)
        .where(eq(charterServices.isPublished, true)),
      db.select({ value: count() }).from(serviceDocuments),
      db.select({ value: count() }).from(serviceFeeOptions),
    ]);

    return {
      categories: Number(catRows[0]?.value ?? 0),
      services: Number(svcRows[0]?.value ?? 0),
      published: Number(pubRows[0]?.value ?? 0),
      documents: Number(docRows[0]?.value ?? 0),
      feeOptions: Number(feeRows[0]?.value ?? 0),
    };
  } catch (error) {
    console.error('Failed to read database stats:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAuditLogs(limitCount = 30): Promise<AuditLogRecord[]> {
  try {
    const rows = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(limitCount);

    return rows.map((r) => ({
      id: r.id,
      actor: r.actor,
      action: r.action,
      targetSn: r.targetSn ?? null,
      details: r.details,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list audit logs:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function recordAuditLog(
  actor: string,
  action: string,
  targetSn: number | null,
  details: string,
  actorUserId?: number | null
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: actorUserId ?? null,
      actor,
      action,
      targetSn,
      details,
    });
  } catch (error) {
    console.error('Failed to insert audit log:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
