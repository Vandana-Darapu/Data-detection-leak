import { readFileSync } from 'fs';
const vault = readFileSync('./components/Vault.tsx', 'utf-8');
const regex = /getViewerButtonState\s*=\s*\((.+?)\)/g;
console.log("Vault exists:", vault.length > 0);
