#include <school_management_service.hpp>
#include <array>
#include <cerrno>
#include <fcntl.h>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string_view>
#include <unistd.h>

void check(bool condition, std::string_view message) {
    if (!condition) {
        throw std::runtime_error(std::string(message));
    }
    std::cout << "PASS " << message << '\n';
}

struct FileDescriptor {
    int value = -1;

    explicit FileDescriptor(int descriptor) : value(descriptor) {}

    FileDescriptor(const FileDescriptor&) = delete;
    FileDescriptor& operator=(const FileDescriptor&) = delete;

    ~FileDescriptor() {
        if (value >= 0) {
            ::close(value);
        }
    }
};

struct Observation {
    int cancellations = 0;
    int closes = 0;
    int close_result = -1;
    bool live_at_cancellation = false;
};

struct NativeReadEnd {
    int descriptor;
    Observation& observation;

    NativeReadEnd(int descriptor, Observation& observation)
        : descriptor(descriptor), observation(observation) {}

    NativeReadEnd(const NativeReadEnd&) = delete;
    NativeReadEnd& operator=(const NativeReadEnd&) = delete;

    ~NativeReadEnd() {
        observation.close_result = ::close(descriptor);
        ++observation.closes;
    }
};

struct PendingRead {
    using allocator_type = teaql::Allocator;
    NativeReadEnd& resource;
    Observation& observation;

    PendingRead(std::allocator_arg_t,
                teaql::Allocator,
                NativeReadEnd& resource,
                Observation& observation)
        : resource(resource), observation(observation) {}

    std::optional<int> poll(teaql::WakeSignal&) {
        check(::fcntl(resource.descriptor, F_GETFD) != -1,
              "pending work sees the live native handle");
        return {};
    }

    void finish_and_wait() noexcept {}

    void cancel_and_wait() noexcept {
        ++observation.cancellations;
        observation.live_at_cancellation = ::fcntl(resource.descriptor, F_GETFD) != -1;
    }
};

int main() {
    try {
        teaql::GlobalContext global;
        Observation observation;
        std::array<int, 2> descriptors;
        check(::pipe(descriptors.data()) == 0, "real POSIX pipe created");
        FileDescriptor initial_read{descriptors[0]};
        FileDescriptor writer{descriptors[1]};
        {
            auto owner = global.make_user_context();
            auto& native = owner->make_resource<NativeReadEnd>(initial_read.value, observation);
            initial_read.value = -1;
            auto& operation = teaql::make_operation<int, PendingRead>(
                owner->memory_resource(), native, observation);
            check(operation.poll() == nullptr, "native-handle operation remains pending");
            owner->close();
            check(observation.cancellations == 1 && observation.live_at_cancellation,
                  "pending cancellation runs while its native handle is still live");
            check(observation.closes == 1 && observation.close_result == 0,
                  "Context close performs one successful native close syscall");
            errno = 0;
            check(::fcntl(descriptors[0], F_GETFD) == -1 && errno == EBADF,
                  "operating system confirms the read descriptor is closed");
            check(::fcntl(writer.value, F_GETFD) != -1,
                  "Context shutdown preserves the separately owned writer");
            // native and operation are reclaimed; neither borrow may be inspected.
        }
        check(observation.cancellations == 1 && observation.closes == 1,
              "owner destruction repeats neither cancellation nor native close");
        std::cout << "SCHOOL_CPP_NATIVE_RESOURCE_OK\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "SCHOOL_CPP_NATIVE_RESOURCE_FAILED " << error.what() << '\n';
        return 1;
    }
}
