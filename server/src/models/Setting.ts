import { Schema, model } from 'mongoose';

/**
 * Key/value store for site-wide settings edited from the dashboard.
 * `value` is validated with zod (routes/schemas.ts) on every write and read, not by Mongoose.
 */
const settingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true, minimize: false },
);

export const SettingModel = model('Setting', settingSchema);
