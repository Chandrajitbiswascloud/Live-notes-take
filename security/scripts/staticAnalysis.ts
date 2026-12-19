import fs from 'fs';
import path from 'path';

export interface SecurityFinding {
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  category: string;
  file: string;
  line?: number;
  message: string;
  recommendation: string;
}

export function runStaticBundleAnalysis(distDir: string): SecurityFinding[] {
  const findings: SecurityFinding[] = [];

  if (!fs.existsSync(distDir)) {
    findings.push({
      severity: 'HIGH',
      category: 'Build',
      file: distDir,
      message: 'Extension dist directory does not exist.',
      recommendation: 'Run `npm run build` first.'
    });
    return findings;
  }

  const manifestPath = path.join(distDir, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

      // 1. Check CSP
      const csp = manifest.content_security_policy?.extension_pages || '';
      if (!csp.includes("script-src 'self'")) {
        findings.push({
          severity: 'HIGH',
          category: 'CSP',
          file: 'manifest.json',
          message: "Manifest does not strictly specify `script-src 'self'`.",
          recommendation: 'Ensure CSP restricts script execution to bundled files.'
        });
      } else {
        findings.push({
          severity: 'INFO',
          category: 'CSP',
          file: 'manifest.json',
          message: `Strict Manifest V3 CSP confirmed: ${csp}`,
          recommendation: 'Maintain strict CSP policy without remote script origins.'
        });
      }

      // 2. Check permissions
      const perms: string[] = manifest.permissions || [];
      const dangerousPerms = ['webRequestBlocking', 'debugger', 'proxy', 'cookies', 'history'];
      for (const dp of dangerousPerms) {
        if (perms.includes(dp)) {
          findings.push({
            severity: 'CRITICAL',
            category: 'Permissions',
            file: 'manifest.json',
            message: `Overprivileged permission detected: ${dp}`,
            recommendation: `Remove ${dp} unless strictly necessary.`
          });
        }
      }

      findings.push({
        severity: 'INFO',
        category: 'Permissions',
        file: 'manifest.json',
        message: `Validated permissions: [${perms.join(', ')}]`,
        recommendation: 'Permissions adhere to principle of least privilege.'
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      findings.push({
        severity: 'HIGH',
        category: 'Manifest',
        file: 'manifest.json',
        message: `Failed to parse manifest: ${msg}`,
        recommendation: 'Ensure manifest is valid JSON.'
      });
    }
  }

  // 3. Verify content.js has no static ES module imports (MV3 classic content script requirement)
  const contentJsPath = path.join(distDir, 'content.js');
  if (fs.existsSync(contentJsPath)) {
    const contentJs = fs.readFileSync(contentJsPath, 'utf8');
    if (/(?:^|;)\s*import\s*[{\w*'"]/.test(contentJs)) {
      findings.push({
        severity: 'CRITICAL',
        category: 'MV3 Compliance',
        file: 'content.js',
        message: 'content.js contains a static ES module import statement and will fail to load as a content script.',
        recommendation: 'Eliminate shared chunk imports from the content script entrypoint.'
      });
    }
  }

  // 4. Scan all JS files in dist/
  function scanDir(dir: string) {
    const files = fs.readdirSync(dir);
    for (const f of files) {
      const fullPath = path.join(dir, f);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        scanDir(fullPath);
      } else if (f.endsWith('.js')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        const relPath = path.relative(distDir, fullPath);

        const secretRegex =
          /AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{20,}|AKIA[0-9A-Z]{16}|BEGIN (?:RSA|OPENSSH|EC|DSA|PRIVATE) KEY/;
        if (secretRegex.test(content)) {
          findings.push({
            severity: 'CRITICAL',
            category: 'Secrets',
            file: relPath,
            message: 'Potential hardcoded secret detected in extension bundle.',
            recommendation: 'Remove secrets from source; read API keys strictly from chrome.storage.local.'
          });
        }

        if (/\beval\s*\(/.test(content)) {
          findings.push({
            severity: 'HIGH',
            category: 'Dynamic Code',
            file: relPath,
            message: 'Usage of `eval()` detected in extension bundle.',
            recommendation: 'Eliminate all eval usage to maintain MV3 compliance.'
          });
        }

        if (/new\s+Function\s*\(/.test(content)) {
          findings.push({
            severity: 'MEDIUM',
            category: 'Dynamic Code',
            file: relPath,
            message: 'Usage of `new Function()` detected.',
            recommendation: 'Avoid dynamic string-to-code execution.'
          });
        }
      }
    }
  }

  scanDir(distDir);
  return findings;
}
