# Firestore Security Specification (`fifty-dollar-shop`)

## 1. Data Invariants
1. Public readers (including `/sitemap.xml`, `/api/blogs`, and SSR via REST API) may **only** read documents in `/blogs/{blogId}` where `status == 'published'`.
2. Draft blogs (`status == 'draft'`) are readable and writable **only** by verified admins.
3. Admin status is granted **only** when `request.auth != null`, `request.auth.token.email_verified == true`, and either the verified email is an owner email (`hamdan7394@gmail.com` or `xworkgroup123@gmail.com`) or `/admins/{request.auth.uid}` exists.
4. Client writes to `/admins/{uid}` are strictly forbidden (managed only in Firebase Console).
5. All writes to `/blogs/{blogId}` validate strict key allowlists (`hasAll` + `hasOnly`), string length bounds, ID/slug regex patterns, `tags.size() <= 16`, immutable `id`, `authorUid`, and `createdAt`, and server timestamp integrity (`updatedAt == request.time`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated blog create:** `{ title: "Hack", slug: "hack", status: "published" }` without auth.
2. **Non-admin signed-in blog create:** Valid payload signed in as `attacker@example.com`.
3. **Unverified admin email spoof:** Valid payload with `email: "hamdan7394@gmail.com"` and `email_verified: false`.
4. **Shadow field injection on create:** Admin payload adding extra key `isSystem: true`.
5. **Shadow field injection on update:** Admin update adding extra key `views: 999999`.
6. **ID poisoning:** Create/read `/blogs/bad$id%20with%20spaces` or ID > 128 chars.
7. **Slug injection:** `{ slug: "UPPER CASE/../../x" }`.
8. **Resource exhaustion (string overflow):** `title` length 500 or `coverImage` length 5000 or `content` length 50000.
9. **Array overflow / type poisoning:** `tags` with 25 items or `tags: [123]`.
10. **Immutable field overwrite:** Update changing `authorUid` or `createdAt`.
11. **Forged client timestamp:** Create/update setting `updatedAt` to a past client date instead of `request.time`.
12. **Privilege escalation:** Client creating `/admins/{uid}` with `{ uid: "<self>", role: "admin" }`.
