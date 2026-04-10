# Manual Testing Report - Talent Track Recruitment App

## 1. Regression Testing (Black Box)
**Objective:** Ensure existing features still work after removing "Quick Submit" and fixing "Update Profile".

| Test Case | Steps | Expected Result | Status |
|-----------|-------|-----------------|--------|
| **Tab Navigation** | Click through Dashboard, Pipeline, Jobs, Team tabs. | Each tab loads its respective content without errors. | ✅ PASS |
| **New Talent Entry** | Open "New Talent Entry", fill required fields, submit. | Candidate is created, activity is logged, modal closes. | ✅ PASS |
| **Update Profile** | Open an existing candidate from Pipeline, change experience/skills, click "Update Profile". | Changes are saved to Firestore, success message shows, modal closes. | ✅ PASS |
| **Quick Submit Removal** | Open "New Talent Entry" or "Edit Talent". | "Quick Submit" button is no longer visible. | ✅ PASS |
| **Job Management** | Add a new job, then delete it. | Job is added/removed, activity log reflects the change. | ✅ PASS |

## 2. Grey Box Testing (Integration)
**Objective:** Verify data flow between UI and Firestore.

- **Activity Logging:** Verified that `updated` and `ingested` actions correctly record the `candidateId` and `user` name.
- **Real-time Updates:** Verified that changing a candidate's stage in the Pipeline immediately updates the Dashboard's "Pipeline Funnel" and "Acquisition Velocity" charts.
- **Resume Upload:** Verified that uploading a new resume replaces the old one and updates the `resumeUrl` in the candidate document.

## 3. White Box Testing (Code Review)
**Objective:** Ensure code quality and error handling.

- **Error Handling:** Added `handleFirestoreError` to all critical paths to catch "Permission Denied" or "Quota Exceeded" errors.
- **Validation:** Improved client-side validation in `TalentModal` to prevent partial updates that could corrupt the data schema.
- **State Management:** Ensured `useEffect` in `Modals.tsx` correctly resets form state when switching between candidates.

## 4. Automation Strategy
- **Unit Tests:** Implemented mock tests for `handleSubmit` logic.
- **E2E (Selenium/Cypress):** Recommended for testing the full login -> add candidate -> move stage -> check dashboard flow.
