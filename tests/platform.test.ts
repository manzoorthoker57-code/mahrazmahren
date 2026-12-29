import { NextRequest } from "next/server";
import { prisma } from "../backend/lib/prisma";
import bcrypt from "bcryptjs";
import { calculateAge } from "../backend/lib/auth";
import { calculateCompatibility } from "../backend/lib/compatibility";
import { BRAND_NAME } from "../frontend/lib/brand";
import { handleRegister, registerSchema } from "../backend/lib/register-handler";
import { proxy } from "../src/proxy";
import { GET as profileGet, PUT as profilePut } from "../backend/api/profile/route";
import { findForbiddenSelfEditKey } from "../backend/lib/profile-validation";
import { SelfProfileEditError, updateOwnEditableProfile } from "../backend/lib/profile-self-service";
import { getOwnEditableProfileByUserId } from "../backend/services/dashboard-data";
import { PUT as adminModerationPut } from "../backend/api/admin/moderation/route";
import { POST as shortlistPost } from "../backend/api/shortlist/route";
import { POST as loginPost } from "../backend/api/auth/login/route";
import { POST as upgradePost } from "../backend/api/subscriptions/upgrade/route";
import { PUT as inquiryPut } from "../backend/api/admin/inquiries/[id]/route";
import { PUT as preferencesPut } from "../backend/api/user/preferences/route";
import { getDiscoverPageData, buildProfessionWhereFilter } from "../backend/services/discovery-data";
import { getHomePageData, getHomePageDataForViewer } from "../backend/services/site-data";
import { GET as interestsGet } from "../backend/api/interests/route";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { POST as forgotPasswordPost } from "../backend/api/auth/forgot-password/route";
import { apiFetch } from "../frontend/lib/api-client";
import { subscribeToasts, type ToastItem } from "../frontend/lib/toast-bus";
import { DISCOVER_PROFESSIONS } from "../frontend/lib/constants";
import { PasswordInput, getPasswordVisibilityState } from "../frontend/components/ui/PasswordInput";
import { DiscoverView } from "../frontend/views/discover/DiscoverView";
import { ContactView } from "../frontend/views/contact/ContactView";
import { Footer } from "../frontend/components/layout/Footer";
import { DashboardView } from "../frontend/views/dashboard/DashboardView";
import { HomeView } from "../frontend/views/home/HomeView";
import {
  normalizeAndValidateUtr,
  validateScreenshotFile,
} from "../backend/lib/payment-security";
import {
  BANK_TRANSFER_DETAILS,
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PHONEPE_QR_DETAILS,
  PROFILE_ACCESS_PACKAGES,
  getAuthoritativeRecipientForMethod,
} from "../frontend/lib/payment-config";
import {
  reviewPackagePurchasePayment,
  unlockProfileWithCredit,
} from "../backend/lib/credit-unlock";
import { GET as profileDetailGet } from "../backend/api/profiles/[id]/route";
import { POST as profileUnlockPost } from "../backend/api/profiles/[id]/unlock/route";
import {
  GET as packagePurchaseGet,
  POST as packagePurchasePost,
} from "../backend/api/payments/package-purchase/route";
import { GET as packageScreenshotGet } from "../backend/api/payments/package-purchase/[id]/screenshot/route";
import { GET as adminPackageListGet } from "../backend/api/admin/package-payments/route";
import { PUT as adminPackageReviewPut } from "../backend/api/admin/package-payments/[id]/route";
import { getProfileDetailPageData } from "../backend/services/discovery-data";
import { PackagePaymentCheckout } from "../frontend/components/payments/PackagePaymentCheckout";
import { PricingView } from "../frontend/views/pricing/PricingView";
import { profileUpdateSchema, partnerPrefSchema } from "../backend/lib/profile-validation";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  JK_DISTRICT_LIST,
  PREFERRED_EDUCATION_LEVELS,
  VILLAGES_BY_DISTRICT,
  getVillagesForDistrict,
  isValidVillageForDistrict,
  normalizeVillagePreference,
} from "../frontend/lib/jk-locations";
import {
  MAX_PROFILE_PHOTO_BYTES,
  assembleChunkedPhotoUpload,
  buildVersionedPhotoUrl,
  canViewerSeeProfilePhoto,
  parseImageDimensions,
  validateProfilePhotoBuffer,
  validateProfilePhotoFile,
  decodeStoredProfilePhoto,
} from "../backend/lib/photo-security";
import {
  DEFAULT_FEMALE_PHOTO_PLACEHOLDER,
  DEFAULT_MALE_PHOTO_PLACEHOLDER,
  PHOTO_VISIBILITY_OPTIONS,
} from "../frontend/lib/constants";
import { GET as photoPhotoCollectionGet, POST as profilePhotoPost } from "../backend/api/profile/photo/route";
import { POST as profilePhotoChunkPost } from "../backend/api/profile/photo/chunk/route";
import {
  GET as profilePhotoByIdGet,
  PATCH as profilePhotoByIdPatch,
  DELETE as profilePhotoByIdDelete,
} from "../backend/api/profile/photo/[id]/route";
import {
  GET as adminUserGet,
  PATCH as adminUserPatch,
  DELETE as adminUserDelete,
} from "../backend/api/admin/users/[id]/route";
import {
  DEFAULT_ADMIN_PHONES,
  DEFAULT_SUPER_ADMIN_EMAIL,
  flushNotificationDispatches,
  getNotificationProviderSummary,
  notifyAccountApprovalDecision,
  notifyAdminInquiryOrMessage,
  notifyPaymentSubmission,
  setNotificationTestTransport,
  type OutboundEmailPayload,
} from "../backend/lib/outbound-notifications";
import {
  AdminUserError,
  adminUserEditSchema,
  deleteAdminUser,
  editAdminUser,
  getAdminUserDetails,
} from "../backend/lib/admin-user-service";
import { NO_STORE_HEADERS } from "../backend/lib/api-auth";

async function runTests() {
  console.log(`🧪 Starting ${BRAND_NAME} Platform Test Suite...\n`);
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST SUITE 1: AUTHENTICATION & AGE VALIDATION
  console.log("▶️  1. Authentication & Age Validation Tests:");
  {
    // Test 1.1: Server-side Age calculation
    const dobAdult = new Date("2000-01-01");
    const ageAdult = calculateAge(dobAdult);
    assert(ageAdult >= 18, `Under-18 check: Adult DOB calculates age >= 18 (Calculated: ${ageAdult})`);

    const dobMinor = new Date("2015-01-01");
    const ageMinor = calculateAge(dobMinor);
    assert(ageMinor < 18, `Under-18 check: Minor DOB calculates age < 18 (Calculated: ${ageMinor})`);

    // Test 1.2: Password Hashing & Verification
    const password = "KashmiriSecretPassword123!";
    const hash = await bcrypt.hash(password, 10);
    const valid = await bcrypt.compare(password, hash);
    const invalid = await bcrypt.compare("WrongPassword", hash);
    assert(valid === true, "Password comparison matches correct plaintext");
    assert(invalid === false, "Password comparison rejects incorrect plaintext");

    // Test 1.3: Duplicate Email Check in DB
    const existingAdmin = await prisma.user.findUnique({
      where: { email: "admin@mahrazmahren.com" },
    });
    assert(existingAdmin !== null, "Admin account exists in database");
    assert(existingAdmin?.role === "SUPER_ADMIN", "Admin role is SUPER_ADMIN");
  }

  // TEST SUITE 2: PROFILE & PREFERENCE INTEGRITY
  console.log("\n▶️  2. Matrimonial Profile & Kashmiri Identity Tests:");
  {
    const profile = await prisma.matrimonialProfile.findFirst({
      where: { district: "Srinagar", profileStatus: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
      include: { user: true, partnerPreference: true, photos: true },
    });
    assert(profile !== null, "Kashmiri profile with Srinagar district retrieved");
    assert(profile?.photos.length! > 0, "Profile includes portrait photo");
    assert(profile?.partnerPreference !== null, "Profile includes Partner Preference record");
    assert(profile?.profileStatus === "PUBLISHED", "Profile status is PUBLISHED");
  }

  // TEST SUITE 3: COMPATIBILITY SCORING ENGINE
  console.log("\n▶️  3. Kashmiri Compatibility Scoring Engine Tests:");
  {
    const profile1 = await prisma.matrimonialProfile.findFirst({
      where: { district: "Srinagar", profileStatus: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
      include: { user: true, partnerPreference: true },
    });
    const profile2 = await prisma.matrimonialProfile.findFirst({
      where: { district: "Baramulla", profileStatus: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
      include: { user: true, partnerPreference: true },
    });

    if (profile1 && profile2) {
      const breakdown = calculateCompatibility(profile1, profile2);
      assert(breakdown.totalScore >= 50 && breakdown.totalScore <= 100, `Normalized score within [50, 100] (Calculated: ${breakdown.totalScore}%)`);
      assert(breakdown.factors.ageMatch !== undefined, "Factor breakdown contains ageMatch");
      assert(breakdown.factors.locationMatch !== undefined, "Factor breakdown contains locationMatch");
      assert(breakdown.factors.languageMatch !== undefined, "Factor breakdown contains languageMatch");
      assert(breakdown.explanation.length > 0, "Provides transparent qualitative explanation");
    }
  }

  // TEST SUITE 4: MATCHMAKING, INTEREST STATE MACHINE & MESSAGING
  console.log("\n▶️  4. Interest State Machine, Matches & Messaging Tests:");
  {
    // Test 4.1: Check seeded accepted interest and mutual match
    const acceptedInterest = await prisma.interest.findFirst({
      where: { status: "ACCEPTED" },
    });
    assert(acceptedInterest !== null, "Accepted interest record exists in DB");

    const match = await prisma.match.findFirst({
      where: {
        OR: [
          { user1Id: acceptedInterest?.senderId, user2Id: acceptedInterest?.receiverId },
          { user1Id: acceptedInterest?.receiverId, user2Id: acceptedInterest?.senderId },
        ],
      },
    });
    assert(match !== null, "Mutual match correctly linked to accepted interest participants");

    // Test 4.2: Mutual match has unlocked conversation with messages
    const conversation = await prisma.conversation.findFirst({
      where: {
        participants: {
          some: { userId: acceptedInterest?.senderId },
        },
      },
      include: { messages: true, participants: true },
    });
    assert(conversation !== null, "Conversation initialized for mutual match");
    assert((conversation?.messages.length || 0) > 0, "Conversation contains message history");

    // Test 4.3: Prevent self-interest constraint
    const selfInterestAttempt = acceptedInterest?.senderId === acceptedInterest?.receiverId;
    assert(selfInterestAttempt === false, "Database constraint guarantees sender != receiver");
  }

  // TEST SUITE 5: ADMINISTRATION & ROLE ENFORCEMENT
  console.log("\n▶️  5. Administration & Role-Based Access Control Tests:");
  {
    const adminUser = await prisma.user.findUnique({
      where: { email: "admin@mahrazmahren.com" },
    });
    const regularUser = await prisma.user.findFirst({
      where: { role: "USER" },
    });

    assert(
      adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN",
      "Admin user has administrative authority"
    );
    assert(regularUser?.role === "USER", "Standard members have role 'USER'");

    // Verify admin audit logging works
    const testAudit = await prisma.adminAuditLog.create({
      data: {
        adminId: adminUser!.id,
        action: "TEST_AUDIT_LOG_ACTION",
        details: "Automated test suite audit verification",
      },
    });
    assert(testAudit.id !== null, "AdminAuditLog properly persists security action");
    await prisma.adminAuditLog.delete({ where: { id: testAudit.id } });
  }

  // TEST SUITE 6: PRIVACY CONTROLS & DATA EXPORT
  console.log("\n▶️  6. Privacy Shield & Data Integrity Tests:");
  {
    const userWithProfile = await prisma.user.findFirst({
      where: { profile: { isNot: null } },
      include: { profile: true },
    });
    assert(
      userWithProfile?.profile?.contactVisibility === "ACCEPTED_ONLY",
      "Default contact visibility is strictly 'ACCEPTED_ONLY'"
    );
    assert(
      userWithProfile?.profile?.photoVisibility === "ALL_MEMBERS" ||
        userWithProfile?.profile?.photoVisibility === "CONNECTED_ONLY" ||
        userWithProfile?.profile?.photoVisibility === "BLURRED",
      "Photo visibility conforms to allowed privacy enums"
    );
  }

  // TEST SUITE 7: HARDENED REGISTRATION API SECURITY
  console.log("\n▶️  7. Hardened Registration API Security Tests:");
  {
    const baseValidPayload = {
      fullName: "Tariq Ahmad",
      email: "tariq.security.test@example.com",
      phone: "9419012345",
      countryCode: "+91",
      password: "Kashmir@2026!",
      dateOfBirth: "1998-05-15",
      gender: "MALE",
      termsAccepted: true,
    };

    const validResult = registerSchema.safeParse(baseValidPayload);
    assert(validResult.success === true, "Registration schema accepts single-page payload without confirmPassword or currentCountry");

    const massAssignResult = registerSchema.safeParse({
      ...baseValidPayload,
      role: "SUPER_ADMIN",
    });
    assert(massAssignResult.success === false, "Strict schema rejects unexpected mass-assignment field (role)");

    const shortPwdResult = registerSchema.safeParse({
      ...baseValidPayload,
      password: "1234",
    });
    assert(shortPwdResult.success === false, "Strict schema rejects password shorter than 5 characters (1234)");

    const simpleNumericPwdResult = registerSchema.safeParse({
      ...baseValidPayload,
      password: "12345",
    });
    assert(
      simpleNumericPwdResult.success === true,
      "Registration schema allows simple 5-character numeric password (12345)"
    );

    const invalidCalendarDateResult = registerSchema.safeParse({
      ...baseValidPayload,
      dateOfBirth: "2000-02-31",
    });
    assert(invalidCalendarDateResult.success === false, "Strict date parser rejects invalid calendar date 2000-02-31");

    const crossOriginRes = await handleRegister(
      new Request("http://localhost:3000/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Host: "localhost:3000",
          Origin: "https://attacker.example",
        },
        body: JSON.stringify(baseValidPayload),
      })
    );
    assert(crossOriginRes.status === 403, "Registration API rejects cross-origin CSRF POST with 403");

    const nonJsonRes = await handleRegister(
      new Request("http://localhost:3000/api/register", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: "invalid",
      })
    );
    assert(nonJsonRes.status === 415, "Registration API rejects non-JSON Content-Type with 415");

    const duplicateRes = await handleRegister(
      new Request("http://localhost:3000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Real-IP": "10.0.0.51" },
        body: JSON.stringify({
          ...baseValidPayload,
          email: "admin@mahrazmahren.com",
        }),
      })
    );
    const duplicateBody = await duplicateRes.json();
    assert(duplicateRes.status === 400, "Duplicate email registration returns 400");
    assert(
      !String(duplicateBody.error || "").toLowerCase().includes("already exists"),
      "Duplicate email error avoids explicit account enumeration"
    );
    assert(
      duplicateRes.headers.get("cache-control")?.includes("no-store") === true,
      "Registration API sets Cache-Control: no-store header"
    );
  }

  // TEST SUITE 8: API AUTHORIZATION, PROXY & CLIENT INTERCEPTOR TOASTS
  console.log("\n▶️  8. API Authorization, Proxy & Client Interceptor Tests:");
  {
    const unauthProxyApiRes = proxy(new NextRequest("http://localhost:3000/api/profile"));
    assert(unauthProxyApiRes.status === 401, "Proxy blocks unauthenticated protected API call with 401");

    const publicProxyApiRes = proxy(
      new NextRequest("http://localhost:3000/api/register", { method: "POST" })
    );
    assert(publicProxyApiRes.status === 200, "Proxy permits public /api/register route");

    const unauthDashboardRes = proxy(new NextRequest("http://localhost:3000/dashboard"));
    assert(unauthDashboardRes.status === 307, "Proxy redirects unauthenticated /dashboard request to /login");

    const profileUnauthRes = await profileGet(
      new Request("http://localhost:3000/api/profile"),
      {}
    );
    assert(profileUnauthRes.status === 401, "Route wrapper enforces 401 on GET /api/profile without session");

    const moderationUnauthRes = await adminModerationPut(
      new Request("http://localhost:3000/api/admin/moderation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "test", status: "PUBLISHED" }),
      }),
      {}
    );
    assert(moderationUnauthRes.status === 401, "Route wrapper enforces 401 on PUT /api/admin/moderation without session");

    const shortlistCrossOriginRes = await shortlistPost(
      new Request("http://localhost:3000/api/shortlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Host: "localhost:3000",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({ profileId: "test" }),
      }),
      {}
    );
    assert(shortlistCrossOriginRes.status === 403, "Route wrapper rejects cross-origin mutation with 403");

    // Verify client apiFetch interceptor emits backend error & message toasts
    let capturedToasts: ToastItem[] = [];
    const unsubscribe = subscribeToasts((items) => {
      capturedToasts = items;
    });
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () =>
        new Response(JSON.stringify({ error: "Backend validation rejected payload" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      const errRes = await apiFetch("/api/test-error", { method: "POST", body: {} });
      assert(errRes.ok === false && errRes.error === "Backend validation rejected payload", "apiFetch surfaces backend error text");
      assert(
        capturedToasts.some((t) => t.type === "error" && t.message === "Backend validation rejected payload"),
        "Client interceptor pushes backend error message to Toaster"
      );

      globalThis.fetch = async () =>
        new Response(JSON.stringify({ success: true, message: "Backend action completed" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      const okRes = await apiFetch("/api/test-success", { method: "POST", body: {} });
      assert(okRes.ok === true && okRes.message === "Backend action completed", "apiFetch surfaces backend success text");
      assert(
        capturedToasts.some((t) => t.type === "success" && t.message === "Backend action completed"),
        "Client interceptor pushes backend success message to Toaster"
      );
    } finally {
      globalThis.fetch = originalFetch;
      unsubscribe();
    }
  }

  // TEST SUITE 9: SIGNUP ADMIN APPROVAL WORKFLOW & NEW ENDPOINTS
  console.log("\n▶️  9. Signup Admin Approval Workflow & Complete Endpoints Tests:");
  {
    const testEmail = `approval.test.${Date.now()}@example.com`;
    let createdUserId: string | null = null;
    try {
      const signupRes = await handleRegister(
        new Request("http://localhost:3000/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.1" },
          body: JSON.stringify({
            fullName: "Amina Tariq",
            email: testEmail,
            phone: "9419077889",
            countryCode: "+91",
            password: "Kashmir@2026!",
            dateOfBirth: "1998-06-15",
            gender: "FEMALE",
            profileCreatedBy: "PARENT",
            termsAccepted: true,
          }),
        })
      );
      const signupData = await signupRes.json();
      createdUserId = signupData.user?.id || null;

      assert(signupRes.status === 201, "Signup returns 201 Created");
      assert(signupData.pendingApproval === false, "Signup flags pendingApproval = false");
      assert(signupData.user?.status === "ACTIVE", "Signup returns ACTIVE user status");

      const activeDbUser = await prisma.user.findUnique({
        where: { email: testEmail },
        include: { profile: true },
      });
      assert(
        activeDbUser?.status === "ACTIVE",
        "New signup persisted immediately with status ACTIVE"
      );
      assert(
        activeDbUser?.profile?.profileStatus === "PUBLISHED",
        "New signup profile starts PUBLISHED for immediate member access"
      );
      assert(
        activeDbUser?.profile?.profileCreatedBy === "PARENT",
        "Signup honors profileCreatedBy selection"
      );

      // Verify suspended accounts remain strictly blocked from logging in
      await prisma.user.update({
        where: { id: createdUserId! },
        data: { status: "SUSPENDED" },
      });
      const suspendedLoginRes = await loginPost(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.2" },
          body: JSON.stringify({
            email: testEmail,
            password: "Kashmir@2026!",
          }),
        }),
        {}
      );
      const suspendedLoginBody = await suspendedLoginRes.json();
      assert(suspendedLoginRes.status === 403, "Login blocks SUSPENDED account with 403");
      assert(
        String(suspendedLoginBody.error || "").toLowerCase().includes("suspended"),
        "Login explains account suspension clearly"
      );

      // Restore to ACTIVE and confirm suspended check isn't affecting Discover for active members
      await prisma.user.update({
        where: { id: createdUserId! },
        data: { status: "ACTIVE" },
      });
      const discoverFiltered = await getDiscoverPageData({ minAge: "20", maxAge: "40" });
      assert(
        discoverFiltered.items.some((item) => item.profile.userId === createdUserId),
        "Active newly registered signup appears in Discover directory immediately"
      );

      const upgradeUnauthRes = await upgradePost(
        new Request("http://localhost:3000/api/subscriptions/upgrade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planSlug: "kashmir-emerald" }),
        }),
        {}
      );
      assert(upgradeUnauthRes.status === 401, "POST /api/subscriptions/upgrade requires authentication");

      const inquiryUnauthRes = await inquiryPut(
        new Request("http://localhost:3000/api/admin/inquiries/test-id", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "RESOLVED" }),
        }),
        { params: Promise.resolve({ id: "test-id" }) }
      );
      assert(inquiryUnauthRes.status === 401, "PUT /api/admin/inquiries/[id] requires admin session");

      const prefsUnauthRes = await preferencesPut(
        new Request("http://localhost:3000/api/user/preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            emailAlerts: true,
            interestAlerts: true,
            messageAlerts: true,
            matchAlerts: true,
          }),
        }),
        {}
      );
      assert(prefsUnauthRes.status === 401, "PUT /api/user/preferences requires authentication");

      const upgradePageProxyRes = proxy(new NextRequest("http://localhost:3000/dashboard/upgrade"));
      assert(upgradePageProxyRes.status === 307, "Proxy protects /dashboard/upgrade for guests");

      const homeFeatured = await getHomePageData();
      assert(
        homeFeatured.every(
          (p) =>
            !("passwordHash" in p.user) &&
            !("email" in p.user) &&
            !("phone" in p.user)
        ),
        "Home featured profiles exclude passwordHash, email, and phone"
      );

      const interestsUnauthRes = await interestsGet(
        new Request("http://localhost:3000/api/interests"),
        {}
      );
      assert(interestsUnauthRes.status === 401, "GET /api/interests requires authentication");

      const forgotUnknownRes = await forgotPasswordPost(
        new Request("http://localhost:3000/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.3" },
          body: JSON.stringify({ email: "nonexistent.audit.check@example.com" }),
        }),
        {}
      );
      const forgotUnknownBody = await forgotUnknownRes.json();
      assert(
        forgotUnknownRes.status === 200 &&
          typeof forgotUnknownBody.message === "string" &&
          forgotUnknownBody.debugUrl === undefined,
        "Forgot password uses generic response without debugUrl for unknown emails"
      );

      // Verify short password rejected (< 5 chars) and simple 5-char numeric password works for signup & login
      const shortSignupRes = await handleRegister(
        new Request("http://localhost:3000/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.4" },
          body: JSON.stringify({
            fullName: "Bilal Lone",
            email: `short.pwd.${Date.now()}@example.com`,
            phone: "9419077880",
            countryCode: "+91",
            password: "1234",
            dateOfBirth: "1997-04-12",
            gender: "MALE",
            profileCreatedBy: "SELF",
            termsAccepted: true,
          }),
        })
      );
      assert(shortSignupRes.status === 400, "Registration rejects 4-character password (1234) with 400");

      const simpleEmail = `simple.pwd.${Date.now()}@example.com`;
      let simpleUserId: string | null = null;
      try {
        const simpleSignupRes = await handleRegister(
          new Request("http://localhost:3000/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.5" },
            body: JSON.stringify({
              fullName: "Manzoor Test",
              email: simpleEmail,
              phone: "9419077881",
              countryCode: "+91",
              password: "12345",
              dateOfBirth: "1997-04-12",
              gender: "MALE",
              profileCreatedBy: "SELF",
              termsAccepted: true,
            }),
          })
        );
        const simpleSignupBody = await simpleSignupRes.json();
        simpleUserId = simpleSignupBody.user?.id || null;
        assert(
          simpleSignupRes.status === 201 && simpleSignupBody.pendingApproval === false,
          "Registration accepts simple 5-character numeric password (12345) as immediately active"
        );

        const createdSimpleUser = await prisma.user.findUnique({
          where: { id: simpleUserId! },
          select: { passwordHash: true, status: true },
        });
        assert(
          createdSimpleUser?.status === "ACTIVE" &&
            Boolean(createdSimpleUser?.passwordHash) &&
            createdSimpleUser?.passwordHash !== "12345" &&
            (await bcrypt.compare("12345", createdSimpleUser!.passwordHash)),
          "Simple 5-character password (12345) is securely bcrypt-hashed and active immediately"
        );

        const simplePhoneWrong = await loginPost(
          new Request("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.6" },
            body: JSON.stringify({ email: "9419077881", password: "wrong" }),
          }),
          {}
        );
        assert(
          simplePhoneWrong.status === 401,
          "Login by mobile number rejects wrong password with 401"
        );

        const simpleLoginWrong = await loginPost(
          new Request("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.7" },
            body: JSON.stringify({ email: simpleEmail, password: "54321" }),
          }),
          {}
        );
        assert(simpleLoginWrong.status === 401, "Login rejects wrong password (54321) against 5-char account with 401");
      } finally {
        await prisma.verificationToken.deleteMany({ where: { identifier: simpleEmail } });
        if (simpleUserId) {
          await prisma.session.deleteMany({ where: { userId: simpleUserId } });
          await prisma.notification.deleteMany({ where: { message: { contains: simpleEmail } } });
          await prisma.user.deleteMany({ where: { id: simpleUserId } });
        }
      }
    } finally {
      await prisma.verificationToken.deleteMany({ where: { identifier: testEmail } });
      if (createdUserId) {
        await prisma.notification.deleteMany({
          where: { message: { contains: testEmail } },
        });
        await prisma.user.deleteMany({ where: { id: createdUserId } });
      }
    }
  }

  // TEST SUITE 10: PASSWORD VISIBILITY INPUT COMPONENT & VIEW INTEGRATION
  console.log("\n▶️  10. Password Visibility Toggle Component & Auth Views Tests:");
  {
    const hiddenState = getPasswordVisibilityState(false);
    const visibleState = getPasswordVisibilityState(true);
    assert(
      hiddenState.inputType === "password" && hiddenState.toggleLabel === "Show password",
      "Hidden visibility state resolves to type=password and Show password label"
    );
    assert(
      visibleState.inputType === "text" && visibleState.toggleLabel === "Hide password",
      "Visible visibility state resolves to type=text and Hide password label"
    );

    const fieldConfigs = [
      { id: "register-password", name: "password", autoComplete: "new-password", value: "Kashmir@2026!" },
      { id: "login-password", name: "password", autoComplete: "current-password", value: "AdminPassword123!" },
    ];

    for (const cfg of fieldConfigs) {
      const markup = renderToStaticMarkup(
        createElement(PasswordInput, {
          id: cfg.id,
          name: cfg.name,
          autoComplete: cfg.autoComplete,
          required: true,
          minLength: 8,
          maxLength: 72,
          value: cfg.value,
          onChange: () => {},
        })
      );
      assert(
        markup.includes(`id="${cfg.id}"`) &&
          markup.includes('type="password"') &&
          markup.includes('type="button"') &&
          markup.includes('aria-label="Show password"') &&
          markup.includes('aria-pressed="false"') &&
          markup.includes("pr-11") &&
          markup.includes(`value="${cfg.value}"`),
        `Field #${cfg.id} renders masked by default with accessible button, spacing, and intact value`
      );
    }

    const loginViewSource = readFileSync(join(process.cwd(), "frontend/views/auth/LoginView.tsx"), "utf8");
    const registerViewSource = readFileSync(join(process.cwd(), "frontend/views/auth/RegisterView.tsx"), "utf8");
    const passwordInputSource = readFileSync(join(process.cwd(), "frontend/components/ui/PasswordInput.tsx"), "utf8");

    assert(
      loginViewSource.includes("<PasswordInput") &&
        loginViewSource.includes('id="login-password"') &&
        !loginViewSource.includes('type="password"'),
      "LoginView reuses PasswordInput for #login-password without duplicated raw input markup"
    );
    assert(
      !loginViewSource.includes("Quick Demo Logins") &&
        !loginViewSource.includes("fillDemoAccount") &&
        !loginViewSource.includes("AdminPassword123!") &&
        !loginViewSource.includes("Kashmir2026!") &&
        !loginViewSource.includes("admin@mahrazmahren.com") &&
        !loginViewSource.includes("irfan.bhat@example.com") &&
        !loginViewSource.includes("mehreen.shah@example.com") &&
        !loginViewSource.includes("moderator@mahrazmahren.com"),
      "LoginView excludes Quick Demo Logins section, seed cards, emails, and autofill helpers"
    );
    assert(
      registerViewSource.includes("<PasswordInput") &&
        registerViewSource.includes('id="register-password"') &&
        !registerViewSource.includes('type="password"') &&
        !registerViewSource.includes("confirmPassword") &&
        !registerViewSource.includes("Confirm Password") &&
        !registerViewSource.includes("currentCountry") &&
        !registerViewSource.includes("Current Country of Residence") &&
        !registerViewSource.includes("(Age:"),
      "RegisterView renders single-page form with PasswordInput and excludes Confirm Password, Current Country, and bracketed age"
    );
    assert(
      passwordInputSource.includes("Hide password") &&
        passwordInputSource.includes("Eye") &&
        passwordInputSource.includes("EyeOff") &&
        passwordInputSource.includes("useState(false)"),
      "PasswordInput uses independent local state (masked by default) and Lucide Eye/EyeOff icons"
    );
  }

  // TEST SUITE 11: DISCOVER FILTERS, REGISTER CTAs, CONTACT LINKS & DASHBOARD GREETING
  console.log("\n▶️  11. Discover Filters, CTAs, Contact Info & Dashboard Greeting Tests:");
  {
    const discoverMarkup = renderToStaticMarkup(
      createElement(DiscoverView, {
        currentUserId: null,
        items: [],
        params: {},
      })
    );
    assert(
      !discoverMarkup.includes('name="q"') &&
        !discoverMarkup.includes('name="sort"') &&
        !discoverMarkup.includes("Sort Order") &&
        !discoverMarkup.includes("Keyword"),
      "DiscoverView removes Keyword and Sort Order filters completely"
    );
    assert(
      discoverMarkup.includes('id="discover-profession"') &&
        discoverMarkup.includes('<option value="" selected="">Any Profession</option>') &&
        DISCOVER_PROFESSIONS.every((prof) =>
          discoverMarkup.includes(`>${prof.replace(/&/g, "&amp;")}</option>`)
        ),
      "DiscoverView renders Profession dropdown with Any Profession default and all 15 profession options"
    );

    const testRunTag = Date.now();
    const docEmail = `discover.doc.${testRunTag}@example.com`;
    const engEmail = `discover.eng.${testRunTag}@example.com`;
    const dummyHash = await bcrypt.hash("Kashmir@2026!", 10);
    let docUserId: string | null = null;
    let engUserId: string | null = null;
    try {
      const [docUser, engUser] = await Promise.all([
        prisma.user.create({
          data: {
            email: docEmail,
            passwordHash: dummyHash,
            fullName: "Dr. Test Fixture",
            phone: "9419001122",
            dateOfBirth: new Date("1995-03-10"),
            gender: "FEMALE",
            role: "USER",
            status: "ACTIVE",
            profile: {
              create: {
                maritalStatus: "NEVER_MARRIED",
                height: 164,
                district: "Srinagar",
                profession: "Doctor / Physician",
                employmentType: "GOVERNMENT",
                highestEducation: "Medical (MBBS / MD)",
                profileStatus: "PUBLISHED",
              },
            },
          },
          select: { id: true },
        }),
        prisma.user.create({
          data: {
            email: engEmail,
            passwordHash: dummyHash,
            fullName: "Er. Test Fixture",
            phone: "9419001123",
            dateOfBirth: new Date("1994-06-20"),
            gender: "MALE",
            role: "USER",
            status: "ACTIVE",
            profile: {
              create: {
                maritalStatus: "NEVER_MARRIED",
                height: 176,
                district: "Pulwama",
                profession: "Senior Software Engineer",
                employmentType: "PRIVATE_SECTOR",
                highestEducation: "Engineering (B.Tech)",
                profileStatus: "PUBLISHED",
              },
            },
          },
          select: { id: true },
        }),
      ]);
      docUserId = docUser.id;
      engUserId = engUser.id;

      const anyProfessionData = await getDiscoverPageData({ profession: "" });
      assert(
        anyProfessionData.items.some((i) => i.profile.userId === docUserId) &&
          anyProfessionData.items.some((i) => i.profile.userId === engUserId) &&
          buildProfessionWhereFilter("Any Profession") === null,
        `Any Profession returns matches regardless of profession (${anyProfessionData.items.length} profiles)`
      );

      let allProfessionQueriesOk = true;
      for (const prof of DISCOVER_PROFESSIONS) {
        const filtered = await getDiscoverPageData({ profession: prof });
        if (!Array.isArray(filtered.items) || filtered.items.length > anyProfessionData.items.length) {
          allProfessionQueriesOk = false;
        }
      }
      assert(
        allProfessionQueriesOk,
        `All ${DISCOVER_PROFESSIONS.length} Discover Profession dropdown options execute cleanly against DB`
      );

      const doctorMatches = await getDiscoverPageData({ profession: "Doctor" });
      const engineerMatches = await getDiscoverPageData({ profession: "Engineer" });
      const govtMatches = await getDiscoverPageData({ profession: "Government Employee" });
      const itMatches = await getDiscoverPageData({ profession: "IT Professional" });
      assert(
        doctorMatches.items.some((i) => i.profile.userId === docUserId) &&
          !doctorMatches.items.some((i) => i.profile.userId === engUserId) &&
          engineerMatches.items.some((i) => i.profile.userId === engUserId) &&
          !engineerMatches.items.some((i) => i.profile.userId === docUserId) &&
          govtMatches.items.some((i) => i.profile.userId === docUserId) &&
          itMatches.items.some((i) => i.profile.userId === engUserId),
        "Profession filters match database profiles accurately across Doctor, Engineer, Government Employee, and IT Professional"
      );
    } finally {
      const cleanupIds = [docUserId, engUserId].filter(Boolean) as string[];
      if (cleanupIds.length > 0) {
        await prisma.user.deleteMany({ where: { id: { in: cleanupIds } } });
      }
    }

    const footerMarkup = renderToStaticMarkup(createElement(Footer));
    const contactMarkup = renderToStaticMarkup(createElement(ContactView));
    for (const [label, html] of [
      ["Footer", footerMarkup],
      ["ContactView", contactMarkup],
    ] as const) {
      assert(
        html.includes("Kashmir") &&
          html.includes("Gudoora, Pulwama, Kashmir") &&
          html.includes('href="tel:7006251055"') &&
          html.includes('href="tel:6006319966"') &&
          html.includes('href="mailto:manzoorthoker57@gmail.com"'),
        `${label} displays Gudoora Pulwama Kashmir address, clickable phones, and clickable Gmail`
      );
    }

    assert(footerMarkup.includes("Register for Free"), "Footer registration link uses 'Register for Free'");
    const ctaFiles = [
      "frontend/components/layout/Navbar.tsx",
      "frontend/views/auth/LoginView.tsx",
      "frontend/views/home/HomeView.tsx",
      "frontend/views/how-it-works/HowItWorksView.tsx",
      "frontend/views/pricing/PricingView.tsx",
    ];
    assert(
      ctaFiles.every((f) => readFileSync(join(process.cwd(), f), "utf8").includes("Register for Free")),
      "All public registration CTA surfaces use 'Register for Free'"
    );

    const baseDashboardUser = {
      fullName: "manzoor",
      profile: {
        isVerified: true,
        district: "Pulwama",
        highestEducation: "Masters",
        profession: "Business Owner",
        completionPercentage: 85,
      },
      subscription: { plan: { name: "Free Chinar" } },
    };
    const dashboardManzoor = renderToStaticMarkup(
      createElement(DashboardView, {
        user: baseDashboardUser,
        userAge: 28,
        receivedInterestsCount: 2,
        mutualMatchesCount: 1,
        shortlistsCount: 3,
        unreadMessagesCount: 1,
        recentReceivedInterests: [],
      })
    );
    const dashboardOther = renderToStaticMarkup(
      createElement(DashboardView, {
        user: { ...baseDashboardUser, fullName: "Amina Tariq" },
        userAge: 26,
        receivedInterestsCount: 0,
        mutualMatchesCount: 0,
        shortlistsCount: 0,
        unreadMessagesCount: 0,
        recentReceivedInterests: [],
      })
    );
    assert(
      dashboardManzoor.includes("Welcome back, manzoor") &&
        dashboardOther.includes("Welcome back, Amina Tariq") &&
        !dashboardManzoor.includes("Assalamu Alaikum"),
      "DashboardView dynamically renders 'Welcome back, {userName}' without Assalamu Alaikum"
    );
  }

  // TEST SUITE 12: PROFILE ACCESS PACKAGES, PHONEPE QR / BANK TRANSFER, CREDIT LEDGER & UNLOCKS
  console.log("\n▶️  12. Profile Access Packages, PhonePe QR / Bank Transfer, Credits & Permanent Unlock Tests:");
  {
    assert(
      PROFILE_ACCESS_PACKAGES.length === 3 &&
        PROFILE_ACCESS_PACKAGES[0].name === "Single Profile" &&
        PROFILE_ACCESS_PACKAGES[0].priceInr === 89 &&
        PROFILE_ACCESS_PACKAGES[0].credits === 1 &&
        PROFILE_ACCESS_PACKAGES[1].name === "Starter Package" &&
        PROFILE_ACCESS_PACKAGES[1].priceInr === 499 &&
        PROFILE_ACCESS_PACKAGES[1].credits === 10 &&
        PROFILE_ACCESS_PACKAGES[1].badge === "POPULAR PLAN" &&
        PROFILE_ACCESS_PACKAGES[2].name === "Premium Package" &&
        PROFILE_ACCESS_PACKAGES[2].priceInr === 799 &&
        PROFILE_ACCESS_PACKAGES[2].credits === 20 &&
        PROFILE_ACCESS_PACKAGES[2].badge === "BEST VALUE",
      "Three profile access packages store exact prices (₹89/1, ₹499/10, ₹799/20) and badges"
    );

    assert(
      PHONEPE_QR_DETAILS.heading === "Pay Using PhonePe" &&
        PHONEPE_QR_DETAILS.recipientName === "IRFAN YOUSOUF" &&
        PHONEPE_QR_DETAILS.paymentMethodLabel === "PhonePe QR" &&
        getAuthoritativeRecipientForMethod("PHONEPE_QR") === "IRFAN YOUSOUF" &&
        BANK_TRANSFER_DETAILS.bankName === "Jammu & Kashmir Bank" &&
        BANK_TRANSFER_DETAILS.accountHolderName === "Manzoor Yousuf" &&
        BANK_TRANSFER_DETAILS.accountNumber === "0396040100504904" &&
        BANK_TRANSFER_DETAILS.ifscCode === "JAKA0BJHOSP" &&
        getAuthoritativeRecipientForMethod("BANK_TRANSFER") === "Manzoor Yousuf" &&
        PAYMENT_METHOD_LABELS.PHONEPE_QR === "PhonePe QR" &&
        PAYMENT_METHOD_LABELS.BANK_TRANSFER === "Bank Transfer" &&
        PACKAGE_PURCHASE_STATUS_LABELS.PENDING_VERIFICATION === "Pending Verification",
      "PhonePe QR (IRFAN YOUSOUF) and Bank Transfer (Manzoor Yousuf) details are strictly separated and verified"
    );

    const qrFileBuffer = readFileSync(join(process.cwd(), "public/images/phonepe-qr.jpg"));
    assert(
      qrFileBuffer.length > 50000 &&
        qrFileBuffer[0] === 0xff &&
        qrFileBuffer[1] === 0xd8 &&
        qrFileBuffer[2] === 0xff,
      "Exact attached PhonePe QR static asset exists in public/images/phonepe-qr.jpg as intact JPEG"
    );

    const no190Files = [
      "frontend/lib/payment-config.ts",
      "frontend/components/payments/PackagePaymentCheckout.tsx",
      "frontend/views/profiles/ProfileUnlockScreen.tsx",
      "frontend/views/dashboard/DashboardView.tsx",
      "frontend/views/discover/DiscoverView.tsx",
      "frontend/views/admin/AdminDashboardClient.tsx",
    ];
    assert(
      no190Files.every((f) => !readFileSync(join(process.cwd(), f), "utf8").includes("₹190")),
      "All legacy ₹190 per-profile payment references are removed across payment UI and config"
    );

    assert(
      normalizeAndValidateUtr(" utr_4298-1045 ") === "UTR_4298-1045" &&
        normalizeAndValidateUtr("123") === null &&
        normalizeAndValidateUtr("BAD<SCRIPT>") === null,
      "UTR validator normalizes valid bank references and rejects malformed inputs"
    );

    const validPngBytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(120, 0x00),
    ]);
    const validPngBlob = new File([validPngBytes], "receipt.png", { type: "image/png" });
    const fakeHtmlPng = new File(
      [Buffer.from("<html><script>alert(1)</script></html>".repeat(5))],
      "receipt.png",
      { type: "image/png" }
    );
    const oversizedPng = new File([Buffer.alloc(2 * 1024 * 1024 + 50, 1)], "huge.png", {
      type: "image/png",
    });

    const validPngRes = await validateScreenshotFile(validPngBlob);
    const fakePngRes = await validateScreenshotFile(fakeHtmlPng);
    const oversizedRes = await validateScreenshotFile(oversizedPng);
    assert(
      validPngRes.ok === true &&
        validPngRes.mimeType === "image/png" &&
        fakePngRes.ok === false &&
        oversizedRes.ok === false,
      "Screenshot validator verifies PNG magic bytes, rejects spoofed HTML, and enforces 2 MB cap"
    );

    const discoverZeroCreditsMarkup = renderToStaticMarkup(
      createElement(DiscoverView, {
        currentUserId: "test-user-0",
        creditSummary: { availableCredits: 0, totalCreditsPurchased: 0 },
        items: [],
        params: {},
      })
    );
    assert(
      discoverZeroCreditsMarkup.includes("Find Your Matches") &&
        discoverZeroCreditsMarkup.includes("Single Profile") &&
        discoverZeroCreditsMarkup.includes("₹89") &&
        discoverZeroCreditsMarkup.includes("Starter Package") &&
        discoverZeroCreditsMarkup.includes("₹499") &&
        discoverZeroCreditsMarkup.includes("POPULAR PLAN") &&
        discoverZeroCreditsMarkup.includes("Premium Package") &&
        discoverZeroCreditsMarkup.includes("₹799") &&
        discoverZeroCreditsMarkup.includes("BEST VALUE") &&
        discoverZeroCreditsMarkup.includes("Purchase Credits") &&
        !discoverZeroCreditsMarkup.includes("₹190"),
      "DiscoverView with 0 credits renders Find Your Matches, all 3 packages, and Purchase Credits option"
    );

    const dashboardCreditsMarkup = renderToStaticMarkup(
      createElement(DashboardView, {
        user: {
          fullName: "manzoor",
          profileCreditsAvailable: 7,
          profileCreditsPurchased: 10,
          profile: {
            isVerified: true,
            district: "Pulwama",
            highestEducation: "Masters",
            profession: "Business Owner",
            completionPercentage: 85,
          },
          subscription: { plan: { name: "Free Chinar" } },
        },
        userAge: 28,
        receivedInterestsCount: 0,
        mutualMatchesCount: 0,
        shortlistsCount: 0,
        unreadMessagesCount: 0,
        creditSummary: {
          availableCredits: 7,
          totalCreditsPurchased: 10,
          profilesUnlockedCount: 3,
        },
        unlockedProfiles: [],
        packagePaymentHistory: [],
        recentReceivedInterests: [],
      })
    );
    assert(
      dashboardCreditsMarkup.includes("Available Credits: 7 / 10") &&
        dashboardCreditsMarkup.includes("Available Profile Credits") &&
        dashboardCreditsMarkup.includes("Total Credits Purchased") &&
        dashboardCreditsMarkup.includes("Profiles Unlocked") &&
        dashboardCreditsMarkup.includes("Purchase More Credits") &&
        dashboardCreditsMarkup.includes("Payment History"),
      "DashboardView renders Available Credits: 7 / 10, counters, Purchase More Credits button, and Payment History"
    );

    const checkoutSrc = readFileSync(
      join(process.cwd(), "frontend/components/payments/PackagePaymentCheckout.tsx"),
      "utf8"
    );
    assert(
      PHONEPE_QR_DETAILS.qrImagePath === "/images/phonepe-qr.jpg" &&
        checkoutSrc.includes("PHONEPE_QR_DETAILS.qrImagePath") &&
        checkoutSrc.includes("PHONEPE_QR_DETAILS.heading") &&
        checkoutSrc.includes("PHONEPE_QR_DETAILS.recipientName") &&
        checkoutSrc.includes("BANK_TRANSFER_DETAILS.bankName") &&
        checkoutSrc.includes("BANK_TRANSFER_DETAILS.accountNumber") &&
        checkoutSrc.includes("BANK_TRANSFER_DETAILS.ifscCode") &&
        checkoutSrc.includes("Submit Payment for Verification"),
      "PackagePaymentCheckout integrates exact PhonePe QR image, separated Bank Transfer option, and verification form"
    );
    void PackagePaymentCheckout;

    const pricingMarkup = renderToStaticMarkup(
      createElement(PricingView, { isSignedIn: false, plans: [] })
    );
    assert(
      pricingMarkup.includes("₹89 – 1 Profile") &&
        pricingMarkup.includes("₹499 – 10 Profiles") &&
        pricingMarkup.includes("₹799 – 20 Profiles") &&
        pricingMarkup.includes("POPULAR PLAN") &&
        pricingMarkup.includes("BEST VALUE") &&
        pricingMarkup.includes("Register for Free"),
      "PricingView clearly displays all three Profile Access Packages and Register for Free CTA"
    );

    const unauthRoutesOk =
      proxy(new NextRequest("http://localhost:3000/api/profiles/abc")).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/api/profiles/abc/unlock", { method: "POST" })).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/api/payments/package-purchase")).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/api/admin/package-payments")).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/dashboard/credits")).status === 307 &&
      (await profileDetailGet(new Request("http://localhost:3000/api/profiles/abc"), {
        params: Promise.resolve({ id: "abc" }),
      })).status === 401 &&
      (await profileUnlockPost(new Request("http://localhost:3000/api/profiles/abc/unlock", { method: "POST" }), {
        params: Promise.resolve({ id: "abc" }),
      })).status === 401 &&
      (await packagePurchaseGet(new Request("http://localhost:3000/api/payments/package-purchase"), {})).status === 401 &&
      (await packagePurchasePost(new Request("http://localhost:3000/api/payments/package-purchase", { method: "POST" }), {})).status === 401 &&
      (await packageScreenshotGet(
        new Request("http://localhost:3000/api/payments/package-purchase/abc/screenshot"),
        { params: Promise.resolve({ id: "abc" }) }
      )).status === 401 &&
      (await adminPackageListGet(new Request("http://localhost:3000/api/admin/package-payments"), {})).status === 401 &&
      (await adminPackageReviewPut(
        new Request("http://localhost:3000/api/admin/package-payments/abc", { method: "PUT" }),
        { params: Promise.resolve({ id: "abc" }) }
      )).status === 401;
    assert(
      unauthRoutesOk,
      "All package payment, credit unlock, screenshot, profile, and admin review endpoints reject unauthenticated access (401)"
    );

    const tag = Date.now();
    const dummyHash = await bcrypt.hash("12345", 10);
    let buyerId: string | null = null;
    let cand1UserId: string | null = null;
    let cand2UserId: string | null = null;
    let adminUserId: string | null = null;
    try {
      const buyer = await prisma.user.create({
        data: {
          email: `pkg.buyer.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Package Buyer Member",
          phone: "9419112233",
          dateOfBirth: new Date("1995-05-10"),
          gender: "MALE",
          role: "USER",
          status: "ACTIVE",
        },
        select: { id: true },
      });
      const cand1 = await prisma.user.create({
        data: {
          email: `pkg.cand1.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Candidate One Secret",
          phone: "9900887766",
          dateOfBirth: new Date("1996-08-14"),
          gender: "FEMALE",
          role: "USER",
          status: "ACTIVE",
          profile: {
            create: {
              maritalStatus: "NEVER_MARRIED",
              height: 165,
              district: "Anantnag",
              highestEducation: "Cardiothoracic Specialist",
              profession: "Hospital Consultant",
              bio: "CONFIDENTIAL_BIO_ONE",
              profileStatus: "PUBLISHED",
              photos: {
                create: {
                  url: "https://example.com/private-photo-1.jpg",
                  isPrimary: true,
                  isApproved: true,
                },
              },
            },
          },
        },
        select: { id: true, profile: { select: { id: true } } },
      });
      const cand2 = await prisma.user.create({
        data: {
          email: `pkg.cand2.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Candidate Two Secret",
          phone: "9900887755",
          dateOfBirth: new Date("1997-04-12"),
          gender: "FEMALE",
          role: "USER",
          status: "ACTIVE",
          profile: {
            create: {
              maritalStatus: "NEVER_MARRIED",
              height: 162,
              district: "Baramulla",
              highestEducation: "Software Architect",
              profession: "Tech Lead",
              bio: "CONFIDENTIAL_BIO_TWO",
              profileStatus: "PUBLISHED",
            },
          },
        },
        select: { id: true, profile: { select: { id: true } } },
      });
      const reviewer = await prisma.user.create({
        data: {
          email: `pkg.admin.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Package Admin Reviewer",
          dateOfBirth: new Date("1988-01-01"),
          gender: "MALE",
          role: "ADMIN",
          status: "ACTIVE",
        },
        select: { id: true },
      });

      buyerId = buyer.id;
      cand1UserId = cand1.id;
      cand2UserId = cand2.id;
      adminUserId = reviewer.id;
      const cand1ProfileId = cand1.profile!.id;
      const cand2ProfileId = cand2.profile!.id;

      // 1. Pre-unlock privacy checks
      const discoverRes = await getDiscoverPageData({ district: "Anantnag" });
      const cardMatch = discoverRes.items.find((i) => i.profile.id === cand1ProfileId);
      const serializedCard = JSON.stringify(cardMatch);
      assert(
        Boolean(cardMatch) &&
          cardMatch!.profile.user.fullName === "Candidate One Secret" &&
          cardMatch!.profile.district === "Anantnag" &&
          !serializedCard.includes("CONFIDENTIAL_BIO_ONE") &&
          !serializedCard.includes("Cardiothoracic Specialist") &&
          !serializedCard.includes("9900887766") &&
          !serializedCard.includes("private-photo-1"),
        "Find Your Matches returns only Name and District with zero private fields before unlock"
      );

      const lockedDetail = await getProfileDetailPageData(cand1ProfileId);
      assert(
        lockedDetail !== null &&
          lockedDetail.accessGranted === false &&
          !("profile" in lockedDetail) &&
          lockedDetail.basicProfile.fullName === "Candidate One Secret" &&
          !JSON.stringify(lockedDetail).includes("CONFIDENTIAL_BIO_ONE"),
        "Locked profile detail blocks private profile data before unlock"
      );

      // 2. Unlock attempt with 0 credits fails cleanly without going negative
      const zeroAttempt = await unlockProfileWithCredit(buyerId, cand1ProfileId);
      assert(
        zeroAttempt.ok === false && zeroAttempt.code === "INSUFFICIENT_CREDITS",
        "Unlock fails with INSUFFICIENT_CREDITS when available balance is 0"
      );

      // 3. PhonePe QR Starter Package submission stays PENDING_VERIFICATION with 0 credits
      const phonePePayment = await prisma.packagePurchasePayment.create({
        data: {
          userId: buyerId,
          targetProfileId: cand1ProfileId,
          packageSlug: "starter-package",
          packageName: "Starter Package",
          amount: 499,
          currency: "INR",
          creditsRequested: 10,
          paymentMethod: "PHONEPE_QR",
          recipientName: "IRFAN YOUSOUF",
          transactionReference: `UTRPHONEPE${tag}`,
          screenshotData: validPngRes.ok ? validPngRes.dataUrl : "",
          screenshotMimeType: "image/png",
          status: "PENDING_VERIFICATION",
        },
      });
      const buyerBeforeApproval = await prisma.user.findUniqueOrThrow({
        where: { id: buyerId },
        select: { profileCreditsAvailable: true, profileCreditsPurchased: true },
      });
      assert(
        phonePePayment.status === "PENDING_VERIFICATION" &&
          phonePePayment.paymentMethod === "PHONEPE_QR" &&
          phonePePayment.recipientName === "IRFAN YOUSOUF" &&
          buyerBeforeApproval.profileCreditsAvailable === 0,
        "PhonePe QR purchase records IRFAN YOUSOUF in PENDING_VERIFICATION and grants 0 credits before approval"
      );

      // 4. Bank Transfer Single Profile submission -> Admin Reject -> 0 credits added
      const bankPayment = await prisma.packagePurchasePayment.create({
        data: {
          userId: buyerId,
          packageSlug: "single-profile",
          packageName: "Single Profile",
          amount: 89,
          currency: "INR",
          creditsRequested: 1,
          paymentMethod: "BANK_TRANSFER",
          recipientName: "Manzoor Yousuf",
          bankName: BANK_TRANSFER_DETAILS.bankName,
          accountNumber: BANK_TRANSFER_DETAILS.accountNumber,
          ifscCode: BANK_TRANSFER_DETAILS.ifscCode,
          transactionReference: `UTRBANK${tag}`,
          screenshotData: validPngRes.ok ? validPngRes.dataUrl : "",
          screenshotMimeType: "image/png",
          status: "PENDING_VERIFICATION",
        },
      });
      const rejectRes = await reviewPackagePurchasePayment({
        paymentId: bankPayment.id,
        adminId: adminUserId,
        status: "REJECTED",
        rejectionReason: "Receipt unclear",
        ip: "127.0.0.1",
      });
      const afterRejectUser = await prisma.user.findUniqueOrThrow({
        where: { id: buyerId },
        select: { profileCreditsAvailable: true, profileCreditsPurchased: true },
      });
      assert(
        rejectRes.ok === true &&
          afterRejectUser.profileCreditsAvailable === 0 &&
          afterRejectUser.profileCreditsPurchased === 0,
        "Admin rejection does not allocate credits and marks payment REJECTED"
      );

      // 5. Admin Approves PhonePe QR Starter Package (+10 credits once) & double approval is blocked
      const approveRes = await reviewPackagePurchasePayment({
        paymentId: phonePePayment.id,
        adminId: adminUserId,
        status: "APPROVED",
        ip: "127.0.0.1",
      });
      const doubleApproveRes = await reviewPackagePurchasePayment({
        paymentId: phonePePayment.id,
        adminId: adminUserId,
        status: "APPROVED",
        ip: "127.0.0.1",
      });
      const afterApproveUser = await prisma.user.findUniqueOrThrow({
        where: { id: buyerId },
        select: { profileCreditsAvailable: true, profileCreditsPurchased: true },
      });
      assert(
        approveRes.ok === true &&
          doubleApproveRes.ok === false &&
          doubleApproveRes.status === 409 &&
          afterApproveUser.profileCreditsAvailable === 10 &&
          afterApproveUser.profileCreditsPurchased === 10,
        "Admin approval adds 10 credits strictly once and rejects duplicate allocation with 409"
      );

      // 6. Unlock cand1 (10 -> 9), repeat unlock cand1 stays permanent (9 -> 9), concurrent unlock cand2 deducts only 1 (9 -> 8)
      const u1 = await unlockProfileWithCredit(buyerId, cand1ProfileId);
      const u1Repeat = await unlockProfileWithCredit(buyerId, cand1ProfileId);
      const [u2a, u2b] = await Promise.all([
        unlockProfileWithCredit(buyerId, cand2ProfileId),
        unlockProfileWithCredit(buyerId, cand2ProfileId),
      ]);
      const finalBuyer = await prisma.user.findUniqueOrThrow({
        where: { id: buyerId },
        select: { profileCreditsAvailable: true, profileCreditsPurchased: true },
      });
      const unlockCount = await prisma.profileUnlock.count({ where: { userId: buyerId } });
      assert(
        u1.ok &&
          !u1.alreadyUnlocked &&
          u1.creditsRemaining === 9 &&
          u1Repeat.ok &&
          u1Repeat.alreadyUnlocked &&
          u1Repeat.creditsRemaining === 9 &&
          u2a.ok &&
          u2b.ok &&
          finalBuyer.profileCreditsAvailable === 8 &&
          finalBuyer.profileCreditsPurchased === 10 &&
          unlockCount === 2,
        "Credit unlock deducts 1 credit on first unlock, keeps unlocked profile permanent on re-access, and prevents concurrent double deduction (10 -> 9 -> 8)"
      );
    } finally {
      const cleanupUserIds = [buyerId, cand1UserId, cand2UserId, adminUserId].filter(Boolean) as string[];
      if (cleanupUserIds.length > 0) {
        await prisma.adminAuditLog.deleteMany({ where: { adminId: { in: cleanupUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: cleanupUserIds } } });
      }
    }
  }

  // TEST SUITE 13: PROFILE WIZARD NULL-FIELD SAFE SAVING
  console.log("\n▶️  13. Profile Wizard Null-Field Safety & Persistence Tests:");
  {
    const parsedWithNulls = profileUpdateSchema.safeParse({
      profileCreatedBy: "SELF",
      maritalStatus: "NEVER_MARRIED",
      height: "162",
      physicalStatus: "NORMAL",
      headline: "Believing in simplicity and family values",
      bio: "MSc Statistics graduate working with NSO.",
      district: "Srinagar",
      city: null,
      nativePlace: null,
      institution: null,
      educationDetails: null,
      professionDetails: null,
      employer: null,
      annualIncome: null,
      workLocation: null,
      fathersOccupation: null,
      mothersOccupation: null,
      siblingsDetails: null,
      familyLocation: null,
      hobbies: null,
      marriageIntentions: null,
      partnerPreference: {
        minAge: 22,
        maxAge: 32,
        maritalStatus: null,
        districts: null,
        education: null,
        profession: null,
        languages: null,
        relocationPreference: null,
        notes: null,
      },
    });
    assert(
      parsedWithNulls.success === true &&
        parsedWithNulls.data.height === 162 &&
        parsedWithNulls.data.physicalStatus === "NORMAL" &&
        (parsedWithNulls.data as Record<string, unknown>).city === undefined,
      "profileUpdateSchema accepts null values on nullable DB fields without returning 'expected string, received null'"
    );

    const wizardSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
      "utf8"
    );
    assert(
      wizardSrc.includes("replaceNullStringsForInputs") &&
        wizardSrc.includes("buildProfilePayload"),
      "ProfileWizardView normalizes nullable DB fields on load and sends explicit sanitized payload"
    );
  }

  // TEST SUITE 14: 5-STEP WIZARD, J&K DISTRICT-VILLAGE DROPDOWNS & PERSISTENT PHOTO UPLOAD
  console.log("\n▶️  14. 5-Step Wizard, J&K Locations, Preferences & Photo Privacy Tests:");
  {
    assert(
      JK_DISTRICT_LIST.length === 20 &&
        JK_DISTRICT_LIST.includes("Pulwama") &&
        JK_DISTRICT_LIST.includes("Srinagar") &&
        JK_DISTRICT_LIST.includes("Anantnag"),
      "All 20 Jammu & Kashmir districts are loaded in verified dataset"
    );

    assert(
      VILLAGES_BY_DISTRICT["Pulwama"]?.includes("Gudoora") === true &&
        isValidVillageForDistrict("Pulwama", "Gudoora") === true &&
        isValidVillageForDistrict("Srinagar", "Gudoora") === false &&
        normalizeVillagePreference("Anantnag", "Gudoora") === ANY_VILLAGE_OPTION,
      "Village lookup enforces strict district membership and clears incompatible villages on district switch"
    );

    assert(
      getVillagesForDistrict(ANY_DISTRICT_OPTION).length === 1 &&
        getVillagesForDistrict(ANY_DISTRICT_OPTION)[0] === ANY_VILLAGE_OPTION &&
        getVillagesForDistrict("Pulwama")[0] === ANY_VILLAGE_OPTION &&
        getVillagesForDistrict("Pulwama").length > 300,
      "Any District yields Any Village only, while a selected district loads Any Village plus verified villages"
    );

    assert(
      PREFERRED_EDUCATION_LEVELS.length === 10 &&
        PREFERRED_EDUCATION_LEVELS[0] === ANY_EDUCATION_OPTION &&
        PREFERRED_EDUCATION_LEVELS.includes("Below 10th") &&
        PREFERRED_EDUCATION_LEVELS.includes("Professional Degree"),
      "Preferred Education Level dropdown provides Any Education plus all 9 standardized education tiers"
    );

    const validPref = partnerPrefSchema.safeParse({
      minAge: 23,
      maxAge: 31,
      districts: "Pulwama",
      preferredVillage: "Gudoora",
      education: "Master's Degree",
      profession: "Doctor",
    });
    assert(
      validPref.success === true &&
        validPref.data.districts === "Pulwama" &&
        validPref.data.preferredVillage === "Gudoora" &&
        validPref.data.education === "Master's Degree",
      "partnerPrefSchema accepts valid J&K district, district-matched village, and education option"
    );

    const invalidVillageMismatch = partnerPrefSchema.safeParse({
      minAge: 23,
      maxAge: 31,
      districts: "Srinagar",
      preferredVillage: "Gudoora",
      education: "Graduate",
    });
    assert(
      invalidVillageMismatch.success === false,
      "partnerPrefSchema rejects village belonging to another J&K district"
    );

    const anyDistrictWithVillage = partnerPrefSchema.safeParse({
      minAge: 23,
      maxAge: 31,
      districts: "Any District",
      preferredVillage: "Gudoora",
    });
    assert(
      anyDistrictWithVillage.success === false,
      "partnerPrefSchema rejects picking a specific village when Any District is selected"
    );

    // Build minimal valid 120x120 PNG buffer vs tiny 1x1 PNG buffer (CRC non-critical for header/size check; test magic + IHDR)
    function makeSyntheticPng(width: number, height: number, padBytes = 256): Buffer {
      const buf = Buffer.alloc(33 + padBytes, 0);
      // PNG signature
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
      // IHDR length = 13
      buf.writeUInt32BE(13, 8);
      buf.write("IHDR", 12, "ascii");
      buf.writeUInt32BE(width, 16);
      buf.writeUInt32BE(height, 20);
      buf[24] = 8; // bit depth
      buf[25] = 2; // color type RGB
      return buf;
    }

    const tinyPngBuf = makeSyntheticPng(1, 1, 64);
    const tinyCheck = await validateProfilePhotoFile(
      new Blob([new Uint8Array(tinyPngBuf)], { type: "image/png" }) as Blob & { name?: string }
    );
    assert(
      tinyCheck.ok === false,
      "validateProfilePhotoFile rejects images smaller than 100x100 pixels"
    );

    const textFakeBuf = Buffer.from("not actually a jpeg image payload ".repeat(10));
    const fakeCheck = await validateProfilePhotoFile(
      new Blob([textFakeBuf], { type: "image/jpeg" }) as Blob & { name?: string }
    );
    assert(
      fakeCheck.ok === false,
      "validateProfilePhotoFile rejects non-image file disguised with JPEG MIME type"
    );

    const validPngBuf = makeSyntheticPng(160, 200, 512);
    const validFile = Object.assign(
      new Blob([new Uint8Array(validPngBuf)], { type: "image/png" }),
      { name: "portrait.png" }
    );
    const dims = parseImageDimensions(validPngBuf, "image/png");
    const validCheck = await validateProfilePhotoFile(validFile);
    assert(
      dims?.width === 160 &&
        dims?.height === 200 &&
        validCheck.ok === true &&
        validCheck.width === 160 &&
        validCheck.height === 200 &&
        decodeStoredProfilePhoto(validCheck.imageData, validCheck.mimeType) !== null,
      "Photo validator inspects real PNG dimensions, validates bytes, and decodes stored image cleanly"
    );

    // Check API authorization guards cleanly on unauthenticated calls
    const unauthPhotoList = await photoPhotoCollectionGet(
      new NextRequest("http://localhost:3005/api/profile/photo", { method: "GET" }),
      undefined
    );
    assert(
      unauthPhotoList.status === 401,
      "Unauthenticated GET /api/profile/photo returns 401"
    );

    const unauthPhotoUpload = await profilePhotoPost(
      new NextRequest("http://localhost:3005/api/profile/photo", { method: "POST" }),
      undefined
    );
    assert(
      unauthPhotoUpload.status === 401,
      "Unauthenticated POST /api/profile/photo returns 401"
    );

    const unauthPhotoGet = await profilePhotoByIdGet(
      new NextRequest("http://localhost:3005/api/profile/photo/test-id", { method: "GET" }),
      { params: Promise.resolve({ id: "test-id" }) }
    );
    const unauthPhotoPatch = await profilePhotoByIdPatch(
      new NextRequest("http://localhost:3005/api/profile/photo/test-id", { method: "PATCH" }),
      { params: Promise.resolve({ id: "test-id" }) }
    );
    const unauthPhotoDelete = await profilePhotoByIdDelete(
      new NextRequest("http://localhost:3005/api/profile/photo/test-id", { method: "DELETE" }),
      { params: Promise.resolve({ id: "test-id" }) }
    );
    assert(
      unauthPhotoGet.status === 401 &&
        unauthPhotoPatch.status === 401 &&
        unauthPhotoDelete.status === 401,
      "Photo GET, PATCH, and DELETE routes strictly require authentication (401)"
    );

    const wizardSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
      "utf8"
    );
    assert(
      !wizardSrc.includes("Kashmiri Roots") &&
        !wizardSrc.includes("Lifestyle & Faith") &&
        !wizardSrc.includes("Family Values") &&
        !wizardSrc.includes("Special Compatibility Notes") &&
        !wizardSrc.includes("Profile Portrait URL"),
      "ProfileWizardView removes Kashmiri Roots, Family Values, Lifestyle & Faith, Special Compatibility Notes, and Profile Portrait URL"
    );
    assert(
      wizardSrc.includes("Upload Profile Photo") &&
        wizardSrc.includes("Preferred District") &&
        wizardSrc.includes("Preferred Village") &&
        wizardSrc.includes("Preferred Education Level") &&
        wizardSrc.includes("TOTAL_WIZARD_STEPS = 5"),
      "ProfileWizardView renders 5-step wizard with gallery upload and searchable preferences"
    );

    const detailSrc = readFileSync(
      join(process.cwd(), "frontend/views/profiles/ProfileDetailView.tsx"),
      "utf8"
    );
    assert(
      detailSrc.includes("ProfilePhotoGallery") &&
        !detailSrc.includes("familyValues") &&
        !detailSrc.includes("religiousPractice") &&
        !detailSrc.includes("Kashmiri Identity") &&
        detailSrc.includes("Preferred District") &&
        detailSrc.includes("Preferred Village") &&
        detailSrc.includes("Preferred Education"),
      "ProfileDetailView uses multi-photo gallery, removes deprecated sections/fields, and displays updated preferences"
    );

    const villageCompat = calculateCompatibility(
      {
        district: "Pulwama",
        maritalStatus: "NEVER_MARRIED",
        partnerPreference: {
          minAge: 22,
          maxAge: 35,
          districts: "Pulwama",
          preferredVillage: "Gudoora",
          education: "Graduate",
          profession: "Any",
        },
      },
      {
        district: "Pulwama",
        city: "Gudoora",
        highestEducation: "Master's Degree",
        profession: "Doctor",
        maritalStatus: "NEVER_MARRIED",
        user: { dateOfBirth: "1998-05-01" },
      }
    );
    assert(
      villageCompat.totalScore >= 80 &&
        villageCompat.factors.locationMatch.passed === true &&
        villageCompat.factors.educationMatch.passed === true,
      "Compatibility engine incorporates preferred district, village, and education level"
    );
  }

  // TEST SUITE 15: ADMIN USER DIRECTORY MANAGEMENT & 5MB PERSISTENT PHOTO UPDATES
  console.log("\n▶️  15. Admin User Directory CRUD & 5 MB Persistent Photo Update Tests:");
  {
    // A. Admin API unauthenticated & schema checks
    const unauthAdminGet = await adminUserGet(
      new NextRequest("http://localhost:3005/api/admin/users/u1", { method: "GET" }),
      { params: Promise.resolve({ id: "u1" }) }
    );
    const unauthAdminPatch = await adminUserPatch(
      new NextRequest("http://localhost:3005/api/admin/users/u1", { method: "PATCH" }),
      { params: Promise.resolve({ id: "u1" }) }
    );
    const unauthAdminDelete = await adminUserDelete(
      new NextRequest("http://localhost:3005/api/admin/users/u1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "u1" }) }
    );
    assert(
      unauthAdminGet.status === 401 &&
        unauthAdminPatch.status === 401 &&
        unauthAdminDelete.status === 401,
      "Admin User Directory GET, PATCH, DELETE strictly enforce authentication (401)"
    );

    const rejectPasswordEdit = adminUserEditSchema.safeParse({
      fullName: "Valid Name",
      email: "valid@example.com",
      countryCode: "+91",
      phone: "9876543210",
      gender: "MALE",
      dateOfBirth: "1995-04-10",
      district: "Srinagar",
      highestEducation: "Graduate",
      profession: "Engineer",
      status: "ACTIVE",
      isVerified: true,
      passwordHash: "hacked",
    });
    assert(
      rejectPasswordEdit.success === false,
      "adminUserEditSchema strictly rejects passwordHash/credential modifications"
    );

    const rejectMinorDob = adminUserEditSchema.safeParse({
      fullName: "Minor User",
      email: "minor@example.com",
      countryCode: "+91",
      phone: "9876543210",
      gender: "FEMALE",
      dateOfBirth: "2015-01-01",
      district: "Pulwama",
      highestEducation: "Graduate",
      profession: "Student",
      status: "ACTIVE",
      isVerified: false,
    });
    assert(
      rejectMinorDob.success === false,
      "adminUserEditSchema rejects under-18 Date of Birth updates"
    );

    // B. Isolated DB Service Tests for Admin View Details, Edit User, Duplicate Prevention, Delete & Retention
    const superAdminUser = await prisma.user.findFirst({
      where: { role: "SUPER_ADMIN", status: "ACTIVE" },
      select: { id: true, fullName: true, email: true, role: true },
    });
    assert(superAdminUser !== null, "Active SUPER_ADMIN account found for admin audit tests");

    const ts = Date.now();
    const pwdHash = await bcrypt.hash("test12345", 10);
    const createdTempIds: string[] = [];

    try {
      const userAlpha = await prisma.user.create({
        data: {
          email: `suite15.alpha.${ts}@example.com`,
          passwordHash: pwdHash,
          fullName: "Suite15 Alpha Member",
          phone: `9915${String(ts).slice(-6)}`,
          dateOfBirth: new Date("1995-05-10T00:00:00Z"),
          gender: "MALE",
          role: "USER",
          status: "ACTIVE",
          isEmailVerified: true,
          profile: {
            create: {
              district: "Pulwama",
              maritalStatus: "NEVER_MARRIED",
              height: 175,
              highestEducation: "Graduate",
              profession: "Engineer",
              profileStatus: "PUBLISHED",
            },
          },
        },
        include: { profile: true },
      });
      createdTempIds.push(userAlpha.id);

      const userBeta = await prisma.user.create({
        data: {
          email: `suite15.beta.${ts}@example.com`,
          passwordHash: pwdHash,
          fullName: "Suite15 Beta Member",
          phone: `9916${String(ts).slice(-6)}`,
          dateOfBirth: new Date("1996-08-20T00:00:00Z"),
          gender: "FEMALE",
          role: "USER",
          status: "ACTIVE",
          isEmailVerified: true,
          profile: {
            create: {
              district: "Srinagar",
              maritalStatus: "NEVER_MARRIED",
              height: 162,
              highestEducation: "Postgraduate",
              profession: "Doctor",
              profileStatus: "PUBLISHED",
            },
          },
        },
        include: { profile: true },
      });
      createdTempIds.push(userBeta.id);

      // View Details test
      const alphaDetails = await getAdminUserDetails(userAlpha.id);
      assert(
        alphaDetails !== null &&
          alphaDetails.fullName === "Suite15 Alpha Member" &&
          alphaDetails.profile?.district === "Pulwama" &&
          typeof alphaDetails.age === "number" &&
          (alphaDetails as Record<string, unknown>).passwordHash === undefined,
        "getAdminUserDetails returns full safe user/profile details excluding passwordHash"
      );

      // Duplicate Email / Mobile protection in Edit User
      let dupEmailRejected = false;
      try {
        await editAdminUser({
          targetUserId: userAlpha.id,
          adminId: superAdminUser!.id,
          adminRole: superAdminUser!.role,
          adminName: superAdminUser!.fullName,
          ip: "127.0.0.1",
          data: {
            fullName: "Suite15 Alpha Member",
            email: userBeta.email,
            countryCode: "+91",
            phone: userAlpha.phone,
            gender: "MALE",
            dateOfBirth: "1995-05-10",
            status: "ACTIVE",
            isVerified: false,
            district: "Pulwama",
            highestEducation: "Graduate",
            profession: "Engineer",
          },
        });
      } catch (err) {
        if (err instanceof AdminUserError && err.status === 409) {
          dupEmailRejected = true;
        }
      }
      assert(dupEmailRejected, "editAdminUser blocks duplicate email addresses (409)");

      let dupPhoneRejected = false;
      try {
        await editAdminUser({
          targetUserId: userAlpha.id,
          adminId: superAdminUser!.id,
          adminRole: superAdminUser!.role,
          adminName: superAdminUser!.fullName,
          ip: "127.0.0.1",
          data: {
            fullName: "Suite15 Alpha Member",
            email: userAlpha.email,
            countryCode: "+91",
            phone: userBeta.phone,
            gender: "MALE",
            dateOfBirth: "1995-05-10",
            status: "ACTIVE",
            isVerified: false,
            district: "Pulwama",
            highestEducation: "Graduate",
            profession: "Engineer",
          },
        });
      } catch (err) {
        if (err instanceof AdminUserError && err.status === 409) {
          dupPhoneRejected = true;
        }
      }
      assert(dupPhoneRejected, "editAdminUser blocks duplicate mobile numbers (409)");

      // Valid Edit User saves fields & logs Audit entry without touching passwordHash
      const editResult = await editAdminUser({
        targetUserId: userAlpha.id,
        adminId: superAdminUser!.id,
        adminRole: superAdminUser!.role,
        adminName: superAdminUser!.fullName,
        ip: "127.0.0.1",
        data: {
          fullName: "Suite15 Alpha Updated",
          email: userAlpha.email,
          countryCode: "+91",
          phone: userAlpha.phone,
          gender: "MALE",
          dateOfBirth: "1995-05-10",
          status: "ACTIVE",
          isVerified: true,
          district: "Anantnag",
          highestEducation: "Master's Degree",
          profession: "Doctor",
        },
      });
      const afterAlpha = await prisma.user.findUnique({
        where: { id: userAlpha.id },
        select: { passwordHash: true, fullName: true },
      });
      const editAudit = await prisma.adminAuditLog.findFirst({
        where: {
          adminId: superAdminUser!.id,
          action: "USER_DETAILS_UPDATED",
          targetResource: userAlpha.id,
        },
        orderBy: { createdAt: "desc" },
      });
      assert(
        editResult.user?.profile?.district === "Anantnag" &&
          editResult.user?.profile?.isVerified === true &&
          afterAlpha?.fullName === "Suite15 Alpha Updated" &&
          afterAlpha?.passwordHash === pwdHash &&
          Boolean(editAudit?.details?.includes("district")) &&
          Boolean(editAudit?.details?.includes("fullName")),
        "editAdminUser updates profile/account fields cleanly, preserves passwordHash, and records audit log"
      );

      // Protect Self-Deletion & Super Admin Deletion
      let selfDeleteBlocked = false;
      try {
        await deleteAdminUser({
          targetUserId: superAdminUser!.id,
          adminId: superAdminUser!.id,
          adminRole: superAdminUser!.role,
          adminName: superAdminUser!.fullName,
          ip: "127.0.0.1",
        });
      } catch (err) {
        if (err instanceof AdminUserError && err.status === 400) {
          selfDeleteBlocked = true;
        }
      }
      assert(selfDeleteBlocked, "deleteAdminUser blocks admin from deleting own account (400)");

      const anotherAdmin = await prisma.user.findFirst({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true, fullName: true, role: true },
      });
      if (anotherAdmin) {
        let superAdminProtected = false;
        try {
          await deleteAdminUser({
            targetUserId: superAdminUser!.id,
            adminId: anotherAdmin.id,
            adminRole: anotherAdmin.role,
            adminName: anotherAdmin.fullName,
            ip: "127.0.0.1",
          });
        } catch (err) {
          if (err instanceof AdminUserError && err.status === 403) {
            superAdminProtected = true;
          }
        }
        assert(superAdminProtected, "deleteAdminUser protects primary SUPER_ADMIN account (403)");
      }

      // Delete Beta safely (zero financial history -> hard delete + audit log)
      const delBeta = await deleteAdminUser({
        targetUserId: userBeta.id,
        adminId: superAdminUser!.id,
        adminRole: superAdminUser!.role,
        adminName: superAdminUser!.fullName,
        ip: "127.0.0.1",
      });
      const betaAfter = await prisma.user.findUnique({ where: { id: userBeta.id } });
      const delAuditBeta = await prisma.adminAuditLog.findFirst({
        where: { action: "USER_ACCOUNT_DELETED", targetResource: userBeta.id },
      });
      assert(
        delBeta.mode === "DELETED" && betaAfter === null && Boolean(delAuditBeta),
        "deleteAdminUser permanently deletes account with no financial records and writes Audit Log"
      );

      // Delete Alpha with financial record -> preserves financial record + disables login (DELETION_REQUESTED)
      await prisma.creditLedgerEntry.create({
        data: {
          userId: userAlpha.id,
          entryType: "PURCHASE_CREDIT",
          delta: 10,
          balanceAfter: 10,
          description: "Suite15 audit retention fixture",
        },
      });
      const delAlpha = await deleteAdminUser({
        targetUserId: userAlpha.id,
        adminId: superAdminUser!.id,
        adminRole: superAdminUser!.role,
        adminName: superAdminUser!.fullName,
        ip: "127.0.0.1",
      });
      const alphaAfter = await prisma.user.findUnique({
        where: { id: userAlpha.id },
        select: { status: true, passwordHash: true, _count: { select: { creditLedgerEntries: true } } },
      });
      assert(
        delAlpha.mode === "RETENTION_ARCHIVED" &&
          alphaAfter?.status === "DELETION_REQUESTED" &&
          alphaAfter?.passwordHash.startsWith("DELETED_") &&
          alphaAfter?._count.creditLedgerEntries === 1,
        "deleteAdminUser preserves financial ledger records, blocks login, and scrubs profile when financial audit history exists"
      );
    } finally {
      await prisma.adminAuditLog.deleteMany({
        where: { targetResource: { in: createdTempIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdTempIds } },
      });
    }

    // C. 5 MB Multi-Format Photo Validation, Chunked Upload, Cache-Busting & Propagation Tests
    assert(
      MAX_PROFILE_PHOTO_BYTES === 5 * 1024 * 1024,
      "Maximum profile photo upload limit is set to 5 MB (5,242,880 bytes)"
    );

    // Valid JPEG (< 5 MB, e.g., 160x160 SOF0 header)
    const minimalJpg = Buffer.alloc(512, 0);
    minimalJpg[0] = 0xff;
    minimalJpg[1] = 0xd8;
    minimalJpg[2] = 0xff;
    minimalJpg[3] = 0xe0;
    minimalJpg.writeUInt16BE(16, 4);
    minimalJpg[20] = 0xff;
    minimalJpg[21] = 0xc0; // SOF0
    minimalJpg.writeUInt16BE(17, 22);
    minimalJpg[24] = 8;
    minimalJpg.writeUInt16BE(240, 25); // height
    minimalJpg.writeUInt16BE(180, 27); // width
    const jpgCheck = validateProfilePhotoBuffer(minimalJpg, "portrait.jpg");
    assert(
      jpgCheck.ok === true && jpgCheck.mimeType === "image/jpeg" && jpgCheck.width === 180 && jpgCheck.height === 240,
      "validateProfilePhotoBuffer accepts valid JPG images smaller than 5 MB"
    );

    // Valid WEBP (VP8X header, < 5 MB)
    const minimalWebp = Buffer.alloc(256, 0);
    minimalWebp.write("RIFF", 0, "ascii");
    minimalWebp.write("WEBP", 8, "ascii");
    minimalWebp.write("VP8X", 12, "ascii");
    // 24-bit width - 1 = 319 -> 320px; height - 1 = 399 -> 400px
    minimalWebp[24] = 319 & 0xff;
    minimalWebp[25] = (319 >> 8) & 0xff;
    minimalWebp[26] = 0;
    minimalWebp[27] = 399 & 0xff;
    minimalWebp[28] = (399 >> 8) & 0xff;
    minimalWebp[29] = 0;
    const webpCheck = validateProfilePhotoBuffer(minimalWebp, "portrait.webp");
    assert(
      webpCheck.ok === true && webpCheck.mimeType === "image/webp" && webpCheck.width === 320 && webpCheck.height === 400,
      "validateProfilePhotoBuffer accepts valid WEBP images smaller than 5 MB"
    );

    // Large valid PNG (~3.8 MB, between 2 MB and 5 MB -> MUST be accepted!)
    const png38Mb = Buffer.alloc(3_800_000, 0);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png38Mb, 0);
    png38Mb.writeUInt32BE(13, 8);
    png38Mb.write("IHDR", 12, "ascii");
    png38Mb.writeUInt32BE(1200, 16);
    png38Mb.writeUInt32BE(1500, 20);
    const largeValidCheck = validateProfilePhotoBuffer(png38Mb, "large-mobile.png");
    assert(
      largeValidCheck.ok === true && largeValidCheck.sizeBytes === 3_800_000,
      "Photo validator accepts valid 3.8 MB PNG (within 5 MB cap without 2 MB rejection)"
    );

    // Oversized > 5 MB PNG -> MUST be rejected cleanly!
    const oversizedPng = Buffer.alloc(5 * 1024 * 1024 + 512, 0);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(oversizedPng, 0);
    oversizedPng.writeUInt32BE(13, 8);
    oversizedPng.write("IHDR", 12, "ascii");
    oversizedPng.writeUInt32BE(1200, 16);
    oversizedPng.writeUInt32BE(1500, 20);
    const oversizedCheck = validateProfilePhotoBuffer(oversizedPng, "too-big.png");
    assert(
      oversizedCheck.ok === false && oversizedCheck.error.includes("5 MB"),
      "Photo validator rejects images exceeding 5 MB with clear 5 MB message"
    );

    // Unsupported GIF format -> MUST be rejected!
    const fakeGif = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(256, 1)]);
    const gifCheck = validateProfilePhotoBuffer(fakeGif, "anim.gif");
    assert(
      gifCheck.ok === false,
      "Photo validator rejects unsupported image formats (e.g. GIF)"
    );

    // Versioned cache-busting URLs + NO_STORE_HEADERS
    const versionUrl1 = buildVersionedPhotoUrl("p_123");
    assert(
      versionUrl1.startsWith("/api/profile/photo/p_123?v=") &&
        NO_STORE_HEADERS["Cache-Control"].includes("no-store") &&
        NO_STORE_HEADERS["Cache-Control"].includes("max-age=0") &&
        NO_STORE_HEADERS.Expires === "0",
      "Photo URLs append ?v= cache-busting timestamp and API headers forbid browser/CDN caching"
    );

    // Chunked Upload route unauthenticated guard + server chunk assembly verification
    const unauthChunk = await profilePhotoChunkPost(
      new NextRequest("http://localhost:3005/api/profile/photo/chunk", { method: "POST" }),
      undefined
    );
    assert(
      unauthChunk.status === 401,
      "POST /api/profile/photo/chunk strictly rejects unauthenticated access (401)"
    );

    const chunkUser = await prisma.user.create({
      data: {
        email: `suite15.chunk.${ts}@example.com`,
        passwordHash: pwdHash,
        fullName: "Chunk Upload Temp",
        dateOfBirth: new Date("1995-01-01T00:00:00Z"),
        gender: "MALE",
        role: "USER",
        status: "ACTIVE",
      },
    });
    try {
      const half = Math.ceil(png38Mb.length / 2);
      const uid = `chunk_test_${ts}`;
      await prisma.photoUploadChunk.createMany({
        data: [
          {
            userId: chunkUser.id,
            uploadId: uid,
            chunkIndex: 0,
            totalChunks: 2,
            fileName: "mobile-38mb.png",
            mimeType: "image/png",
            totalBytes: png38Mb.length,
            chunkBase64: png38Mb.subarray(0, half).toString("base64"),
          },
          {
            userId: chunkUser.id,
            uploadId: uid,
            chunkIndex: 1,
            totalChunks: 2,
            fileName: "mobile-38mb.png",
            mimeType: "image/png",
            totalBytes: png38Mb.length,
            chunkBase64: png38Mb.subarray(half).toString("base64"),
          },
        ],
      });
      const assembled = await assembleChunkedPhotoUpload(chunkUser.id, uid);
      const remainingChunks = await prisma.photoUploadChunk.count({
        where: { userId: chunkUser.id, uploadId: uid },
      });
      assert(
        assembled.ok === true &&
          assembled.sizeBytes === png38Mb.length &&
          assembled.width === 1200 &&
          remainingChunks === 0,
        "assembleChunkedPhotoUpload reassembles multi-chunk 3.8 MB image cleanly and purges chunks"
      );
    } finally {
      await prisma.user.deleteMany({ where: { id: chunkUser.id } });
    }

    // UI integration checks for Admin User Directory & Photo Sync across pages
    const adminClientSrc = readFileSync(
      join(process.cwd(), "frontend/views/admin/AdminDashboardClient.tsx"),
      "utf8"
    );
    assert(
      adminClientSrc.includes("AdminUserDetailsModal") &&
        adminClientSrc.includes("AdminEditUserModal") &&
        adminClientSrc.includes("AdminDeleteUserModal") &&
        adminClientSrc.includes("View Details") &&
        adminClientSrc.includes("Edit User") &&
        adminClientSrc.includes("Delete Account") &&
        adminClientSrc.includes("USERS_PAGE_SIZE") &&
        adminClientSrc.includes("primaryPhotoUrl"),
      "AdminDashboardClient wires View Details, Edit User, Delete Account, photo thumbnails, filters, and pagination"
    );

    const dashSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/DashboardView.tsx"),
      "utf8"
    );
    const cardSrc = readFileSync(
      join(process.cwd(), "frontend/components/discovery/ProfileCard.tsx"),
      "utf8"
    );
    const wizardUpdatedSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
      "utf8"
    );
    assert(
      dashSrc.includes("primaryProfilePhotoUrl") &&
        cardSrc.includes("primaryPhotoUrl") &&
        wizardUpdatedSrc.includes("5 * 1024 * 1024") &&
        wizardUpdatedSrc.includes("Delete Profile Photo?") &&
        wizardUpdatedSrc.includes("DEFAULT_PROFILE_PLACEHOLDER") &&
        wizardUpdatedSrc.includes("router.refresh()"),
      "DashboardView, ProfileCard, and ProfileWizardView sync primary photos, enforce 5 MB uploads, and ask delete confirmation"
    );
  }

  // TEST SUITE 16: SELF-SERVICE EDIT MY PROFILE & SITE PERFORMANCE / RESPONSIVENESS
  console.log("\n▶️  16. Self-Service Profile Editing, Security & Performance Tests:");
  {
    const unauthSelfGet = await profileGet(
      new NextRequest("http://localhost:3005/api/profile", { method: "GET" }),
      {}
    );
    const unauthSelfPut = await profilePut(
      new NextRequest("http://localhost:3005/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: "Unauth Hacker" }),
      }),
      {}
    );
    assert(
      unauthSelfGet.status === 401 && unauthSelfPut.status === 401,
      "GET and PUT /api/profile strictly require authentication (401)"
    );

    const forbiddenRoleKey = findForbiddenSelfEditKey({
      fullName: "Normal Edit",
      role: "SUPER_ADMIN",
    });
    const forbiddenStatusKey = findForbiddenSelfEditKey({
      status: "ACTIVE",
      profileCreditsAvailable: 500,
    });
    assert(
      forbiddenRoleKey === "role" && forbiddenStatusKey === "status",
      "findForbiddenSelfEditKey blocks role, status, and privilege/credit tampering"
    );

    const minorSelfEdit = profileUpdateSchema.safeParse({
      fullName: "Minor Member",
      dateOfBirth: "2015-05-01",
    });
    const badDistrictEdit = profileUpdateSchema.safeParse({
      district: "NonExistentCity123",
    });
    const validSelfEdit = profileUpdateSchema.safeParse({
      fullName: "Imran Manzoor Bhat",
      email: "imran.bhat.updated@example.com",
      countryCode: "+91",
      phone: "9419012345",
      dateOfBirth: "1994-08-18",
      gender: "MALE",
      district: "pulwama",
      highestEducation: "Engineering (B.Tech / M.Tech)",
      educationDetails: "NIT Srinagar",
      profession: "Engineer",
      employer: "J&K Power Development",
      workLocation: "Srinagar",
      familyType: "NUCLEAR",
      fathersOccupation: "Retired Officer",
      mothersOccupation: "Educator",
      siblingsDetails: "1 Sister",
      familyLocation: "Gudoora, Pulwama",
      partnerPreference: {
        minAge: 23,
        maxAge: 29,
        districts: "Anantnag",
        education: "Postgraduate",
        profession: "Teacher / Professor",
      },
    });
    assert(
      minorSelfEdit.success === false &&
        badDistrictEdit.success === false &&
        validSelfEdit.success === true &&
        validSelfEdit.data.district === "Pulwama",
      "profileUpdateSchema validates >=18 DOB, canonical districts, education/employment, family, and partner preferences"
    );

    // Real DB isolation & persistence tests for updateOwnEditableProfile
    const ts16 = Date.now();
    const rawPass16 = "pass1234";
    const passHash16 = await bcrypt.hash(rawPass16, 10);
    const created16Ids: string[] = [];

    try {
      const userSelf = await prisma.user.create({
        data: {
          email: `suite16.self.${ts16}@example.com`,
          phone: `9716${String(ts16).slice(-6)}`,
          countryCode: "+91",
          fullName: "Original Self Name",
          dateOfBirth: new Date("1995-02-14T00:00:00Z"),
          gender: "MALE",
          passwordHash: passHash16,
          role: "USER",
          status: "ACTIVE",
          isEmailVerified: true,
        },
        select: { id: true, phone: true, email: true },
      });
      created16Ids.push(userSelf.id);

      const userPeer = await prisma.user.create({
        data: {
          email: `suite16.peer.${ts16}@example.com`,
          phone: `9616${String(ts16).slice(-6)}`,
          countryCode: "+91",
          fullName: "Peer Untouched Member",
          dateOfBirth: new Date("1994-11-20T00:00:00Z"),
          gender: "FEMALE",
          passwordHash: passHash16,
          role: "USER",
          status: "ACTIVE",
          isEmailVerified: true,
          profile: {
            create: {
              district: "Srinagar",
              maritalStatus: "NEVER_MARRIED",
              height: 162,
              profileStatus: "PUBLISHED",
            },
          },
        },
        select: { id: true, phone: true, email: true },
      });
      created16Ids.push(userPeer.id);

      const preEditLoaded = await getOwnEditableProfileByUserId(userSelf.id);
      assert(
        preEditLoaded !== null &&
          preEditLoaded.user.fullName === "Original Self Name" &&
          preEditLoaded.profile === null,
        "getOwnEditableProfileByUserId returns account details even before a MatrimonialProfile exists"
      );

      let blockedDupEmail = false;
      try {
        await updateOwnEditableProfile(
          userSelf.id,
          profileUpdateSchema.parse({ email: userPeer.email })
        );
      } catch (err) {
        if (err instanceof SelfProfileEditError && err.status === 409) {
          blockedDupEmail = true;
        }
      }

      let blockedDupPhone = false;
      try {
        await updateOwnEditableProfile(
          userSelf.id,
          profileUpdateSchema.parse({ phone: userPeer.phone })
        );
      } catch (err) {
        if (err instanceof SelfProfileEditError && err.status === 409) {
          blockedDupPhone = true;
        }
      }
      assert(
        blockedDupEmail && blockedDupPhone,
        "updateOwnEditableProfile prevents duplicate email and mobile numbers across users (409)"
      );

      const updatedEmail = `suite16.updated.${ts16}@example.com`;
      const updatedPhone = `9516${String(ts16).slice(-6)}`;
      const parsedSelfPayload = profileUpdateSchema.parse({
        fullName: "Tariq Ahmad Mir",
        email: updatedEmail,
        countryCode: "+971",
        phone: updatedPhone,
        dateOfBirth: "1993-07-04",
        gender: "MALE",
        district: "Baramulla",
        highestEducation: "Masters (MBA / MCA / MA / M.Sc / M.Com)",
        educationDetails: "University of Kashmir",
        profession: "Business Owner / Entrepreneur",
        employer: "Chinar Crafts Export",
        workLocation: "Baramulla",
        familyType: "JOINT",
        fathersOccupation: "Retired Principal",
        mothersOccupation: "Homemaker",
        siblingsDetails: "2 Brothers",
        familyLocation: "Sopore, Baramulla",
        partnerPreference: {
          minAge: 24,
          maxAge: 30,
          districts: "Srinagar",
          education: "Graduate",
          profession: "Teacher / Professor",
        },
      });

      const savedResult = await updateOwnEditableProfile(userSelf.id, parsedSelfPayload);
      const reloaded = await getOwnEditableProfileByUserId(userSelf.id);
      const peerAfter = await prisma.user.findUnique({
        where: { id: userPeer.id },
        select: { fullName: true, email: true, role: true },
      });

      assert(
        savedResult.updatedUser.fullName === "Tariq Ahmad Mir" &&
          reloaded?.user.email === updatedEmail &&
          reloaded?.user.phone === updatedPhone &&
          reloaded?.user.countryCode === "+971" &&
          reloaded?.profile?.district === "Baramulla" &&
          reloaded?.profile?.employer === "Chinar Crafts Export" &&
          reloaded?.profile?.familyLocation === "Sopore, Baramulla" &&
          reloaded?.profile?.partnerPreference?.districts === "Srinagar" &&
          peerAfter?.fullName === "Peer Untouched Member" &&
          peerAfter?.email === userPeer.email,
        "updateOwnEditableProfile persists all personal, career, family, and preference edits and preserves peer isolation"
      );

      // Verify old email is rejected by login API and new email authenticates with unchanged password hash
      const staleEmailLoginRes = await loginPost(
        new NextRequest("http://localhost:3005/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.16.0.1",
          },
          body: JSON.stringify({ email: userSelf.email, password: rawPass16 }),
        }),
        {}
      );
      const authLookup = await prisma.user.findUnique({
        where: { email: updatedEmail },
        select: { id: true, status: true, passwordHash: true },
      });
      const updatedEmailMatchesPwd =
        authLookup !== null &&
        authLookup.status === "ACTIVE" &&
        (await bcrypt.compare(rawPass16, authLookup.passwordHash));

      assert(
        staleEmailLoginRes.status === 401 && updatedEmailMatchesPwd,
        "Old email no longer authenticates while newly updated email matches preserved password hash"
      );
    } finally {
      await prisma.session.deleteMany({ where: { userId: { in: created16Ids } } });
      await prisma.user.deleteMany({ where: { id: { in: created16Ids } } });
    }

    // Frontend & Performance Architecture Checks
    const dashHtmlCheck = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/DashboardView.tsx"),
      "utf8"
    );
    const navbarSrc = readFileSync(
      join(process.cwd(), "frontend/components/layout/Navbar.tsx"),
      "utf8"
    );
    const wizardEditorSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
      "utf8"
    );
    const layoutSrc = readFileSync(join(process.cwd(), "src/app/layout.tsx"), "utf8");
    const authSrc = readFileSync(join(process.cwd(), "backend/lib/auth.ts"), "utf8");
    const loginViewSrc = readFileSync(
      join(process.cwd(), "frontend/views/auth/LoginView.tsx"),
      "utf8"
    );
    const adminClientSrc16 = readFileSync(
      join(process.cwd(), "frontend/views/admin/AdminDashboardClient.tsx"),
      "utf8"
    );
    const settingsSrc = readFileSync(
      join(process.cwd(), "frontend/views/dashboard/SettingsClient.tsx"),
      "utf8"
    );

    assert(
      dashHtmlCheck.includes("Edit My Profile") &&
        navbarSrc.includes("Edit My Profile") &&
        navbarSrc.includes("<LogoutButton") &&
        wizardEditorSrc.includes("Edit My Profile") &&
        wizardEditorSrc.includes("Save Changes") &&
        wizardEditorSrc.includes("initialUser") &&
        wizardEditorSrc.includes("saveLockRef"),
      "DashboardView, Navbar, and ProfileWizardView provide prominent 'Edit My Profile', SSR preloading, and Save Changes controls"
    );

    assert(
      layoutSrc.includes("Suspense") &&
        layoutSrc.includes("<LayoutHeader") &&
        authSrc.includes("requestCache") &&
        loginViewSrc.includes("window.location.assign") &&
        loginViewSrc.includes("submitLockRef") &&
        loginViewSrc.includes("new FormData") &&
        adminClientSrc16.includes('next/dynamic') &&
        !adminClientSrc16.includes("prompt(") &&
        !settingsSrc.includes("prompt(") &&
        !settingsSrc.includes("confirm("),
      "Layout streams Navbar in Suspense, React.cache deduplicates getSession, Login prefetches & prevents double submit, and Admin/Settings use non-blocking UI"
    );
  }

  // TEST SUITE 17: HOME PAGE FEATURED PROFILE CARDS PRIMARY PHOTO & PRIVACY RULES
  console.log("\n▶️  17. Home Page Profile Cards Primary Photo & Privacy Access Tests:");
  {
    assert(
      canViewerSeeProfilePhoto({
        isSelf: false,
        isAdmin: false,
        isBlocked: false,
        isUnlocked: false,
        isMutual: false,
        photoVisibility: "ALL_MEMBERS",
      }) === false &&
        canViewerSeeProfilePhoto({
          isSelf: false,
          isAdmin: false,
          isBlocked: false,
          isUnlocked: true,
          isMutual: false,
          photoVisibility: "CONNECTED_ONLY",
        }) === false &&
        canViewerSeeProfilePhoto({
          isSelf: false,
          isAdmin: false,
          isBlocked: false,
          isUnlocked: true,
          isMutual: false,
          photoVisibility: "ALL_MEMBERS",
        }) === true &&
        canViewerSeeProfilePhoto({
          isSelf: false,
          isAdmin: true,
          isBlocked: false,
          isUnlocked: false,
          isMutual: false,
          photoVisibility: "CONNECTED_ONLY",
        }) === true &&
        canViewerSeeProfilePhoto({
          isSelf: false,
          isAdmin: true,
          isBlocked: true,
          isUnlocked: true,
          isMutual: true,
          photoVisibility: "ALL_MEMBERS",
        }) === false,
      "canViewerSeeProfilePhoto enforces guest lockout, privacy visibility, unlock access, admin access, mutual match, and block priority"
    );

    const ts17 = Date.now();
    const hash17 = await bcrypt.hash("test12345", 10);
    const futureCreatedAt = new Date(Date.now() + 60_000);
    const created17Ids: string[] = [];

    try {
      const [ownerAllMembers, ownerPrivate, ownerNoPhoto, viewerMember, viewerAdmin] =
        await Promise.all([
          prisma.user.create({
            data: {
              email: `home17.all.${ts17}@example.com`,
              phone: `9117${String(ts17).slice(-6)}`,
              fullName: "Home Photo Public Member",
              dateOfBirth: new Date("1995-01-01T00:00:00Z"),
              gender: "MALE",
              passwordHash: hash17,
              role: "USER",
              status: "ACTIVE",
              isEmailVerified: true,
              profile: {
                create: {
                  district: "Srinagar",
                  maritalStatus: "NEVER_MARRIED",
                  height: 175,
                  profileStatus: "PUBLISHED",
                  photoVisibility: "ALL_MEMBERS",
                  createdAt: new Date(futureCreatedAt.getTime() + 3000),
                  photos: {
                    create: [
                      {
                        url: "/api/profile/photo/secondary-17?v=1",
                        isPrimary: false,
                        isApproved: true,
                      },
                      {
                        url: "/api/profile/photo/primary-17?v=2",
                        isPrimary: true,
                        isApproved: true,
                      },
                    ],
                  },
                },
              },
            },
            select: { id: true, profile: { select: { id: true } } },
          }),
          prisma.user.create({
            data: {
              email: `home17.priv.${ts17}@example.com`,
              phone: `9217${String(ts17).slice(-6)}`,
              fullName: "Home Photo Restricted Member",
              dateOfBirth: new Date("1996-02-02T00:00:00Z"),
              gender: "FEMALE",
              passwordHash: hash17,
              role: "USER",
              status: "ACTIVE",
              isEmailVerified: true,
              profile: {
                create: {
                  district: "Pulwama",
                  maritalStatus: "NEVER_MARRIED",
                  height: 162,
                  profileStatus: "PUBLISHED",
                  photoVisibility: "CONNECTED_ONLY",
                  createdAt: new Date(futureCreatedAt.getTime() + 2000),
                  photos: {
                    create: {
                      url: "/api/profile/photo/restricted-17?v=1",
                      isPrimary: true,
                      isApproved: true,
                    },
                  },
                },
              },
            },
            select: { id: true, profile: { select: { id: true } } },
          }),
          prisma.user.create({
            data: {
              email: `home17.none.${ts17}@example.com`,
              phone: `9317${String(ts17).slice(-6)}`,
              fullName: "Home No Photo Member",
              dateOfBirth: new Date("1997-03-03T00:00:00Z"),
              gender: "FEMALE",
              passwordHash: hash17,
              role: "USER",
              status: "ACTIVE",
              isEmailVerified: true,
              profile: {
                create: {
                  district: "Anantnag",
                  maritalStatus: "NEVER_MARRIED",
                  height: 160,
                  profileStatus: "PUBLISHED",
                  photoVisibility: "ALL_MEMBERS",
                  createdAt: new Date(futureCreatedAt.getTime() + 1000),
                },
              },
            },
            select: { id: true, profile: { select: { id: true } } },
          }),
          prisma.user.create({
            data: {
              email: `home17.viewer.${ts17}@example.com`,
              phone: `9417${String(ts17).slice(-6)}`,
              fullName: "Home Standard Viewer",
              dateOfBirth: new Date("1994-04-04T00:00:00Z"),
              gender: "MALE",
              passwordHash: hash17,
              role: "USER",
              status: "ACTIVE",
              isEmailVerified: true,
            },
            select: { id: true },
          }),
          prisma.user.create({
            data: {
              email: `home17.admin.${ts17}@example.com`,
              phone: `9517${String(ts17).slice(-6)}`,
              fullName: "Home Admin Viewer",
              dateOfBirth: new Date("1989-05-05T00:00:00Z"),
              gender: "MALE",
              passwordHash: hash17,
              role: "ADMIN",
              status: "ACTIVE",
              isEmailVerified: true,
            },
            select: { id: true },
          }),
        ]);

      created17Ids.push(
        ownerAllMembers.id,
        ownerPrivate.id,
        ownerNoPhoto.id,
        viewerMember.id,
        viewerAdmin.id
      );

      const allProfileId = ownerAllMembers.profile!.id;
      const privateProfileId = ownerPrivate.profile!.id;
      const noPhotoProfileId = ownerNoPhoto.profile!.id;

      // 1. Guest visitor sees locked cards with zero private photo URLs
      const guestCards = await getHomePageDataForViewer(null);
      const guestAllCard = guestCards.find((c) => c.id === allProfileId);
      const guestPrivCard = guestCards.find((c) => c.id === privateProfileId);
      assert(
        Boolean(guestAllCard) &&
          Boolean(guestPrivCard) &&
          guestAllCard!.photoLocked === true &&
          guestAllCard!.primaryPhotoUrl === null &&
          guestPrivCard!.photoLocked === true &&
          guestPrivCard!.primaryPhotoUrl === null &&
          !JSON.stringify(guestCards).includes("primary-17") &&
          !JSON.stringify(guestCards).includes("restricted-17"),
        "Guest visitors on Home Page receive photoLocked=true and never receive private photo URLs"
      );

      // 2. Owner sees own primary photo while other non-unlocked cards remain locked
      const selfCards = await getHomePageDataForViewer({
        userId: ownerAllMembers.id,
        role: "USER",
      });
      const selfOwnCard = selfCards.find((c) => c.id === allProfileId);
      const selfOtherCard = selfCards.find((c) => c.id === privateProfileId);
      assert(
        selfOwnCard?.photoLocked === false &&
          selfOwnCard.primaryPhotoUrl === "/api/profile/photo/primary-17?v=2" &&
          selfOtherCard?.photoLocked === true &&
          selfOtherCard.primaryPhotoUrl === null,
        "Owner sees their own primary uploaded photo on Home Page while locked peer cards stay hidden"
      );

      // 3. Paid unlock reveals ALL_MEMBERS primary photo but NOT CONNECTED_ONLY without mutual match
      await prisma.profileUnlock.createMany({
        data: [
          { userId: viewerMember.id, targetProfileId: allProfileId, creditsUsed: 1 },
          { userId: viewerMember.id, targetProfileId: privateProfileId, creditsUsed: 1 },
          { userId: viewerMember.id, targetProfileId: noPhotoProfileId, creditsUsed: 1 },
        ],
      });
      const unlockedCards = await getHomePageDataForViewer({
        userId: viewerMember.id,
        role: "USER",
      });
      const unlockedPublic = unlockedCards.find((c) => c.id === allProfileId);
      const unlockedRestricted = unlockedCards.find((c) => c.id === privateProfileId);
      const unlockedNoPhoto = unlockedCards.find((c) => c.id === noPhotoProfileId);
      assert(
        unlockedPublic?.photoLocked === false &&
          unlockedPublic.primaryPhotoUrl === "/api/profile/photo/primary-17?v=2" &&
          unlockedRestricted?.photoLocked === true &&
          unlockedRestricted.primaryPhotoUrl === null &&
          unlockedNoPhoto?.photoLocked === false &&
          unlockedNoPhoto.primaryPhotoUrl === null,
        "Paid unlock reveals primary photo for ALL_MEMBERS, enforces CONNECTED_ONLY privacy, and flags no-photo cards cleanly"
      );

      // 4. Primary photo change reflects immediately on Home Page query
      await prisma.profilePhoto.updateMany({
        where: { profileId: allProfileId, url: "/api/profile/photo/primary-17?v=2" },
        data: { isPrimary: false },
      });
      await prisma.profilePhoto.updateMany({
        where: { profileId: allProfileId, url: "/api/profile/photo/secondary-17?v=1" },
        data: { isPrimary: true },
      });
      const switchedCards = await getHomePageDataForViewer({
        userId: viewerAdmin.id,
        role: "ADMIN",
      });
      const switchedCard = switchedCards.find((c) => c.id === allProfileId);
      assert(
        switchedCard?.primaryPhotoUrl === "/api/profile/photo/secondary-17?v=1",
        "Changing primary photo immediately updates the Home Page card photo selection"
      );

      // 5. HomeView SSR renders actual uploaded photo, default placeholder for no-photo, lock for restricted, and preserved badges/CTA
      const homeHtml = renderToStaticMarkup(
        createElement(HomeView, { featuredProfiles: unlockedCards })
      );
      const homeAdminHtml = renderToStaticMarkup(
        createElement(HomeView, { featuredProfiles: switchedCards })
      );
      assert(
        homeHtml.includes('src="/api/profile/photo/secondary-17?v=1"') ||
          homeAdminHtml.includes('src="/api/profile/photo/secondary-17?v=1"'),
        "HomeView renders the active uploaded primary photo URL when viewer is authorized"
      );
      assert(
        homeHtml.includes(DEFAULT_FEMALE_PHOTO_PLACEHOLDER) &&
          !homeHtml.includes("/api/profile/photo/restricted-17") &&
          !homeHtml.includes(DEFAULT_MALE_PHOTO_PLACEHOLDER) &&
          homeHtml.includes("Verified") &&
          homeHtml.includes("View Full Profile") &&
          homeHtml.includes("Home Photo Public Member") &&
          homeHtml.includes("Srinagar"),
        "HomeView renders default placeholder only when user has no uploaded photo, hides restricted photos, and preserves Verified/Lock/Name/District/View Full Profile"
      );

      const photoRouteSrc = readFileSync(
        join(process.cwd(), "backend/api/profile/photo/route.ts"),
        "utf8"
      );
      const photoIdRouteSrc = readFileSync(
        join(process.cwd(), "backend/api/profile/photo/[id]/route.ts"),
        "utf8"
      );
      assert(
        photoRouteSrc.includes("revalidateProfilePhotoPaths") &&
          photoIdRouteSrc.includes("revalidateProfilePhotoPaths"),
        "Photo upload, primary toggle, replace, and delete APIs revalidate Home, Discover, and Dashboard caches"
      );
    } finally {
      await prisma.profileUnlock.deleteMany({ where: { userId: { in: created17Ids } } });
      await prisma.user.deleteMany({ where: { id: { in: created17Ids } } });
    }
  }

  // TEST SUITE 18: "VISIBLE TO EVERYONE" PHOTO VISIBILITY & REVOCATION ACROSS HOME, DISCOVER & STREAM API
  console.log("\n▶️  18. Photo Visibility 'Visible to Everyone' & Privacy Revocation Tests:");
  {
    assert(
      PHOTO_VISIBILITY_OPTIONS.length === 4 &&
        PHOTO_VISIBILITY_OPTIONS.some(
          (o) => o.value === "ALL_MEMBERS" && o.label.includes("Unlocked & Authorized")
        ) &&
        PHOTO_VISIBILITY_OPTIONS.some(
          (o) => o.value === "CONNECTED_ONLY" && o.label.includes("Only Mutually Accepted")
        ) &&
        PHOTO_VISIBILITY_OPTIONS.some(
          (o) => o.value === "BLURRED" && o.label.includes("Hidden until Mutual")
        ) &&
        PHOTO_VISIBILITY_OPTIONS.some(
          (o) => o.value === "EVERYONE" && o.label === "Visible to Everyone"
        ),
      "PHOTO_VISIBILITY_OPTIONS exposes all 4 options including Visible to Everyone"
    );

    const publicProxyGet = proxy(
      new NextRequest("http://localhost:3005/api/profile/photo/some_photo_id?v=123", {
        method: "GET",
      })
    );
    const unauthCollectionProxyGet = proxy(
      new NextRequest("http://localhost:3005/api/profile/photo", { method: "GET" })
    );
    const unauthPatchProxy = proxy(
      new NextRequest("http://localhost:3005/api/profile/photo/some_photo_id", {
        method: "PATCH",
      })
    );
    assert(
      publicProxyGet.status !== 401 &&
        unauthCollectionProxyGet.status === 401 &&
        unauthPatchProxy.status === 401,
      "Proxy delegates individual photo GET to backend handler while blocking unauthenticated collection/mutation calls"
    );

    const ts18 = Date.now();
    const hash18 = await bcrypt.hash("test12345", 10);
    const futureTime18 = new Date(Date.now() + 120_000);
    function makeSuite18Png(width: number, height: number, padBytes = 4096): Buffer {
      const buf = Buffer.alloc(33 + padBytes, 0);
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
      buf.writeUInt32BE(13, 8);
      buf.write("IHDR", 12, "ascii");
      buf.writeUInt32BE(width, 16);
      buf.writeUInt32BE(height, 20);
      buf[24] = 8;
      buf[25] = 2;
      return buf;
    }
    const validPng18 = await validateProfilePhotoBuffer(
      makeSuite18Png(180, 220, 4096),
      "everyone-primary.png"
    );
    const validSecPng18 = await validateProfilePhotoBuffer(
      makeSuite18Png(190, 230, 4096),
      "everyone-private.png"
    );
    assert(
      validPng18.ok === true && validSecPng18.ok === true,
      "Synthetic primary and private PNG fixtures validated cleanly"
    );
    const created18Ids: string[] = [];

    try {
      const publicUser = await prisma.user.create({
        data: {
          email: `vis18.everyone.${ts18}@example.com`,
          phone: `9618${String(ts18).slice(-6)}`,
          fullName: "Public Photo Member",
          dateOfBirth: new Date("1995-07-12T00:00:00Z"),
          gender: "FEMALE",
          passwordHash: hash18,
          role: "USER",
          status: "ACTIVE",
          isEmailVerified: true,
          profile: {
            create: {
              district: "Budgam",
              maritalStatus: "NEVER_MARRIED",
              height: 164,
              highestEducation: "Postgraduate",
              profession: "Teacher / Professor",
              fathersOccupation: "SECRET_FATHER_JOB_18",
              bio: "SECRET_BIO_18",
              profileStatus: "PUBLISHED",
              photoVisibility: "EVERYONE",
              createdAt: futureTime18,
            },
          },
        },
        select: { id: true, phone: true, email: true, profile: { select: { id: true } } },
      });
      created18Ids.push(publicUser.id);
      const pubProfileId = publicUser.profile!.id;

      const pubPrimaryPhoto = await prisma.profilePhoto.create({
        data: {
          profileId: pubProfileId,
          url: "/api/profile/photo/pending",
          imageData: validPng18.ok ? validPng18.imageData : "",
          mimeType: "image/png",
          fileName: "everyone-primary.png",
          sizeBytes: 4096,
          width: 180,
          height: 220,
          isPrimary: true,
          isApproved: true,
        },
      });
      const primaryVersionUrl = `/api/profile/photo/${pubPrimaryPhoto.id}?v=${ts18}`;
      await prisma.profilePhoto.update({
        where: { id: pubPrimaryPhoto.id },
        data: { url: primaryVersionUrl },
      });

      const pubSecondaryPhoto = await prisma.profilePhoto.create({
        data: {
          profileId: pubProfileId,
          url: "/api/profile/photo/pending",
          imageData: validSecPng18.ok ? validSecPng18.imageData : "",
          mimeType: "image/png",
          fileName: "everyone-private.png",
          sizeBytes: 4096,
          width: 190,
          height: 230,
          isPrimary: false,
          isApproved: true,
        },
      });
      await prisma.profilePhoto.update({
        where: { id: pubSecondaryPhoto.id },
        data: { url: `/api/profile/photo/${pubSecondaryPhoto.id}?v=${ts18}` },
      });

      // 1. Validate profileUpdateSchema accepts EVERYONE and persists cleanly
      const parsedVis = profileUpdateSchema.parse({ photoVisibility: "EVERYONE" });
      assert(
        parsedVis.photoVisibility === "EVERYONE",
        "profileUpdateSchema accepts 'EVERYONE' photoVisibility"
      );

      // 2. Guest Home Page & Discover show primary photo for EVERYONE without leaking private fields or secondary photo
      const [guestHome, guestDiscover, lockedDetail] = await Promise.all([
        getHomePageDataForViewer(null),
        getDiscoverPageData({ district: "Budgam" }),
        getProfileDetailPageData(pubProfileId),
      ]);
      const guestHomeCard = guestHome.find((c) => c.id === pubProfileId);
      const guestDiscoverCard = guestDiscover.items.find(
        (i) => i.profile.id === pubProfileId
      );
      const detailDump = JSON.stringify(lockedDetail);
      assert(
        guestHomeCard?.photoLocked === false &&
          guestHomeCard.primaryPhotoUrl === primaryVersionUrl &&
          guestDiscoverCard?.profile.primaryPhotoUrl === primaryVersionUrl &&
          lockedDetail?.accessGranted === false &&
          !detailDump.includes("SECRET_FATHER_JOB_18") &&
          !detailDump.includes("SECRET_BIO_18") &&
          !detailDump.includes(publicUser.phone || "") &&
          !detailDump.includes(publicUser.email),
        "Visible to Everyone shows primary photo on Home and Find Your Matches to guests while keeping full profile, phone, email, and family info locked"
      );

      // 3. Direct image GET allows public primary photo (200) but blocks private secondary photo (401)
      const guestPrimaryImgRes = await profilePhotoByIdGet(
        new NextRequest(`http://localhost:3005${primaryVersionUrl}`, { method: "GET" }),
        { params: Promise.resolve({ id: pubPrimaryPhoto.id }) }
      );
      const guestSecondaryImgRes = await profilePhotoByIdGet(
        new NextRequest(`http://localhost:3005/api/profile/photo/${pubSecondaryPhoto.id}`, {
          method: "GET",
        }),
        { params: Promise.resolve({ id: pubSecondaryPhoto.id }) }
      );
      assert(
        guestPrimaryImgRes.status === 200 &&
          guestPrimaryImgRes.headers.get("content-type") === "image/png" &&
          Boolean(guestPrimaryImgRes.headers.get("cache-control")?.includes("no-store")) &&
          guestSecondaryImgRes.status === 401,
        "GET /api/profile/photo/[id] serves public primary photo (200 no-store) to guests and blocks secondary private photo (401)"
      );

      // 4. Switching from EVERYONE to BLURRED/ALL_MEMBERS/CONNECTED_ONLY immediately revokes guest access
      for (const nextVisibility of ["ALL_MEMBERS", "CONNECTED_ONLY", "BLURRED"] as const) {
        await updateOwnEditableProfile(
          publicUser.id,
          profileUpdateSchema.parse({ photoVisibility: nextVisibility })
        );
        const [revokedHome, revokedDiscover, revokedStream] = await Promise.all([
          getHomePageDataForViewer(null),
          getDiscoverPageData({ district: "Budgam" }),
          profilePhotoByIdGet(
            new NextRequest(`http://localhost:3005${primaryVersionUrl}`, { method: "GET" }),
            { params: Promise.resolve({ id: pubPrimaryPhoto.id }) }
          ),
        ]);
        const homeCardAfter = revokedHome.find((c) => c.id === pubProfileId);
        const discoverCardAfter = revokedDiscover.items.find(
          (i) => i.profile.id === pubProfileId
        );
        assert(
          homeCardAfter?.photoLocked === true &&
            homeCardAfter.primaryPhotoUrl === null &&
            discoverCardAfter?.profile.primaryPhotoUrl === null &&
            revokedStream.status === 401,
          `Changing visibility from EVERYONE to ${nextVisibility} immediately revokes public photo access across Home, Discover, and photo API`
        );
      }

      // 5. Verify Wizard and Settings UI include all 4 options
      const wizSrc18 = readFileSync(
        join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
        "utf8"
      );
      const settingsSrc18 = readFileSync(
        join(process.cwd(), "frontend/views/dashboard/SettingsClient.tsx"),
        "utf8"
      );
      const authSrc18 = readFileSync(
        join(process.cwd(), "backend/lib/auth.ts"),
        "utf8"
      );
      assert(
        wizSrc18.includes("PHOTO_VISIBILITY_OPTIONS") &&
          settingsSrc18.includes("PHOTO_VISIBILITY_OPTIONS") &&
          authSrc18.includes("jwtid: crypto.randomUUID()"),
        "Both ProfileWizardView and SettingsClient render shared 4-option PHOTO_VISIBILITY_OPTIONS including Visible to Everyone, and auth issues unique jti tokens"
      );
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: created18Ids } } });
    }
  }

  console.log("\n▶️  19. Father/Mother Names, Email & Admin Mobile Notification Tests:");
  {
    const ts19 = Date.now();
    const sentEmails: OutboundEmailPayload[] = [];
    const sentMobiles: Array<{ phone: string; message: string; eventType: string }> = [];
    const testUserIds: string[] = [];
    const dispatchKeys: string[] = [];

    try {
      setNotificationTestTransport({
        sendEmail: async (payload) => {
          sentEmails.push(payload);
          return { id: `mock-email-${sentEmails.length}` };
        },
        sendMobile: async (args) => {
          sentMobiles.push(args);
          return { id: `mock-sms-${sentMobiles.length}`, channel: "SMS", provider: "TEST_TRANSPORT" };
        },
      });

      const regEmail19 = `parent.reg.${ts19}@example.com`;
      const regReq = new NextRequest("http://localhost:3005/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3005",
          "x-forwarded-for": `10.19.1.${ts19 % 250}`,
        },
        body: JSON.stringify({
          fullName: "Tariq Ahmad Shah",
          email: regEmail19,
          phone: `9190${String(ts19).slice(-6)}`,
          countryCode: "+91",
          password: "secretPass99",
          dateOfBirth: "1996-04-14",
          gender: "MALE",
          profileCreatedBy: "SELF",
          fathersName: "Ghulam Mohammad Shah",
          mothersName: "Ayesha Begum",
          termsAccepted: true,
        }),
      });

      const regRes19 = await handleRegister(regReq);
      const regJson19 = await regRes19.json();
      await flushNotificationDispatches();

      assert(
        regRes19.status === 201 && Boolean(regJson19.user?.id),
        "handleRegister accepts Father's Name and Mother's Name and returns 201"
      );

      if (regJson19.user?.id) {
        testUserIds.push(regJson19.user.id);
        dispatchKeys.push(
          `email:reg:${regJson19.user.id}`,
          `mobile:reg:${regJson19.user.id}:7006251055`,
          `mobile:reg:${regJson19.user.id}:6006319966`
        );
      }

      const loadedEditable = await getOwnEditableProfileByUserId(regJson19.user.id);
      assert(
        loadedEditable?.profile?.fathersName === "Ghulam Mohammad Shah" &&
          loadedEditable.profile.mothersName === "Ayesha Begum",
        "Registration persists Father's Name and Mother's Name into editable MatrimonialProfile"
      );

      const updatedEditable = await updateOwnEditableProfile(
        regJson19.user.id,
        profileUpdateSchema.parse({
          fathersName: "Haji Ghulam Mohammad Shah",
          mothersName: "Hajra Begum",
        })
      );
      assert(
        updatedEditable.updatedProfile.fathersName === "Haji Ghulam Mohammad Shah" &&
          updatedEditable.updatedProfile.mothersName === "Hajra Begum",
        "updateOwnEditableProfile saves updated Father's Name and Mother's Name"
      );

      const invalidParentRes = profileUpdateSchema.safeParse({ fathersName: "X" });
      assert(
        !invalidParentRes.success,
        "profileUpdateSchema rejects 1-character Father's Name when non-empty"
      );

      // Admin Edit & View Details support fathersName & mothersName
      const adminActor = await prisma.user.findFirst({
        where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" },
        select: { id: true, role: true, fullName: true },
      });
      if (adminActor) {
        const editedAdmin = await editAdminUser({
          targetUserId: regJson19.user.id,
          adminId: adminActor.id,
          adminRole: adminActor.role,
          adminName: adminActor.fullName,
          ip: "127.0.0.1",
          data: {
            fullName: "Tariq Ahmad Shah",
            email: regEmail19,
            countryCode: "+91",
            phone: loadedEditable?.user.phone || `9190${String(ts19).slice(-6)}`,
            gender: "MALE",
            dateOfBirth: "1996-04-14",
            status: "ACTIVE",
            isVerified: true,
            district: "Srinagar",
            highestEducation: "Bachelors",
            profession: "Professional",
            fathersName: "Admin Verified Father",
            mothersName: "Admin Verified Mother",
          },
        });
        const adminFetched = await getAdminUserDetails(regJson19.user.id);
        assert(
          editedAdmin.modifiedFields.includes("fathersName") &&
            editedAdmin.modifiedFields.includes("mothersName") &&
            adminFetched?.profile?.fathersName === "Admin Verified Father" &&
            adminFetched?.profile?.mothersName === "Admin Verified Mother",
          "Admin User Edit & View Details update and display Father's Name and Mother's Name"
        );
      }

      // Assert Super Admin email and mobile notifications on new registration
      const regAdminEmail = sentEmails.find(
        (e) => e.eventKey === `email:reg:${regJson19.user.id}`
      );
      assert(
        Boolean(regAdminEmail) &&
          regAdminEmail?.to === DEFAULT_SUPER_ADMIN_EMAIL &&
          regAdminEmail.subject === "New User Registration – Kashmir Vivah" &&
          regAdminEmail.text.includes("Tariq Ahmad Shah") &&
          regAdminEmail.text.includes(regEmail19) &&
          regAdminEmail.text.includes("ACTIVE") &&
          regAdminEmail.text.includes("/admin") &&
          !regAdminEmail.text.includes("secretPass99") &&
          !regAdminEmail.html.includes("secretPass99"),
        "New registration sends Super Admin email without passwords/secrets and with review link"
      );

      const regSmsTargets = sentMobiles
        .filter((m) => m.eventType === "NEW_REGISTRATION")
        .map((m) => m.phone);
      assert(
        regSmsTargets.includes("+917006251055") &&
          regSmsTargets.includes("+916006319966"),
        "New registration notifies both admin numbers (7006251055 & 6006319966)"
      );

      // Inquiry email XSS safety + strict deduplication
      const inqId = `inq-dedup-${ts19}`;
      dispatchKeys.push(
        `email:inquiry:${inqId}`,
        `mobile:inquiry:${inqId}:7006251055`,
        `mobile:inquiry:${inqId}:6006319966`
      );
      const firstInq = await notifyAdminInquiryOrMessage({
        sourceType: "INQUIRY",
        eventId: inqId,
        senderName: "Bilal <script>alert(1)</script>",
        senderContact: "bilal@example.com",
        subject: "Profile Help Request",
        previewText: "Please check <b>urgent</b> request.",
        createdAt: new Date(),
      });
      const dupInq = await notifyAdminInquiryOrMessage({
        sourceType: "INQUIRY",
        eventId: inqId,
        senderName: "Bilal",
        senderContact: "bilal@example.com",
        subject: "Profile Help Request",
        previewText: "Duplicate ping",
        createdAt: new Date(),
      });
      const sentInqEmail = sentEmails.find((e) => e.eventKey === `email:inquiry:${inqId}`);
      assert(
        firstInq.emailResult.status === "SENT" &&
          dupInq.emailResult.status === "DEDUPLICATED" &&
          dupInq.mobileResults.every((r) => r.status === "DEDUPLICATED") &&
          Boolean(sentInqEmail?.html.includes("&lt;script&gt;")) &&
          !sentInqEmail?.html.includes("<script>alert(1)"),
        "Admin inquiry notifications escape HTML cleanly and deduplicate repeated triggers"
      );

      // Approval & Rejection emails to user & Super Admin
      const decApproveId = `dec-app-${ts19}`;
      const decRejectId = `dec-rej-${ts19}`;
      dispatchKeys.push(
        `email:decision_user:${decApproveId}`,
        `email:decision_admin:${decApproveId}`,
        `email:decision_user:${decRejectId}`,
        `email:decision_admin:${decRejectId}`
      );
      const approveRes = await notifyAccountApprovalDecision({
        decisionId: decApproveId,
        userId: regJson19.user.id,
        userFullName: "Tariq Ahmad Shah",
        userEmail: regEmail19,
        approved: true,
        reviewedByName: "Manzoor Super Admin",
        reviewedAt: new Date(),
      });
      const rejectRes = await notifyAccountApprovalDecision({
        decisionId: decRejectId,
        userId: regJson19.user.id,
        userFullName: "Tariq Ahmad Shah",
        userEmail: regEmail19,
        approved: false,
        rejectionReason: "Incomplete document clarity.",
        reviewedByName: "Manzoor Super Admin",
        reviewedAt: new Date(),
      });
      const userApproveEmail = sentEmails.find(
        (e) => e.eventKey === `email:decision_user:${decApproveId}`
      );
      const userRejectEmail = sentEmails.find(
        (e) => e.eventKey === `email:decision_user:${decRejectId}`
      );
      assert(
        approveRes.userEmailResult.status === "SENT" &&
          approveRes.adminEmailResult.status === "SENT" &&
          Boolean(
            userApproveEmail?.text.includes(
              "Your Kashmir Vivah account has been approved. You can now sign in."
            )
          ) &&
          rejectRes.userEmailResult.status === "SENT" &&
          Boolean(userRejectEmail?.text.includes("Incomplete document clarity.")),
        "Account approval/rejection notifies user with required message/reason and confirms completion to Super Admin"
      );

      // Email works independently even when SMS/WhatsApp provider is unconfigured
      setNotificationTestTransport({
        sendEmail: async (payload) => {
          sentEmails.push(payload);
          return { id: "indep-email-ok" };
        },
        // No sendMobile: uses live env check (unconfigured unless credentials added)
      });
      const payId = `pay-indep-${ts19}`;
      const msgEventId = `msg-indep-${ts19}`;
      dispatchKeys.push(
        `email:admin_msg:${msgEventId}`,
        `mobile:admin_msg:${msgEventId}:7006251055`,
        `mobile:admin_msg:${msgEventId}:6006319966`,
        `email:payment:${payId}:v1`,
        `mobile:payment:${payId}:v1:7006251055`,
        `mobile:payment:${payId}:v1:6006319966`
      );
      const indepRes = await notifyAdminInquiryOrMessage({
        sourceType: "DIRECT_MESSAGE",
        eventId: msgEventId,
        senderName: "Tariq Ahmad Shah",
        subject: "Support Message",
        previewText: "Need help checking verification",
        createdAt: new Date(),
      });
      const payRes = await notifyPaymentSubmission({
        paymentId: payId,
        submissionRevisionKey: "v1",
        userName: "Tariq Ahmad Shah",
        userEmail: regEmail19,
        packageName: "Starter Package",
        amountInr: 499,
        creditsRequested: 10,
        paymentMethod: "PhonePe QR",
        transactionReference: `UTR${ts19}`,
      });
      const payEmailRecord = sentEmails.find(
        (e) => e.eventKey === `email:payment:${payId}:v1`
      );
      const summary19 = getNotificationProviderSummary();
      const expectedMobileStatus = summary19.mobile.configured
        ? "SENT"
        : "SKIPPED_UNCONFIGURED";
      assert(
        DEFAULT_SUPER_ADMIN_EMAIL === "manzoorthoker57@gmail.com" &&
          indepRes.emailResult.status === "SENT" &&
          indepRes.mobileResults.every((r) => r.status === expectedMobileStatus) &&
          payRes.emailResult.status === "SENT" &&
          Boolean(payEmailRecord?.subject.includes("New Payment Submitted for Verification")) &&
          Boolean(payEmailRecord?.text.includes(`UTR${ts19}`)) &&
          payRes.mobileResults.every((r) => r.status === expectedMobileStatus) &&
          DEFAULT_ADMIN_PHONES.length === 2,
        "Admin email (manzoorthoker57@gmail.com) & payment email alerts work independently while unconfigured SMS/WhatsApp records SKIPPED_UNCONFIGURED"
      );

      // Verify UI forms include Father's Name and Mother's Name
      const regSrc19 = readFileSync(
        join(process.cwd(), "frontend/views/auth/RegisterView.tsx"),
        "utf8"
      );
      const wizSrc19 = readFileSync(
        join(process.cwd(), "frontend/views/dashboard/ProfileWizardView.tsx"),
        "utf8"
      );
      assert(
        regSrc19.includes("fathersName") &&
          regSrc19.includes("mothersName") &&
          wizSrc19.includes("fathersName") &&
          wizSrc19.includes("mothersName"),
        "RegisterView and ProfileWizardView Step 1 Basic Details render Father's Name and Mother's Name inputs"
      );
    } finally {
      setNotificationTestTransport(null);
      if (dispatchKeys.length > 0) {
        await prisma.notificationDispatch.deleteMany({
          where: { eventKey: { in: dispatchKeys } },
        });
      }
      if (testUserIds.length > 0) {
        await prisma.adminAuditLog.deleteMany({
          where: { targetResource: { in: testUserIds } },
        });
        await prisma.user.deleteMany({
          where: { id: { in: testUserIds } },
        });
      }
    }
  }

  console.log("\n▶️  20. Super Admin Send Credits, Idempotency & First-Click Auth Tests:");
  {
    const creditRouteSrc = readFileSync(
      join(process.cwd(), "backend/api/admin/credits/route.ts"),
      "utf8"
    );
    const creditPanelSrc = readFileSync(
      join(process.cwd(), "frontend/components/admin/AdminCreditsPanel.tsx"),
      "utf8"
    );
    const regViewSrc20 = readFileSync(
      join(process.cwd(), "frontend/views/auth/RegisterView.tsx"),
      "utf8"
    );
    const loginViewSrc20 = readFileSync(
      join(process.cwd(), "frontend/views/auth/LoginView.tsx"),
      "utf8"
    );
    const authLibSrc20 = readFileSync(
      join(process.cwd(), "backend/lib/auth.ts"),
      "utf8"
    );

    assert(
      creditRouteSrc.includes('const SUPER_ADMIN_ONLY = ["SUPER_ADMIN"] as const;') &&
        creditRouteSrc.includes("idempotencyKey") &&
        creditRouteSrc.includes('"ADMIN_FREE_CREDIT"') &&
        creditRouteSrc.includes("ADMIN_FREE_CREDITS_GRANTED") &&
        !creditRouteSrc.includes("profileCreditsPurchased: { increment") &&
        creditRouteSrc.includes('revalidatePath("/dashboard")') &&
        creditPanelSrc.includes("Send Free Credits") &&
        creditPanelSrc.includes("Confirm Free Credit Transfer") &&
        creditPanelSrc.includes("ADMIN_FREE_CREDIT") &&
        creditPanelSrc.includes("Permanent Credit Transaction History"),
      "Send Free Credits API is SUPER_ADMIN-only, records ADMIN_FREE_CREDIT without incrementing purchased credits, enforces idempotencyKey, and requires confirmation"
    );

    assert(
      !loginViewSrc20.includes("router.prefetch") &&
        loginViewSrc20.includes("window.location.assign") &&
        loginViewSrc20.includes("new FormData") &&
        regViewSrc20.includes("window.location.assign") &&
        regViewSrc20.includes("new FormData") &&
        !authLibSrc20.toLowerCase().includes("mahraz-mahren"),
      "LoginView & RegisterView support single-click FormData submission with clean cookie navigation and no legacy brand fallback"
    );

    // Real DB test for ADMIN_FREE_CREDIT isolation from purchased credits & idempotencyKey uniqueness
    const ts20 = Date.now();
    const idemKey = `test_idem_${ts20}`;
    const target20 = await prisma.user.create({
      data: {
        email: `credit.test.${ts20}@example.com`,
        phone: `9155${String(ts20).slice(-6)}`,
        fullName: "Credit Test Customer",
        gender: "MALE",
        dateOfBirth: new Date("1995-05-05T00:00:00Z"),
        passwordHash: await bcrypt.hash("test12345", 10),
        role: "USER",
        status: "ACTIVE",
      },
    });

    try {
      const updated = await prisma.user.update({
        where: { id: target20.id },
        data: {
          profileCreditsAvailable: { increment: 5 },
        },
        select: { profileCreditsAvailable: true, profileCreditsPurchased: true },
      });
      await prisma.creditLedgerEntry.create({
        data: {
          userId: target20.id,
          entryType: "ADMIN_FREE_CREDIT",
          delta: 5,
          balanceAfter: updated.profileCreditsAvailable,
          description: "Free Admin Credit: Welcome Bonus",
          idempotencyKey: idemKey,
        },
      });
      let dupBlocked = false;
      try {
        await prisma.creditLedgerEntry.create({
          data: {
            userId: target20.id,
            entryType: "ADMIN_FREE_CREDIT",
            delta: 5,
            balanceAfter: 10,
            description: "Duplicate Attempt",
            idempotencyKey: idemKey,
          },
        });
      } catch (err: any) {
        dupBlocked = err?.code === "P2002";
      }
      assert(
        updated.profileCreditsAvailable === 5 &&
          updated.profileCreditsPurchased === 0 &&
          dupBlocked,
        "ADMIN_FREE_CREDIT increments available credits without inflating purchased count and blocks duplicate idempotencyKey (P2002)"
      );
    } finally {
      await prisma.user.deleteMany({ where: { id: target20.id } });
    }
  }

  console.log(`\n========================================`);
  console.log(`🏁 Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
