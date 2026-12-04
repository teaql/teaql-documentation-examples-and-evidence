#include <school_management_service.hpp>
#include <cstdint>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>

namespace domain = school_management_service;
constexpr std::string_view inspection_note = "Inspected after model regeneration";

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

void read(teaql::UserContext& user_context, bool written) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& schools = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .orderByIdAsc()
            .limit(6)
            .comment("Read the five existing schools and their new optional field")
            .purpose("Verify regeneration preserved existing rows and persisted the inspection note")
            .executeForList(user_context)
            .wait());
    check(schools.len() == 5, "all five pre-regeneration schools remain");
    for (std::size_t index = 0; index < schools.len(); ++index) {
        const auto E = domain::E::school(schools[index]);
        const auto note = E.getInspectionNote().tryEval();
        check(note.isOk(), "new optional field is selected");
        const auto value = note.value();
        if (index == 0 && written) {
            check(value && value->has_value() && **value == inspection_note,
                  "stored inspection note survives process restart");
        } else {
            check(!value, "existing unedited school has SQL NULL, not a fabricated note");
        }
        check(E.getId().unwrap() == index + 1, "existing identity remains unchanged");
        check(E.getVersion().unwrap() == (index == 0 ? (written ? 5 : 4) : 1),
              "only the audited note edit advances a version");
    }
    const auto& minimal = domain::require_value(
        Q.schoolsMinimal()
            .withIdIs(1)
            .limit(1)
            .comment("Read an identity projection without the inspection note")
            .purpose("Distinguish an unselected field from the selected SQL NULL")
            .executeForOne(user_context)
            .wait());
    check(minimal && domain::E::school(*minimal).getInspectionNote().tryEval().isErr(),
          "minimal projection preserves NotLoaded for the new field");
}

void save(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& existing = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .withIdIs(1)
            .limit(1)
            .comment("Load the complete current Riverside school for inspection")
            .purpose("Preserve its original optimistic version and authoritative scalar state")
            .executeForOne(user_context)
            .wait());
    check(existing && domain::E::school(*existing).getVersion().unwrap() == 4,
          "the inspected school has the authoritative pre-edit version");
    auto& edited = user_context.make<domain::School>(*existing);
    const std::optional<teaql::String> note{
        std::in_place, inspection_note, user_context.memory_resource()};
    edited.updateInspectionNote(note);
    const auto& saved = domain::require_value(
        domain::AuditedSaveExt<domain::School>::save(
            std::move(edited).audit_as("Record the completed school inspection after regeneration"),
            user_context)
            .wait());
    check(domain::E::school(saved).getVersion().unwrap() == 5,
          "the real audited update advances version four to five");
}

int main(int argc, char** argv) {
    std::cout.setf(std::ios::unitbuf);
    try {
        check(argc == 3, "usage: teaql_inspection_note prepare|save|read DATABASE");
        const std::string_view phase = argv[1];
        check(phase == "prepare" || phase == "save" || phase == "read", "known phase");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& user_context = *owner;
        domain::configureRuntime(user_context, argv[2]);
        user_context.set_user_identifier("school-inspector");
        if (phase == "prepare") {
            domain::require_value(user_context.ensure_schema().wait());
        } else {
            user_context.with_active_root("platform", 1);
        }
        if (phase == "save") {
            save(user_context);
        }
        read(user_context, phase != "prepare");
        std::cout << "REGENERATION_OK " << phase << '\n';
    } catch (const std::exception& exception) {
        std::cerr << "REGENERATION_FAIL " << exception.what() << '\n';
        return 1;
    }
}
