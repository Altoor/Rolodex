import { gql } from "../__generated__";

export const ADMIN_USERS = gql(/* GraphQL */ `
  query AdminUsers {
    adminUsers {
      id
      name
      email
      isAdmin
    }
  }
`);

export const SET_USER_ADMIN = gql(/* GraphQL */ `
  mutation SetUserAdmin($id: Int!, $isAdmin: Boolean!) {
    setUserAdmin(id: $id, isAdmin: $isAdmin) {
      id
      name
      email
      isAdmin
    }
  }
`);
