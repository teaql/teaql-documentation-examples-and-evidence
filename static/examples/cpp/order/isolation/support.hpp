#pragma once
// Application-owned fixture/report helpers, copied from the verified query consumer.
#include <order_workflow_service.hpp>
#include <teaql/runtime/pagination.hpp>
#include <chrono>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <vector>

namespace domain = order_workflow_service;
using Json = std::string;

void check(bool v, std::string_view why) {
    if (!v) {
        throw std::runtime_error(std::string(why));
    }
}

Json quote(std::string_view s) {
    Json out = "\"";
    constexpr char hex[] = "0123456789abcdef";
    for (unsigned char c : s) {
        if (c == '"' || c == '\\') {
            out += '\\';
            out += char(c);
        } else if (c < 32) {
            out += "\\u00";
            out += hex[c >> 4];
            out += hex[c & 15];
        } else {
            out += char(c);
        }
    }
    return out + '"';
}

template <class T>
Json number(T n) {
    return std::to_string(n);
}

Json array(const std::vector<Json>& values) {
    Json out = "[";
    for (const auto& v : values) {
        if (out.size() > 1) {
            out += ',';
        }
        out += v;
    }
    return out + "]";
}

Json object(std::initializer_list<std::pair<std::string_view, Json>> fields) {
    Json out = "{";
    for (const auto& [k, v] : fields) {
        if (out.size() > 1) {
            out += ',';
        }
        out += quote(k) + ':' + v;
    }
    return out + "}";
}

const teaql::Json& member(const teaql::Json& value, std::string_view key) {
    return std::get<teaql::Json::Object>(value.data)
        .at(teaql::String(key, value.memory_resource()));
}

std::string_view text(const teaql::Json& v) {
    return std::get<teaql::String>(v.data);
}

std::int64_t integer(const teaql::Json& v) {
    if (auto n = std::get_if<std::int64_t>(&v.data)) {
        return *n;
    }
    auto n = std::get<std::uint64_t>(v.data);
    check(n <= INT64_MAX, "Input integer bound");
    return std::int64_t(n);
}

std::int64_t aggregate(const teaql::CompactRow& row, std::string_view key) {
    auto* value = row.get(key);
    check(value && value->try_i64(), "Missing exact integer aggregate");
    return *value->try_i64();
}
