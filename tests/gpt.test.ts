import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";

test("SIWC with local callback and mocked issuer, catalog and responses", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "nexus-auth-test-"));
  process.env.HOME = process.env.USERPROFILE = dir;
  assert.equal(homedir(), dir);
  const { gpt, identity, consume } = await import("../gpt.ts");
  const call = (
    action: string,
    p = {},
    delta = (s: string) => {
      void s;
    },
  ) => gpt(action, p, delta, new AbortController().signal);
  const localFetch = fetch;
  t.after(async () => {
    await call("logout");
    rmSync(dir, { recursive: true, force: true });
  });
  const issuer = "https://auth.openai.com",
    client = "oaiapp_mock";
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const enc = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  let login = new URL((await call("login")).url).searchParams;
  const cb = () =>
    login.get("redirect_uri") +
    "?client_id=" +
    client +
    "&code=test&state=" +
    login.get("state");
  assert.equal(login.get("client_id"), "dynamic_agent_client");
  assert.equal((await localFetch(cb() + "x")).status, 400);
  function token() {
    const body =
      enc({ alg: "RS256", kid: "1" }) +
      "." +
      enc({
        nonce: login.get("nonce"),
        iss: issuer,
        aud: client,
        sub: "one",
        exp: Date.now() / 1000 + 120,
      });
    return (
      body +
      "." +
      sign("RSA-SHA256", Buffer.from(body), privateKey).toString("base64url")
    );
  }
  let enabled = false,
    limited = false,
    refreshes = 0,
    revoked = false;
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    const fields = opts.body as URLSearchParams;
    if (url === issuer + "/.well-known/openid-configuration")
      return Response.json({
        issuer,
        jwks_uri: issuer + "/keys",
        revocation_endpoint: issuer + "/revoke",
      });
    if (url === issuer + "/keys")
      return Response.json({
        keys: [{ kid: "1", ...publicKey.export({ format: "jwk" }) }],
      });
    if (url === issuer + "/api/accounts/oauth/token") {
      assert.equal(fields.get("client_id"), client);
      if (fields.get("grant_type") === "refresh_token") {
        refreshes++;
        assert.equal(fields.get("refresh_token"), "r1");
        return Response.json({
          access_token: "two",
          token_type: "Bearer",
          refresh_token: "r2",
          expires_in: 3600,
        });
      }
      assert.equal(
        createHash("sha256")
          .update(fields.get("code_verifier")!)
          .digest("base64url"),
        login.get("code_challenge"),
      );
      return Response.json({
        access_token: "one",
        token_type: "Bearer",
        refresh_token: "r1",
        expires_in: 10,
        id_token: token(),
        scope: enabled ? login.get("scope") : "openid",
      });
    }
    if (url === issuer + "/revoke") {
      revoked = fields.get("token") === "r2";
      return new Response();
    }
    assert.equal(new Headers(opts.headers).get("authorization"), "Bearer two");
    if (url === "https://api.openai.com/v1/models")
      return Response.json({
        models: [
          {
            slug: "mock",
            visibility: "list",
            supported_reasoning_levels: [{ effort: "low" }],
          },
          { slug: "hidden" },
        ],
      });
    assert.equal(url, "https://api.openai.com/v1/responses");
    if (limited)
      return Response.json(
        { error: { code: "subscription_sharing_usage_limit_exceeded" } },
        { status: 429 },
      );
    assert.deepEqual(JSON.parse(opts.body as string), {
      input: [
        { role: "developer", content: "a" },
        { role: "user", content: "b" },
      ],
      model: "mock",
      reasoning: { effort: "low" },
      stream: true,
      store: false,
    });
    return new Response(
      'data: {"type":"response.output_text.delta","delta":"Hi"}\r\n\r\ndata: {"type":"response.completed","response":{"status":"completed"}}\n\n',
    );
  });
  await assert.rejects(identity(token(), client, "invalid"));
  assert.equal((await localFetch(cb())).status, 200);
  assert.equal((await call("status")).signedIn, true);
  await assert.rejects(call("models"), /Planfreigabe/);
  enabled = true;
  const host = login.get("ext_agent_host_id");
  login = new URL((await call("login")).url).searchParams;
  assert.equal(login.get("ext_agent_host_id"), host);
  assert.equal(login.get("client_id"), client);
  assert.equal((await localFetch(cb())).status, 200);
  const [models] = await Promise.all([call("models"), call("models")]);
  assert.equal(refreshes, 1);
  assert.deepEqual(models, [{ id: "mock", name: "mock", efforts: ["low"] }]);
  await assert.rejects(call("run", { model: "hidden" }), /Modell/);
  await assert.rejects(call("run", { effort: "high" }), /Reasoning/);
  const p = {
    messages: [
      { role: "system", content: "a" },
      { role: "user", content: "b" },
    ],
    effort: "low",
  };
  let streamed = "";
  assert.equal(
    (
      await call("run", p, (s) => {
        streamed += s;
      })
    ).text,
    "Hi",
  );
  assert.equal(streamed, "Hi");
  limited = true;
  await assert.rejects(call("run", p), /429/);
  await assert.rejects(
    consume(new Response("data: [DONE]\n\n"), () => {}),
    /Abschluss/,
  );
  await call("logout");
  assert.equal(revoked, true);
  assert.equal((await call("status")).signedIn, false);
});
