import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {codeLanguages, scanCodeContracts} from './doc-code-contracts.mjs';
import {scanProseContracts, scansGeneratedAPIs} from './doc-prose-contracts.mjs';

const root = path.resolve(process.cwd(), 'docs');
const shellLanguages = new Set(['bash', 'sh', 'shell', 'zsh']);
const ignoreToken = 'doc-contract-ignore';
const failures = [];
const require = createRequire(import.meta.url);
const bannedClaims = [
  [/100%\s+(?:accuracy|accurate|compilable|complete)/i, 'Unscoped 100% accuracy/completeness claim.'],
  [/completely\s+blocked/i, 'Absolute blocking claim must be replaced with a scoped enforcement boundary.'],
  [/perfect\s+(?:stream|audit|security)/i, 'Perfect-system claim is not testable.'],
  [/fully\s+immune/i, 'Immunity claim is not defensible.'],
  [/zero\s+additional\s+infrastructure/i, 'Zero-infrastructure claim must state operational dependencies.'],
  [/physically\s+blocking\s+privilege/i, 'Authorization claim must state registered and tested paths.'],
  [/non[- ]repudiable/i, 'Non-repudiation requires cryptographic and operational evidence.'],
];
const allowedVerificationStatuses = new Set([
  'verified',
  'version-sensitive',
  'provisional',
  'unverified',
  'historical',
]);
const contextualClaimRules = [
  {
    pattern: /\bSQLx\s+(?:PostgreSQL|MySQL|SQLite|providers?)\b/i,
    allowedContext: /historical|older|removed|removal|migration|comparison|not\s+(?:a\s+)?current/i,
    message: 'Current Rust provider guidance must use teaql-provider-postgres/mysql/sqlite rather than SQLx provider labels.',
  },
  {
    pattern: /MustComment<T>/i,
    allowedContext: /older|earlier|historical|removed|unverified|do\s+not|not\s+established|nor\s+do/i,
    message: 'A universal MustComment<T> boundary is not verified; document the released MustPurpose<T> scope instead.',
  },
  {
    pattern: /_dryrun.*(?:only\s+(?:prints?|outputs?)|without\s+execut|does\s+not\s+(?:execute|apply|mutate)|non[- ]mutating|safe\s+preview)/i,
    allowedContext: /do\s+not|not\s+(?:established|present|treat|assume)|cannot|until|verify/i,
    message: 'Current generated code calls ensure_schema() in every schema mode; _dryrun must not be presented as non-mutating.',
  },
  {
    pattern: /schema.{0,60}(?:self[- ]heal|automatically\s+(?:creates?|applies?|alters?))/i,
    allowedContext: /do\s+not|does\s+not|not\s+(?:established|verified)|historical|roadmap|future/i,
    message: 'Automatic schema self-healing requires provider-specific execution evidence.',
  },
  {
    pattern: /ensure_?schema\s*\([^)]*\.entities\s*\)/i,
    allowedContext: /do\s+not|must\s+not|never|invalid|bypass|not\s+(?:pass|use|call)/i,
    message: 'Application Ensure Schema must receive or resolve the complete Runtime Module, not only module.entities.',
  },
];

function markdownFiles(directory) {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return markdownFiles(target);
    }
    return entry.isFile() && /\.mdx?$/.test(entry.name) ? [target] : [];
  });
}

function sourceFiles(directory) {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(target);
    }
    return entry.isFile() && /\.(?:js|jsx|ts|tsx)$/.test(entry.name) ? [target] : [];
  });
}

function lineNumber(source, index) {
  return source.slice(0, index).split('\n').length;
}

function addFailure(file, line, rule, message) {
  failures.push({file: path.relative(process.cwd(), file), line, rule, message});
}

function checkContextualClaims(source, file) {
  source.split('\n').forEach((line, index) => {
    for (const rule of contextualClaimRules) {
      if (rule.pattern.test(line) && !rule.allowedContext.test(line)) {
        addFailure(file, index + 1, 'unsupported-current-claim', rule.message);
      }
    }
  });
}

function checkCodeContracts(code, file, blockLine, label, language = 'java') {
  for (const issue of scanCodeContracts(code, language)) {
    addFailure(file, blockLine + lineNumber(code, issue.offset), issue.rule,
      `${label}: ${issue.message}`);
  }
  if (/teaql-provider-(?:sqlx|rusqlite)/.test(code)) {
    addFailure(file, blockLine, 'stale-provider', 'Executable example uses a historical Rust provider crate name.');
  }
}

function frontMatter(source) {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  if (!match) {
    return {};
  }
  return Object.fromEntries(
    match[1]
      .split('\n')
      .map((line) => {
        const separator = line.indexOf(':');
        if (separator < 0) {
          return null;
        }
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
      })
      .filter(Boolean),
  );
}

function collectSidebarDocIds(value, ids = new Set()) {
  if (typeof value === 'string') {
    ids.add(value);
    return ids;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectSidebarDocIds(item, ids));
    return ids;
  }
  if (!value || typeof value !== 'object') {
    return ids;
  }
  if (value.type === 'doc' && value.id) {
    ids.add(value.id);
  }
  if (value.link?.type === 'doc' && value.link.id) {
    ids.add(value.link.id);
  }
  collectSidebarDocIds(value.items, ids);
  return ids;
}

const sidebar = require(path.resolve(process.cwd(), 'sidebars.js'));
const sidebarDocIds = collectSidebarDocIds(sidebar.docsSidebar);

const currentLanguageDirectory = path.join(root, 'languages');
const currentLanguagePages = fs.existsSync(currentLanguageDirectory)
  ? markdownFiles(currentLanguageDirectory)
  : [];
const currentLanguageSource = currentLanguagePages
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n');
const requiredLanguageDirectories = [
  'java',
  'rust',
  'typescript',
  'swift',
  'python',
  'dotnet',
  'go',
];
const requiredLanguageDocs = requiredLanguageDirectories.flatMap((language) => [
  `${language}/index`,
  `${language}/quick-start`,
  `${language}/order-tutorial`,
  `${language}/first-verification`,
  `${language}/scenarios`,
  `${language}/customization`,
  `${language}/debugging`,
  `${language}/advanced/data-operations`,
]);

if (fs.existsSync(currentLanguageDirectory)) {
  const languageGuides = sidebar.docsSidebar.find(
    (item) => item && typeof item === 'object' && item.label === 'Language Guides',
  );
  const labelByDirectory = {
    java: 'Java',
    rust: 'Rust',
    typescript: 'TypeScript',
    swift: 'Swift',
    python: 'Python',
    dotnet: 'C# / .NET',
    go: 'Go',
  };

  for (const language of requiredLanguageDirectories) {
    const category = languageGuides?.items?.find(
      (item) => item && typeof item === 'object' && item.label === labelByDirectory[language],
    );
    const expectedPrimary = [
      `languages/${language}/index`,
      `languages/${language}/quick-start`,
      `languages/${language}/order-tutorial`,
      `languages/${language}/first-verification`,
      `languages/${language}/scenarios`,
      `languages/${language}/customization`,
    ];
    const actualPrimary = category?.items?.slice(0, expectedPrimary.length);
    if (JSON.stringify(actualPrimary) !== JSON.stringify(expectedPrimary)) {
      addFailure(
        path.resolve(process.cwd(), 'sidebars.js'),
        1,
        'seven-language-navigation',
        `${labelByDirectory[language]} must begin with the standard six-page language journey, including the Order tutorial.`,
      );
    }
  }
}

for (const id of fs.existsSync(currentLanguageDirectory) ? requiredLanguageDocs : []) {
  const file = path.join(root, 'languages', `${id}.md`);
  if (!fs.existsSync(file)) {
    addFailure(file, 1, 'seven-language-coverage', `Missing required language journey page: ${id}.`);
  }
}

for (const language of fs.existsSync(currentLanguageDirectory)
  ? requiredLanguageDirectories
  : []) {
  const file = path.join(currentLanguageDirectory, language, 'index.md');
  if (!fs.existsSync(file)) {
    continue;
  }
  const source = fs.readFileSync(file, 'utf8');
  for (const [marker, description] of [
    ['/docs/reference/latest-versions', 'latest-version link'],
    ['/docs/reference/conformance-status', 'conformance-evidence link'],
    ['## Evidence boundary', 'evidence-boundary section'],
  ]) {
    if (!source.includes(marker)) {
      addFailure(
        file,
        1,
        'language-evidence-boundary',
        `${language} overview is missing its ${description}.`,
      );
    }
  }
}

const sharedQueryContract = path.join(root, 'core', 'core-concepts', 'query-contract.md');
if (fs.existsSync(sharedQueryContract)) {
  const source = fs.readFileSync(sharedQueryContract, 'utf8');
  for (const marker of [
    'QRY-P01',
    'QRY-P09',
    'QRY-R01',
    'QRY-R03',
    'QRY-S01',
    'QRY-S03',
    'QRY-X01',
    'QRY-X03',
    'QRY-F01',
    'QRY-F03',
    'Deep relation embedding',
    'Analytics and facets',
  ]) {
    if (!source.includes(marker)) {
      addFailure(
        sharedQueryContract,
        1,
        'shared-query-profile',
        `Cross-language query contract is missing ${marker}.`,
      );
    }
  }
}

for (const language of fs.existsSync(currentLanguageDirectory)
  ? requiredLanguageDirectories
  : []) {
  const file = path.join(currentLanguageDirectory, language, 'scenarios.md');
  if (!fs.existsSync(file)) {
    continue;
  }
  const source = fs.readFileSync(file, 'utf8');
  for (const [marker, description] of [
    ['/docs/core/core-concepts/query-contract', 'cross-language query capability catalog'],
    ['/docs/core/core-concepts/data-operations', 'common data-operations entry point'],
    [
      `/docs/languages/${language}/advanced/data-operations`,
      'runtime advanced data-operations guide',
    ],
  ]) {
    if (!source.includes(marker)) {
      addFailure(
        file,
        1,
        'shared-query-profile',
        `${language} scenarios must link to the ${description}.`,
      );
    }
  }
}

for (const language of fs.existsSync(currentLanguageDirectory)
  ? requiredLanguageDirectories
  : []) {
  const file = path.join(
    currentLanguageDirectory,
    language,
    'advanced',
    'data-operations.md',
  );
  if (!fs.existsSync(file)) {
    continue;
  }
  const source = fs.readFileSync(file, 'utf8');
  for (const marker of [
    '{#pagination}', '{#relations}', '{#groups}', '{#relation-metrics}',
    '{#facets}', '{#top-n}', '{#update}', '{#delete}',
    '{#transaction-commit}', '{#transaction-rollback}', '{#concurrent-same}', '{#concurrent-distinct}',
    '{#continuous-ascending}', '{#continuous-descending}', '{#continuous-cache-miss}',
    '{#id-set-jump}', '{#id-set-empty}', '{#id-set-overflow}', '{#id-set-isolation}',
    '{#page-boundaries}', '{#empty-page}', '{#empty-facets}', '{#relation-predicates}',
    '{#filtered-children}', '{#filtered-groups}', '{#blank-intent}',
    '{#deleted-groups}', '{#deleted-metrics}', '{#deleted-facets}',
    '{#deleted-children}', '{#deleted-child-tombstones}',
    '/examples/school/advanced/',
  ]) {
    if (!source.includes(marker)) {
      addFailure(
        file,
        1,
        'advanced-data-operations',
        `${language} advanced data-operations guide is missing ${marker}.`,
      );
    }
  }
}

const dataOperationsGuide = path.join(root, 'core', 'core-concepts', 'data-operations.md');
if (fs.existsSync(dataOperationsGuide)) {
  const source = fs.readFileSync(dataOperationsGuide, 'utf8');
  for (const marker of [
    '## Query:',
    '## Aggregation:',
    '## Facet:',
    '## Mutation:',
    'includeAllFacets',
    'Java business scenarios',
    'Go business scenarios',
    'Java advanced data operations',
    'Go advanced data operations',
  ]) {
    if (!source.includes(marker)) {
      addFailure(
        dataOperationsGuide,
        1,
        'data-operations-entry-point',
        `Common data-operations guide is missing ${marker}.`,
      );
    }
  }
}

for (const file of currentLanguagePages) {
  const source = fs.readFileSync(file, 'utf8');
  const legacyContext = /\bctx\b/.exec(source);
  if (legacyContext) {
    addFailure(
      file,
      lineNumber(source, legacyContext.index),
      'context-vocabulary',
      'Current language guides must use the canonical public parameter name context.',
    );
  }
  const legacyEntityTerminal =
    /execute_entities_for_list|ExecuteEntitiesForListAsync|executeEntitiesForList/.exec(source);
  if (legacyEntityTerminal) {
    addFailure(
      file,
      lineNumber(source, legacyEntityTerminal.index),
      'typed-list-terminal',
      'Current language guides must use the unified execute-for-list terminal.',
    );
  }
  const bareSwiftList = /executeForList[^\n]*returns? (?:a )?typed (?:Swift )?array/i.exec(source);
  if (bareSwiftList) {
    addFailure(
      file,
      lineNumber(source, bareSwiftList.index),
      'smart-list-boundary',
      'Current Swift list terminals return SmartList, not a bare array.',
    );
  }
}

for (const required of fs.existsSync(currentLanguageDirectory) ? [
  'Java',
  'Rust',
  'Go',
  'Python',
  'C# / .NET',
  'TypeScript',
  'Swift',
  'TeaQL Agent Kit',
  'Runtime Module',
  'RuntimeTelemetry',
] : []) {
  if (!currentLanguageSource.includes(required)) {
    addFailure(
      path.join(root, 'languages', 'overview.md'),
      1,
      'seven-language-contract',
      `Language overview is missing the current contract marker: ${required}.`,
    );
  }
}

for (const file of markdownFiles(root)) {
  const source = fs.readFileSync(file, 'utf8');
  const documentId = path.relative(root, file).replace(/\.mdx?$/, '');

  if (!sidebarDocIds.has(documentId)) {
    addFailure(file, 1, 'sidebar-coverage', 'Documentation page is not reachable from docsSidebar.');
  }

  if (
    (documentId.startsWith('reference/') && documentId !== 'reference/index') ||
    documentId.startsWith('compliance/')
  ) {
    const metadata = frontMatter(source);
    const requiredFields = [
      'verification_status',
      'verified_version',
      'authority',
      'owner',
      'update_trigger',
    ];
    for (const field of requiredFields) {
      if (!metadata[field]) {
        addFailure(file, 1, 'evidence-metadata', `Evidence-governed page is missing ${field}.`);
      }
    }
    if (
      metadata.verification_status &&
      !allowedVerificationStatuses.has(metadata.verification_status)
    ) {
      addFailure(
        file,
        1,
        'evidence-metadata',
        `Unknown verification_status: ${metadata.verification_status}.`,
      );
    }
  }

  if (documentId.startsWith('cookbook/') && documentId !== 'cookbook/index') {
    const metadata = frontMatter(source);
    const requiredFields = [
      'verification_status',
      'verified_version',
      'authority',
      'owner',
      'update_trigger',
    ];
    for (const field of requiredFields) {
      if (!metadata[field]) {
        addFailure(file, 1, 'cookbook-metadata', `Cookbook recipe is missing ${field}.`);
      }
    }
    if (
      metadata.verification_status &&
      !allowedVerificationStatuses.has(metadata.verification_status)
    ) {
      addFailure(
        file,
        1,
        'cookbook-metadata',
        `Unknown verification_status: ${metadata.verification_status}.`,
      );
    }
    if (!/^\*\*Evidence status:\*\*/m.test(source)) {
      addFailure(
        file,
        1,
        'cookbook-evidence',
        'Cookbook recipe must show its evidence status near the reader-facing introduction.',
      );
    }
  }

  if (source.trim().length < 300) {
    addFailure(file, 1, 'thin-page', 'Documentation page is too small to provide a useful reader outcome.');
  }

  for (const [pattern, message] of bannedClaims) {
    const claim = pattern.exec(source);
    if (claim) {
      addFailure(file, lineNumber(source, claim.index), 'absolute-claim', message);
    }
  }

  checkContextualClaims(source, file);

  const currentGuidance = frontMatter(source).verification_status !== 'historical'
    && !documentId.startsWith('reference/');
  if (currentGuidance) {
    for (const issue of scanProseContracts(source)) {
      addFailure(file, lineNumber(source, issue.offset), issue.rule, issue.message);
    }
  }

  const fencePattern = /```([A-Za-z0-9_#-]*)[^\n]*\n([\s\S]*?)```/g;
  let match;

  while ((match = fencePattern.exec(source)) !== null) {
    const language = match[1].toLowerCase();
    const before = source.slice(Math.max(0, match.index - 240), match.index);
    if (/<!--\s*doc-contract-ignore:\s*\S[^>]+-->\s*$/.test(before)) {
      continue;
    }

    const code = match[2];
    const line = lineNumber(source, match.index);

    if (currentGuidance && shellLanguages.has(language) && scansGeneratedAPIs(code)) {
      addFailure(file, line, 'assist-discovery', 'Use scoped Assist rather than searching generated library APIs.');
    }

    if (
      shellLanguages.has(language) &&
      /TEAQL_(?:AUDIT|SQL|TOOL)_LOG(?:_|\b)|TEAQL_LOG_ENDPOINT/.test(code)
    ) {
      addFailure(
        file,
        line,
        'legacy-generated-workspace-config',
        'Operational shell example uses formatter-layer *_LOG variables as if they were current generated-workspace settings.',
      );
    }

    if (codeLanguages.has(language)) {
      checkCodeContracts(code, file, line, 'Executable example', language);
    }
  }
}

const agentRulesFile = path.resolve(process.cwd(), 'docs/agent/agent-rules-and-prompts.md');
if (fs.existsSync(agentRulesFile)) {
  const source = fs.readFileSync(agentRulesFile, 'utf8');
  if (!/(?:comment[\s\S]{0,120}purpose|purpose[\s\S]{0,120}comment)[\s\S]{0,160}(?:before|prior to)[\s\S]{0,80}execut/i.test(source)) {
    addFailure(
      agentRulesFile,
      1,
      'agent-query-intent',
      'Agent rules must require both comment and purpose before execution.',
    );
  }
  if (!/(?:either order|any order|order[^.]{0,40}(?:not|required|significant)|do not have to be adjacent|need not be adjacent|adjacency[^.]{0,30}not required)/i.test(source)) {
    addFailure(
      agentRulesFile,
      1,
      'agent-query-intent',
      'Agent rules must state that comment and purpose order or adjacency is not required.',
    );
  }
}

const homepageData = path.resolve(process.cwd(), 'src/data/homepage.js');
if (fs.existsSync(homepageData)) {
  const source = fs.readFileSync(homepageData, 'utf8');
  const codePropertyPattern = /code:\s*`([\s\S]*?)`/g;
  let match;

  while ((match = codePropertyPattern.exec(source)) !== null) {
    const code = match[1];
    const line = lineNumber(source, match.index);
    checkCodeContracts(code, homepageData, line, 'Homepage example');
  }
}

const modelExplorerData = path.resolve(process.cwd(), 'src/data/models.js');
if (fs.existsSync(modelExplorerData)) {
  const source = fs.readFileSync(modelExplorerData, 'utf8');
  const scenarioPattern = /\b(java|rust|typescript|ts|python|go|golang|csharp|dotnet|swift):\s*`([\s\S]*?)`/g;
  let match;

  while ((match = scenarioPattern.exec(source)) !== null) {
    const language = match[1];
    const code = match[2];
    const line = lineNumber(source, match.index);
    checkCodeContracts(code, modelExplorerData, line, `Model Explorer ${language}`, language);
  }
}

const siteSource = path.resolve(process.cwd(), 'src');
if (fs.existsSync(siteSource)) {
  const staticCodeBlockPattern =
    /<CodeBlock\s+language=["']([A-Za-z0-9_#-]+)["']>\{`([\s\S]*?)`\}<\/CodeBlock>/g;

  for (const file of sourceFiles(siteSource)) {
    const source = fs.readFileSync(file, 'utf8');
    let match;

    while ((match = staticCodeBlockPattern.exec(source)) !== null) {
      const language = match[1];
      const code = match[2];
      const line = lineNumber(source, match.index);
      if (codeLanguages.has(language)) {
        checkCodeContracts(code, file, line, `React ${language} CodeBlock`, language);
      }
    }
  }
}

const schoolExamples = {
  java: 'java/SchoolCheck.java', rust: 'rust/main.rs', typescript: 'typescript/main.ts',
  python: 'python/main.py', go: 'go/main.go', dotnet: 'dotnet/Program.cs', swift: 'swift/main.swift',
};
for (const [language, relative] of Object.entries(schoolExamples)) {
  for (const prefix of ['', 'advanced/']) {
  const file = path.resolve('static/examples/school', prefix + relative);
  if (!fs.existsSync(file)) addFailure(file, 1, 'school-runtime-coverage', `Missing executable ${language} School example.`);
  else checkCodeContracts(fs.readFileSync(file, 'utf8'), file, 0, `School ${language}`, language);
  }
}

if (failures.length > 0) {
  console.error('Documentation contract check failed:\n');
  for (const failure of failures) {
    console.error(`${failure.file}:${failure.line} [${failure.rule}] ${failure.message}`);
  }
  console.error(`\n${failures.length} violation(s).`);
  console.error(`Use <!-- ${ignoreToken}: reason --> only for an intentionally invalid example.`);
  process.exit(1);
}

console.log('Documentation contract check passed.');
