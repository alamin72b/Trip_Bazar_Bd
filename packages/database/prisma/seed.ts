import "dotenv/config";
import { prisma } from "../src/client";

const permissions = [
  // Customer management
  { code: "customers.read", name: "View Customers" },
  { code: "customers.update", name: "Update Customers" },
  { code: "customers.suspend", name: "Suspend Customers" },

  // Staff management
  { code: "staff.read", name: "View Staff" },
  { code: "staff.create", name: "Create Staff" },
  { code: "staff.update", name: "Update Staff" },
  { code: "staff.deactivate", name: "Deactivate Staff" },

  // Inquiry management
  { code: "inquiries.read", name: "View Inquiries" },
  { code: "inquiries.update", name: "Update Inquiries" },
  { code: "inquiries.assign", name: "Assign Inquiries" },

  // Quotation management
  { code: "quotations.read", name: "View Quotations" },
  { code: "quotations.create", name: "Create Quotations" },
  { code: "quotations.update", name: "Update Quotations" },
  { code: "quotations.send", name: "Send Quotations" },

  // Booking management
  { code: "bookings.read", name: "View Bookings" },
  { code: "bookings.create", name: "Create Bookings" },
  { code: "bookings.update", name: "Update Bookings" },
  { code: "bookings.cancel", name: "Cancel Bookings" },

  // Payment records
  { code: "payments.read", name: "View Payment Records" },
  { code: "payments.create", name: "Create Payment Records" },
  { code: "payments.update", name: "Update Payment Records" },
  { code: "payments.verify", name: "Verify Payments" },

  // Review management
  { code: "reviews.read", name: "View Reviews" },
  { code: "reviews.hide", name: "Hide Reviews" },
  { code: "reviews.restore", name: "Restore Reviews" },

  // Offer management
  { code: "offers.read", name: "View Offers" },
  { code: "offers.create", name: "Create Offers" },
  { code: "offers.update", name: "Update Offers" },
  { code: "offers.publish", name: "Publish Offers" },
  { code: "offers.archive", name: "Archive Offers" },

  // Promotional banner management
  { code: "banners.read", name: "View Banners" },
  { code: "banners.create", name: "Create Banners" },
  { code: "banners.update", name: "Update Banners" },
  { code: "banners.publish", name: "Publish Banners" },
  { code: "banners.archive", name: "Archive Banners" },

  // Editorial publication management
  { code: "publications.read", name: "View Publications" },
  { code: "publications.create", name: "Create Publications" },
  { code: "publications.update", name: "Update Publications" },
  { code: "publications.publish", name: "Publish Publications" },
  { code: "publications.archive", name: "Archive Publications" },
  {
    code: "publication_categories.manage",
    name: "Manage Publication Categories",
  },

  // Role management
  { code: "roles.read", name: "View Roles" },
  { code: "roles.create", name: "Create Roles" },
  { code: "roles.update", name: "Update Roles" },
  { code: "roles.delete", name: "Delete Roles" },
  { code: "roles.assign", name: "Assign Roles" },

  // Reports and analytics
  { code: "reports.read", name: "View Reports" },
  { code: "reports.export", name: "Export Reports" },
];


const roleDefinitions = [
  {
    name: "Super Admin",
    code: "SUPER_ADMIN",
    description: "Has full access to the entire administration system.",
    isSystem: true,
    permissionCodes: permissions.map((permission) => permission.code),
  },

  {
    name: "Staff",
    code: "STAFF",
    description: "Handles daily customer and travel operations.",
    isSystem: true,
    permissionCodes: [
      "customers.read",
      "customers.update",

      "inquiries.read",
      "inquiries.update",
      "inquiries.assign",

      "quotations.read",
      "quotations.create",
      "quotations.update",
      "quotations.send",

      "bookings.read",
      "bookings.create",
      "bookings.update",
      "bookings.cancel",

      "payments.read",
      "payments.create",
      "payments.update",
      "payments.verify",

      "reviews.read",
      "reviews.hide",
      "reviews.restore",
    ],
  },

  {
    name: "Content Manager",
    code: "CONTENT_MANAGER",
    description: "Manages public offers and promotional banners.",
    isSystem: true,
    permissionCodes: [
      "offers.read",
      "offers.create",
      "offers.update",
      "offers.publish",
      "offers.archive",

      "banners.read",
      "banners.create",
      "banners.update",
      "banners.publish",
      "banners.archive",

      "publications.read",
      "publications.create",
      "publications.update",
      "publications.publish",
      "publications.archive",
      "publication_categories.manage",
    ],
  },
];

const publicationCategories = [
  {
    name: "Visa",
    slug: "visa",
    description: "Visa information, requirements, and application guides.",
    sortOrder: 1,
  },
  {
    name: "Air Travel",
    slug: "air-travel",
    description: "Air tickets, airline information, and air travel guides.",
    sortOrder: 2,
  },
  {
    name: "Train Travel",
    slug: "train-travel",
    description: "Train tickets, railway information, and travel guides.",
    sortOrder: 3,
  },
  {
    name: "Destinations",
    slug: "destinations",
    description: "Destination guides, attractions, and travel inspiration.",
    sortOrder: 4,
  },
];




async function main() {
  console.log("Starting database seeding...");

  // 1. Insert or update permissions.
  const permissionIds = new Map<string, string>();

  for (const permission of permissions) {
    const savedPermission = await prisma.permission.upsert({
      where: {
        code: permission.code,
      },
      update: {
        name: permission.name,
      },
      create: {
        code: permission.code,
        name: permission.name,
      },
    });

    permissionIds.set(permission.code, savedPermission.id);
  }

  console.log(`Processed ${permissions.length} permissions.`);

  // 2. Insert or update roles.
  for (const roleDefinition of roleDefinitions) {
    const savedRole = await prisma.role.upsert({
      where: {
        code: roleDefinition.code,
      },
      update: {
        name: roleDefinition.name,
        description: roleDefinition.description,
        isSystem: roleDefinition.isSystem,
      },
      create: {
        name: roleDefinition.name,
        code: roleDefinition.code,
        description: roleDefinition.description,
        isSystem: roleDefinition.isSystem,
      },
    });

    // 3. Find the database IDs of this role's permissions.
    const assignedPermissionIds = roleDefinition.permissionCodes.map(
      (code) => {
        const permissionId = permissionIds.get(code);

        if (!permissionId) {
          throw new Error(`Unknown permission code: ${code}`);
        }

        return permissionId;
      }
    );

    // 4. Remove outdated permission assignments for this built-in role.
    await prisma.rolePermission.deleteMany({
      where: {
        roleId: savedRole.id,
        permissionId: {
          notIn: assignedPermissionIds,
        },
      },
    });

    // 5. Create missing role-permission assignments.
    await prisma.rolePermission.createMany({
      data: assignedPermissionIds.map((permissionId) => ({
        roleId: savedRole.id,
        permissionId,
      })),
      skipDuplicates: true,
    });

    console.log(`Processed role: ${roleDefinition.name}`);
  }

  // 6. Insert or update publication categories.
  for (const category of publicationCategories) {
    await prisma.publicationCategory.upsert({
      where: {
        slug: category.slug,
      },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
      create: {
        ...category,
        isActive: true,
      },
    });

    console.log(`Processed publication category: ${category.name}`);
  }

  console.log("Database seeding completed successfully!");
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
