import { execSync } from 'node:child_process';

console.log('Note: Static skills/*.md scanning was retired in favor of Cloudflare D1 (use node scripts/test-search.mjs & node scripts/test-classification.mjs for catalog checks).');
console.log('Running npm audit on root and website...');
try {
  execSync('npm audit --audit-level=moderate', { stdio: 'inherit' });
  execSync('npm --prefix website audit --audit-level=moderate', { stdio: 'inherit' });
} catch {
  console.error('npm audit found moderate or higher vulnerabilities (or failed offline).');
  process.exit(1);
}

console.log('Security check passed.');
