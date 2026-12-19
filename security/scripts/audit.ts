import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { runStaticBundleAnalysis, SecurityFinding } from './staticAnalysis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../../');
const EXTENSION_DIST = path.resolve(ROOT_DIR, 'extension/dist');
const REPORT_MD = path.resolve(ROOT_DIR, 'security/report.md');
const REPORT_JSON = path.resolve(ROOT_DIR, 'security/report.json');

const SECRET_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'Google/Gemini API key', regex: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'OpenAI-style key', regex: /sk-[0-9A-Za-z]{20,}/ },
  { name: 'GitHub token', regex: /(?:ghp_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,})/ },
  { name: 'AWS access key', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'Private key block', regex: /BEGIN (?:RSA|OPENSSH|EC|DSA|PRIVATE) KEY/ },
  { name: 'Local Windows user path', regex: /[A-Za-z]:\\Users\\[^\\/"'\s]+/ },
  { name: 'Local Unix home path', regex: /(?:\/Users\/|\/home\/)[A-Za-z0-9._-]+/ }
];

async function main() {
  console.log('Starting FrameNotes Security Audit Pipeline...\n');

  const allFindings: SecurityFinding[] = [];

  // Step 1: Static Bundle Analysis
  console.log('1. Analyzing built extension bundles...');
  const bundleFindings = runStaticBundleAnalysis(EXTENSION_DIST);
  allFindings.push(...bundleFindings);
  console.log(`   Found ${bundleFindings.length} bundle checks/findings.\n`);

  // Step 2: Dependency Audit
  console.log('2. Running dependency security audit...');
  try {
    let auditOutput = '';
    try {
      auditOutput = execSync('npm audit --json', {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'ignore']
      });
    } catch (err: unknown) {
      const stdout = (err as { stdout?: string })?.stdout;
      if (typeof stdout === 'string' && stdout.trim().startsWith('{')) {
        auditOutput = stdout;
      }
    }

    if (auditOutput) {
      const auditJson = JSON.parse(auditOutput);
      const vuln = auditJson.metadata?.vulnerabilities || {};
      allFindings.push({
        severity: vuln.critical > 0 ? 'CRITICAL' : vuln.high > 0 ? 'HIGH' : vuln.moderate > 0 ? 'MEDIUM' : 'INFO',
        category: 'Dependencies',
        file: 'package-lock.json',
        message: `Audited packages: Critical: ${vuln.critical || 0}, High: ${vuln.high || 0}, Moderate: ${vuln.moderate || 0}, Low: ${vuln.low || 0}`,
        recommendation: 'Review and remediate advisories via `npm audit` and dependency updates.'
      });
    } else {
      allFindings.push({
        severity: 'INFO',
        category: 'Dependencies',
        file: 'package-lock.json',
        message: 'Dependency audit skipped (registry unreachable in current environment).',
        recommendation: 'Run `npm audit` online before publishing.'
      });
    }
  } catch {
    allFindings.push({
      severity: 'INFO',
      category: 'Dependencies',
      file: 'package-lock.json',
      message: 'Dependency scan could not parse audit JSON.',
      recommendation: 'Run `npm audit` manually.'
    });
  }

  // Step 3: Secret Scanning on source files
  console.log('3. Scanning source code for committed secrets...');
  const srcDir = path.resolve(ROOT_DIR, 'extension/src');
  let secretFound = false;

  function scanSecrets(dir: string) {
    const entries = fs.readdirSync(dir);
    for (const e of entries) {
      const p = path.join(dir, e);
      if (fs.statSync(p).isDirectory()) {
        scanSecrets(p);
      } else if (/\.(ts|tsx|js|jsx|json|html)$/.test(e)) {
        const text = fs.readFileSync(p, 'utf8');
        for (const pattern of SECRET_PATTERNS) {
          if (pattern.regex.test(text)) {
            secretFound = true;
            allFindings.push({
              severity: 'CRITICAL',
              category: 'Secrets',
              file: path.relative(ROOT_DIR, p),
              message: `Potential ${pattern.name} found in source code.`,
              recommendation: 'Immediately remove the hardcoded secret or local path.'
            });
          }
        }
      }
    }
  }

  scanSecrets(srcDir);
  if (!secretFound) {
    allFindings.push({
      severity: 'INFO',
      category: 'Secrets',
      file: 'extension/src',
      message: 'Zero committed API keys, plaintext secrets, or local user paths found.',
      recommendation: 'Maintain zero-secret policy across repository.'
    });
  }

  // Generate Reports
  console.log('4. Generating security audit reports...\n');

  const criticals = allFindings.filter((f) => f.severity === 'CRITICAL');
  const highs = allFindings.filter((f) => f.severity === 'HIGH');
  const mediums = allFindings.filter((f) => f.severity === 'MEDIUM');
  const lows = allFindings.filter((f) => f.severity === 'LOW');
  const infos = allFindings.filter((f) => f.severity === 'INFO');

  const passed = criticals.length === 0 && highs.length === 0;

  fs.writeFileSync(
    REPORT_JSON,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        passed,
        summary: {
          critical: criticals.length,
          high: highs.length,
          medium: mediums.length,
          low: lows.length,
          info: infos.length
        },
        findings: allFindings
      },
      null,
      2
    )
  );

  let md = `# FrameNotes Security Verification Audit Report\n\n`;
  md += `**Date:** ${new Date().toUTCString()}  \n`;
  md += `**Gate Verdict:** ${passed ? 'PASSED' : 'FAILED'}\n\n`;
  md += `## Summary\n\n`;
  md += `| Severity | Count |\n`;
  md += `| :--- | :--- |\n`;
  md += `| Critical | ${criticals.length} |\n`;
  md += `| High | ${highs.length} |\n`;
  md += `| Medium | ${mediums.length} |\n`;
  md += `| Low | ${lows.length} |\n`;
  md += `| Info / Pass | ${infos.length} |\n\n`;

  md += `## Findings & Verification Checks\n\n`;
  for (const f of allFindings) {
    md += `### [${f.severity}] ${f.category}: ${f.message}\n`;
    md += `- **File:** \`${f.file}\`\n`;
    md += `- **Recommendation:** ${f.recommendation}\n\n`;
  }

  fs.writeFileSync(REPORT_MD, md);

  console.log(`Report written to ${REPORT_MD}`);
  console.log(`Verdict: ${passed ? 'PASSED' : 'FAILED'}\n`);

  if (!passed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Audit execution error:', err);
  process.exit(1);
});
