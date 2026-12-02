import type { ActionResult } from "@/lib/action-result";

/*
  Browser-side partner of toResult() in lib/action-result.ts.

  Call every server action through this:  await unwrap(deleteEmployee(id))
  On success it gives back the action's value; on an expected error it THROWS
  a normal Error carrying the friendly message. Because that throw happens in
  the browser, the message isn't stripped — so the component's usual
  `catch (err) { show(err.message) }` displays it.

  Forgetting unwrap() would be a silent bug (the failure would be ignored), so
  a test in tests/actions-unwrapped.test.ts fails if any component calls an
  action without it.
*/
export async function unwrap<T>(pending: Promise<ActionResult<T>>): Promise<T> {
  const result = await pending;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
