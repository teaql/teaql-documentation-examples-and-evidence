---
slug: /rust/runtime/single-binary-deployment
id: single-binary-deployment
title: Single Binary Deployment
sidebar_position: 1
---

# Single Binary Deployment

One of the largest advantages of Rust over Java is the ability to compile your application into a single, statically linked binary.

## Building for Scratch Containers

You can compile your TeaQL Rust service to a completely standalone binary without any OS dependencies, making it perfect for `scratch` Docker containers.

```dockerfile
FROM scratch
COPY my-teaql-server /
CMD ["/my-teaql-server"]
```

This reduces your attack surface to absolute zero, eliminating supply chain vulnerabilities like Log4Shell.
