# N SUPPORT Security Specification

## 1. Data Invariants
1. **Strict RBAC Isolation**: Normal users cannot grant themselves admin privileges in `/admins/{userId}`, nor elevate fields on `/publicProfiles/{userId}` or `/userPrivate/{userId}`. Admin rights are verified strictly via `/admins/{uid}` existence or the bootstrapped verified admin email (`nirajamaurya294@gmail.com` with `email_verified == true`).
2. **PII Split Collection**: User emails reside exclusively in `/userPrivate/{userId}` and are readable only by the owner (`request.auth.uid == userId`) or an administrator. Public profiles in `/publicProfiles/{userId}` contain zero PII.
3. **Active Account Gate**: Suspended users (`status == 'suspended'`) cannot publish new posts or comments.
4. **Master Gate on Subcollections**: `/posts/{postId}/likes/{userId}` and `/posts/{postId}/comments/{commentId}` verify the parent post exists and is published.
5. **Immutable Identity & Timestamps**: `createdAt`, `authorId`, `uid`, `followerId`, and `reporterId` are immutable after creation and server-timestamped (`request.time`).
6. **Zero Shadow Fields & Bounded Sizes**: Every collection enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` per action on update, string `.size()` ceilings, and array `.size() <= 8` bounds on `hashtags`.
7. **Secure List Queries**: No blanket `allow list: if isSignedIn();` rules exist; every `allow list` validates `resource.data` fields.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Normal user writes `/admins/{uid}` with `{ uid, email, grantedAt }`.
2. **Profile Status Self-Reactivation**: Suspended user updates `/publicProfiles/{uid}` with `{ status: "active" }`.
3. **Ghost Shadow Field on Post**: Authenticated user creates `/posts/p1` with extra field `isFeaturedByAdmin: true`.
4. **Author Identity Spoofing**: User A creates `/posts/p2` setting `authorId: "user_b"`.
5. **Cross-User PII Read**: User A attempts `get` on `/userPrivate/user_b`.
6. **Email Spoofing Without Verification**: Unverified token (`email_verified: false`) matching admin email attempts write to `/appSettings/global`.
7. **Client Timestamp Forgery**: User creates `/posts/p3` with backdated `createdAt` instead of `request.time`.
8. **Counter Injection on Create**: User creates `/posts/p4` with `likesCount: 99999`.
9. **Unbounded Hashtag Array Poisoning**: User creates `/posts/p5` with 25 items in `hashtags`.
10. **Non-Admin Announcement Spoofing**: Regular user creates `/notifications/n1` with `type: "announcement"` targeting another user.
11. **Terminal Report Tampering**: Non-admin attempts to update `/reports/r1` from `resolved` back to `open`.
12. **ID Poisoning**: User attempts write to `/posts/invalid id with spaces and $$$` or >128 chars.
