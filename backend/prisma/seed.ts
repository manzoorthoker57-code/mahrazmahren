import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { BRAND_NAME, BRAND_MOTTO, BRAND_SUPPORT_EMAIL, BRAND_TAGLINE } from "../../frontend/lib/brand";

const prisma = new PrismaClient();

async function main() {
  console.log(`🌱 Starting ${BRAND_NAME} database seed...`);

  // Clear existing records in proper dependency order
  await prisma.consentRecord.deleteMany();
  await prisma.adminAuditLog.deleteMany();
  await prisma.moderationAction.deleteMany();
  await prisma.contactInquiry.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.userSubscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.notificationPreference.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.block.deleteMany();
  await prisma.shortlist.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.match.deleteMany();
  await prisma.interest.deleteMany();
  await prisma.partnerPreference.deleteMany();
  await prisma.profilePhoto.deleteMany();
  await prisma.matrimonialProfile.deleteMany();
  await prisma.session.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.platformSetting.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash("Kashmir2026!", 10);
  const adminPasswordHash = await bcrypt.hash("AdminPassword123!", 10);

  // 1. Subscription Plans
  console.log("Creating subscription plans...");
  const freePlan = await prisma.subscriptionPlan.create({
    data: {
      name: "Free Chinar",
      slug: "free-chinar",
      price: 0,
      currency: "INR",
      durationMonths: 12,
      featuresJson: JSON.stringify([
        "Create verified Kashmiri profile",
        "Browse compatible verified matches",
        "Send up to 5 respectful interests per month",
        "Privacy-first photo & contact shielding",
      ]),
      isActive: true,
    },
  });

  const emeraldPlan = await prisma.subscriptionPlan.create({
    data: {
      name: "Kashmir Emerald",
      slug: "kashmir-emerald",
      price: 2499,
      currency: "INR",
      durationMonths: 3,
      featuresJson: JSON.stringify([
        "Unlimited interests & connection requests",
        "Direct family-to-family messaging on mutual consent",
        "Priority verified badge & profile highlight",
        "View verified contact numbers of accepted matches",
        "Advanced district & community filters",
      ]),
      isActive: true,
    },
  });

  const royalPlan = await prisma.subscriptionPlan.create({
    data: {
      name: "Royal Zabarwan",
      slug: "royal-zabarwan",
      price: 5499,
      currency: "INR",
      durationMonths: 6,
      featuresJson: JSON.stringify([
        "All Kashmir Emerald benefits",
        "Dedicated Matrimonial Relationship Advisor",
        "Handpicked weekly matchmaking recommendations",
        "Confidential family background verification assistance",
        "Top spot in Kashmiri community discovery",
      ]),
      isActive: true,
    },
  });

  // 2. Platform Settings
  console.log("Setting up platform configurations...");
  await prisma.platformSetting.createMany({
    data: [
      {
        key: "site_tagline",
        value: BRAND_TAGLINE,
        description: "Primary brand tagline",
      },
      {
        key: "secondary_tagline",
        value: BRAND_MOTTO,
        description: "Secondary brand motto",
      },
      {
        key: "support_email",
        value: BRAND_SUPPORT_EMAIL,
        description: "General support email",
      },
      {
        key: "support_phone",
        value: "+91 194 2450000",
        description: "Srinagar support desk telephone",
      },
      {
        key: "registration_open",
        value: "true",
        description: "Allow new member signups",
      },
      {
        key: "strict_moderation_enabled",
        value: "true",
        description: "All photo & bio updates are reviewed",
      },
    ],
  });

  // 3. Super Admin & Moderator Accounts
  console.log("Creating administrative accounts...");
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@mahrazmahren.com",
      passwordHash: adminPasswordHash,
      fullName: "Peerzada Farooq",
      phone: "9419012345",
      countryCode: "+91",
      dateOfBirth: new Date("1982-04-12"),
      gender: "MALE",
      currentCountry: "India",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });

  const moderatorUser = await prisma.user.create({
    data: {
      email: "moderator@mahrazmahren.com",
      passwordHash: adminPasswordHash,
      fullName: "Zehra Mir (Moderator)",
      phone: "9419012346",
      countryCode: "+91",
      dateOfBirth: new Date("1988-09-20"),
      gender: "FEMALE",
      currentCountry: "India",
      role: "MODERATOR",
      status: "ACTIVE",
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });

  // 4. Sample Authentic Fictional Kashmiri Profiles
  console.log("Creating fictional member profiles...");

  const fictionalProfiles = [
    {
      email: "irfan.bhat@example.com",
      fullName: "Dr. Irfan Bhat",
      gender: "MALE",
      dob: "1994-06-15", // ~32 yrs
      phone: "9419100001",
      district: "Srinagar",
      city: "Rajbagh, Srinagar",
      highestEducation: "Doctorate / MD Medicine",
      institution: "GMC Srinagar",
      profession: "Doctor / Physician",
      employmentType: "GOVERNMENT",
      annualIncome: "₹15 - 25 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 178,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Consultant Physician with a passion for literature & family values",
      bio: "Born and raised in Srinagar. Dedicated medical professional who values simplicity, warmth, and Kashmiri heritage. In free time, I enjoy reading Iqbal and Kashmiri poetry, exploring the mountains, and spending quiet evenings with family.",
      familyType: "NUCLEAR",
      familyValues: "MODERATE",
      fathersOccupation: "Retired Chief Engineer, J&K Govt",
      mothersOccupation: "Homemaker",
      siblingsDetails: "1 Elder Sister (Married, Professor in Delhi)",
      hobbies: "Trekking in Pahalgam, Reading Urdu Literature, Photography",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "mehreen.shah@example.com",
      fullName: "Er. Mehreen Shah",
      gender: "FEMALE",
      dob: "1996-03-22", // ~30 yrs
      phone: "9419100002",
      district: "Baramulla",
      city: "Sopore / Baramulla",
      highestEducation: "M.Tech Computer Science",
      institution: "NIT Srinagar",
      profession: "Senior Software Engineer",
      employmentType: "PRIVATE_SECTOR",
      annualIncome: "₹20 - 30 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 165,
      community: "Sunni Syed",
      motherTongue: "Kashmiri",
      headline: "Software architect grounded in faith, culture, and continuous learning",
      bio: "Tech enthusiast working remotely for an international enterprise. I cherish traditional Kashmiri wazwan culture, morning nun chai gatherings, and meaningful conversations. Looking for an educated, kind-hearted companion who respects mutual growth.",
      familyType: "NUCLEAR",
      familyValues: "MODERATE",
      fathersOccupation: "Principal (HSS Baramulla)",
      mothersOccupation: "Senior Teacher",
      siblingsDetails: "1 Younger Brother (Studying Medicine at SKIMS)",
      hobbies: "Baking, Calligraphy, Gardening, Hiking",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "danish.wani@example.com",
      fullName: "Danish Ahmad Wani",
      gender: "MALE",
      dob: "1992-11-08", // ~33 yrs
      phone: "9419100003",
      district: "Anantnag",
      city: "Mattan, Anantnag",
      highestEducation: "Chartered Accountant (CA)",
      institution: "ICAI",
      profession: "Finance Manager",
      employmentType: "PRIVATE_SECTOR",
      annualIncome: "₹18 - 28 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 175,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Finance Professional balancing modern aspirations with traditional warmth",
      bio: "Rooted in South Kashmir with professional experience in Dubai and Delhi. Believes strongly in mutual respect, open dialogue, and family unity. Enjoys Kashmiri folk music and outdoor road trips.",
      familyType: "JOINT",
      familyValues: "TRADITIONAL",
      fathersOccupation: "Horticulture Business Owner (Apples & Walnuts)",
      mothersOccupation: "Homemaker",
      siblingsDetails: "2 Brothers (1 In Business, 1 In College)",
      hobbies: "Badminton, Traveling, Apple Orchard Management",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "sabia.dar@example.com",
      fullName: "Dr. Sabia Dar",
      gender: "FEMALE",
      dob: "1995-08-14", // ~31 yrs
      phone: "9419100004",
      district: "Budgam",
      city: "Humhama, Budgam",
      highestEducation: "MDS Orthodontics",
      institution: "Govt Dental College Srinagar",
      profession: "Consultant Orthodontist",
      employmentType: "PRIVATE_SECTOR",
      annualIncome: "₹12 - 20 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 162,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Orthodontist who loves bringing smiles and preserving Kashmiri roots",
      bio: "Dedicated dentist practicing in Srinagar/Budgam. Comes from a close-knit, well-reputed family. I strive for balance between spiritual grounding, personal aspirations, and household contentment.",
      familyType: "NUCLEAR",
      familyValues: "MODERATE",
      fathersOccupation: "Senior Advocate, J&K High Court",
      mothersOccupation: "Associate Professor (Zoology)",
      siblingsDetails: "1 Brother (Civil Services Officer)",
      hobbies: "Sketching, Cooking Kashmiri delicacies, Table Tennis",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "umar.lone@example.com",
      fullName: "Er. Umar Farooq Lone",
      gender: "MALE",
      dob: "1993-01-25", // ~33 yrs
      phone: "9419100005",
      district: "Pulwama",
      city: "Pampore / Pulwama",
      highestEducation: "B.Tech Civil Engineering",
      institution: "Islamic University of Science & Technology (IUST)",
      profession: "Assistant Executive Engineer",
      employmentType: "GOVERNMENT",
      annualIncome: "₹12 - 18 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 180,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Civil engineer dedicated to building infrastructure and lasting bonds",
      bio: "Working with the public works department. Passionate about community service, sustainable mountain living, and family heritage. Looking for an empathetic partner with good moral compass.",
      familyType: "NUCLEAR",
      familyValues: "RELIGIOUS",
      fathersOccupation: "Saffron Cultivator & Business Owner",
      mothersOccupation: "Homemaker",
      siblingsDetails: "1 Younger Sister (B.Ed, Teacher)",
      hobbies: "Cycling around Dal Lake, Calligraphy, Gardening",
      avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "safia.mir@example.com",
      fullName: "Safia Mir",
      gender: "FEMALE",
      dob: "1997-05-19", // ~29 yrs
      phone: "9419100006",
      district: "Srinagar",
      city: "Hyderpora, Srinagar",
      highestEducation: "M.A. English & B.Ed",
      institution: "University of Kashmir",
      profession: "Senior Secondary Lecturer",
      employmentType: "GOVERNMENT",
      annualIncome: "₹8 - 14 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 167,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Educator with love for literature, calm nature, and family harmony",
      bio: "Passionate educator who loves nurturing young minds. Grew up in a cultured home surrounded by books and respect. I value honesty, mutual understanding, and Kashmiri cultural grace.",
      familyType: "NUCLEAR",
      familyValues: "MODERATE",
      fathersOccupation: "Retired Director of School Education",
      mothersOccupation: "Homemaker",
      siblingsDetails: "2 Brothers (Both Software Engineers abroad)",
      hobbies: "Reading Victorian novels, Calligraphy, Interior decor",
      avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "zubair.qadri@example.com",
      fullName: "Zubair Qadri",
      gender: "MALE",
      dob: "1991-04-10", // ~35 yrs
      phone: "9419100007",
      district: "Ganderbal",
      city: "Kangan / Ganderbal",
      highestEducation: "MBA International Business",
      institution: "Jamia Millia Islamia, New Delhi",
      profession: "Handicrafts & Export Entrepreneur",
      employmentType: "BUSINESS",
      annualIncome: "₹25 - 40 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 176,
      community: "Sunni Qadri",
      motherTongue: "Kashmiri",
      headline: "Promoting Kashmiri Pashmina & Walnut wood art worldwide",
      bio: "Managing our family's heritage artisan exports enterprise. Traveled extensively while staying anchored to my Kashmiri identity and spirituality. Seeking an understanding and cultured life partner.",
      familyType: "JOINT",
      familyValues: "TRADITIONAL",
      fathersOccupation: "Master Artisan & Exporter",
      mothersOccupation: "Homemaker",
      siblingsDetails: "1 Brother (Co-founder), 1 Sister (Married)",
      hobbies: "Photography in Sonamarg, Horse Riding, Antique collecting",
      avatarUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&auto=format&fit=crop&q=80",
    },
    {
      email: "samina.koul@example.com",
      fullName: "Dr. Samina Koul",
      gender: "FEMALE",
      dob: "1994-10-30", // ~31 yrs
      phone: "9419100008",
      district: "Kupwara",
      city: "Handwara, Kupwara",
      highestEducation: "MBBS & DNB Pediatrics",
      institution: "SKIMS Medical College Srinagar",
      profession: "Pediatrician",
      employmentType: "GOVERNMENT",
      annualIncome: "₹14 - 22 Lakhs",
      maritalStatus: "NEVER_MARRIED",
      height: 163,
      community: "Sunni",
      motherTongue: "Kashmiri",
      headline: "Pediatrician dedicated to children's health and caring family warmth",
      bio: "Compassionate doctor who loves working with children. Brought up in a respectable family with high educational standards. Seeking a respectful and supportive companion.",
      familyType: "NUCLEAR",
      familyValues: "MODERATE",
      fathersOccupation: "Chief Medical Officer (CMO)",
      mothersOccupation: "Retired School Headmistress",
      siblingsDetails: "1 Brother (Civil Engineer in Dubai)",
      hobbies: "Poetry writing, Cooking Harissa, Nature walks",
      avatarUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80",
    },
  ];

  const createdUsers: any[] = [];

  for (const p of fictionalProfiles) {
    const user = await prisma.user.create({
      data: {
        email: p.email,
        passwordHash: defaultPasswordHash,
        fullName: p.fullName,
        phone: p.phone,
        countryCode: "+91",
        dateOfBirth: new Date(p.dob),
        gender: p.gender,
        currentCountry: "India",
        role: "USER",
        status: "ACTIVE",
        isEmailVerified: true,
        isPhoneVerified: true,
      },
    });

    // Create Matrimonial Profile
    const profile = await prisma.matrimonialProfile.create({
      data: {
        userId: user.id,
        profileCreatedBy: "SELF",
        headline: p.headline,
        bio: p.bio,
        maritalStatus: p.maritalStatus,
        height: p.height,
        physicalStatus: "NORMAL",
        state: "Jammu & Kashmir",
        district: p.district,
        city: p.city,
        community: p.community,
        motherTongue: p.motherTongue,
        languagesKnown: "Kashmiri, Urdu, English",
        willingnessToRelocate: "WITHIN_KASHMIR",
        highestEducation: p.highestEducation,
        institution: p.institution,
        profession: p.profession,
        employmentType: p.employmentType,
        annualIncome: p.annualIncome,
        incomePrivate: false,
        familyType: p.familyType,
        familyValues: p.familyValues,
        fathersOccupation: p.fathersOccupation,
        mothersOccupation: p.mothersOccupation,
        siblingsDetails: p.siblingsDetails,
        diet: "HALAL",
        smoking: "NO",
        drinking: "NO",
        hobbies: p.hobbies,
        religiousPractice: "PRACTICING",
        profileStatus: "PUBLISHED",
        isVerified: true,
        verifiedAt: new Date(),
        photoVisibility: "ALL_MEMBERS",
        contactVisibility: "ACCEPTED_ONLY",
        completionPercentage: 95,
        viewsCount: Math.floor(Math.random() * 45) + 10,
      },
    });

    // Create Primary Photo
    await prisma.profilePhoto.create({
      data: {
        profileId: profile.id,
        url: p.avatarUrl,
        isPrimary: true,
        isApproved: true,
        caption: `${p.fullName} - Verified Portrait`,
      },
    });

    // Create Partner Preferences
    await prisma.partnerPreference.create({
      data: {
        profileId: profile.id,
        minAge: p.gender === "MALE" ? 24 : 27,
        maxAge: p.gender === "MALE" ? 32 : 36,
        minHeight: p.gender === "MALE" ? 155 : 170,
        maxHeight: p.gender === "MALE" ? 172 : 188,
        maritalStatus: "NEVER_MARRIED",
        districts: "Srinagar, Baramulla, Anantnag, Budgam",
        education: "Bachelors or Masters / Professional",
        profession: "Educated / Professional",
        languages: "Kashmiri, Urdu",
        relocationPreference: "Within Kashmir or Flexible",
        notes: "Looking for a well-mannered individual with deep respect for Kashmiri family traditions.",
      },
    });

    // Create Notification Preferences
    await prisma.notificationPreference.create({
      data: {
        userId: user.id,
        emailAlerts: true,
        interestAlerts: true,
        messageAlerts: true,
        matchAlerts: true,
        marketingEmails: false,
      },
    });

    // Assign Subscription
    await prisma.userSubscription.create({
      data: {
        userId: user.id,
        planId: Math.random() > 0.5 ? emeraldPlan.id : freePlan.id,
        status: "ACTIVE",
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      },
    });

    createdUsers.push({ ...user, profileId: profile.id });
  }

  // 5. Establish realistic sample interactions (Interest, Mutual Match, Conversation)
  console.log("Creating sample interest requests and mutual matches...");
  const irfan = createdUsers.find((u) => u.email === "irfan.bhat@example.com");
  const mehreen = createdUsers.find((u) => u.email === "mehreen.shah@example.com");
  const danish = createdUsers.find((u) => u.email === "danish.wani@example.com");
  const sabia = createdUsers.find((u) => u.email === "sabia.dar@example.com");

  if (irfan && mehreen) {
    // Irfan & Mehreen: Mutual Acceptance -> Match -> Conversation
    await prisma.interest.create({
      data: {
        senderId: irfan.id,
        receiverId: mehreen.id,
        status: "ACCEPTED",
        message: "Assalamu Alaikum. Our family reviewed your profile and respects your values. We would be honored to connect.",
      },
    });

    await prisma.match.create({
      data: {
        user1Id: irfan.id,
        user2Id: mehreen.id,
      },
    });

    const convo = await prisma.conversation.create({
      data: {},
    });

    await prisma.conversationParticipant.createMany({
      data: [
        { conversationId: convo.id, userId: irfan.id },
        { conversationId: convo.id, userId: mehreen.id },
      ],
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: convo.id,
          senderId: irfan.id,
          content: "Assalamu Alaikum Mehreen. Hope you and your family are doing well in Sopore.",
          isRead: true,
          createdAt: new Date(Date.now() - 3600000 * 5),
        },
        {
          conversationId: convo.id,
          senderId: mehreen.id,
          content: "Wa Alaikum Assalam Dr. Irfan. Thank you, all are well Alhamdullilah. It is a pleasure connecting with you.",
          isRead: true,
          createdAt: new Date(Date.now() - 3600000 * 2),
        },
        {
          conversationId: convo.id,
          senderId: irfan.id,
          content: "Glad to hear. My parents would be happy to coordinate a preliminary family call whenever your elders are comfortable.",
          isRead: false,
          createdAt: new Date(Date.now() - 1800000),
        },
      ],
    });

    await prisma.notification.create({
      data: {
        userId: mehreen.id,
        type: "MUTUAL_MATCH",
        title: "New Mutual Match!",
        message: "You and Dr. Irfan Bhat are now mutually connected. You can start respectful communication.",
        link: "/dashboard/messages",
      },
    });
  }

  if (danish && sabia) {
    // Danish sent interest to Sabia (Pending)
    await prisma.interest.create({
      data: {
        senderId: danish.id,
        receiverId: sabia.id,
        status: "PENDING",
        message: `Assalamu Alaikum. We found your profile through ${BRAND_NAME}. We would love to discuss a respectful alliance.`,
      },
    });

    await prisma.notification.create({
      data: {
        userId: sabia.id,
        type: "INTEREST_RECEIVED",
        title: "New Interest Received",
        message: "Danish Ahmad Wani (CA, Finance Manager) expressed interest in your profile.",
        link: "/dashboard/interests",
      },
    });
  }

  // 6. Sample Contact Inquiry
  await prisma.contactInquiry.create({
    data: {
      name: "Tariq Ahmad Khan",
      email: "tariq.khan@example.com",
      phone: "+91 9419098765",
      subject: "Assistance with Guardian Account Verification",
      message: `Assalamu Alaikum team ${BRAND_NAME}. I am registering on behalf of my daughter. Could you explain the guardian verification process?`,
      status: "NEW",
    },
  });

  console.log("✅ Seed completed successfully!");
  console.log("Default Admin: admin@mahrazmahren.com / AdminPassword123!");
  console.log("Sample Users: Password for all test users is Kashmir2026!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
