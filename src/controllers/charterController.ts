import type { Request, Response } from 'express';
import {
  listCategories,
  listServices,
  getServiceBySN,
  createService,
  updateServiceBySN,
  deleteServiceBySN,
  getDatabaseStats,
  listAuditLogs,
  recordAuditLog,
  DuplicateServiceError,
  type UpsertServiceInput,
} from '../db/charterRepository.ts';
import { ensureSeededOnRequest, seedCharterDatabase } from '../db/seed.ts';
import { listAllUsers, updateUserRoleById } from '../db/users.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import type { ServiceCategory } from '../data/charterServices.ts';

const VALID_CATEGORIES = new Set<string>([
  'vital-events',
  'citizenship-identity',
  'certificates-relations',
  'land-property',
  'utilities-tax',
  'business-institutions',
  'welfare-legal',
]);

class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function validatePortalUrl(raw: unknown): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ValidationError('Only http and https URLs are permitted.');
    }
    return parsed.toString();
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError('Online portal URL must be a valid http(s) URL.');
  }
}

function parseServicePayload(body: Record<string, unknown>): UpsertServiceInput {
  const sn = Number(body.sn);
  if (!Number.isInteger(sn) || sn < 1 || sn > 9999) {
    throw new ValidationError('Service S.N. must be a positive integer.');
  }

  const titleNe = String(body.titleNe || '').trim();
  const titleEn = String(body.titleEn || '').trim();
  if (!titleNe || !titleEn) {
    throw new ValidationError('Both Nepali and English titles are required.');
  }

  const rawSlug = String(body.slug || titleEn)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = rawSlug || `service-${sn}`;

  const category = String(body.category || '').trim();
  if (!VALID_CATEGORIES.has(category)) {
    throw new ValidationError('Invalid service category.');
  }

  const summaryNe = String(body.summaryNe || '').trim() || titleNe;
  const summaryEn = String(body.summaryEn || '').trim() || titleEn;
  const feeNe = String(body.feeNe || '').trim();
  const feeEn = String(body.feeEn || '').trim();
  const timeNe = String(body.timeNe || '').trim();
  const timeEn = String(body.timeEn || '').trim();
  const officerNe = String(body.officerNe || '').trim();
  const officerEn = String(body.officerEn || '').trim();

  if (!feeNe || !feeEn || !timeNe || !timeEn || !officerNe || !officerEn) {
    throw new ValidationError(
      'Fee, processing time, and responsible officer are required in both languages.'
    );
  }

  const documentsNe = Array.isArray(body.documentsNe)
    ? body.documentsNe.map((d) => String(d).trim()).filter(Boolean)
    : [];
  const documentsEn = Array.isArray(body.documentsEn)
    ? body.documentsEn.map((d) => String(d).trim()).filter(Boolean)
    : [];

  if (documentsNe.length === 0 && documentsEn.length === 0) {
    throw new ValidationError('At least one required document is required.');
  }

  const feeOptions = Array.isArray(body.feeOptions)
    ? body.feeOptions
        .map((opt) => {
          const o = opt as Record<string, unknown>;
          return {
            labelNe: String(o?.labelNe || '').trim(),
            labelEn: String(o?.labelEn || '').trim(),
            amountNe: String(o?.amountNe || '').trim(),
            amountEn: String(o?.amountEn || '').trim(),
          };
        })
        .filter((o) => o.labelNe || o.labelEn)
    : undefined;

  const keywords = Array.isArray(body.keywords)
    ? body.keywords.map((k) => String(k).trim()).filter(Boolean)
    : String(body.keywords || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

  return {
    sn,
    slug,
    category: category as ServiceCategory,
    titleNe,
    titleEn,
    summaryNe,
    summaryEn,
    documentsNe,
    documentsEn,
    feeNe,
    feeEn,
    isFree: Boolean(body.isFree),
    valuationRatePerThousand: Boolean(body.valuationRatePerThousand),
    timeNe,
    timeEn,
    officerNe,
    officerEn,
    onlinePortalUrl: validatePortalUrl(body.onlinePortalUrl),
    keywords,
    friendlyTipNe: body.friendlyTipNe ? String(body.friendlyTipNe).trim() : undefined,
    friendlyTipEn: body.friendlyTipEn ? String(body.friendlyTipEn).trim() : undefined,
    isPublished: body.isPublished === undefined ? true : Boolean(body.isPublished),
  };
}

export async function getPublicServices(req: Request, res: Response): Promise<void> {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || 'all');
    const freeOnly = req.query.freeOnly === 'true';

    let [allServices, categories] = await Promise.all([
      listServices(false),
      listCategories(),
    ]);

    if (categories.length === 0 && allServices.length === 0) {
      await ensureSeededOnRequest();
      [allServices, categories] = await Promise.all([
        listServices(false),
        listCategories(),
      ]);
    }

    const filtered = allServices.filter((service) => {
      if (category !== 'all' && service.category !== category) return false;
      if (freeOnly && !service.isFree) return false;
      if (!q) return true;

      const haystack = [
        String(service.sn),
        service.titleNe,
        service.titleEn,
        service.summaryNe,
        service.summaryEn,
        service.feeNe,
        service.feeEn,
        service.officerNe,
        service.officerEn,
        ...service.documentsNe,
        ...service.documentsEn,
        ...service.keywords,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    res.json({
      total: filtered.length,
      categories,
      services: filtered,
    });
  } catch (error: unknown) {
    console.error('Failed to fetch services:', error);
    const message = error instanceof Error ? error.message : 'Failed to load charter services.';
    res.status(500).json({ error: message });
  }
}

export async function getPublicServiceDetail(req: Request, res: Response): Promise<void> {
  const sn = Number(req.params.sn);
  if (!Number.isInteger(sn)) {
    res.status(400).json({ error: 'Invalid service S.N.' });
    return;
  }

  try {
    let service = await getServiceBySN(sn, false);
    if (!service) {
      const cats = await listCategories();
      if (cats.length === 0) {
        await ensureSeededOnRequest();
        service = await getServiceBySN(sn, false);
      }
    }
    if (!service) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json(service);
  } catch (error: unknown) {
    console.error('Failed to fetch service detail:', error);
    const message = error instanceof Error ? error.message : 'Failed to load service detail.';
    res.status(500).json({ error: message });
  }
}

export async function getCurrentAdminProfile(req: AuthRequest, res: Response): Promise<void> {
  const dbUser = req.dbUser!;
  res.json({
    id: dbUser.id,
    uid: dbUser.uid,
    email: dbUser.email,
    displayName: dbUser.displayName,
    role: dbUser.role,
    isAdmin: dbUser.role === 'admin',
  });
}

export async function getAdminDashboardData(_req: AuthRequest, res: Response): Promise<void> {
  try {
    let [services, categories, stats, auditLogs, usersList] = await Promise.all([
      listServices(true),
      listCategories(),
      getDatabaseStats(),
      listAuditLogs(25),
      listAllUsers(),
    ]);

    if (categories.length === 0 && services.length === 0) {
      await ensureSeededOnRequest();
      [services, categories, stats, auditLogs, usersList] = await Promise.all([
        listServices(true),
        listCategories(),
        getDatabaseStats(),
        listAuditLogs(25),
        listAllUsers(),
      ]);
    }

    res.json({
      stats,
      categories,
      services,
      auditLogs,
      users: usersList.map((u) => ({
        id: u.id,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
      })),
    });
  } catch (error: unknown) {
    console.error('Failed to fetch CMS dashboard:', error);
    const message = error instanceof Error ? error.message : 'Failed to load CMS dashboard.';
    res.status(500).json({ error: message });
  }
}

export async function createAdminService(req: AuthRequest, res: Response): Promise<void> {
  try {
    const input = parseServicePayload((req.body || {}) as Record<string, unknown>);
    const actor = req.dbUser?.email || req.user?.email || 'ward-admin';
    const created = await createService(input, actor, req.dbUser?.id);
    res.status(201).json(created);
  } catch (err: unknown) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof DuplicateServiceError) {
      res.status(409).json({ error: err.message });
      return;
    }
    console.error('Failed to create admin service:', err);
    const msg = err instanceof Error ? err.message : 'Unable to create service.';
    res.status(500).json({ error: msg });
  }
}

export async function updateAdminService(req: AuthRequest, res: Response): Promise<void> {
  const originalSn = Number(req.params.sn);
  if (!Number.isInteger(originalSn)) {
    res.status(400).json({ error: 'Invalid service S.N.' });
    return;
  }

  try {
    const input = parseServicePayload((req.body || {}) as Record<string, unknown>);
    const actor = req.dbUser?.email || req.user?.email || 'ward-admin';
    const updated = await updateServiceBySN(originalSn, input, actor, req.dbUser?.id);
    if (!updated) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json(updated);
  } catch (err: unknown) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof DuplicateServiceError) {
      res.status(409).json({ error: err.message });
      return;
    }
    console.error('Failed to update admin service:', err);
    const msg = err instanceof Error ? err.message : 'Unable to update service.';
    res.status(500).json({ error: msg });
  }
}

export async function deleteAdminService(req: AuthRequest, res: Response): Promise<void> {
  const sn = Number(req.params.sn);
  if (!Number.isInteger(sn)) {
    res.status(400).json({ error: 'Invalid service S.N.' });
    return;
  }

  try {
    const actor = req.dbUser?.email || req.user?.email || 'ward-admin';
    const deleted = await deleteServiceBySN(sn, actor, req.dbUser?.id);
    if (!deleted) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ deleted: true, sn });
  } catch (err: unknown) {
    console.error('Failed to delete admin service:', err);
    const msg = err instanceof Error ? err.message : 'Unable to delete service.';
    res.status(500).json({ error: msg });
  }
}

export async function runAdminSeedReset(req: AuthRequest, res: Response): Promise<void> {
  try {
    const forceReset = Boolean(req.body?.forceReset);
    const seedResult = await seedCharterDatabase({ forceReset });
    const actor = req.dbUser?.email || req.user?.email || 'ward-admin';

    await recordAuditLog(
      actor,
      forceReset ? 'SEED_RESET' : 'SEED_SYNC',
      null,
      forceReset
        ? `Re-seeded ${seedResult.servicesSeeded} services from official baseline`
        : seedResult.skipped
        ? 'Verified baseline charter dataset (already populated)'
        : `Seeded ${seedResult.servicesSeeded} baseline services`,
      req.dbUser?.id
    );

    res.json({
      seedResult,
      stats: await getDatabaseStats(),
    });
  } catch (err: unknown) {
    console.error('Failed to run admin seeder:', err);
    const msg = err instanceof Error ? err.message : 'Seeder execution failed.';
    res.status(500).json({ error: msg });
  }
}

export async function updateAdminUserRole(req: AuthRequest, res: Response): Promise<void> {
  const targetUserId = Number(req.params.id);
  const nextRole = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'citizen' ? 'citizen' : null;
  if (!Number.isInteger(targetUserId) || !nextRole) {
    res.status(400).json({ error: 'Valid user ID and role ("admin" or "citizen") are required.' });
    return;
  }

  if (req.dbUser?.id === targetUserId && nextRole !== 'admin') {
    res.status(400).json({ error: 'You cannot revoke your own admin privileges.' });
    return;
  }

  try {
    const updated = await updateUserRoleById(targetUserId, nextRole);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const actor = req.dbUser?.email || req.user?.email || 'ward-admin';
    await recordAuditLog(
      actor,
      'UPDATE_USER_ROLE',
      null,
      `Set role=${nextRole} for ${updated.email}`,
      req.dbUser?.id
    );
    res.json({
      id: updated.id,
      email: updated.email,
      displayName: updated.displayName,
      role: updated.role,
    });
  } catch (err: unknown) {
    console.error('Failed to update user role:', err);
    const msg = err instanceof Error ? err.message : 'Unable to update user role.';
    res.status(500).json({ error: msg });
  }
}

function phpEscape(val: string | undefined | null): string {
  if (!val) return 'null';
  return "'" + val.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

export function buildLaravelSeederPhp(
  categories: Awaited<ReturnType<typeof listCategories>>,
  services: Awaited<ReturnType<typeof listServices>>
): string {
  const catLines = categories
    .map(
      (c, i) => `            [
                'id' => ${phpEscape(c.id)},
                'label_ne' => ${phpEscape(c.labelNe)},
                'label_en' => ${phpEscape(c.labelEn)},
                'description_ne' => ${phpEscape(c.descriptionNe)},
                'description_en' => ${phpEscape(c.descriptionEn)},
                'sort_order' => ${i + 1},
            ]`
    )
    .join(",\n");

  const svcBlocks = services
    .map((s) => {
      const docs = s.documentsNe
        .map(
          (dNe, i) =>
            `                    ['sort_order' => ${i + 1}, 'title_ne' => ${phpEscape(dNe)}, 'title_en' => ${phpEscape(s.documentsEn[i] || dNe)}]`
        )
        .join(",\n");
      const fees = (s.feeOptions || [])
        .map(
          (f, i) =>
            `                    ['sort_order' => ${i + 1}, 'label_ne' => ${phpEscape(f.labelNe)}, 'label_en' => ${phpEscape(f.labelEn)}, 'amount_ne' => ${phpEscape(f.amountNe)}, 'amount_en' => ${phpEscape(f.amountEn)}]`
        )
        .join(",\n");
      const kws = s.keywords.map((k) => phpEscape(k)).join(', ');

      return `            [
                'sn' => ${s.sn},
                'slug' => ${phpEscape(s.slug)},
                'category_id' => ${phpEscape(s.category)},
                'title_ne' => ${phpEscape(s.titleNe)},
                'title_en' => ${phpEscape(s.titleEn)},
                'summary_ne' => ${phpEscape(s.summaryNe)},
                'summary_en' => ${phpEscape(s.summaryEn)},
                'fee_ne' => ${phpEscape(s.feeNe)},
                'fee_en' => ${phpEscape(s.feeEn)},
                'is_free' => ${s.isFree ? 'true' : 'false'},
                'valuation_rate_per_thousand' => ${s.valuationRatePerThousand ? 'true' : 'false'},
                'time_ne' => ${phpEscape(s.timeNe)},
                'time_en' => ${phpEscape(s.timeEn)},
                'officer_ne' => ${phpEscape(s.officerNe)},
                'officer_en' => ${phpEscape(s.officerEn)},
                'online_portal_url' => ${phpEscape(s.onlinePortalUrl)},
                'keywords' => [${kws}],
                'friendly_tip_ne' => ${phpEscape(s.friendlyTipNe)},
                'friendly_tip_en' => ${phpEscape(s.friendlyTipEn)},
                'is_published' => ${s.isPublished ? 'true' : 'false'},
                'documents' => [
${docs}
                ],
                'fee_options' => [
${fees}
                ],
            ]`;
    })
    .join(",\n");

  return `<?php

namespace Database\\Seeders;

use App\\Models\\Category;
use App\\Models\\CharterService;
use Illuminate\\Database\\Seeder;
use Illuminate\\Support\\Facades\\DB;

class CitizenCharterSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $categories = [
${catLines}
            ];

            foreach ($categories as $cat) {
                Category::updateOrCreate(['id' => $cat['id']], $cat);
            }

            $services = [
${svcBlocks}
            ];

            foreach ($services as $item) {
                $docs = $item['documents'];
                $feeOptions = $item['fee_options'];
                unset($item['documents'], $item['fee_options']);

                $service = CharterService::updateOrCreate(
                    ['sn' => $item['sn']],
                    $item
                );

                $service->documents()->delete();
                $service->documents()->createMany($docs);

                $service->feeOptions()->delete();
                if (!empty($feeOptions)) {
                    $service->feeOptions()->createMany($feeOptions);
                }
            }
        });
    }
}
`;
}

export async function exportLaravelSeeder(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [services, categories] = await Promise.all([
      listServices(true),
      listCategories(),
    ]);
    const phpContent = buildLaravelSeederPhp(categories, services);
    res.setHeader('Content-Type', 'application/x-php; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="CitizenCharterSeeder.php"');
    res.send(phpContent);
  } catch (err: unknown) {
    console.error('Failed to export Laravel seeder:', err);
    const msg = err instanceof Error ? err.message : 'Unable to export Laravel seeder.';
    res.status(500).json({ error: msg });
  }
}
