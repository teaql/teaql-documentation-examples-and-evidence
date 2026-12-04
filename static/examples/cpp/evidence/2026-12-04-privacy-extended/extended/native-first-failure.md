# Initial native failure retained

Public Conan 0.2.0 build and starter CTest passed. The real Save committed the
complete synthetic address, structured payload and SQL NULL. Its custom safe
sink showed declared mask flags, including contact_hint display "****".
The consumer then incorrectly called unwrap() on the legitimately NULL E
expression, which threw "Value was legitimately null in database!". Native
exit 1, first source/binary hash, full stdout/stderr and database remain in
public-default-v1; the source is main-v1.cpp.

The current scoped Expression Assist explicitly supplies isNull(), and the
verified Order consumer already uses it. The corrected consumer keeps the
strict loaded-NULL assertion with isNull(), rather than unwrapping a NULL or
turning it into a fallback. No generated file, model, expected data or runtime
assertion was changed. Full privacy matrix/independent SQL still pending.
