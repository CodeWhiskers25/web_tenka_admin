export function omitAppliesToBranches<T extends object>(source: T): Omit<T, 'appliesToBranches'> {
  const { appliesToBranches: _removed, ...body } = source as T & { appliesToBranches?: unknown };
  return body;
}
