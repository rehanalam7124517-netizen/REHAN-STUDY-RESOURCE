# Security Specification — StudySync Duo (JEE 2028)

## Access Model
- **Default-Deny Safety Net**: All unmatched Firestore paths are denied (`allow read, write: if false`).
- **Tenant Isolation**: All 13 JEE 2028 study collections live under `/users/{userId}/{collection}/{docId}`. Reads require `request.auth.uid == userId`; writes require `request.auth.uid == userId && request.auth.token.email_verified == true`.
- **No PII Enumeration**: `allow list: if false` on `/users/{userId}`; strict field allowlist (`hasOnly`) and immutable `uid`/`createdAt` enforced on user profile documents.
- **Immutability & Integrity**:
  - `ownerId` and `createdAt` are immutable on updates across all subcollections.
  - `lectures.originalScheduledDate` is immutable to enforce Schedule Protection.
  - `scheduleHistory` is append-only (`allow update: if false`).
  - `userSettings` cannot be deleted (`allow delete: if false`).
- **Shared Library (`/sharedLibrary/{itemId}`)**:
  - Public to all signed-in users (`allow list` requires `resource.data.isPublic == true`, `allow get` requires `isPublic == true`).
  - Writes (create/update/delete) require a verified email (`request.auth.token.email_verified == true`) and strict ownership (`ownerId == request.auth.uid`).
  - `ownerId`, `createdAt`, and `itemType` are immutable; updates enforce `affectedKeys().hasOnly(...)`.
  - Contains zero PII (`authorName` stores first name only; no email or photoURL). External links are validated as `^https?://.*`.
- **Legacy Preservation**: `/students/{studentId}` and nested subcollections are read-only for verified authenticated users for non-destructive migration inspection; open writes are disabled.
- **Binary File Safety**: PDF binaries are never stored in Firestore. Client uploads validate `.pdf` type and a 25 MB limit, targeting user-scoped Storage paths (`users/{uid}/pdfs/...`) with local IndexedDB fallback when offline or unauthenticated.
- **Client Secrets**: Only Firebase public web config exists in `firebase-applet-config.json`. No private API keys or admin credentials exist in frontend code.
- **Note for Review**: Review and tighten Firebase Storage rules in the Firebase Console (`match /users/{uid}/{allPaths=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }`) before sharing broadly.
