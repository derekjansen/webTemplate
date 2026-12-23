import { defaultShopSettings, type ShopSettings } from '../config/shop.js';
import { SettingModel } from '../models/Setting.js';
import { shopSettingsSchema } from '../routes/schemas.js';

const KEY = 'shop';

/**
 * Cached in memory: read on almost every page load and email, changed rarely.
 * Fine for a single server process; with several instances, drop the cache or add a short TTL.
 */
let cache: ShopSettings | null = null;

/** The live shop details. Falls back to the defaults for anything never saved (or added in a later version). */
export async function getShopSettings(): Promise<ShopSettings> {
  if (cache) return cache;
  const doc = await SettingModel.findOne({ key: KEY }).lean();
  const stored = (doc?.value ?? {}) as Partial<ShopSettings>;
  const merged = {
    ...defaultShopSettings,
    ...stored,
    notifications: { ...defaultShopSettings.notifications, ...(stored.notifications ?? {}) },
  };
  const parsed = shopSettingsSchema.safeParse(merged);
  if (!parsed.success) {
    console.warn('[settings] Stored shop settings are invalid, using defaults:', parsed.error.issues[0]?.message);
  }
  cache = (parsed.success ? parsed.data : defaultShopSettings) as ShopSettings;
  return cache;
}

/** Saves already-validated settings (see shopSettingsSchema). */
export async function saveShopSettings(settings: ShopSettings, by: string): Promise<ShopSettings> {
  await SettingModel.updateOne({ key: KEY }, { $set: { value: settings, updatedBy: by } }, { upsert: true });
  cache = settings;
  return settings;
}
