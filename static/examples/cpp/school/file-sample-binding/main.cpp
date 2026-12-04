#include <school_management_service.hpp>
#include <teaql/runtime/object_storage.hpp>
#include <iostream>
#include <stdexcept>
#include <string_view>

namespace domain = school_management_service;
constexpr std::string_view contract_key = "school/1/contract-v1.pdf";
constexpr std::string_view cover_key = "school/1/cover-v1.png";

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

void inspect(const domain::School& school) {
    auto E = domain::E::school(school);
    check(E.getId().unwrap() == 1 && E.getVersion().unwrap() == 1,
          "exact saved School identity and version");
    check(E.getContract().unwrap() == contract_key && E.getCover().unwrap() == cover_key,
          "file-sample fields retain their explicit string keys");
    check(E.getAddress().unwrap() == "12 River Road, Springfield" &&
              E.getStudentCapacity().unwrap() == 800 && E.getActive().unwrap(),
          "original modeled business fields remain intact");
}

int main(int argc, char** argv) {
    try {
        check(argc == 3, "usage: file_model seed|read DATABASE");
        const std::string_view phase = argv[1];
        check(phase == "seed" || phase == "read", "known field-binding phase");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::configureRuntime(user_context, argv[2]);
        if (phase == "seed") {
            domain::require_value(user_context.ensure_schema().wait());
        } else {
            user_context.with_active_root("platform", 1);
        }
        auto missing =
            user_context.object_storage("Inspect the generated file model provider setup");
        check(!missing && missing.error().code == teaql::StorageErrorCode::NotConfigured,
              "this generated SQLite configuration does not install an object storage provider");
        auto Q = user_context.queries<domain::query_factory>();
        if (phase == "seed") {
            const auto& empty = domain::require_value(
                Q.schools()
                    .limit(1)
                    .comment("Check a fresh file-model fixture")
                    .purpose("Keep previously captured binding evidence unchanged")
                    .executeForList(user_context)
                    .wait());
            check(empty.len() == 0, "fresh business database");
            auto& school = Q.schools()
                               .comment("Create a complete School with explicit logical keys")
                               .purpose("Verify actual file-sample scalar binding")
                               .newEntity(user_context);
            school.updatePlatformId(1);
            school.updateSchoolTypeToPrimary();
            school.updateName("Storage binding fixture");
            school.updateAddress("12 River Road, Springfield");
            school.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
            school.updateStudentCapacity(800);
            school.updateActive(true);
            school.updateContract(contract_key);
            school.updateCover(cover_key);
            const auto& saved = domain::require_value(
                domain::AuditedSaveExt<domain::School>::save(
                    std::move(school).audit_as("Create the complete synthetic file-model fixture"),
                    user_context)
                    .wait());
            inspect(saved);
        } else {
            const auto& found = domain::require_value(
                Q.schools()
                    .selectSelfFields()
                    .withIdIs(1)
                    .limit(1)
                    .comment("Read the persisted file-model School")
                    .purpose("Verify string keys in a separate process without schema writes")
                    .executeForOne(user_context)
                    .wait());
            check(bool(found), "persisted School is present");
            inspect(*found);
        }
        std::cout << "FILE_MODEL_BINDING_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "FILE_MODEL_BINDING_FAILED " << error.what() << '\n';
        return 1;
    }
}
