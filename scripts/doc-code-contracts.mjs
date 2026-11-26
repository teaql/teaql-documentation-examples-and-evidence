// A documentation linter, not a compiler: inspect literal fluent chains only.
// Do not borrow intent from another statement, nested request, string, or comment.
export const codeLanguages = new Set([
  'java', 'rust', 'typescript', 'ts', 'javascript', 'js',
  'python', 'py', 'go', 'golang', 'csharp', 'cs', 'c#', 'dotnet', 'swift',
]);

const normalize = (name) => name.replaceAll('_', '').toLowerCase();
const queryTerminal = /^(?:aggregation|execute|executeFor[A-Z]\w*|execute_for_[a-z0-9_]+|Execute|ExecuteRecords|ExecuteFor[A-Z]\w*)$/;
const mutationTerminal = /^(?:save|update|save_async|update_async|saveAsync|updateAsync|Save|Update|SaveAsync|UpdateAsync)$/;

function tokensOf(code, language) {
  const tokens = [];
  const pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|[A-Za-z_$][\w$]*|[^\s]/g;
  let pythonCommentEnd = -1;
  for (const match of code.matchAll(pattern)) {
    const value = match[0];
    if (match.index < pythonCommentEnd || value.startsWith('//') || value.startsWith('/*')) continue;
    if (value === '#' && ['python', 'py'].includes(language)) {
      const newline = code.indexOf('\n', match.index);
      pythonCommentEnd = newline < 0 ? code.length : newline;
      continue;
    }
    tokens.push({value, offset: match.index});
  }
  const opens = [];
  tokens.forEach((token, index) => {
    if (token.value === '(') opens.push(index);
    if (token.value === ')') token.open = opens.pop();
  });
  return tokens;
}

function callsBefore(tokens, terminalIndex) {
  const calls = [];
  let cursor = terminalIndex - 2; // token before the terminal's dot
  while (cursor >= 0 && tokens[cursor].value === ')') {
    const open = tokens[cursor].open;
    if (open === undefined) break;
    const name = tokens[open - 1]?.value;
    if (tokens[open - 2]?.value !== '.') break;
    calls.push({name: normalize(name), args: tokens.slice(open + 1, cursor)});
    cursor = open - 3;
  }
  return calls;
}

function blankArgument(args) {
  if (args.length === 0) return true;
  if (args.length !== 1) return false; // dynamic values need runtime validation
  const value = args[0].value;
  if (/^(?:null|None|nil)$/.test(value)) return true;
  const literal = /^("""|'''|["'`])([\s\S]*)\1$/.exec(value);
  return Boolean(literal && literal[2].replace(/\\(?:[nrt]|u(?:0009|000a|000d|0020)|x(?:09|0a|0d|20))/gi, '').trim() === '');
}

export function scanCodeContracts(code, language = 'java') {
  const issues = [];
  const tokens = tokensOf(code, language);
  tokens.forEach((token, index) => {
    if (tokens[index - 1]?.value !== '.' || tokens[index + 1]?.value !== '(') return;
    if (token.value === 'save_audited') {
      const closing = tokens.findIndex((t, i) => i > index && t.open === index + 1);
      const expression = tokens.slice(index + 2, closing);
      const end = expression.length - 1;
      const open = expression[end]?.open;
      const audited = expression[end]?.value === ')' && open !== undefined
        && normalize(tokens[open - 1]?.value || '') === 'auditas'
        && tokens[open - 2]?.value === '.' && !blankArgument(tokens.slice(open + 1, closing - 1));
      if (!audited) issues.push({offset: token.offset, rule: 'mutation-audit',
        message: 'Each transaction save_audited call must wrap an entity with a non-empty audit_as reason.'});
      return;
    }
    const query = queryTerminal.test(token.value);
    const mutation = mutationTerminal.test(token.value);
    if (!query && !mutation) return;
    const calls = callsBefore(tokens, index);
    const required = query ? ['comment', 'purpose'] : ['auditas'];
    const invalid = required.filter((name) => {
      const call = calls.find((entry) => entry.name === name);
      return !call || blankArgument(call.args);
    });
    if (invalid.length) {
      issues.push({
        offset: token.offset,
        rule: query ? 'query-intent' : 'mutation-audit',
        message: query
          ? 'Each query chain must provide non-empty comment and purpose before execution, in either order.'
          : 'Each save/update chain must provide a non-empty auditAs/audit_as/AuditAs reason.',
      });
    }
  });
  return issues;
}
