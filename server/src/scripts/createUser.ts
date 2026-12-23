/**
 * Create or update a staff login.
 *   npm run create-user -- --email her@shop.com --name "Jane" --role admin --password "long secret"
 * Roles: admin (owner, full access) or employee.
 * Running again with the same email updates the name/role/password.
 */
import { parseArgs } from 'node:util';
import { connectDb, disconnectDb } from '../db/connect.js';
import { hashPassword, ROLES, UserModel, type Role } from '../models/User.js';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    role: { type: 'string', default: 'employee' },
    password: { type: 'string' },
  },
});

const email = values.email?.trim().toLowerCase();
if (!email || !values.password || !values.name) {
  console.error('Usage: npm run create-user -- --email you@example.com --name "Your Name" --role admin|employee --password "..."');
  process.exit(1);
}
if (values.password.length < 10) {
  console.error('Password must be at least 10 characters.');
  process.exit(1);
}
if (!ROLES.includes(values.role as Role)) {
  console.error(`Role must be one of: ${ROLES.join(', ')}`);
  process.exit(1);
}

await connectDb();
const passwordHash = await hashPassword(values.password);
await UserModel.findOneAndUpdate(
  { email },
  { email, name: values.name, role: values.role, passwordHash, active: true },
  { upsert: true, setDefaultsOnInsert: true },
);
console.log(`Saved ${values.role} login for ${email}`);
await disconnectDb();
