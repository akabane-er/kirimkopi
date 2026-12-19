// The Midtrans key form, shared by setup step 2 and /admin/integrations.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "./components/Icon";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, JSON_HEADERS } from "./components/classes";
import { Alert, CopyField, Field, RevealInput, Spinner } from "./components/ui";
import { formatDateTime, type Lang } from "../shared/format";
import { isSandboxKey, looksLikeServerKey, type MidtransMode } from "../shared/midtrans";

export type TestState = { kind: "idle" | "testing" | "unauthorized" | "unreachable" } | { kind: "ok"; at: number };
const MODES: MidtransMode[] = ["sandbox", "production"];

/**
 * The Midtrans key form from setup step 2 (docs/design/screens/setup/step-2-midtrans.html), also used by
 * /admin/integrations. `endpoint` takes PUT and POST `${endpoint}/test`. QRIS is the only payment method.
 */
export function MidtransForm({
	endpoint,
	initialMode = "sandbox",
	onSaved,
	head,
	actions,
	submit,
	className,
}: {
	endpoint: string;
	initialMode?: MidtransMode;
	onSaved: (mode: MidtransMode) => void;
	/** Rendered first inside the form. */
	head?: ReactNode;
	/** Buttons before the submit button. */
	actions?: ReactNode;
	/** The submit button's content when not busy. */
	submit: ReactNode;
	className: string;
}) {
	const { t, i18n } = useTranslation();
	const [mode, setMode] = useState<MidtransMode>(initialMode);
	const [serverKey, setServerKey] = useState("");
	const [clientKey, setClientKey] = useState("");
	/** i18n keys of the field errors. */
	const [errors, setErrors] = useState<{ serverKey?: string; clientKey?: string }>({});
	const [test, setTest] = useState<TestState>({ kind: "idle" });
	const [busy, setBusy] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);

	const webhook = `${location.origin}/api/midtrans/notification`;
	const modeName = t(`setup.midtrans.modeName.${mode}`);
	const sandboxKeyInProduction = mode === "production" && (isSandboxKey(serverKey) || isSandboxKey(clientKey));
	const testFailed = test.kind === "unauthorized" || test.kind === "unreachable";

	// A different mode or server key needs a new test.
	useEffect(() => setTest({ kind: "idle" }), [mode, serverKey]);

	function validate(withClientKey: boolean) {
		const e: typeof errors = {};
		if (!serverKey.trim()) e.serverKey = "setup.midtrans.serverKeyRequired";
		if (withClientKey && !clientKey.trim()) e.clientKey = "setup.midtrans.clientKeyRequired";
		else if (withClientKey && looksLikeServerKey(clientKey)) e.clientKey = "setup.midtrans.clientKeyIsServer";
		setErrors(e);
		return Object.keys(e).length === 0;
	}

	async function runTest() {
		if (!validate(false)) return;
		setTest({ kind: "testing" });
		try {
			const res = await fetch(`${endpoint}/test`, {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({ mode, serverKey }),
			});
			const { result } = await res.json();
			setTest(result === "ok" ? { kind: "ok", at: Date.now() } : { kind: result === "unauthorized" ? result : "unreachable" });
		} catch {
			setTest({ kind: "unreachable" });
		}
	}

	async function save(e: FormEvent) {
		e.preventDefault();
		if (testFailed || !validate(true)) return;
		setBusy(true);
		setSaveFailed(false);
		try {
			const res = await fetch(endpoint, {
				method: "PUT",
				headers: JSON_HEADERS,
				body: JSON.stringify({ mode, serverKey, clientKey }),
			});
			if (!res.ok) throw new Error(String(res.status));
			onSaved(mode);
		} catch {
			setSaveFailed(true);
		} finally {
			setBusy(false);
		}
	}

	const errorCount = Object.keys(errors).length;
	const describedBy = (name: keyof typeof errors) => (errors[name] ? `${name}-err` : `${name}-hint`);

	return (
		<form onSubmit={save} noValidate className={className}>
			{head}
			{errorCount > 0 && <Alert tone="danger" icon="alert" title={t("setup.admin.invalid", { count: errorCount })} />}
			{saveFailed && (
				<Alert tone="danger" icon="x-circle">
					{t("setup.midtrans.saveError")}
				</Alert>
			)}

			<fieldset className="grid gap-1.5">
				<legend className="mb-1.5 text-sm font-semibold">{t("setup.midtrans.mode")}</legend>
				<div
					role="group"
					aria-label={t("setup.midtrans.modeLabel")}
					className="inline-flex gap-0.5 justify-self-start rounded-full border border-border bg-surface-sunken p-[3px]"
				>
					{MODES.map((m) => (
						<button
							key={m}
							type="button"
							aria-pressed={mode === m}
							onClick={() => setMode(m)}
							className="inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-sm font-semibold text-muted hover:text-text aria-pressed:bg-surface aria-pressed:text-text aria-pressed:shadow-sm"
						>
							{m === "sandbox" && <Icon name="flag" className="size-4" />}
							{t(`setup.midtrans.modeOption.${m}`)}
						</button>
					))}
				</div>
				<p className="text-sm text-muted">{t(`setup.midtrans.modeHint.${mode}`)}</p>
			</fieldset>

			<Field id="serverKey" label="Server key" hint={t("setup.midtrans.serverKeyHint")} error={errors.serverKey && t(errors.serverKey)}>
				<RevealInput
					id="serverKey"
					value={serverKey}
					onChange={(e) => setServerKey(e.target.value)}
					autoComplete="off"
					spellCheck={false}
					aria-invalid={errors.serverKey ? true : undefined}
					aria-describedby={describedBy("serverKey")}
					className="font-mono"
					showLabel={t("setup.midtrans.showServerKey")}
					hideLabel={t("setup.midtrans.hideServerKey")}
				/>
			</Field>
			<Field id="clientKey" label="Client key" hint={t("setup.midtrans.clientKeyHint")} error={errors.clientKey && t(errors.clientKey)}>
				<input
					id="clientKey"
					value={clientKey}
					onChange={(e) => setClientKey(e.target.value)}
					autoComplete="off"
					spellCheck={false}
					aria-invalid={errors.clientKey ? true : undefined}
					aria-describedby={describedBy("clientKey")}
					className={`${INPUT} font-mono`}
				/>
			</Field>
			{sandboxKeyInProduction && (
				<Alert tone="warning" icon="alert" title={t("setup.midtrans.sandboxKeyTitle")}>
					{t("setup.midtrans.sandboxKeyBody")}
				</Alert>
			)}

			<div className="grid gap-1.5">
				<span className="text-sm font-semibold">{t("setup.midtrans.paymentMethod")}</span>
				<p>QRIS</p>
				<p className="text-sm text-muted">{t("setup.midtrans.paymentMethodHint")}</p>
			</div>

			<div className="grid gap-1.5">
				<span id="webhook-label" className="text-sm font-semibold">
					{t("setup.midtrans.webhook")}
				</span>
				<CopyField labelId="webhook-label" value={webhook} />
				<p className="text-sm text-muted">{t("setup.midtrans.webhookHint")}</p>
			</div>

			<div className="rounded-xl border border-border bg-surface-sunken p-4">
				<div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
					<div className="grid gap-1">
						<p className="text-sm font-semibold">{t("setup.midtrans.test")}</p>
						{test.kind === "testing" ? (
							<p role="status" className="text-sm text-muted">
								{t("setup.midtrans.testing", { mode: modeName })}
							</p>
						) : (
							test.kind === "idle" && <p className="text-sm text-muted">{t("setup.midtrans.testHint")}</p>
						)}
					</div>
					<button
						type="button"
						onClick={runTest}
						disabled={test.kind === "testing"}
						aria-busy={test.kind === "testing"}
						className={BTN_SECONDARY}
					>
						{test.kind === "testing" ? <Spinner /> : <Icon name="wifi" className="size-4" />}
						{t(test.kind === "testing" ? "setup.midtrans.testBusy" : "setup.midtrans.test")}
					</button>
				</div>
				{test.kind !== "idle" && test.kind !== "testing" && (
					<div className="mt-3">
						{test.kind === "ok" && (
							<Alert tone="success" icon="check-circle" title={t("setup.midtrans.okTitle", { mode: modeName })}>
								{t("setup.midtrans.okBody", { at: formatDateTime(test.at, i18n.language as Lang) })}
							</Alert>
						)}
						{test.kind === "unauthorized" && (
							<Alert tone="danger" icon="x-circle" title={t("setup.midtrans.unauthorizedTitle")}>
								{t("setup.midtrans.unauthorizedBody")}
							</Alert>
						)}
						{test.kind === "unreachable" && (
							<Alert tone="warning" icon="wifi" title={t("setup.midtrans.unreachableTitle")}>
								{t("setup.midtrans.unreachableBody")}
							</Alert>
						)}
					</div>
				)}
			</div>

			<div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
				{actions}
				<button
					type="submit"
					aria-disabled={testFailed || undefined}
					disabled={busy}
					aria-busy={busy}
					className={`${BTN_PRIMARY} aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-[479px]:w-full`}
				>
					{busy && <Spinner />}
					{submit}
				</button>
			</div>

		</form>
	);
}
