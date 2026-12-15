export interface CursorPage<T, C extends string | number = string> {
  data: T[];
  meta: {
    nextCursor: C | null;
    hasMore: boolean;
  };
}

/**
 * Iterate over cursor-paginated pages (`{ data, meta: { nextCursor, hasMore } }`).
 * Stops when `hasMore` is `false` or `nextCursor` is `null`.
 */
export async function* paginate<T, C extends string | number = string>(
  fetchPage: (cursor: C | undefined) => Promise<CursorPage<T, C>>
): AsyncGenerator<T[], void, undefined> {
  let cursor: C | undefined;

  for (;;) {
    const page = await fetchPage(cursor);
    if (page.data.length > 0) {
      yield page.data;
    }

    if (!page.meta.hasMore || page.meta.nextCursor === null) {
      break;
    }

    cursor = page.meta.nextCursor;
  }
}

/**
 * Iterate item-by-item over a cursor-paginated endpoint.
 */
export async function* paginateItems<T, C extends string | number = string>(
  fetchPage: (cursor: C | undefined) => Promise<CursorPage<T, C>>
): AsyncGenerator<T, void, undefined> {
  for await (const items of paginate(fetchPage)) {
    for (const item of items) {
      yield item;
    }
  }
}
