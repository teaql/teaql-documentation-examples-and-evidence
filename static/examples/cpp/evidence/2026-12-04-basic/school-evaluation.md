model input: .alignment/cache/cpp-consumers/school/models/
using https://api.teaql.io/latest/evaluate
<!-- ephemeral -->
# KSML Evaluation Report
## 📊 Summary
- **Errors**: 0
- **Warnings**: 0
- **Suggestions**: 0
- **Solids**: 18

## ✅ Solids

| Rule ID | Target | Source | Message |
|---------|--------|--------|---------|
| `KSML-UPLOAD-001` | `` | — | The upload contains 1 files. |
| `KSML-UPLOAD-005` | `` | `main.xml:2` | Resolved entrypoint: main.xml |
| `KSML-XML-002` | `` | `main.xml:2` | The XML document main.xml was parsed successfully. |
| `KSML-ROOT-003` | `` | `main.xml:2` | Root name 'school-management-service' is well-formed. |
| `KSML-ROOT-008` | `` | `main.xml:2` | External JSON business fields use the default camelCase profile. |
| `KSML-OBJECT-001` | `platform` | `main.xml:3` | Object 'platform' defines display name, module, and module key metadata. |
| `KSML-OBJECT-001` | `school_type` | `main.xml:11` | Object 'school_type' defines display name, module, and module key metadata. |
| `KSML-OBJECT-001` | `school` | `main.xml:25` | Object 'school' defines display name, module, and module key metadata. |
| `KSML-CONSTANT-007` | `school_type.id` | `main.xml:15` | Constant object 'school_type' correctly defines id="id()". |
| `KSML-CONSTANT-001` | `school_type` | `main.xml:11` | Constant object 'school_type' has correctly defined constant properties. |
| `KSML-CONSTANT-002` | `school_type.platform` | `main.xml:11` | Constant object 'school_type' is correctly associated with the root object. |
| `KSML-CONSTANT-004` | `school_type` | `main.xml:11` | Constant object 'school_type' has 2 constant value records. |
| `KSML-CONSTANT-008` | `school_type` | `main.xml:11` | Every value in constant object 'school_type' explicitly provides every declared constant field. |
| `KSML-REFERENCE-003` | `school_type.platform` | `main.xml:14` | Reference 'platform' in 'school_type' successfully resolves to target object 'platform'. |
| `KSML-REFERENCE-003` | `school.platform` | `main.xml:28` | Reference 'platform' in 'school' successfully resolves to target object 'platform'. |
| `KSML-REFERENCE-003` | `school.school_type` | `main.xml:29` | Reference 'school_type' in 'school' successfully resolves to target object 'school_type'. |
| `KSML-MODULE-004` | `school_type` | `main.xml:11` | Constant object 'school_type' is local to business area 'school' and correctly shares its _module_key 'academics'. |
| `KSML-DOMAIN-ROOT-003` | `` | `main.xml:2` | Exactly one domain root candidate 'platform' was found. |
