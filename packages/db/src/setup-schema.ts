import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { boolean, check, doublePrecision, foreignKey, index, integer, numeric, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { userRole, users, workspaces } from "./schema";

/*
 * What a company sets up before its team can work: places, outlets, products, distributors and people.
 *
 * - Everything belongs to a workspace and goes when the workspace is deleted.
 * - Links between these tables include the workspace id, so the database itself refuses to point one
 *   company's record at another's.
 * - Names are unique within a workspace ignoring case, so importing a file twice can't double a list.
 * - Records are archived, not deleted, once orders and visits refer to them.
 */

const id = () => uuid("id").primaryKey().defaultRandom();
const workspaceId = () =>
    uuid("workspace_id")
        .notNull()
        .references(() => workspaces.id, { onDelete: "cascade" });
const archivedAt = () => timestamp("archived_at", { withTimezone: true });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
    timestamp("updated_at", { withTimezone: true })
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date());

/** Naira, exact to the kobo. Drizzle reads and writes these as strings, so nothing is lost to rounding. */
const naira = (name: string) => numeric(name, { precision: 14, scale: 2 });

/** Lets other tables link to (workspace id, id). */
const linkable = (table: string, t: { workspaceId: AnyPgColumn; id: AnyPgColumn }) => unique(`${table}_workspace_id_key`).on(t.workspaceId, t.id);
const uniqueName = (table: string, t: { workspaceId: AnyPgColumn; name: AnyPgColumn }) =>
    uniqueIndex(`${table}_name_key`).on(t.workspaceId, sql`lower(${t.name})`);
/** The client's own code for a record (from SAP, an ERP…), unique when they use one. */
const uniqueCode = (table: string, t: { workspaceId: AnyPgColumn; code: AnyPgColumn }) =>
    uniqueIndex(`${table}_code_key`).on(t.workspaceId, sql`lower(${t.code})`);

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------

/** What the company calls each step of its map, top down: Region, State, LGA. Clients can have more or fewer. */
export const locationLevels = pgTable(
    "location_levels",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        /** 1 is the top. */
        position: integer("position").notNull(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("location_levels", t),
        uniqueName("location_levels", t),
        unique("location_levels_position_key").on(t.workspaceId, t.position),
        check("location_levels_position_check", sql`${t.position} >= 1`),
    ],
);

/** A place inside another: Victoria Island in Lagos in South-West. */
export const locations = pgTable(
    "locations",
    {
        id: id(),
        workspaceId: workspaceId(),
        levelId: uuid("level_id").notNull(),
        /** Null at the top level. */
        parentId: uuid("parent_id"),
        name: text("name").notNull(),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("locations", t),
        // The same name can appear in two places (Surulere in Lagos and in Oyo), but not twice in one
        uniqueIndex("locations_name_key").on(t.workspaceId, sql`coalesce(${t.parentId}::text, '')`, sql`lower(${t.name})`),
        index("locations_parent_idx").on(t.workspaceId, t.parentId),
        foreignKey({ name: "locations_level_fk", columns: [t.workspaceId, t.levelId], foreignColumns: [locationLevels.workspaceId, locationLevels.id] }),
        foreignKey({ name: "locations_parent_fk", columns: [t.workspaceId, t.parentId], foreignColumns: [t.workspaceId, t.id] }),
        check("locations_parent_check", sql`${t.parentId} <> ${t.id}`),
    ],
);

// ---------------------------------------------------------------------------
// Short lists
// ---------------------------------------------------------------------------

/** Cash, cheque, transfer, POS… */
export const paymentMethods = pgTable(
    "payment_methods",
    { id: id(), workspaceId: workspaceId(), name: text("name").notNull(), archivedAt: archivedAt(), createdAt: createdAt(), updatedAt: updatedAt() },
    (t) => [linkable("payment_methods", t), uniqueName("payment_methods", t)],
);

/** Branded items reps leave at outlets: umbrellas, banners. */
export const posMaterials = pgTable(
    "pos_materials",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        /** Higher for bigger, easier-to-see items. */
        visibilityScore: numeric("visibility_score", { precision: 6, scale: 2 }),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [linkable("pos_materials", t), uniqueName("pos_materials", t), check("pos_materials_score_check", sql`${t.visibilityScore} >= 0`)],
);

/** Broad customer groups: Open market, Neighbourhood. */
export const outletChannels = pgTable(
    "outlet_channels",
    { id: id(), workspaceId: workspaceId(), name: text("name").notNull(), archivedAt: archivedAt(), createdAt: createdAt(), updatedAt: updatedAt() },
    (t) => [linkable("outlet_channels", t), uniqueName("outlet_channels", t)],
);

/** The kinds of outlet in a channel: Kiosk and Table top in Neighbourhood. */
export const outletTypes = pgTable(
    "outlet_types",
    {
        id: id(),
        workspaceId: workspaceId(),
        channelId: uuid("channel_id").notNull(),
        name: text("name").notNull(),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("outlet_types", t),
        // Unique across channels, so an outlet file only has to name the type
        uniqueName("outlet_types", t),
        foreignKey({ name: "outlet_types_channel_fk", columns: [t.workspaceId, t.channelId], foreignColumns: [outletChannels.workspaceId, outletChannels.id] }),
    ],
);

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export const productCategories = pgTable(
    "product_categories",
    { id: id(), workspaceId: workspaceId(), name: text("name").notNull(), archivedAt: archivedAt(), createdAt: createdAt(), updatedAt: updatedAt() },
    (t) => [linkable("product_categories", t), uniqueName("product_categories", t)],
);

export const brands = pgTable(
    "brands",
    { id: id(), workspaceId: workspaceId(), name: text("name").notNull(), archivedAt: archivedAt(), createdAt: createdAt(), updatedAt: updatedAt() },
    (t) => [linkable("brands", t), uniqueName("brands", t)],
);

/** Other companies' products that reps look out for. */
export const competitorProducts = pgTable(
    "competitor_products",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        brand: text("brand"),
        company: text("company"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [linkable("competitor_products", t), uniqueName("competitor_products", t)],
);

/** What the company sells. The category sits here, not on the brand, because one brand can span several. */
export const products = pgTable(
    "products",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        description: text("description"),
        code: text("code"),
        categoryId: uuid("category_id"),
        brandId: uuid("brand_id"),
        unitsPerCase: integer("units_per_case").notNull().default(1),
        unitPrice: naira("unit_price").notNull(),
        /** Kept separately: a case often costs less than its units added up. */
        casePrice: naira("case_price").notNull(),
        /** What outlets are advised to sell it for. */
        recommendedRetailPrice: naira("recommended_retail_price"),
        /** One the company wants watched closely. */
        isKey: boolean("is_key").notNull().default(false),
        /** The rival product it's compared with. */
        competitorProductId: uuid("competitor_product_id"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("products", t),
        uniqueName("products", t),
        uniqueCode("products", t),
        index("products_brand_idx").on(t.workspaceId, t.brandId),
        index("products_category_idx").on(t.workspaceId, t.categoryId),
        foreignKey({
            name: "products_category_fk",
            columns: [t.workspaceId, t.categoryId],
            foreignColumns: [productCategories.workspaceId, productCategories.id],
        }),
        foreignKey({ name: "products_brand_fk", columns: [t.workspaceId, t.brandId], foreignColumns: [brands.workspaceId, brands.id] }),
        foreignKey({
            name: "products_competitor_fk",
            columns: [t.workspaceId, t.competitorProductId],
            foreignColumns: [competitorProducts.workspaceId, competitorProducts.id],
        }),
        check("products_units_check", sql`${t.unitsPerCase} >= 1`),
        check("products_prices_check", sql`${t.unitPrice} >= 0 and ${t.casePrice} >= 0 and ${t.recommendedRetailPrice} >= 0`),
    ],
);

// ---------------------------------------------------------------------------
// Distributors, teams and people
// ---------------------------------------------------------------------------

/** Only used when the workspace sells through distributors (workspaces.distributorsEnabled). */
export const distributors = pgTable(
    "distributors",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        code: text("code"),
        locationId: uuid("location_id"),
        phone: text("phone"),
        email: text("email"),
        /** The most they may owe the company. Null: no limit set. */
        creditLimit: naira("credit_limit"),
        creditDays: integer("credit_days"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("distributors", t),
        uniqueName("distributors", t),
        uniqueCode("distributors", t),
        foreignKey({ name: "distributors_location_fk", columns: [t.workspaceId, t.locationId], foreignColumns: [locations.workspaceId, locations.id] }),
        check("distributors_credit_check", sql`${t.creditLimit} >= 0 and ${t.creditDays} >= 0`),
    ],
);

export const salesTeams = pgTable(
    "sales_teams",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        locationId: uuid("location_id"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("sales_teams", t),
        uniqueName("sales_teams", t),
        foreignKey({ name: "sales_teams_location_fk", columns: [t.workspaceId, t.locationId], foreignColumns: [locations.workspaceId, locations.id] }),
    ],
);

/**
 * Someone's place in the company: their team, area, manager and distributor. Separate from their login
 * (`users`), so people can be set up and given outlets before they accept their invite, and their
 * history stays if the login is removed.
 */
export const people = pgTable(
    "people",
    {
        id: id(),
        workspaceId: workspaceId(),
        /** Their login, once they have one. */
        userId: text("user_id")
            .unique()
            .references(() => users.id, { onDelete: "set null" }),
        name: text("name").notNull(),
        email: text("email").notNull(),
        phone: text("phone"),
        role: userRole("role").notNull(),
        managerId: uuid("manager_id"),
        salesTeamId: uuid("sales_team_id"),
        /** The distributor they work with, if any. */
        distributorId: uuid("distributor_id"),
        locationId: uuid("location_id"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("people", t),
        uniqueIndex("people_email_key").on(t.workspaceId, sql`lower(${t.email})`),
        index("people_manager_idx").on(t.workspaceId, t.managerId),
        index("people_team_idx").on(t.workspaceId, t.salesTeamId),
        foreignKey({ name: "people_manager_fk", columns: [t.workspaceId, t.managerId], foreignColumns: [t.workspaceId, t.id] }),
        foreignKey({ name: "people_team_fk", columns: [t.workspaceId, t.salesTeamId], foreignColumns: [salesTeams.workspaceId, salesTeams.id] }),
        foreignKey({ name: "people_distributor_fk", columns: [t.workspaceId, t.distributorId], foreignColumns: [distributors.workspaceId, distributors.id] }),
        foreignKey({ name: "people_location_fk", columns: [t.workspaceId, t.locationId], foreignColumns: [locations.workspaceId, locations.id] }),
        check("people_manager_check", sql`${t.managerId} <> ${t.id}`),
    ],
);

// ---------------------------------------------------------------------------
// Outlets
// ---------------------------------------------------------------------------

/** A shop the company sells to. Names repeat (there are many "Mama Nkechi Stores"), so they aren't unique; codes are. */
export const outlets = pgTable(
    "outlets",
    {
        id: id(),
        workspaceId: workspaceId(),
        name: text("name").notNull(),
        code: text("code"),
        typeId: uuid("type_id").notNull(),
        locationId: uuid("location_id").notNull(),
        /** Who supplies it. Null: the company sells to it directly. */
        distributorId: uuid("distributor_id"),
        /** The rep who looks after it. */
        repId: uuid("rep_id"),
        phone: text("phone"),
        /** Street number and name. */
        street: text("street"),
        town: text("town"),
        /** Often filled in by the rep on the first visit. */
        latitude: doublePrecision("latitude"),
        longitude: doublePrecision("longitude"),
        contactName: text("contact_name"),
        contactPhone: text("contact_phone"),
        creditLimit: naira("credit_limit"),
        creditDays: integer("credit_days"),
        archivedAt: archivedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        linkable("outlets", t),
        uniqueCode("outlets", t),
        index("outlets_name_idx").on(t.workspaceId, sql`lower(${t.name})`),
        index("outlets_type_idx").on(t.workspaceId, t.typeId),
        index("outlets_location_idx").on(t.workspaceId, t.locationId),
        index("outlets_distributor_idx").on(t.workspaceId, t.distributorId),
        index("outlets_rep_idx").on(t.workspaceId, t.repId),
        foreignKey({ name: "outlets_type_fk", columns: [t.workspaceId, t.typeId], foreignColumns: [outletTypes.workspaceId, outletTypes.id] }),
        foreignKey({ name: "outlets_location_fk", columns: [t.workspaceId, t.locationId], foreignColumns: [locations.workspaceId, locations.id] }),
        foreignKey({ name: "outlets_distributor_fk", columns: [t.workspaceId, t.distributorId], foreignColumns: [distributors.workspaceId, distributors.id] }),
        foreignKey({ name: "outlets_rep_fk", columns: [t.workspaceId, t.repId], foreignColumns: [people.workspaceId, people.id] }),
        check("outlets_credit_check", sql`${t.creditLimit} >= 0 and ${t.creditDays} >= 0`),
        // Both or neither, and on the globe
        check(
            "outlets_position_check",
            sql`(${t.latitude} is null) = (${t.longitude} is null) and ${t.latitude} between -90 and 90 and ${t.longitude} between -180 and 180`,
        ),
    ],
);

export type LocationLevel = typeof locationLevels.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type OutletChannel = typeof outletChannels.$inferSelect;
export type OutletType = typeof outletTypes.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Distributor = typeof distributors.$inferSelect;
export type SalesTeam = typeof salesTeams.$inferSelect;
export type Person = typeof people.$inferSelect;
export type Outlet = typeof outlets.$inferSelect;
