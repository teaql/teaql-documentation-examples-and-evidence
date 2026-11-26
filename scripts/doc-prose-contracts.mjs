// Focused regressions for maintained guidance. Dated evidence is checked separately.
export function scanProseContracts(source) {
  const prose = source.replace(/```[^\n]*\n[\s\S]*?```/g,
    (block) => block.replace(/[^\n]/g, ' '));
  const issues = [];
  for (const match of prose.matchAll(/[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g)) {
    const paragraph = match[0].replace(/\s+/g, ' ');
    const historical = /\b(?:historical|formerly|previously|older|removed|superseded)\b/i.test(paragraph);
    const negative = /\b(?:do not|must not|never|rather than|instead of|not (?:read|inspect|pass|use|call))\b/i.test(paragraph);
    const report = (rule, message) => issues.push({offset: match.index, rule, message});
    if (historical || negative) continue;
    if (/(?:purpose.{0,35}is the terminal builder|purpose.{0,90}only after.{0,45}comment|comment.{0,30}must already|comment.{0,40}(?:must|has to) (?:come|appear|be supplied) before.{0,20}purpose)/i.test(paragraph)) {
      report('intent-order', 'Comment and purpose may appear in either order and need not be adjacent.');
    }
    if (/(?:reconcile|ensure_?schema).{0,170}\bmodule\.entities\b/i.test(paragraph)) {
      report('schema-module', 'Application schema setup uses the complete Runtime Module, not module.entities.');
    }
    if (/(?:inspect|read|search|check).{0,35}(?:generated (?:domain.library|library|request) source|`(?:q\.(?:go|rs)|Q\.(?:cs|py|ts)|request\.go)`)/i.test(paragraph) ||
        /(?:method|API) names.{0,100}read from.{0,30}generated source/i.test(paragraph) ||
        /(?:Q\.(?:cs|py|ts)|Requests\/).{0,160}(?:inspect|read) those files/i.test(paragraph)) {
      report('assist-discovery', 'Discover generated APIs through scoped Assist and compiler diagnostics.');
    }
    if (/(?:once published|until (?:official coordinates exist|those coordinates are announced))/i.test(paragraph)) {
      report('published-runtime', 'Use the published package and generated dependency manifest; remove pre-publication placeholders.');
    }
  }
  return issues;
}

export function scansGeneratedAPIs(code) {
  // Manifest inspection remains allowed. This targets the API-source searches
  // formerly shown in Go/.NET verification, not every use of rg or generated/.
  return /\b(?:rg|grep)\b[^\n]*(?:Purpose|purpose|ExecuteFor|execute_for|AuditAs|audit_as|Save)[^\n]*\bgenerated(?:\/|\b)/.test(code);
}
