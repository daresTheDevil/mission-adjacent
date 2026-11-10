// The cast picks the generic's type. Without it, page is unknown.
declare function getQuery<T = Record<string, unknown>>(): T;

interface QueryParams {
  page: string;
}

export const query = getQuery() as QueryParams;
export const page: string = query.page;
