# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Reviews (`/reviews/{reviewId}`)**:
   - A review may only be created by an authenticated, email-verified user (`request.auth.token.email_verified == true`).
   - `authorUid` must equal `request.auth.uid` on create and remain immutable on update.
   - `createdAt` must equal `request.time` on create and remain immutable on update.
   - `rating` must be an integer between `1` and `5`.
   - `authorName` (2–80 chars), `roleOrLocation` (2–80 chars), and `comment` (5–600 chars) are strictly bounded; no extra/shadow fields or PII (email/phone) are permitted.
   - Only the original author or a verified admin may update or delete a review.
2. **Live Gallery Posts (`/galleryPosts/{postId}`)**:
   - Publicly readable for storefront display (`get`, `list`).
   - Only verified Amata Floral Muse admins (`ukweliproducts@gmail.com`, `amatafloralmuse@gmail.com`, or `/admins/$(request.auth.uid)`) may create, update, or delete live portfolio posts.
   - `imageUrl` must be `https://...` or a compact `data:image/(jpeg|png|webp);base64,...` payload under 350,000 characters.
   - `authorUid` and `createdAt` are immutable after creation.
3. **Admins (`/admins/{uid}`)**:
   - Read-only to the matching verified user or another admin; client writes are completely denied to prevent privilege escalation.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Review Create**: `{ authorUid: "anon", ... }` with `auth: null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Admin email `amatafloralmuse@gmail.com` with `email_verified: false` creating a `GalleryPost` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Review**: Signed-in user `uid_A` creates review with `authorUid: "uid_B"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Review payload includes `isVerified: true` or `email: "leak@example.com"` -> `PERMISSION_DENIED`.
5. **Rating Out of Bounds**: Review with `rating: 10` or `rating: 0` or `rating: "5"` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Review with client-supplied `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/reviews/../../bad_id_longer_than_128_chars...` -> `PERMISSION_DENIED`.
8. **Cross-User Review Edit**: User `uid_B` attempts to update `uid_A`'s review -> `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: User `uid_A` updates own review attempting to alter `createdAt` or `authorUid` -> `PERMISSION_DENIED`.
10. **Non-Admin Gallery Creation**: Standard verified customer attempts to create `/galleryPosts/{id}` -> `PERMISSION_DENIED`.
11. **Oversized / Invalid Image Payload**: Admin attempts to store `javascript:alert(1)` or a 900KB string in `imageUrl` -> `PERMISSION_DENIED`.
12. **Privilege Escalation**: Authenticated user attempts to write `/admins/$(request.auth.uid)` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
