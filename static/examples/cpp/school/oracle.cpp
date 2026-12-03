#include <school_management_service.hpp>
#include "pagination_guide.hpp"
#include <teaql/runtime/transaction.hpp>
#include <array>
#include <chrono>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <vector>
namespace domain = school_management_service;
using Json = std::string;

void check(bool value, std::string_view message) {
    if (!value) {
        throw std::runtime_error(std::string(message));
    }
}

Json quote(std::string_view value) {
    Json out = "\"";
    for (unsigned char c : value) {
        if (c == '"' || c == '\\') {
            out += '\\';
        }
        if (c < 32) {
            throw std::runtime_error("Unexpected control character in fixture output");
        }
        out += char(c);
    }
    return out + "\"";
}

Json number(double value) {
    check(std::isfinite(value), "finite JSON number");
    std::ostringstream out;
    out << std::setprecision(17) << value;
    return out.str();
}

Json array(const std::vector<Json>& items) {
    Json out = "[";
    for (const auto& x : items) {
        if (out.size() > 1) {
            out += ",";
        }
        out += x;
    }
    return out + "]";
}

Json object(std::initializer_list<std::pair<std::string_view, Json>> items) {
    Json out = "{";
    for (const auto& [k, v] : items) {
        if (out.size() > 1) {
            out += ",";
        }
        out += quote(k) + ":" + v;
    }
    return out + "}";
}

void report(std::string_view name, const Json& value) {
    std::cout << "SCHOOL_CASE " << object({{"case", quote(name)}, {"value", value}}) << '\n';
}

Json names(const teaql::SmartList<domain::School>& rows) {
    std::vector<Json> out;
    for (const auto& row : rows.data) {
        out.push_back(quote(domain::E::school(row).getName().unwrap()));
    }
    return array(out);
}

double numeric(const teaql::CompactRow& row, std::string_view key) {
    auto* v = row.get(key);
    check(v && v->try_f64(), "numeric aggregate exists");
    return *v->try_f64();
}

Json text(const teaql::CompactRow& row, std::string_view key) {
    auto* v = row.get(key);
    check(v && v->try_text(), "text aggregate exists");
    return quote(*v->try_text());
}

Json buckets(const teaql::SmartList<domain::School>& rows,
             std::string_view facet,
             std::string_view field) {
    const auto* bs = rows.facet(facet);
    check(bs != nullptr, "facet exists");
    Json out = "{";
    for (const auto& row : bs->data) {
        if (out.size() > 1) {
            out += ",";
        }
        out += text(row, field) + ":" + number(numeric(row, "count"));
    }
    return out + "}";
}

template <class Request>
const auto& list(teaql::UserContext& uc, Request request) {
    return domain::require_value(
        request.limit(20)
            .comment("Read original advanced School oracle population")
            .purpose("Compare captured native values with the unchanged shared expectations")
            .executeForList(uc)
            .wait());
}

template <class Request>
const auto&
page(teaql::UserContext& uc, Request request, std::uint64_t offset, std::uint64_t size) {
    return domain::require_value(
        request.comment("Read an original advanced School oracle page")
            .purpose("Compare exact count, stable membership and pagination plan")
            .executeForPage(uc, offset, size)
            .wait());
}

struct Seed {
    std::string_view name;
    std::int64_t capacity;
    bool active;
    bool primary;
};

constexpr std::array seeds{Seed{"Riverside Primary School", 800, true, true},
                           Seed{"North Primary School", 300, true, true},
                           Seed{"West Primary School", 500, true, true},
                           Seed{"Lakeside Secondary School", 1200, true, false},
                           Seed{"Hill Secondary School", 500, false, false}};

void seed(teaql::UserContext& user_context) {
    auto Q = user_context.queries<domain::query_factory>();
    const auto& before =
        domain::require_value(Q.schools()
                                  .limit(10)
                                  .comment("Check that the fixture database is empty")
                                  .purpose("Prevent duplicate fixture insertion")
                                  .executeForList(user_context)
                                  .wait());
    check(before.len() == 0, "clean business database");
    for (const auto& input : seeds) {
        auto& entity = Q.schools()
                           .comment("Construct a school from the retained School fixture")
                           .purpose("Seed the documentation consumer")
                           .newEntity(user_context);
        entity.updatePlatformId(1);
        entity.updateName(input.name);
        entity.updateAddress("12 River Road, Springfield");
        entity.updateEstablishedDate(teaql::Date::parse("1995-09-01").value());
        entity.updateStudentCapacity(input.capacity);
        entity.updateActive(input.active);
        if (input.primary) {
            entity.updateSchoolTypeToPrimary();
        } else {
            entity.updateSchoolTypeToSecondary();
        }
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(entity).audit_as("Seed one retained School fixture row"), user_context)
                .wait());
        check(domain::E::school(saved).getId().unwrap() > 0,
              "positive School ID in its own entity scope");
    }
}

const domain::School& load(teaql::UserContext& uc, std::string_view name) {
    auto Q = uc.queries<domain::query_factory>();
    const auto& row = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .withNameIs(name)
            .limit(1)
            .comment("Load complete authoritative School for advanced mutation")
            .purpose("Preserve original optimistic version and scalar state")
            .executeForOne(uc)
            .wait());
    check(row.has_value(), "School exists");
    return *row;
}

void groups(teaql::UserContext& uc, std::string_view id, bool filtered) {
    auto Q = uc.queries<domain::query_factory>();
    auto request = Q.schools();
    if (filtered) {
        request.withActiveIs(true).withStudentCapacityGreaterThanOrEqualTo(500);
    }
    const auto& rows = domain::require_value(
        request.groupBySchoolType()
            .countAs("count")
            .sumStudentCapacityAs("total")
            .avgStudentCapacityAs("average")
            .orderBySchoolTypeIdAsc()
            .limit(10)
            .comment("Aggregate the original live School population by type")
            .purpose("Verify exact count, sum and average before or after mutation")
            .executeForRows(uc)
            .wait());
    std::vector<Json> values;
    for (const auto& r : rows.data) {
        values.push_back(object({{"type", number(numeric(r, "school_type_id"))},
                                 {"count", number(numeric(r, "count"))},
                                 {"total", number(numeric(r, "total"))},
                                 {"average", number(numeric(r, "average"))}}));
    }
    report(id, array(values));
}

void metrics(teaql::UserContext& uc, std::string_view id) {
    auto Q = uc.queries<domain::query_factory>();
    const auto& rows = domain::require_value(
        Q.schoolTypes()
            .selectCode()
            .countSchoolsAs("count")
            .sumStudentCapacityOfSchoolsAs("total", Q.schools())
            .orderByIdAsc()
            .limit(10)
            .comment("Read SchoolType counts and capacity sums without loading child lists")
            .purpose("Verify relation metric membership agrees with ordinary School queries")
            .executeForRows(uc)
            .wait());
    Json value = "{";
    for (const auto& r : rows.data) {
        if (value.size() > 1) {
            value += ",";
        }
        value += text(r, "code") + ":" +
                 object({{"count", number(numeric(r, "count"))},
                         {"total", number(numeric(r, "total"))}});
    }
    report(id, value + "}");
}

void facets(teaql::UserContext& uc, std::string_view id, int mode) {
    auto Q = uc.queries<domain::query_factory>();
    std::vector<Json> typeValues;
    Json platformValue, rowNames;
    for (bool all : {true, false}) {
        auto request =
            Q.schools().selectName().orderByStudentCapacityDesc().orderByNameAsc().orderByIdAsc();
        if (mode == 0) {
            request.withNameIs("Riverside Primary School");
        }
        if (mode == 1) {
            request.withNameIs("No Matching School");
        }
        const auto& rows = domain::require_value(
            request.limit(mode == 2 ? 2 : 10)
                .facetBySchoolTypeAsWithOptions(
                    "types",
                    Q.schoolTypes().selectCode().countSchoolsAs("count").orderByIdAsc(),
                    all)
                .facetByPlatformAsWithOptions(
                    "platforms",
                    Q.platforms().selectName().countSchoolsAs("count").orderByIdAsc(),
                    false)
                .comment("Read filtered School rows and independent complete facet domains")
                .purpose(
                    "Verify include-all zero buckets and matched-only membership outside page bounds")
                .executeForList(uc)
                .wait());
        typeValues.push_back(buckets(rows, "types", "code"));
        platformValue = buckets(rows, "platforms", "name");
        rowNames = names(rows);
    }
    report(id,
           object({{"includeAll", typeValues[0]},
                   {"matchedOnly", typeValues[1]},
                   {"platforms", platformValue},
                   {"rows", rowNames}}));
}

void children(teaql::UserContext& uc, std::string_view id, int mode) {
    auto Q = uc.queries<domain::query_factory>();
    auto child =
        Q.schools().selectName().orderByStudentCapacityDesc().orderByNameAsc().orderByIdAsc().limit(
            2);
    if (mode == 1) {
        child.withActiveIs(false);
    }
    if (mode == 2) {
        child.deletedRowsOnly();
    }
    const auto& rows =
        list(uc, Q.schoolTypes().selectCode().selectSchoolListWith(child).orderByIdAsc());
    Json value = "{";
    for (const auto& r : rows.data) {
        auto E = domain::E::schoolType(r);
        if (value.size() > 1) {
            value += ",";
        }
        auto items = E.getSchoolList();
        std::vector<Json> values;
        for (std::size_t i = 0; i < items.size().unwrap(); ++i) {
            values.push_back(quote(items.get(i).getName().unwrap()));
        }
        value += quote(E.getCode().unwrap()) + ":" + array(values);
    }
    report(id, value + "}");
}

void query(teaql::UserContext& uc) {
    auto Q = uc.queries<domain::query_factory>();
    const auto& filtered = page(uc,
                                Q.schools()
                                    .selectName()
                                    .withActiveIs(true)
                                    .withStudentCapacityGreaterThanOrEqualTo(500)
                                    .orderByNameAsc()
                                    .orderByIdAsc(),
                                1,
                                2);
    report("pagination",
           object({{"names", names(filtered)}, {"total", number(filtered.total_count.value())}}));
    const auto& relations = list(uc,
                                 Q.schools()
                                     .selectName()
                                     .withNameIs("Riverside Primary School")
                                     .selectSchoolTypeWith(Q.schoolTypes().selectCode())
                                     .selectPlatformWith(Q.platforms().selectName()));
    check(relations.len() == 1, "one relation target");
    auto E = domain::E::school(relations[0]);
    report("relations",
           object({{"school", quote(E.getName().unwrap())},
                   {"type", quote(E.getSchoolType().getCode().unwrap())},
                   {"platform", quote(E.getPlatform().getName().unwrap())}}));
    groups(uc, "groups", false);
    metrics(uc, "relation-metrics");
    facets(uc, "facets", 0);
    children(uc, "top-n", 0);
    std::vector<Json> pages, totals;
    for (std::uint64_t offset : {0, 2, 4, 6}) {
        const auto& r = page(
            uc,
            Q.schools().selectName().orderByStudentCapacityDesc().orderByNameAsc().orderByIdAsc(),
            offset,
            2);
        pages.push_back(names(r));
        totals.push_back(number(r.total_count.value()));
    }
    report("page-boundaries", object({{"pages", array(pages)}, {"totals", array(totals)}}));
    const auto& empty =
        page(uc, Q.schools().selectName().withNameIs("No Matching School").orderByIdAsc(), 7, 2);
    report("empty-page",
           object({{"names", names(empty)}, {"total", number(empty.total_count.value())}}));
    facets(uc, "empty-facets", 1);
    const auto& yes = list(uc,
                           Q.schools()
                               .selectName()
                               .withSchoolTypeMatching(Q.schoolTypes().withCodeIs("PRIMARY"))
                               .orderByNameAsc());
    const auto& no = list(uc,
                          Q.schools()
                              .selectName()
                              .withoutSchoolTypeMatching(Q.schoolTypes().withCodeIs("PRIMARY"))
                              .orderByNameAsc());
    const auto& nested =
        list(uc,
             Q.schools()
                 .selectName()
                 .withSchoolTypeMatching(Q.schoolTypes().withCodeIs("PRIMARY").withPlatformMatching(
                     Q.platforms().withNameIs("Campus Learning Platform")))
                 .orderByNameAsc());
    report("relation-predicates",
           object({{"matching", names(yes)}, {"excluding", names(no)}, {"nested", names(nested)}}));
    children(uc, "filtered-children", 1);
    groups(uc, "filtered-groups", true);
    bool comment = false, purpose = false;
    try {
        Q.schools()
            .limit(1)
            .comment(" ")
            .purpose("Verify blank comment rejection")
            .executeForList(uc)
            .wait();
    } catch (const std::invalid_argument& e) {
        comment = std::string_view(e.what()) == "query comment must not be empty";
    }
    try {
        Q.schools()
            .limit(1)
            .comment("Verify blank purpose rejection")
            .purpose(" ")
            .executeForList(uc)
            .wait();
    } catch (const std::invalid_argument& e) {
        purpose = std::string_view(e.what()) == "query purpose must not be empty";
    }
    check(comment && purpose, "both exact intent diagnostics");
    report("blank-intent", object({{"blankComment", "true"}, {"blankPurpose", "true"}}));
}

void pagination(teaql::UserContext& uc) {
    auto Q = uc.queries<domain::query_factory>();
    domain::assist_workflows::school::installPagingStores(uc);
    for (bool desc : {false, true}) {
        std::vector<Json> pages, plans;
        std::string label = desc ? "continuous-descending" : "continuous-ascending";
        for (std::uint64_t offset : {0, 2, 4}) {
            auto request =
                Q.schoolsMinimal().selectName().withStudentCapacityGreaterThanOrEqualTo(0);
            if (desc) {
                request.orderByIdDesc();
            } else {
                request.orderByIdAsc();
            }
            request.optimizeForContinuousPageFetchWith(label, 60);
            const auto& r = page(uc, request, offset, 2);
            pages.push_back(names(r));
            plans.push_back(quote(uc.continuous_page_plan().value()));
        }
        report(label, object({{"pages", array(pages)}, {"plans", array(plans)}}));
    }
    {
        std::vector<Json> pages, plans;
        for (std::uint64_t offset : {2, 4}) {
            const auto& r =
                page(uc,
                     Q.schoolsMinimal()
                         .selectName()
                         .withStudentCapacityGreaterThanOrEqualTo(0)
                         .orderByIdAsc()
                         .optimizeForContinuousPageFetchWith("continuous-cache-miss", 60),
                     offset,
                     2);
            pages.push_back(names(r));
            plans.push_back(quote(uc.continuous_page_plan().value()));
        }
        report("continuous-cache-miss", object({{"pages", array(pages)}, {"plans", array(plans)}}));
    }
    for (std::string label :
         {"id-set-jump", "id-set-empty", "id-set-overflow", "id-set-isolation"}) {
        const std::vector<std::pair<std::uint64_t, std::int64_t>> inputs =
            label == "id-set-jump" ? std::vector<std::pair<std::uint64_t, std::int64_t>>{{4, 0},
                                                                                         {0, 0},
                                                                                         {2, 0},
                                                                                         {6, 0}}
            : label == "id-set-empty"
                ? std::vector<std::pair<std::uint64_t, std::int64_t>>{{0, 100000}, {2, 100000}}
            : label == "id-set-overflow"
                ? std::vector<std::pair<std::uint64_t, std::int64_t>>{{2, 0}}
                : std::vector<std::pair<std::uint64_t, std::int64_t>>{
                      {0, 500}, {0, 1000}, {0, 500}};
        std::vector<Json> pages, plans, totals, counts;
        for (auto [offset, threshold] : inputs) {
            const auto& r = page(uc,
                                 Q.schoolsMinimal()
                                     .selectName()
                                     .withStudentCapacityGreaterThanOrEqualTo(threshold)
                                     .orderByStudentCapacityDesc()
                                     .orderByNameAsc()
                                     .orderByIdAsc()
                                     .optimizePaginationWithIdSetConfig(
                                         label, 60, label == "id-set-overflow" ? 3 : 100),
                                 offset,
                                 2);
            pages.push_back(names(r));
            plans.push_back(quote(uc.id_set_plan().value()));
            totals.push_back(number(r.total_count.value()));
            counts.push_back(number(uc.id_set_count().value()));
        }
        report(label,
               object({{"pages", array(pages)},
                       {"plans", array(plans)},
                       {"totals", array(totals)},
                       {"observedCounts", array(counts)}}));
    }
}

void mutation(teaql::UserContext& uc, std::string_view phase) {
    auto Q = uc.queries<domain::query_factory>();
    if (phase == "update") {
        const auto& row = load(uc, "Riverside Primary School");
        auto& edit = uc.make<domain::School>(row);
        auto& stale = uc.make<domain::School>(row);
        const auto before = domain::E::school(row).getVersion().unwrap();
        edit.updateStudentCapacity(950);
        const auto& saved = domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(edit).audit_as("Increase Riverside capacity in original advanced oracle"),
                uc)
                .wait());
        report(
            "update",
            object({{"before", number(before)},
                    {"after", number(domain::E::school(saved).getVersion().unwrap())},
                    {"capacity", number(domain::E::school(saved).getStudentCapacity().unwrap())}}));
        stale.updateStudentCapacity(999);
        const auto& result =
            domain::AuditedSaveExt<domain::School>::save(
                std::move(stale).audit_as("Reject a stale original School snapshot"), uc)
                .wait();
        check(!result && result.error().kind() == teaql::RuntimeError::Kind::OptimisticLockConflict,
              "exact stale conflict");
        report("stale-write", object({{"rejected", "true"}}));
    }
    if (phase == "read-update") {
        const auto& row = load(uc, "Riverside Primary School");
        report("read-update",
               object({{"capacity", number(domain::E::school(row).getStudentCapacity().unwrap())},
                       {"version", number(domain::E::school(row).getVersion().unwrap())}}));
    }
    if (phase == "delete") {
        auto& row = uc.make<domain::School>(load(uc, "Hill Secondary School"));
        row.markForDeletion();
        domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(row).audit_as("Retire Hill in the original advanced School oracle"), uc)
                .wait());
        const auto& rows = list(uc, Q.schools().withNameIs("Hill Secondary School"));
        report("delete", object({{"visible", number(rows.len())}}));
    }
    if (phase == "read-delete") {
        const auto& live = list(uc, Q.schools().withNameIs("Hill Secondary School"));
        const auto& deleted =
            list(uc, Q.schools().withNameIs("Hill Secondary School").deletedRowsOnly());
        report("read-delete",
               object({{"visible", number(live.len())}, {"deleted", number(deleted.len())}}));
        groups(uc, "deleted-groups", false);
        metrics(uc, "deleted-metrics");
        facets(uc, "deleted-facets", 2);
        children(uc, "deleted-children", 0);
        children(uc, "deleted-child-tombstones", 2);
    }
}

using Scope = teaql::TransactionScope<domain::ServiceRuntimeExecutor>;
using SavedSchool = teaql::Result<domain::School, teaql::RuntimeError>;
using SavedPlatform = teaql::Result<domain::Platform, teaql::RuntimeError>;

struct AtomicBody {
    using allocator_type = teaql::Allocator;
    const Scope& scope;
    domain::Platform& platform;
    domain::School& school;
    teaql::AsyncOperation<SavedPlatform>* first = nullptr;
    teaql::AsyncOperation<SavedSchool>* second = nullptr;
    teaql::WakeSignal::Forward forwarding;

    AtomicBody(std::allocator_arg_t,
               teaql::Allocator,
               const Scope& scope,
               domain::Platform& platform,
               domain::School& school)
        : scope(scope), platform(platform), school(school) {}

    std::optional<SavedSchool> poll(teaql::WakeSignal& wake) {
        const auto& uc = scope.context();
        auto memory = uc.memory_resource();
        if (!first) {
            first = &scope.save_audited(
                std::move(platform).audit_as("Revise Platform and School atomically"));
        }
        if (!second) {
            forwarding.attach(first->wake_signal(), wake);
            auto* result = first->poll();
            if (!result) {
                return {};
            }
            if (!*result) {
                return SavedSchool::err(memory,
                                        teaql::RuntimeError(std::allocator_arg,
                                                            teaql::Allocator(memory),
                                                            result->error()));
            }
            forwarding.reset();
            second = &scope.save_audited(
                std::move(school).audit_as("Revise Platform and School atomically"));
        }
        forwarding.attach(second->wake_signal(), wake);
        auto* result = second->poll();
        if (!result) {
            return {};
        }
        if (!*result) {
            return SavedSchool::err(
                memory,
                teaql::RuntimeError(std::allocator_arg, teaql::Allocator(memory), result->error()));
        }
        auto& copy = uc.make<domain::School>(result->value());
        return SavedSchool::ok(memory, std::move(copy));
    }

    void finish_and_wait() noexcept {
        forwarding.reset();
    }

    void cancel_and_wait() noexcept {
        forwarding.reset();
        if (first) {
            first->cancel();
        }
        if (second) {
            second->cancel();
        }
    }
};

void transaction(teaql::UserContext& uc, bool rollback) {
    auto Q = uc.queries<domain::query_factory>();
    const auto& root = domain::require_value(
        Q.platforms()
            .selectSelfFields()
            .withIdIs(1)
            .limit(1)
            .comment("Load complete Platform state before atomic School transaction")
            .purpose("Preserve root values, version and timestamp for rollback comparison")
            .executeForOne(uc)
            .wait());
    check(root.has_value(), "Platform exists");
    auto& platform = uc.make<domain::Platform>(*root);
    auto& school = uc.make<domain::School>(load(uc, "Riverside Primary School"));
    if (rollback) {
        auto& winner = uc.make<domain::School>(load(uc, "Riverside Primary School"));
        winner.updateStudentCapacity(801);
        domain::require_value(
            domain::AuditedSaveExt<domain::School>::save(
                std::move(winner).audit_as("Advance School before the stale atomic graph"), uc)
                .wait());
    }
    platform.updateName("Transactional Campus");
    school.updateStudentCapacity(810);
    std::cout << "SCHOOL_GRAPH_ATTEMPT\n";
    const auto& result = uc.execute_in_transaction<domain::ServiceRuntimeExecutor, domain::School>(
                               [&](const Scope& scope) -> teaql::AsyncOperation<SavedSchool>& {
                                   return teaql::make_operation<SavedSchool, AtomicBody>(
                                       uc.memory_resource(), scope, platform, school);
                               })
                             .wait();
    if (rollback) {
        check(!result && result.error().kind() == teaql::RuntimeError::Kind::OptimisticLockConflict,
              "exact optimistic conflict rolls back earlier Platform write");
    } else {
        domain::require_value(result);
    }
    report(rollback ? "transaction-rollback" : "transaction-commit",
           object({{"rejected", result ? "false" : "true"}}));
}

std::string required_env(const char* name) {
    const char* value = std::getenv(name);
    check(value && *value, "Required worker input");
    return value;
}

void worker(teaql::UserContext& uc) {
    const auto target = required_env("SCHOOL_TARGET"), id = required_env("SCHOOL_WORKER");
    check((id == "a" || id == "b") &&
              (target == "Riverside Primary School" || target == "North Primary School"),
          "Known trusted worker fixture inputs");
    const auto barrier = std::filesystem::path(required_env("SCHOOL_BARRIER"));
    auto& row = uc.make<domain::School>(load(uc, target));
    const auto version = domain::E::school(row).getVersion().unwrap();
    {
        std::ofstream ready(barrier / (id + ".ready"));
        check(bool(ready), "Worker ready file");
        ready << object({{"observedVersion", number(version)}});
    }
    const auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds(30);
    while (!std::filesystem::exists(barrier / "release")) {
        check(std::chrono::steady_clock::now() < deadline, "Worker barrier timeout");
        std::this_thread::sleep_for(std::chrono::milliseconds(10));
    }
    row.updateStudentCapacity(id == "a" ? 811 : 822);
    const auto& result =
        domain::AuditedSaveExt<domain::School>::save(
            std::move(row).audit_as("Concurrent original School capacity revision"), uc)
            .wait();
    if (!result) {
        check(result.error().kind() == teaql::RuntimeError::Kind::OptimisticLockConflict,
              "Only exact optimistic conflict is a losing write");
    }
    report("worker",
           object({{"worker", quote(id)},
                   {"target", quote(target)},
                   {"observedVersion", number(version)},
                   {"outcome", quote(result ? "committed" : "conflict")}}));
}

int main(int argc, char** argv) {
    try {
        check(argc == 3, "usage: teaql_school_oracle PHASE DATABASE_PATH");
        teaql::GlobalContext global;
        auto owner = global.make_user_context();
        auto& uc = *owner;
        std::string_view phase = argv[1];
        if (phase == "worker") {
            domain::configureRuntime(uc, argv[2]);
        } else {
            domain::setup(uc, argv[2]);
        }
        if (phase == "seed") {
            seed(uc);
        } else if (phase == "query") {
            query(uc);
        } else if (phase == "transaction-commit" || phase == "transaction-rollback") {
            transaction(uc, phase == "transaction-rollback");
        } else if (phase == "worker") {
            worker(uc);
        } else if (phase == "pagination") {
            pagination(uc);
        } else if (phase == "update" || phase == "read-update" || phase == "delete" ||
                   phase == "read-delete") {
            mutation(uc, phase);
        } else if (phase != "bootstrap") {
            throw std::invalid_argument("Unknown advanced phase");
        }
        std::cout << "SCHOOL_CPP_ORACLE_OK " << phase << '\n';
        return 0;
    } catch (const std::exception& e) {
        std::cerr << "SCHOOL_CPP_ORACLE_FAILED " << e.what() << '\n';
        return 1;
    }
}
