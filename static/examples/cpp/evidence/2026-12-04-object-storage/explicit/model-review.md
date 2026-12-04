# Explicit-key model review

Public evaluation: 0 errors, 2 warnings, 0 suggestions. Both KSML-BUSINESS-002
warnings concern deliberately opaque nullable string keys. These are application
owned logical storage keys, not concrete filenames or a claim to BlobRef typing.
The complete original School model remains, with two optional key fields and
explicit audit masks. Nullable state represents a removed attachment.

This independent derivative does not replace or relabel the separate file-sample
model. The latter retains both required String fields, complete native Save/read
and original schema evidence. Its missing default object-storage provider and
string carriers do not establish absence or presence of an optional Blob module.
The explicit-key application must supply and actually test its own storage
adapter, authorization and lifecycle; no cloud provider or HTTP URL is assumed.
