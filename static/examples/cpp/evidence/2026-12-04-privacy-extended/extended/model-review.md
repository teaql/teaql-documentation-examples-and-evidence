# Model review

Complete parent privacy School model retained; nullable contact_hint and nullable
jsonMe audit_payload added, explicit mask list extended, root version 1.0.1 and
new UUID/parent UUID recorded. Public evaluation: 0 errors, 1 warning, 0 suggestions.
KSML-BUSINESS-002 recommends a rich typical value for contact_hint. This fixture
intentionally exercises explicit nullable string/NULL semantics with synthetic
values; the warning is reviewed and retained, not represented as zero warnings.
Public generator build remains 20261203.115143. Entity Query/Write/Expression
Assist captured before used-field queries. The initial field Write request was
rejected with the exact instruction to use cpp-assist-query/<entity>.<field>;
that full failure remains, then all three canonical field queries succeeded.
SDK 13 files are fingerprinted and unchanged. No emitted implementation was read
for API discovery or edited. The single registered generated archive was hashed
and reclaimed only after generator child exit; models and SDK remain.
Native behavior is still awaiting the compiled application and independent SQL.
