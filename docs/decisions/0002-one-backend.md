# 2. One backend instead of microservices

Decided on December 28, 2026.

## Why we had to choose

upatayo will cover listings, leases, messages, payments and more. Each part could be its own small program (microservices), or all of them could live in one. Many small programs mean more to release, watch and repair, which slows down a team of two.

## What we decided

The backend is one program, split into modules such as `identity`. Two rules keep the modules apart:

- A module never uses code from another module's `internal` folder. `ModuleStructureTest` fails if one does.
- A module never reads another module's database tables. No test checks this, so we check it when we review changes.

Because of these rules, a module can still become its own program later.

## What it costs

- Everything is released together.
- A serious failure in one module can stop the others.
- We cannot give more servers to only one busy module.

## When to look at this again

When one module needs far more servers than the rest, or when teams keep waiting for each other to release.
