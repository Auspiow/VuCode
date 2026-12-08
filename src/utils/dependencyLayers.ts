/**
 * Rank the graph after collapsing each strongly connected component. Inside a
 * component every file can reach every other file, so they share one layer.
 */
export function rankDependencies(outgoing: ReadonlyMap<string, readonly string[]>) {
  const indices = new Map<string, number>()
  const lowLinks = new Map<string, number>()
  const stack: string[] = []
  const active = new Set<string>()
  const components: string[][] = []
  const componentByPath = new Map<string, number>()

  function visit(path: string) {
    const index = indices.size
    indices.set(path, index)
    lowLinks.set(path, index)
    stack.push(path)
    active.add(path)

    let lowLink = index
    for (const target of outgoing.get(path) ?? []) {
      if (!indices.has(target)) {
        visit(target)
        lowLink = Math.min(lowLink, lowLinks.get(target)!)
      } else if (active.has(target)) {
        lowLink = Math.min(lowLink, indices.get(target)!)
      }
    }
    lowLinks.set(path, lowLink)
    if (index !== lowLink) return

    const component: string[] = []
    while (stack.length) {
      const member = stack.pop()!
      active.delete(member)
      componentByPath.set(member, components.length)
      component.push(member)
      if (member === path) break
    }
    components.push(component)
  }

  for (const path of outgoing.keys()) {
    if (!indices.has(path)) visit(path)
  }

  const ranks = components.map(() => 0)
  // Tarjan emits dependency components before their importers. Visit in reverse
  // to keep every cross-component edge pointing to a strictly deeper rank.
  for (let index = components.length - 1; index >= 0; index--) {
    for (const path of components[index]!) {
      for (const target of outgoing.get(path) ?? []) {
        const dependency = componentByPath.get(target)!
        if (dependency !== index) {
          ranks[dependency] = Math.max(ranks[dependency]!, ranks[index]! + 1)
        }
      }
    }
  }

  return {
    components: components.map((paths, index) => ({ paths, rank: ranks[index]! })),
    componentByPath,
  }
}
