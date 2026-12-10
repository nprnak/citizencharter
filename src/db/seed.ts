import { count } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { db } from './index.ts';
import {
  categories,
  charterServices,
  serviceDocuments,
  serviceFeeOptions,
} from './schema.ts';
import { CATEGORIES, CHARTER_SERVICES } from '../data/charterServices.ts';

export interface SeedResult {
  categoriesSeeded: number;
  servicesSeeded: number;
  documentsSeeded: number;
  feeOptionsSeeded: number;
  skipped: boolean;
}

let pendingBootstrapSeed: Promise<SeedResult> | null = null;

export async function seedCharterDatabase(
  options: { forceReset?: boolean } = {}
): Promise<SeedResult> {
  const forceReset = Boolean(options.forceReset);

  try {
    if (!forceReset) {
      const existingCats = await db.select({ value: count() }).from(categories);
      const existingSvcs = await db.select({ value: count() }).from(charterServices);
      if (Number(existingCats[0]?.value ?? 0) > 0 && Number(existingSvcs[0]?.value ?? 0) > 0) {
        return {
          categoriesSeeded: 0,
          servicesSeeded: 0,
          documentsSeeded: 0,
          feeOptionsSeeded: 0,
          skipped: true,
        };
      }
    }

    return await db.transaction(async (tx) => {
      if (forceReset) {
        await tx.delete(serviceFeeOptions);
        await tx.delete(serviceDocuments);
        await tx.delete(charterServices);
      }

      let categoriesSeeded = 0;
      let servicesSeeded = 0;
      let documentsSeeded = 0;
      let feeOptionsSeeded = 0;

      for (let idx = 0; idx < CATEGORIES.length; idx++) {
        const cat = CATEGORIES[idx];
        await tx
          .insert(categories)
          .values({
            id: cat.id,
            labelNe: cat.labelNe,
            labelEn: cat.labelEn,
            descriptionNe: cat.descriptionNe,
            descriptionEn: cat.descriptionEn,
            sortOrder: idx + 1,
          })
          .onConflictDoUpdate({
            target: categories.id,
            set: {
              labelNe: cat.labelNe,
              labelEn: cat.labelEn,
              descriptionNe: cat.descriptionNe,
              descriptionEn: cat.descriptionEn,
              sortOrder: idx + 1,
              updatedAt: new Date(),
            },
          });
        categoriesSeeded += 1;
      }

      for (const svc of CHARTER_SERVICES) {
        const inserted = await tx
          .insert(charterServices)
          .values({
            sn: svc.sn,
            slug: svc.slug,
            categoryId: svc.category,
            titleNe: svc.titleNe,
            titleEn: svc.titleEn,
            summaryNe: svc.summaryNe,
            summaryEn: svc.summaryEn,
            feeNe: svc.feeNe,
            feeEn: svc.feeEn,
            isFree: svc.isFree,
            valuationRatePerThousand: Boolean(svc.valuationRatePerThousand),
            timeNe: svc.timeNe,
            timeEn: svc.timeEn,
            officerNe: svc.officerNe,
            officerEn: svc.officerEn,
            onlinePortalUrl: svc.onlinePortalUrl || null,
            keywords: svc.keywords || [],
            friendlyTipNe: svc.friendlyTipNe || null,
            friendlyTipEn: svc.friendlyTipEn || null,
            isPublished: true,
          })
          .onConflictDoNothing()
          .returning({ id: charterServices.id });

        const serviceId = inserted[0]?.id;
        if (!serviceId) continue;
        servicesSeeded += 1;

        const docCount = Math.max(svc.documentsNe.length, svc.documentsEn.length);
        const docValues: {
          serviceId: number;
          sortOrder: number;
          titleNe: string;
          titleEn: string;
        }[] = [];

        for (let i = 0; i < docCount; i++) {
          docValues.push({
            serviceId,
            sortOrder: i + 1,
            titleNe: svc.documentsNe[i] || svc.documentsEn[i] || '',
            titleEn: svc.documentsEn[i] || svc.documentsNe[i] || '',
          });
        }
        if (docValues.length > 0) {
          await tx.insert(serviceDocuments).values(docValues);
          documentsSeeded += docValues.length;
        }

        if (svc.feeOptions && svc.feeOptions.length > 0) {
          const feeValues = svc.feeOptions.map((opt, idx) => ({
            serviceId,
            sortOrder: idx + 1,
            labelNe: opt.labelNe,
            labelEn: opt.labelEn,
            amountNe: opt.amountNe,
            amountEn: opt.amountEn,
          }));
          await tx.insert(serviceFeeOptions).values(feeValues);
          feeOptionsSeeded += feeValues.length;
        }
      }

      return {
        categoriesSeeded,
        servicesSeeded,
        documentsSeeded,
        feeOptionsSeeded,
        skipped: false,
      };
    });
  } catch (error) {
    console.error('Failed to seed Citizen Charter database:', error);
    throw new Error('Database seeding failed. Please try again later.', { cause: error });
  }
}

export async function ensureSeededOnRequest(): Promise<void> {
  if (!pendingBootstrapSeed) {
    pendingBootstrapSeed = seedCharterDatabase({ forceReset: false }).finally(() => {
      pendingBootstrapSeed = null;
    });
  }
  await pendingBootstrapSeed;
}

if (
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('seed.ts')
) {
  dotenv.config();
  const forceReset = process.argv.includes('--reset');
  seedCharterDatabase({ forceReset })
    .then((result) => {
      console.log('Seed completed:', result);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
