import { convertMarkdownToDocx } from '@mohtasham/md-to-docx';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const mdPath = join(root, 'cahier_des_charges.md');
const docxPath = join(root, 'cahier_des_charges.docx');

const md = readFileSync(mdPath, 'utf8');
const blob = await convertMarkdownToDocx(md);
const buf = Buffer.from(await blob.arrayBuffer());
writeFileSync(docxPath, buf);
console.log('Written:', docxPath);
