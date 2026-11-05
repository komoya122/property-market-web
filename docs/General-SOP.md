# General Project SOP

> **Source**: [Sprint Wiki — General Project SOP](https://sprint.interlacestudies.id/wiki/general-project-sop)

---

## 1. Purpose

Establish one standard workflow across all projects so that:
- Everyone knows which phase is running and what they own in it.
- There is **one source of truth** that cannot be argued with: the Master Document.
- Every scope change leaves a written trail and carries an explicit cost.
- Quality does not depend on who happens to be doing the work.

---

## 2. Scope

- Applies to **all projects**, internal or external, that produce a deliverable for a third party or ship to production.
- Does not apply to: internal experiments, technical spikes, and proofs of concept that are never released.

---

## 3. Roles & Responsibilities

| Role | Primary Responsibility | SOP Page |
| :--- | :--- | :--- |
| **Project Manager** | Owns the Master Document, task breakdown, client communication, scope decisions | [Project Manager SOP](https://sprint.interlacestudies.id/wiki/project-manager-sop) |
| **UI/UX Designer** | Design system, prototypes, implementation-ready assets | UI/UX Design SOP |
| **Developer** | Implementation, unit tests, micro commits, PRs, feature documentation | Developer SOP |
| **QA** | Test cases, scenario execution, Acceptance Criteria verification | QA SOP |

> [!WARNING]
> One person may hold more than one role, but **a PR reviewer must never be the author of the code being reviewed**.

---

## 4. Workflow Structure

The workflow splits into two groups that behave differently:
- **One-time phases (Phases 0–2 and 7–9)** — run once, at the start and end of a project.
- **Sprint cycle (Phases 3–6)** — repeats every sprint until the full scope in the Master Document is delivered.

```mermaid
flowchart TD
    P0["0. Initial Brief"] --> P1["1. Discover & Project Scope Analysis"]
    P1 --> P2["2. Master Document"]
    P2 <--> CR["Change Request"]
    P2 --> SprintLoop{"Sprint Loop"}
    
    subgraph SprintCycle ["Sprint Cycle (Phases 3–6)"]
        P3["3. Task Breakdown"] --> P4["4. Design"]
        P4 --> P5["5. Development"]
        P5 --> P6["6. QA Testing"]
    end

    SprintLoop --> P3
    P6 -- "Scope remaining" --> SprintLoop
    P6 -- "Scope complete" --> P7["7. Client UAT"]
    P7 --> P8["8. Release"]
    P8 --> P9["9. Handover"]
```

### The flow at a glance:
1. **Phase 0**: Initial Brief
2. **Phase 1**: Discovery & Project Scope Analysis
3. **Phase 2**: Master Document — can be updated at any time through a Change Request
4. **Sprint loop**: Phase 3 Task Breakdown → Phase 4 Design → Phase 5 Development → Phase 6 QA Testing. If scope remains, start the next sprint.
5. **Phase 7**: Client UAT — once the scope is complete
6. **Phase 8**: Release
7. **Phase 9**: Handover

**Sprint length**: **2 weeks**. Once set, it does not change mid-project.

---

## 5. Phases in Detail

### Phase 0 — Initial Brief
- **Trigger**: A new prospect or project request comes in.
- **Output**: A short brief covering the problem the client wants solved, the target users, a rough timeline, and a budget indication.
- **Rule**: Never give a firm estimate at this stage. The most you may offer is a broad range, explicitly flagged as provisional until discovery is complete.

---

### Phase 1 — Discovery & Project Scope Analysis
- **Trigger**: Brief approved, client has agreed to enter discovery.
- **Activities**: Stakeholder interviews, mapping the existing business flow, inventory of systems requiring integration, identification of technical constraints.
- **Output**: Raw material for the Master Document.
- **Owner**: PM, supported by one senior developer to assess technical feasibility.

---

### Phase 2 — Master Document
Full detail lives in the [Project Document SOP](https://sprint.interlacestudies.id/wiki/project-document-sop). In summary, the Master Document must contain:
- A list of modules and features with their priority.
- The business flow for each module.
- **Scope in** — what will be built.
- **Scope out** — what explicitly will not be built.
- Technical assumptions and third-party dependencies.
- A version number and change history.

> [!CAUTION]
> **Scope out is the most important section of this document.** If something is not listed under scope in, and not listed under scope out either, it becomes a grey area that will turn into a dispute. Write it down explicitly.

- **Gate**: The Master Document must be approved in writing by the client before Sprint 1 begins. Approval over chat does not count — get an email or a signature.

#### Change Requests
Every change request raised after approval must follow this path:
1. Request arrives in writing from the client.
2. PM produces an impact analysis: additional time, additional cost, what gets displaced.
3. Client approves in writing.
4. The Master Document is versioned up and the changelog is updated.
5. Only then may the task enter the backlog.

*No step may be skipped, including for changes that look trivial.*

---

### Phase 3 — Task Breakdown
Handled by the PM at the start of each sprint. Detail in the [Project Manager SOP](https://sprint.interlacestudies.id/wiki/project-manager-sop).

Every task must carry:
- **User Story** — format: `As a [role], I want [action], so that [benefit]`.
- **Acceptance Criteria** — measurable, testable conditions, not general descriptions.
- **Definition of Done** — see below.

QA must participate in reviewing Acceptance Criteria at this stage. Criteria that cannot be tested get rejected before the task enters the sprint, not after.

#### Definition of Ready
A task may not enter a sprint until:
- User Story and Acceptance Criteria are final.
- Design is complete and approved (for tasks involving UI).
- Dependencies on other tasks or third parties are identified.
- The task has been estimated by the developer who will build it.
- QA has read and accepted the Acceptance Criteria.

#### Definition of Done
A task may only be marked complete when:
- All Acceptance Criteria are met.
- Unit tests are written and passing.
- The PR has been reviewed and approved by at least one other person.
- Feature documentation is written in the project wiki.
- QA has verified the work on staging.
- No new high-severity bugs have been introduced.

---

### Phase 4 — Design
- Detail in the **UI/UX Design SOP**. Covers the design system (Tailwind + shadcn), icons, assets, and prototypes.
- Design must run **one sprint ahead** of development. The current sprint produces designs for the next sprint, not for itself.

---

### Phase 5 — Development
Detail in the **Developer SOP**. Non-negotiable principles:
- **Micro commits** — small, frequent commits; one logical change per commit. Makes review and revert straightforward.
- **PRs required** — no direct pushes to the main branch. Every change goes through a Pull Request.
- **Review required** — at least one approval from another person before merge.
- **Unit tests** written alongside the code, not afterwards.
- **Documentation** written before the PR is merged, not after the feature ships.

> [!WARNING]
> **Documentation is not a separate phase.** It is part of the Definition of Done and part of the code review checklist. A PR without documentation must not be approved.

*Rules for AI use in development are covered separately in the Developer SOP. One principle applies absolutely: whoever commits the code owns it entirely, regardless of who or what wrote it.*

---

### Phase 6 — QA Testing
- Detail in the **QA SOP**.
- Test cases are written during development, derived from the Acceptance Criteria. This phase is the execution of those test cases, not the point at which testing is first considered.
- Bugs found are returned to the developer within the same sprint where feasible. Bugs that cannot be fixed in time go to the backlog with an explicit priority — they are never left hanging without a decision.

---

### Phase 7 — Client UAT
Distinct from internal QA. Here the client tests the work and confirms it matches the Master Document.
- Provide a staging environment and test accounts.
- Give the client a firm UAT deadline, e.g. 5 working days.
- Sort UAT findings into two buckets:
  1. **Bugs** (in scope, we fix them).
  2. **New requests** (routed through the Change Request process).

> [!IMPORTANT]
> **This sorting is the single most common source of disputes.** The test is simple: *does the reported behaviour contradict the Master Document?* If yes, it is a bug. If the document is silent on it, it is a new request.

- **Gate**: Written UAT sign-off from the client before release.

---

### Phase 8 — Release
- Deploy to production following the environment procedure.
- Run a smoke test post-deploy.
- Record the release version and changelog.
- Prepare the rollback plan before deploying, not after something breaks.

---

### Phase 9 — Handover
Handover must cover:
- Production credentials and access transferred to the client.
- Repository or source code access per the contract.
- Technical documentation and user guides.
- Walkthrough session with the client's team.
- Bug-fixing warranty period agreed in writing — standard is 30 days.
- Transition to a maintenance arrangement, if one exists.
- Internal team access to client systems revoked as agreed.

*A project is only considered closed once this checklist is complete and the final invoice has been issued.*

---

## 6. Required Artefacts per Project

| Artefact | Owner | Created in |
| :--- | :--- | :--- |
| **Initial Brief** | PM | Phase 0 |
| **Master Document** | PM | Phase 2 |
| **Design files & prototype** | Designer | Phase 4 |
| **Feature documentation** | Developer | On each feature completion |
| **Test cases** | QA | Phases 5–6 |
| **UAT sign-off** | PM | Phase 7 |
| **Handover record** | PM | Phase 9 |

