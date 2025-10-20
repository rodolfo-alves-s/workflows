import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const root = resolve(__dirname, '..');
const prismaDir = resolve(root, 'prisma');
const modelsDir = resolve(prismaDir, 'models');
const schemaPath = resolve(prismaDir, 'schema.prisma');

const header = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// This file is composed from models/*.prisma by prisma:compose
`;

const files = readdirSync(modelsDir)
  .filter((f) => f.endsWith('.prisma'))
  .sort(); // numeric prefix controls order

const body = files
  .map((f) => readFileSync(resolve(modelsDir, f), 'utf-8'))
  .join('\n\n');

writeFileSync(schemaPath, `${header}\n${body}\n`);
console.log(`Composed ${files.length} model file(s) into: ${schemaPath}`);

