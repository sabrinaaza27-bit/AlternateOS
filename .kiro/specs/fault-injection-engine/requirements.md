# Requirements Document

## Introduction

Reusable fault contracts

## Glossary

- Timeline: a persisted observed execution.
- Evidence: recorded state, steps, requests, and artifact references.
- Invariant: a declarative expected behavior contract.

## Requirements

Status: draft prepared by Codex for Kiro review. No Kiro implementation is claimed.

WHEN a fault is enabled, the engine SHALL record its action/request target, trigger, parameters, scope, activation, and cleanup.

The implementation SHALL preserve the executable Codex slice, immutable evidence, strict schemas, and documented local authorization boundaries. Kiro SHALL record actual work and verification in docs/submission/KIRO_USAGE.md.
