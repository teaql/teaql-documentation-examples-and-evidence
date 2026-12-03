#include <school_management_service.hpp>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>

namespace domain = school_management_service;

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

// Both observers are caller-owned test state, outside the closing Context.
struct Observation {
    int polled = 0;
    int cancelled = 0;
    int destroyed = 0;
    std::string sequence;
};

struct NativeResource {
    Observation& observation;

    explicit NativeResource(Observation& observation) : observation(observation) {}

    ~NativeResource() {
        ++observation.destroyed;
        observation.sequence += "destroy>";
    }
};

struct PendingWork {
    using allocator_type = teaql::Allocator;
    Observation& observation;

    PendingWork(std::allocator_arg_t, teaql::Allocator, Observation& observation)
        : observation(observation) {}

    std::optional<int> poll(teaql::WakeSignal&) {
        ++observation.polled;
        return {};
    }

    void finish_and_wait() noexcept {}

    void cancel_and_wait() noexcept {
        ++observation.cancelled;
        observation.sequence += "cancel>";
    }
};

const domain::School& copy_school(teaql::UserContext& source, teaql::UserContext& destination) {
    auto Q = source.queries<domain::query_factory>();
    const auto& rows = domain::require_value(
        Q.schools()
            .selectSelfFields()
            .selectSchoolTypeWith(Q.schoolTypes().selectCode())
            .withNameIs("Riverside Primary School")
            .limit(1)
            .comment("Load a School and its selected type for explicit destination retention")
            .purpose("Verify deep copy rather than shared source Context ownership")
            .executeForList(source)
            .wait());
    check(rows.len() == 1, "source copy target exists");
    return destination.make<domain::School>(rows[0]);
}

void copies(teaql::GlobalContext& global, const char* database) {
    auto destination = global.make_user_context();
    domain::setup(*destination, database);
    const domain::School* retained = nullptr;
    {
        auto source = global.make_user_context();
        domain::setup(*source, database);
        retained = &copy_school(*source, *destination);
        source->close();
    }
    auto E = domain::E::school(*retained);
    check(E.getName().unwrap() == "Riverside Primary School",
          "explicit destination model copy survives source close");
    check(E.getAddress().unwrap() == "99 Updated Road, Springfield",
          "destination scalar text remains owned and exact");
    check(E.getSchoolType().getCode().unwrap() == "PRIMARY",
          "destination nested selected relation survives source close");
    auto encoded =
        destination->encode_entity_json(*retained, domain::generatedJsonFieldNamingProfile());
    check(bool(encoded), "retained model encodes after source destruction");
    auto decoded = destination->decode_entity_json<domain::School>(
        encoded.value(), domain::generatedJsonFieldNamingProfile());
    check(bool(decoded), "retained model JSON decodes in destination");
    check(domain::E::school(decoded.value()).getSchoolType().getCode().unwrap() == "PRIMARY",
          "retained nested relation roundtrips in destination");
}

void shutdown(teaql::GlobalContext& global) {
    Observation observation;
    {
        auto owner = global.make_user_context();
        owner->make_resource<NativeResource>(observation);
        auto reference = owner->make_ref<int>(42);
        auto& operation =
            teaql::make_operation<int, PendingWork>(owner->memory_resource(), observation);
        check(operation.poll() == nullptr && observation.polled == 1,
              "operation is genuinely pending before close");
        owner->close();
        check(observation.cancelled == 1 && observation.destroyed == 1,
              "close cancels pending work and destroys the native resource once");
        check(observation.sequence == "cancel>destroy>",
              "pending callback detaches before native resource destruction");
        bool rejected = false;
        try {
            (void)owner->get(reference);
        } catch (const teaql::ReferenceError& error) {
            rejected = error.kind() == teaql::ReferenceError::Kind::Closed;
        }
        check(rejected, "closed owner rejects managed reference resolution");
        // operation/resource storage is gone: do not inspect those borrows.
    }
    check(observation.cancelled == 1 && observation.destroyed == 1,
          "owner destruction does not repeat native cancellation or cleanup");
}

int main(int argc, char** argv) {
    try {
        check(argc == 2, "usage: teaql_school_lifetimes DATABASE_PATH");
        teaql::GlobalContext global;
        copies(global, argv[1]);
        shutdown(global);
        std::cout << "SCHOOL_CPP_LIFETIMES_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_LIFETIMES_FAILED " << error.what() << '\n';
        return 1;
    }
}
