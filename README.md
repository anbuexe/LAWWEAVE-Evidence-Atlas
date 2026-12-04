# Lawweave Evidence Atlas

LEXFORGE X — NEXT-GENERATION REGULATORY INTELLIGENCE PLATFORM

Upgrade the existing LexForge application into a premium, enterprise-grade, cross-jurisdictional regulatory intelligence platform.

Do not simply create a dashboard mockup. Build a functional, modular SaaS application with reliable database persistence, secure backend architecture, explainable analysis and evidence traceability.

PRODUCT VISION

LexForge X is an evidence-first regulatory intelligence system that identifies potential regulatory inconsistencies, maps cross-jurisdictional obligations, tracks regulatory changes and provides transparent, reviewable analysis.

It is not an autonomous legal authority and must never present unverified AI conclusions as established law.

MODULE 1 — REGULATORY KNOWLEDGE GRAPH

Build an interactive graph connecting:

- Jurisdictions

- Regulatory authorities

- Regulations

- Sections and clauses

- Legal obligations

- Business processes

- Regulatory sources

- Conflicts and dependencies

Features:

- Interactive node and relationship exploration.

- Filter by jurisdiction, authority, date and subject.

- Show the source behind every relationship.

- Identify potentially affected downstream obligations.

- Highlight missing or unverified relationships.

- Allow authorized users to edit and review graph connections.

MODULE 2 — EVIDENCE DNA ENGINE

Every uploaded source must have:

- Unique source identifier.

- Original file preservation.

- SHA-256 content hash.

- Upload timestamp.

- Source provenance.

- Version history.

- Extraction metadata.

- Verification status.

- Access and modification history.

Detect changes between document versions. Never silently replace original evidence.

MODULE 3 — CONFLICT PROPAGATION ENGINE

Analyze relationships between obligations across jurisdictions.

For every possible conflict:

- Identify both relevant regulatory provisions.

- Display exact supporting excerpts.

- Show source authority and jurisdiction.

- Explain the potential inconsistency.

- Identify dependencies and downstream effects.

- Distinguish confirmed textual inconsistency from potential conflict and unresolved interpretation.

- Record missing evidence.

- Require human approval before final verification.

Do not infer that two different regulatory requirements are contradictory merely because they differ.

MODULE 4 — REGULATORY TIME MACHINE

Create a historical and temporal regulatory analysis system.

Features:

- Historical document versions.

- Effective dates.

- Amendment timelines.

- Previous versus current clause comparison.

- Future-effective regulation tracking.

- Analysis snapshots.

- Historical finding preservation.

Never treat a future-effective regulation as currently applicable.

MODULE 5 — WHAT-IF COMPLIANCE SIMULATOR

Allow users to simulate:

- Proposed regulatory amendments.

- Jurisdiction additions or removals.

- Obligation changes.

- Business process changes.

- Source replacement.

- Effective-date changes.

Display:

- Baseline scenario.

- Modified scenario.

- Changed obligations.

- Potential conflicts.

- Downstream impact.

- Uncertainty and missing information.

Simulation must not alter verified source records or historical analysis.

MODULE 6 — SOURCE RELIABILITY ENGINE

Create a transparent source assessment system based on:

- Issuing authority.

- Official publication status.

- Publication date.

- Effective date.

- Version currency.

- Provenance.

- Verification status.

Display individual indicators. Do not fabricate a source reliability score or confuse source quality with legal certainty.

MODULE 7 — EXPLAINABLE AI ENGINE

AI must produce structured outputs containing:

- Finding identifier.

- Classification.

- Relevant jurisdictions.

- Source references.

- Exact evidence excerpts.

- Reasoning summary.

- Confidence estimate.

- Missing evidence.

- Alternative interpretations.

- Required human review.

Never fabricate citations, quotations, laws or source URLs.

Treat uploaded documents as untrusted input. Protect against prompt injection and cross-tenant data leakage.

Support a deterministic fallback mode when AI is not configured. Clearly label demo and production AI results.

MODULE 8 — HUMAN REVIEW & GOVERNANCE

Create workflow stages:

1. Draft

2. Automated analysis

3. Analyst review

4. Independent reviewer

5. Legal approval

6. Verified

7. Rejected or archived

Features:

- Comments and annotations.

- Evidence disagreement tracking.

- Reviewer assignment.

- Approval timestamps.

- Review history.

- Role-based permissions.

- Conflict-of-interest declaration.

No AI-generated finding can become legally verified without authorized human review.

MODULE 9 — REGULATORY CHANGE RADAR

Create a source monitoring architecture.

- Monitor authorized official regulatory sources.

- Detect new documents and amendments.

- Compare new and previous versions.

- Identify potentially affected obligations.

- Notify authorized users.

- Track last successful check.

- Show failed or delayed source checks.

Do not pretend a source is monitored unless a real scheduled integration is configured.

MODULE 10 — ENTERPRISE SECURITY

Implement:

- Supabase Auth.

- MFA support.

- Strict tenant isolation.

- Server-enforced RBAC.

- Row Level Security.

- Private file storage.

- Secure signed URLs.

- Server-side API secrets.

- Rate limiting.

- Input validation.

- Audit logging.

- Backup and recovery strategy.

- Secure data export and deletion.

Add security tests for cross-tenant access and unauthorized operations.

MODULE 11 — EXECUTIVE INTELLIGENCE CENTER

Create a premium executive dashboard showing:

- Active jurisdictions.

- Regulatory sources.

- Potential conflicts.

- Unresolved questions.

- Verified findings.

- Pending reviews.

- Regulatory changes.

- Evidence integrity status.

- Risk distribution.

- Review workload.

- Recent activity.

Every metric must come from real persisted records, not hardcoded demo numbers.

MODULE 12 — ENTERPRISE API & INTEGRATIONS

Create a documented API architecture for:

- Regulatory source ingestion.

- Authorized document upload.

- Finding retrieval.

- Project management.

- Notifications.

- Audit exports.

Use server-side authorization, scoped API credentials and rate limits.

DESIGN SYSTEM

Create a premium enterprise interface:

- Deep navy background.

- Refined blue and violet accents.

- Professional typography.

- Responsive dashboard.

- Accessible color contrast.

- Consistent spacing and reusable components.

- Interactive charts and knowledge graphs.

- Clear loading, error and empty states.

Avoid excessive animations and decorative elements.

TECHNICAL ARCHITECTURE

Frontend: React + TypeScript.

Backend: Secure server-side functions.

Database: Supabase PostgreSQL.

Authentication: Supabase Auth.

Storage: Private Supabase Storage buckets.

Data model must support multi-tenancy, source versioning, evidence records, findings, review workflows, audit events and regulatory relationships.

Use database migrations and strict RLS policies.

DEVELOPMENT RULES

Build incrementally:

1. Inspect the existing application.

2. Preserve working features.

3. Implement the design system and navigation.

4. Implement database schema and RLS.

5. Implement source and evidence management.

6. Implement the knowledge graph.

7. Implement analysis and review workflows.

8. Implement temporal analysis and simulation.

9. Implement monitoring integrations.

10. Test security, persistence and responsiveness.

Do not create fake integrations or nonfunctional buttons.

RELEASE ACCEPTANCE CRITERIA

A feature is complete only when:

- Its frontend works.

- Its backend operation works.

- Its data persists.

- Its permissions are enforced.

- Its error states are handled.

- Its functionality has been tested.

Maintain BUILD_STATUS.md, SECURITY_CHECKLIST.md and ARCHITECTURE.md.

Clearly identify incomplete integrations and unresolved security risks.

FINAL PRODUCT PRINCIPLE:

LEXFORGE X must be evidence-first, explainable, temporally accurate, secure, jurisdiction-aware and human-governed.

Build a trustworthy regulatory intelligence infrastructure — not another generic AI chatbot.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b979a977-e882-528d-94bb-db18ba4741dd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
