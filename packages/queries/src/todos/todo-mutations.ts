import { gql } from "../__generated__";

export const CREATE_CATEGORY = gql(/* GraphQL */ `
  mutation CreateCategory($name: String!) {
    createCategory(name: $name) {
      ...CategoryFields
    }
  }
`);

export const DELETE_CATEGORY = gql(/* GraphQL */ `
  mutation DeleteCategory($id: Int!) {
    deleteCategory(id: $id)
  }
`);

export const CREATE_TODO = gql(/* GraphQL */ `
  mutation CreateTodo(
    $name: String!
    $description: String
    $doByDate: DateTime
    $actor_id: Int
    $category: String
    $categories: [String!]
  ) {
    createTodo(
      name: $name
      description: $description
      doByDate: $doByDate
      actor_id: $actor_id
      category: $category
      categories: $categories
    ) {
      ...TodoFields
    }
  }
`);

export const UPDATE_TODO = gql(/* GraphQL */ `
  mutation UpdateTodo(
    $id: Int!
    $name: String
    $description: String
    $doByDate: DateTime
    $actor_id: Int
    $category: String
    $categories: [String!]
  ) {
    updateTodo(
      id: $id
      name: $name
      description: $description
      doByDate: $doByDate
      actor_id: $actor_id
      category: $category
      categories: $categories
    ) {
      ...TodoFields
    }
  }
`);

export const MARK_TODO_DONE = gql(/* GraphQL */ `
  mutation MarkTodoDone($id: Int!, $done: Boolean!) {
    markTodoDone(id: $id, done: $done) {
      ...TodoFields
    }
  }
`);

export const DELETE_TODO = gql(/* GraphQL */ `
  mutation DeleteTodo($id: Int!) {
    deleteTodo(id: $id)
  }
`);

export const ARCHIVE_TODO = gql(/* GraphQL */ `
  mutation ArchiveTodo($id: Int!, $archived: Boolean) {
    archiveTodo(id: $id, archived: $archived) {
      ...TodoFields
    }
  }
`);
