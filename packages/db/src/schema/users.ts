import {
  boolean,
  integer,
  pgTable,
  text,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  hashedPassword: text("hashedPassword").notNull(),
  /**
   * Installation administrators. The first account created becomes an admin
   * and can promote/demote other accounts from the admin page.
   */
  isAdmin: boolean("isAdmin").default(false).notNull(),
});
