# Student Results Reliability and Security

## Goal
Make student identification exact, preserve historical results, enforce all grading and permissions in the backend, validate uploads before any write, and make reports/admin workflows reliable on phones.

## What will change

### 1. Identity and result lookup
- Make admission numbers required and unique, normalize email/admission-number input, and prevent duplicate profiles.
- Use stable profile IDs internally; show admission numbers in admin result selection and search.
- Add explicit empty/error states and level/year/term filters so O-Level and A-Level records cannot be confused.

### 2. Backend integrity and grading
- Enforce valid levels, terms, marks, academic-year dates, one current academic year, and one result per student/year/term in the database.
- Keep O-Level grades and A-Level grades/points separate; calculate totals and averages from non-null registered subjects only.
- Reject marks for subjects not assigned to the selected student.
- Recalculate totals, grades, points, and class positions after inserts, edits, subject removal, and result deletion.
- Rank students only within the same class, level, academic year, and term.
- Preserve archived term/year results instead of overwriting or hard-deleting them; only active 24-hour publication visibility expires.

### 3. Authentication and authorization
- Keep every admin route role-gated and every database mutation protected by row-level policies.
- Harden user provisioning so caller identity is derived from a verified auth token, never request-body identity.
- Ensure students can read only their own profile, subjects, and published results and cannot write results.
- Tighten audit-log writes and record important admin result mutations.

### 4. Upload and editing workflows
- Use admission number as the bulk-upload identity key and require exact matching.
- Validate file type, headers, duplicate rows, every mark, registered subjects, academic period, and student level before saving.
- Show row/cell errors and block the upload until the file is clean; uploads remain batched with no student-count cap.
- Make single-result editing show only assigned subjects, validate all marks, recalculate automatically, and add safe deletion with confirmation.

### 5. Reports and responsive admin UI
- Generate consistent, branded report cards with the school badge, student identity, class, level, year, term, totals/average, and missing-subject-safe rows.
- Use distinct O-Level achievement and A-Level points layouts.
- Add mobile result cards or scroll-safe tables, compact filters, readable charts, 44px touch targets, and accessible labels.

## Technical details
- Add a database migration for constraints, publication/archive state, secure validation/recalculation triggers, cohort ranking, audit protections, and corrected grants/RLS.
- Update the existing upload/edit/result-management/student-management/dashboard/report utilities rather than creating a second parallel results system.
- Keep the current fixed subject columns for compatibility, but centralize the subject map and validate them against `student_subjects`.
- Add focused grading and validation tests, then run backend linting, app tests, build checks, and authenticated desktop/mobile browser verification.
