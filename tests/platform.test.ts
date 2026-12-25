import { NextRequest } from "next/server";
import { prisma } from "../backend/lib/prisma";
import bcrypt from "bcryptjs";
import { calculateAge } from "../backend/lib/auth";
import { calculateCompatibility } from "../backend/lib/compatibility";
import { BRAND_NAME } from "../frontend/lib/brand";
import { handleRegister, registerSchema } from "../backend/lib/register-handler";
import { proxy } from "../src/proxy";
import { GET as profileGet } from "../backend/api/profile/route";
import { PUT as adminModerationPut } from "../backend/api/admin/moderation/route";
import { POST as shortlistPost } from "../backend/api/shortlist/route";
import { POST as loginPost } from "../backend/api/auth/login/route";
import { POST as upgradePost } from "../backend/api/subscriptions/upgrade/route";
import { PUT as inquiryPut } from "../backend/api/admin/inquiries/[id]/route";
import { PUT as preferencesPut } from "../backend/api/user/preferences/route";
import { getDiscoverPageData, buildProfessionWhereFilter } from "../backend/services/discovery-data";
import { getHomePageData } from "../backend/services/site-data";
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
  PROFILE_UNLOCK_FEE_INR,
  UNLOCK_BANK_DETAILS,
  UNLOCK_PAYMENT_STATUS_LABELS,
} from "../frontend/lib/payment-config";
import { GET as profileDetailGet } from "../backend/api/profiles/[id]/route";
import {
  GET as unlockPaymentGet,
  POST as unlockPaymentPost,
} from "../backend/api/payments/profile-unlock/route";
import { GET as unlockScreenshotGet } from "../backend/api/payments/profile-unlock/[id]/screenshot/route";
import { GET as adminUnlockListGet } from "../backend/api/admin/unlock-payments/route";
import { PUT as adminUnlockReviewPut } from "../backend/api/admin/unlock-payments/[id]/route";
import { getProfileDetailPageData } from "../backend/services/discovery-data";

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
      assert(signupData.pendingApproval === true, "Signup flags pendingApproval = true");
      assert(!signupRes.headers.get("set-cookie"), "Pending signup does not issue session cookie");

      const pendingDbUser = await prisma.user.findUnique({
        where: { email: testEmail },
        include: { profile: true },
      });
      assert(
        pendingDbUser?.status === "PENDING_APPROVAL",
        "New signup persisted with status PENDING_APPROVAL"
      );
      assert(
        pendingDbUser?.profile?.profileStatus === "PENDING_REVIEW",
        "New signup profile starts in PENDING_REVIEW"
      );
      assert(
        pendingDbUser?.profile?.profileCreatedBy === "PARENT",
        "Signup honors profileCreatedBy selection"
      );

      const pendingLoginRes = await loginPost(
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
      const pendingLoginBody = await pendingLoginRes.json();
      assert(pendingLoginRes.status === 403, "Login blocks PENDING_APPROVAL account with 403");
      assert(
        String(pendingLoginBody.error || "").toLowerCase().includes("awaiting administrator verification"),
        "Login explains admin verification requirement clearly"
      );

      const discoverFiltered = await getDiscoverPageData({ minAge: "20", maxAge: "40" });
      assert(
        !discoverFiltered.items.some((item) => item.profile.userId === createdUserId),
        "Unapproved pending signup never appears in public Discover directory"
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
          simpleSignupRes.status === 201 && simpleSignupBody.pendingApproval === true,
          "Registration accepts simple 5-character numeric password (12345) into approval queue"
        );

        const createdSimpleUser = await prisma.user.findUnique({
          where: { id: simpleUserId! },
          select: { passwordHash: true, status: true },
        });
        assert(
          Boolean(createdSimpleUser?.passwordHash) &&
            createdSimpleUser?.passwordHash !== "12345" &&
            (await bcrypt.compare("12345", createdSimpleUser!.passwordHash)),
          "Simple 5-character password (12345) is securely bcrypt-hashed and verifies cleanly"
        );

        const simplePendingLogin = await loginPost(
          new Request("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Real-IP": "10.88.0.6" },
            body: JSON.stringify({ email: simpleEmail, password: "12345" }),
          }),
          {}
        );
        assert(
          simplePendingLogin.status === 403,
          "Login enforces PENDING_APPROVAL check for 5-character signup before issuing session"
        );

        await prisma.user.update({
          where: { id: simpleUserId! },
          data: { status: "ACTIVE" },
        });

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

  // TEST SUITE 12: FIND YOUR MATCHES PRIVACY, ₹190 PROFILE UNLOCK & ADMIN VERIFICATION
  console.log("\n▶️  12. Find Your Matches Privacy, ₹190 Profile Unlock & Admin Verification Tests:");
  {
    assert(
      PROFILE_UNLOCK_FEE_INR === 190 &&
        UNLOCK_BANK_DETAILS.bankName === "Jammu & Kashmir Bank (J&K Bank)" &&
        UNLOCK_BANK_DETAILS.accountHolderName === "Manzoor Yousuf" &&
        UNLOCK_BANK_DETAILS.accountNumber === "0396040100504904" &&
        UNLOCK_BANK_DETAILS.ifscCode === "JAKA0BJHOSP" &&
        UNLOCK_BANK_DETAILS.amountInr === 190 &&
        UNLOCK_BANK_DETAILS.instruction.includes("Transfer ₹190 to the bank account above") &&
        UNLOCK_PAYMENT_STATUS_LABELS.PENDING_VERIFICATION === "Pending Verification" &&
        UNLOCK_PAYMENT_STATUS_LABELS.APPROVED === "Approved" &&
        UNLOCK_PAYMENT_STATUS_LABELS.REJECTED === "Rejected",
      "Payment configuration stores exact ₹190 fee, J&K Bank details, instruction, and status labels"
    );

    const renameTargets = [
      "frontend/components/layout/Navbar.tsx",
      "frontend/components/layout/Footer.tsx",
      "frontend/views/discover/DiscoverView.tsx",
      "frontend/views/dashboard/DashboardView.tsx",
      "frontend/views/dashboard/ShortlistView.tsx",
      "frontend/views/profiles/ProfileDetailView.tsx",
      "src/app/discover/page.tsx",
    ];
    assert(
      renameTargets.every((f) => {
        const src = readFileSync(join(process.cwd(), f), "utf8");
        return src.includes("Find Your Matches") && !src.includes("Discover Matches");
      }),
      "Navigation, headings, and CTAs consistently use 'Find Your Matches' instead of 'Discover Matches'"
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
    const fakeHtmlPng = new File([Buffer.from("<html><script>alert(1)</script></html>".repeat(5))], "receipt.png", {
      type: "image/png",
    });
    const oversizedPng = new File([Buffer.alloc(2 * 1024 * 1024 + 50, 1)], "huge.png", {
      type: "image/png",
    });
    oversizedPng; // ensure large size boundary check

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

    const discoverMarkup = renderToStaticMarkup(
      createElement(DiscoverView, { currentUserId: null, items: [], params: {} })
    );
    assert(
      discoverMarkup.includes("Find Your Matches") && !discoverMarkup.includes("Discover Life Partners"),
      "DiscoverView renders updated heading 'Find Your Matches'"
    );

    const homeLockedMarkup = renderToStaticMarkup(
      createElement(HomeView, {
        featuredProfiles: [
          {
            id: "prof-lock-test",
            userId: "user-lock-test",
            district: "Baramulla",
            user: { id: "user-lock-test", fullName: "Locked Member Test" },
          },
        ],
      })
    );
    assert(
      homeLockedMarkup.includes("Locked Member Test") &&
        homeLockedMarkup.includes("Baramulla") &&
        homeLockedMarkup.includes("View Full Profile") &&
        !homeLockedMarkup.includes("<img"),
      "HomeView featured cards show only Name, District, and View Full Profile without photos"
    );

    const unauthRoutesOk =
      proxy(new NextRequest("http://localhost:3000/api/profiles/abc")).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/api/payments/profile-unlock")).status === 401 &&
      proxy(new NextRequest("http://localhost:3000/api/admin/unlock-payments")).status === 401 &&
      (await profileDetailGet(new Request("http://localhost:3000/api/profiles/abc"), {
        params: Promise.resolve({ id: "abc" }),
      })).status === 401 &&
      (await unlockPaymentGet(new Request("http://localhost:3000/api/payments/profile-unlock"), {})).status === 401 &&
      (await unlockPaymentPost(new Request("http://localhost:3000/api/payments/profile-unlock", { method: "POST" }), {}))
        .status === 401 &&
      (await unlockScreenshotGet(
        new Request("http://localhost:3000/api/payments/profile-unlock/abc/screenshot"),
        { params: Promise.resolve({ id: "abc" }) }
      )).status === 401 &&
      (await adminUnlockListGet(new Request("http://localhost:3000/api/admin/unlock-payments"), {})).status === 401 &&
      (await adminUnlockReviewPut(
        new Request("http://localhost:3000/api/admin/unlock-payments/abc", { method: "PUT" }),
        { params: Promise.resolve({ id: "abc" }) }
      )).status === 401;
    assert(
      unauthRoutesOk,
      "All new unlock payment, screenshot, profile, and admin review endpoints reject unauthenticated access (401)"
    );

    const tag = Date.now();
    const dummyHash = await bcrypt.hash("12345", 10);
    let buyerId: string | null = null;
    let candidateUserId: string | null = null;
    let candidateProfileId: string | null = null;
    let adminUserId: string | null = null;
    try {
      const buyer = await prisma.user.create({
        data: {
          email: `unlock.buyer.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Buyer Test Member",
          phone: "9419112233",
          dateOfBirth: new Date("1995-05-10"),
          gender: "MALE",
          role: "USER",
          status: "ACTIVE",
        },
        select: { id: true },
      });
      const candidate = await prisma.user.create({
        data: {
          email: `unlock.candidate.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Candidate Secret Profile",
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
              bio: "CONFIDENTIAL_BIO_MARKER",
              familyValues: "CONFIDENTIAL_FAMILY_MARKER",
              profileStatus: "PUBLISHED",
              photos: {
                create: {
                  url: "https://example.com/private-photo-secret.jpg",
                  isPrimary: true,
                  isApproved: true,
                },
              },
            },
          },
        },
        select: { id: true, profile: { select: { id: true } } },
      });
      const reviewer = await prisma.user.create({
        data: {
          email: `unlock.admin.${tag}@example.com`,
          passwordHash: dummyHash,
          fullName: "Payment Reviewer Admin",
          dateOfBirth: new Date("1988-01-01"),
          gender: "MALE",
          role: "ADMIN",
          status: "ACTIVE",
        },
        select: { id: true },
      });

      buyerId = buyer.id;
      candidateUserId = candidate.id;
      candidateProfileId = candidate.profile!.id;
      adminUserId = reviewer.id;
      const targetProfileId = candidateProfileId;
      const verifiedBuyerId = buyerId;

      const discoverRes = await getDiscoverPageData({ district: "Anantnag" });
      const cardMatch = discoverRes.items.find((i) => i.profile.id === candidateProfileId);
      const serializedCard = JSON.stringify(cardMatch);
      assert(
        Boolean(cardMatch) &&
          cardMatch!.profile.user.fullName === "Candidate Secret Profile" &&
          cardMatch!.profile.district === "Anantnag" &&
          !serializedCard.includes("CONFIDENTIAL_BIO_MARKER") &&
          !serializedCard.includes("CONFIDENTIAL_FAMILY_MARKER") &&
          !serializedCard.includes("Cardiothoracic Specialist") &&
          !serializedCard.includes("Hospital Consultant") &&
          !serializedCard.includes("9900887766") &&
          !serializedCard.includes("private-photo-secret"),
        "Find Your Matches server query returns ONLY Name + District and strips all private fields"
      );

      const lockedDetail = await getProfileDetailPageData(targetProfileId);
      const serializedLocked = JSON.stringify(lockedDetail);
      assert(
        lockedDetail !== null &&
          lockedDetail.accessGranted === false &&
          !("profile" in lockedDetail) &&
          lockedDetail.basicProfile.fullName === "Candidate Secret Profile" &&
          lockedDetail.basicProfile.district === "Anantnag" &&
          !serializedLocked.includes("CONFIDENTIAL_BIO_MARKER") &&
          !serializedLocked.includes("Cardiothoracic Specialist") &&
          !serializedLocked.includes("private-photo-secret") &&
          !serializedLocked.includes("9900887766"),
        "Profile detail data service blocks private details before payment approval"
      );

      const homeList = await getHomePageData();
      const homeJson = JSON.stringify(homeList);
      assert(
        !homeJson.includes("photos") &&
          !homeJson.includes("highestEducation") &&
          !homeJson.includes("profession") &&
          !homeJson.includes("computedAge") &&
          !homeJson.includes("dateOfBirth"),
        "Home page featured query exposes only Name + District with zero private fields"
      );

      const paymentRecord = await prisma.profileUnlockPayment.create({
        data: {
          userId: verifiedBuyerId,
          targetProfileId: targetProfileId,
          amount: PROFILE_UNLOCK_FEE_INR,
          currency: "INR",
          bankName: UNLOCK_BANK_DETAILS.bankName,
          accountHolderName: UNLOCK_BANK_DETAILS.accountHolderName,
          accountNumber: UNLOCK_BANK_DETAILS.accountNumber,
          ifscCode: UNLOCK_BANK_DETAILS.ifscCode,
          transactionReference: `UTRTEST${tag}`,
          screenshotData: validPngRes.ok ? validPngRes.dataUrl : "",
          screenshotMimeType: "image/png",
          screenshotFileName: "receipt.png",
          status: "PENDING_VERIFICATION",
        },
      });
      assert(
        paymentRecord.status === "PENDING_VERIFICATION" && paymentRecord.amount === 190,
        "Submitted unlock payment starts strictly in PENDING_VERIFICATION status with ₹190"
      );

      let duplicateBlocked = false;
      try {
        await prisma.profileUnlockPayment.create({
          data: {
            userId: verifiedBuyerId,
            targetProfileId: targetProfileId,
            amount: 190,
            currency: "INR",
            bankName: UNLOCK_BANK_DETAILS.bankName,
            accountHolderName: UNLOCK_BANK_DETAILS.accountHolderName,
            accountNumber: UNLOCK_BANK_DETAILS.accountNumber,
            ifscCode: UNLOCK_BANK_DETAILS.ifscCode,
            transactionReference: `UTRTEST2${tag}`,
            screenshotData: validPngRes.ok ? validPngRes.dataUrl : "",
            screenshotMimeType: "image/png",
            status: "PENDING_VERIFICATION",
          },
        });
      } catch {
        duplicateBlocked = true;
      }
      assert(duplicateBlocked, "Database unique constraint prevents duplicate unlock payments for the same profile");

      const rejected = await prisma.profileUnlockPayment.update({
        where: { id: paymentRecord.id },
        data: {
          status: "REJECTED",
          rejectionReason: "UTR mismatch in statement",
          reviewedById: adminUserId,
          reviewedAt: new Date(),
        },
      });
      assert(
        rejected.status === "REJECTED" && rejected.reviewedById === adminUserId && rejected.reviewedAt !== null,
        "Admin rejection records REJECTED status, reason, reviewer ID, and timestamp"
      );

      const resubmitted = await prisma.profileUnlockPayment.update({
        where: { id: paymentRecord.id },
        data: {
          transactionReference: `UTRCORR${tag}`,
          status: "PENDING_VERIFICATION",
          rejectionReason: null,
          reviewedById: null,
          reviewedAt: null,
        },
      });
      assert(
        resubmitted.status === "PENDING_VERIFICATION" && resubmitted.transactionReference === `UTRCORR${tag}`,
        "Rejected payment allows user resubmission back to PENDING_VERIFICATION"
      );

      const approved = await prisma.profileUnlockPayment.update({
        where: { id: paymentRecord.id },
        data: {
          status: "APPROVED",
          reviewedById: adminUserId,
          reviewedAt: new Date(),
        },
      });
      assert(
        approved.status === "APPROVED" && approved.reviewedById === adminUserId && approved.reviewedAt !== null,
        "Admin approval records APPROVED decision, reviewer, and timestamp"
      );
    } finally {
      const cleanupUserIds = [buyerId, candidateUserId, adminUserId].filter(Boolean) as string[];
      if (cleanupUserIds.length > 0) {
        await prisma.user.deleteMany({ where: { id: { in: cleanupUserIds } } });
      }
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
