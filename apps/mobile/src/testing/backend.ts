type Reply = object | Response;
type Answer = (url: URL, method: string) => Reply | Promise<Reply>;

interface Question {
  method: string;
  url: URL;
}

export const answers: Record<string, Answer> = {};
export const asked: Question[] = [];

export const done = () => new Response(null, { status: 204 });
export const problem = (status: number) =>
  new Response(JSON.stringify({ title: "Problem" }), { status });
export const unreachable = () => {
  throw new TypeError("Network request failed");
};

export function startBackend(first: Record<string, Answer>) {
  for (const path of Object.keys(answers)) delete answers[path];
  Object.assign(answers, first);
  asked.length = 0;

  jest.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const { url: address, method } = input as Request;
    const url = new URL(address);
    asked.push({ method, url });
    const answer = (await answers[url.pathname]?.(url, method)) ?? problem(401);
    return answer instanceof Response
      ? answer
      : new Response(JSON.stringify(answer));
  });
}
