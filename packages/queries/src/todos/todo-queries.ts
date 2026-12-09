import { gql } from "../__generated__";

export const CATEGORY_FIELDS = gql(/* GraphQL */ `
  fragment CategoryFields on Category {
    id
    name
    ownerId
    createdAt
    updatedAt
  }
`);

export const TODO_FIELDS = gql(/* GraphQL */ `
  fragment TodoFields on Todo {
    id
    name
    description
    done
    doByDate
    createdAt
    archivedAt
    archived
    authorId
    actorId
    categories {
      id
      name
    }
  }
`);

export const GET_TODOS = gql(/* GraphQL */ `
  query GetTodos(
    $includeArchived: Boolean = false
    $category: String
    $categories: [String!]
  ) {
    getTodos(
      includeArchived: $includeArchived
      category: $category
      categories: $categories
    ) {
      ...TodoFields
    }
  }
`);

export const GET_CATEGORIES = gql(/* GraphQL */ `
  query GetCategories {
    getCategories {
      ...CategoryFields
    }
  }
`);
