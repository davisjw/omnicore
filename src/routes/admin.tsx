import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, btnGhost, btnSolid, fieldClass, FieldLabel } from "@/components/omni/bits";
import { PERMISSIONS } from "@/lib/omni/ops";
import { useOmni } from "@/lib/omni/store";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin · OmniCore" }] }),
  component: AdminPage,
});

function AdminPage() {
  const operators = useOmni((s) => s.operators);
  const roles = useOmni((s) => s.roles);
  const tokens = useOmni((s) => s.tokens);
  const createOperator = useOmni((s) => s.createOperator);
  const setOperatorRole = useOmni((s) => s.setOperatorRole);
  const createRole = useOmni((s) => s.createRole);
  const createToken = useOmni((s) => s.createToken);
  const revokeToken = useOmni((s) => s.revokeToken);
  const [user, setUser] = useState({ username: "", email: "", roleId: roles[0]?.id ?? "" });
  const [roleName, setRoleName] = useState("");
  const [picked, setPicked] = useState<string[]>(["device.read", "event.read"]);
  const [tokenName, setTokenName] = useState("");
  const [revealed, setRevealed] = useState("");
  const admin = roles.find((role) => role.name === "admin");

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Access"
        lede="Users, roles, API tokens, and SSO for this tenant. Enforcement is on because roles exist. This console still lets you operate the demo fleet."
      />
      <section className="mb-4 rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium">Admin guide</h2>
        <div className="mt-3 grid gap-4 text-sm text-muted">
          <div>
            <h3 className="text-sm font-medium text-fg">What this console does not do</h3>
            <p className="mt-1">It does not open a live SSH session, write SNMP, or change Proxmox. Those actions stay in the lab.</p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-fg">SSO lab and a live IdP</h3>
            <p className="mt-1">OIDC is a public Authentik client. Post claims here. Groups map omnicore-admins to admin and omnicore-operators to operator. The signature is not checked, and the client secret is not stored. SAML posts an assertion to the ACS. A real login needs a server.</p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-fg">Host commands</h3>
            <p className="mt-1">Install, run, monitor, and rotate stay in Host commands below. Use those, not a second copy of the commands.</p>
          </div>
        </div>
      </section>
      <section className="rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium">Signed in as admin</h2>
        <p className="mt-1 text-sm text-muted">admin@omnicore.local · soft mode is off</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(admin?.permissions ?? []).map((permission) => (
            <span key={permission} className="rounded-md bg-canvas px-2 py-1 font-mono text-xs text-muted">
              {permission}
            </span>
          ))}
        </div>
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Users</h2>
          <ul className="mt-2">
            {operators.map((operator) => (
              <li key={operator.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3 last:border-b-0">
                <span>
                  <span className="block text-sm text-fg">{operator.username}</span>
                  <span className="text-xs text-faint">{operator.email}</span>
                </span>
                <select className={`${fieldClass} max-w-40`} value={operator.roleId} onChange={(event) => setOperatorRole(operator.id, event.target.value)}>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!user.username.trim()) return;
              createOperator(user);
              setUser({ username: "", email: "", roleId: roles[0]?.id ?? "" });
            }}
          >
            <input className={fieldClass} placeholder="Username" value={user.username} onChange={(event) => setUser({ ...user, username: event.target.value })} />
            <input className={fieldClass} placeholder="Email" value={user.email} onChange={(event) => setUser({ ...user, email: event.target.value })} />
            <button type="submit" className={btnSolid}>
              Add user
            </button>
          </form>
        </section>
        <section className="rounded-lg bg-panel p-4 shadow-ring">
          <h2 className="text-sm font-medium">Roles</h2>
          <ul className="mt-2">
            {roles.map((role) => (
              <li key={role.id} className="border-b border-line py-3 last:border-b-0">
                <p className="text-sm text-fg">{role.name}</p>
                <p className="mt-1 font-mono text-xs text-faint">{role.permissions.join(" · ")}</p>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!roleName.trim()) return;
              createRole(roleName, picked);
              setRoleName("");
            }}
          >
            <input className={fieldClass} placeholder="Role name" value={roleName} onChange={(event) => setRoleName(event.target.value)} />
            <div className="flex flex-wrap gap-2">
              {PERMISSIONS.map((permission) => {
                const on = picked.includes(permission.codename);
                return (
                  <button
                    key={permission.codename}
                    type="button"
                    className={on ? btnSolid : btnGhost}
                    onClick={() => setPicked((current) => (on ? current.filter((item) => item !== permission.codename) : [...current, permission.codename]))}
                  >
                    {permission.codename}
                  </button>
                );
              })}
            </div>
            <button type="submit" className={btnGhost}>
              Create role
            </button>
          </form>
        </section>
      </div>
      <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium">API tokens</h2>
        <p className="mt-1 text-sm text-muted">The raw token is shown once. The list keeps only a preview.</p>
        <ul className="mt-2">
          {tokens.map((token) => (
            <li key={token.id} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
              <span>
                <span className="block text-sm text-fg">{token.name}</span>
                <span className="font-mono text-xs text-faint">
                  {token.preview} · {token.created}
                </span>
              </span>
              <button type="button" className={btnGhost} onClick={() => revokeToken(token.id)}>
                Revoke
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!tokenName.trim()) return;
            setRevealed(createToken(tokenName));
            setTokenName("");
          }}
        >
          <input className={`${fieldClass} max-w-xs`} placeholder="Token name" value={tokenName} onChange={(event) => setTokenName(event.target.value)} />
          <button type="submit" className={btnSolid}>
            Create token
          </button>
        </form>
        {revealed ? <p className="mt-3 break-all font-mono text-sm text-copper">Copy now: {revealed}</p> : null}
      </section>
      <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
        <h2 className="text-sm font-medium">Host commands</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Install on Ubuntu in Docker or as a Node service. Run starts it, monitor keeps <span className="font-mono text-xs">/health</span> up, and rotate applies a new zip without dropping local env files.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md bg-canvas p-3 font-mono text-xs text-fg">{`sudo ./scripts/install/install.sh --mode docker --yes
sudo ./scripts/install/install.sh --mode native --yes
./scripts/ops/run.sh
./scripts/ops/monitor.sh
./scripts/ops/rotate.sh /var/lib/omnicore/incoming/omnicore.zip`}</pre>
      </section>
      <OidcPanel />
      <SamlAcs />
    </div>
  );
}

const SAMPLE_CLAIMS = `{
  "email": "sam.noc@omnicore.local",
  "preferred_username": "sam.noc",
  "groups": ["omnicore-operators"]
}`;

function OidcPanel() {
  const providers = useOmni((s) => s.providers ?? []);
  const oidcLog = useOmni((s) => s.oidcLog ?? []);
  const saveProvider = useOmni((s) => s.saveProvider);
  const postOidc = useOmni((s) => s.postOidc);
  const oidcProviders = providers.filter((provider) => provider.kind === "oidc");
  const [picked, setPicked] = useState(oidcProviders[0]?.id ?? "");
  const [claims, setClaims] = useState(SAMPLE_CLAIMS);
  const [error, setError] = useState("");
  const provider = oidcProviders.find((item) => item.id === picked) ?? oidcProviders[0];
  if (!provider) return null;
  const log = oidcLog.filter((receipt) => receipt.providerId === provider.id);
  return (
    <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">OpenID Connect</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {provider.name} is a public client. Post claims to <span className="font-mono text-xs">{provider.redirectUri || "the redirect URI"}</span> instead of leaving this console. The signature is not checked, and a client secret is not stored.
          </p>
        </div>
        <button type="button" className={provider.enabled ? btnSolid : btnGhost} onClick={() => saveProvider(provider.id, { enabled: !provider.enabled })}>
          {provider.enabled ? "Enabled" : "Disabled"}
        </button>
      </div>
      {oidcProviders.length > 1 ? (
        <label className="mt-4 grid max-w-xs gap-1 text-xs text-muted">
          Provider
          <select className={fieldClass} value={provider.id} onChange={(event) => setPicked(event.target.value)}>
            {oidcProviders.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <FieldLabel label="Issuer" hint="Discovery URL of the identity provider. Authentik uses the application issuer, including its path.">
            <input className={fieldClass} value={provider.issuer} onChange={(event) => saveProvider(provider.id, { issuer: event.target.value })} />
          </FieldLabel>
        </div>
        <FieldLabel label="Client ID" hint="Public client identifier. No secret is sent with this client.">
          <input className={fieldClass} value={provider.clientId} onChange={(event) => saveProvider(provider.id, { clientId: event.target.value })} />
        </FieldLabel>
        <FieldLabel label="Scopes" hint="Space-separated. openid is required. profile and email supply the username and mail claims.">
          <input className={fieldClass} value={provider.scopes} onChange={(event) => saveProvider(provider.id, { scopes: event.target.value })} />
        </FieldLabel>
        <div className="lg:col-span-2">
          <FieldLabel label="Redirect URI" hint="Path or absolute URL the IdP would redirect to. This lab posts the claims instead of redirecting.">
            <input className={fieldClass} value={provider.redirectUri} onChange={(event) => saveProvider(provider.id, { redirectUri: event.target.value })} />
          </FieldLabel>
        </div>
        <div className="lg:col-span-2">
          <FieldLabel label="Client secret" hint="Unused. A confidential client secret needs a server. This console keeps none.">
            <input className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-60`} value="" disabled placeholder="Not stored" aria-label="Client secret" />
          </FieldLabel>
        </div>
        <FieldLabel label="Group to role map" hint="JSON of IdP group name to a local role. Unmapped groups leave an existing user's role alone.">
          <textarea
            className="min-h-20 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg"
            value={provider.groupRoleMap}
            onChange={(event) => saveProvider(provider.id, { groupRoleMap: event.target.value })}
          />
        </FieldLabel>
        <FieldLabel label="Claim names" hint="JSON naming which claim holds email, username, and groups.">
          <textarea
            className="min-h-20 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg"
            value={provider.claims}
            onChange={(event) => saveProvider(provider.id, { claims: event.target.value })}
          />
        </FieldLabel>
      </div>
      <div className="mt-3">
        <FieldLabel label="Claims" hint="JSON object, or a three-part lab ID token. Issuer and audience are checked only when those claims are present. The signature is not.">
          <textarea className="min-h-36 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg" value={claims} onChange={(event) => setClaims(event.target.value)} />
        </FieldLabel>
      </div>
      {error ? <p className="mt-2 text-sm text-crit">{error}</p> : null}
      <button
        type="button"
        className={`${btnSolid} mt-3`}
        onClick={() => {
          setError(postOidc(provider.id, claims));
        }}
      >
        Post callback
      </button>
      <ul className="mt-4">
        {log.map((receipt) => (
          <li key={receipt.id} className="border-t border-line py-3">
            <p className={`text-sm ${receipt.status === "accepted" ? "text-ok" : "text-crit"}`}>
              {receipt.status} · {receipt.ago}
            </p>
            <p className="mt-1 text-sm text-muted">{receipt.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SAMPLE_ASSERTION = `<saml:Assertion>
  <saml:NameID>sam.noc</saml:NameID>
  <saml:Attribute Name="email">sam.noc@omnicore.local</saml:Attribute>
  <saml:Attribute Name="groups">omnicore-operators</saml:Attribute>
</saml:Assertion>`;

function SamlAcs() {
  const providers = useOmni((s) => s.providers ?? []);
  const acsLog = useOmni((s) => s.acsLog ?? []);
  const saveProvider = useOmni((s) => s.saveProvider);
  const postAcs = useOmni((s) => s.postAcs);
  const saml = providers.find((provider) => provider.kind === "saml");
  const [assertion, setAssertion] = useState(SAMPLE_ASSERTION);
  const [error, setError] = useState("");
  if (!saml) return null;
  return (
    <section className="mt-4 rounded-lg bg-panel p-4 shadow-ring">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">SAML ACS</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {saml.name} posts assertions to <span className="font-mono text-xs">{saml.acsUrl}</span>. The ACS checks the IdP certificate, reads NameID and groups, then replaces only the mapped role.
          </p>
        </div>
        <button type="button" className={saml.enabled ? btnSolid : btnGhost} onClick={() => saveProvider(saml.id, { enabled: !saml.enabled })}>
          {saml.enabled ? "Enabled" : "Disabled"}
        </button>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <FieldLabel label="Entity ID" hint="Identifier this console publishes to the IdP. The lab does not fetch it.">
          <input className={fieldClass} value={saml.entityId} onChange={(event) => saveProvider(saml.id, { entityId: event.target.value })} />
        </FieldLabel>
        <FieldLabel label="Metadata URL" hint="Where the IdP would publish metadata. The lab does not fetch it.">
          <input className={fieldClass} value={saml.metadataUrl} onChange={(event) => saveProvider(saml.id, { metadataUrl: event.target.value })} />
        </FieldLabel>
        <div className="lg:col-span-2">
          <FieldLabel label="Certificate" hint="ACS refuses the assertion until this fingerprint or certificate is set.">
            <input
              className={fieldClass}
              value={saml.cert}
              placeholder="Empty until you paste the lab fingerprint"
              onChange={(event) => saveProvider(saml.id, { cert: event.target.value })}
            />
          </FieldLabel>
        </div>
        <div className="lg:col-span-2">
          <FieldLabel label="Group to role map" hint="JSON of IdP group to console role. Same shape as the OIDC map.">
            <textarea
              className="min-h-20 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg"
              value={saml.groupRoleMap}
              onChange={(event) => saveProvider(saml.id, { groupRoleMap: event.target.value })}
            />
          </FieldLabel>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => saveProvider(saml.id, { cert: "SHA256:9f3c-omnicore-lab" })}>
          Use lab certificate
        </button>
      </div>
      <div className="mt-4">
        <FieldLabel label="Assertion" hint="NameID becomes the username. Groups are mapped with the JSON above. The signature is not checked.">
          <textarea className="min-h-36 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-fg" value={assertion} onChange={(event) => setAssertion(event.target.value)} />
        </FieldLabel>
      </div>
      {error ? <p className="mt-2 text-sm text-crit">{error}</p> : null}
      <button
        type="button"
        className={`${btnSolid} mt-3`}
        onClick={() => {
          setError(postAcs(saml.id, assertion));
        }}
      >
        Post to ACS
      </button>
      <ul className="mt-4">
        {acsLog.map((receipt) => (
          <li key={receipt.id} className="border-t border-line py-3">
            <p className={`text-sm ${receipt.status === "accepted" ? "text-ok" : "text-crit"}`}>
              {receipt.status} · {receipt.ago}
            </p>
            <p className="mt-1 text-sm text-muted">{receipt.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
