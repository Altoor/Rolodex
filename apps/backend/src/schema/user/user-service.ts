import { GraphQLError } from "graphql";
import { db } from "../builder";
import bcrypt from "bcrypt";
import { users, userSettings } from "@repo/db";
import { eq, sql } from "drizzle-orm";
import { seedStandardFlowsForUser } from "../task/standardFlow/service";

export const getUser = async (id: number) => {
  const user = await db.query.users.findFirst({ where: { id: id } });

  if (!user) {
    throw new GraphQLError("User not found", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  return user;
};

export const getUserByEmail = async (email: string) => {
  const user = await db.query.users.findFirst({ where: { email: email } });

  if (!user) {
    throw new GraphQLError("User not found", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  return user;
};

export const createUser = async (
  email: string,
  name: string,
  password: string,
) => {
  const userCheck = await db.query.users.findFirst({ where: { email: email } });

  if (userCheck) {
    throw new GraphQLError("Someone with this email already exists", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  const saltRounds = 14;
  const salt = bcrypt.genSaltSync(saltRounds);
  const hash = bcrypt.hashSync(password, salt);

  // The first account owns the installation. The advisory lock serialises the
  // count+insert pair so two concurrent sign-ups cannot both become admin.
  const user = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext('rolodex:first-admin'))`,
    );

    const [existing] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(users);
    const isAdmin = (existing?.count ?? 0) === 0;

    const inserted = await tx
      .insert(users)
      .values({ email, name, hashedPassword: hash, isAdmin })
      .returning();

    if (!inserted[0]) {
      throw new GraphQLError(
        "Something went wrong when creating user. Please try again.",
        {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        },
      );
    }

    await tx
      .insert(userSettings)
      .values({ userId: inserted[0].id })
      .onConflictDoNothing();

    return inserted[0];
  });

  // New accounts start with the standard catalog. A seeding failure must not
  // block sign-up; the next sync (login/startup) will retry idempotently.
  try {
    await seedStandardFlowsForUser(user.id);
  } catch (err) {
    console.error(
      `Could not seed standard flows for user ${user.id}:`,
      err instanceof Error ? err.message : String(err),
    );
  }

  return user;
};

/** True when the account is an installation administrator. */
export async function isUserAdmin(id: number): Promise<boolean> {
  const user = await db.query.users.findFirst({
    where: { id },
    columns: { isAdmin: true },
  });

  return user?.isAdmin === true;
}

export const updateUser = async (
  id: number,
  email?: string,
  name?: string,
  password?: string,
) => {
  const user = await db.query.users.findFirst({ where: { id: id } });

  if (!user) {
    throw new GraphQLError("User not found", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  const userDto = {
    name: name ?? user.name,
    email: email ?? user.email,
    hashedPassword: password ? encryptPass(password) : user.hashedPassword,
  };

  const updatedUser = await db
    .update(users)
    .set(userDto)
    .where(eq(users.id, id))
    .returning();

  return updatedUser[0];
};

const encryptPass = (password: string) => {
  const saltRounds = 14;
  const salt = bcrypt.genSaltSync(saltRounds);
  const hash = bcrypt.hashSync(password, salt);

  return hash;
};
