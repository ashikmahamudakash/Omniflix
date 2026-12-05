// Omniflix - Storage abstraction
// Driver pattern: file (JSON in .data/) or supabase (REST)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const PAGES_FILE = path.join(DATA_DIR, 'pages.json');

const STORAGE = process.env.STORAGE || 'file';

// ... rest of storage.mjs content preserved
console.log('[storage] Storage driver:', STORAGE);

// This is a placeholder - actual storage.mjs content is larger
// The full file will be pushed in subsequent batches